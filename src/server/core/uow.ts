import type { DomainEvent } from "@/generated/prisma/client";
import { prisma, type Tx } from "@/server/db";
import type { ServiceContext } from "@/server/core/context";
import { toJson } from "@/server/core/json";
import { nextReference, type SequenceCode } from "@/server/core/sequence";
import type { DomainEventInput, DomainEventType } from "@/server/events/types";
import { dispatchToSubscribers } from "@/server/events/bus";

/**
 * « Unité de travail » : tout ce qu'une action métier écrit passe par elle,
 * à l'intérieur d'UNE SEULE transaction Prisma. Si une étape échoue
 * (règle métier, écriture déséquilibrée, abonné en erreur…), RIEN n'est enregistré :
 * ni le document, ni l'audit, ni les liens, ni les événements, ni les notifications.
 */
export interface UnitOfWork {
  readonly tx: Tx;
  readonly ctx: ServiceContext;
  /** Publie un événement métier (enregistré en base + abonnés exécutés dans la transaction). */
  emit<T extends DomainEventType>(event: DomainEventInput<T>): Promise<DomainEvent>;
  /** Trace une création / modification / suppression dans le journal d'audit. */
  audit(entry: AuditEntry): Promise<void>;
  /** Enregistre un lien entre deux documents (sert au Fil de vie et au graphe). */
  link(from: DocRef, to: DocRef, relation: string): Promise<void>;
  /** Réserve la prochaine référence lisible (DEV-2026-0001…). */
  nextRef(code: SequenceCode, date?: Date): Promise<string>;
}

export interface DocRef {
  type: string;
  id: string;
}

export interface AuditEntry {
  action: "CREATE" | "UPDATE" | "DELETE" | "POST" | "CANCEL" | "LOGIN";
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
}

/** Profondeur max de réactions en chaîne (un abonné qui publie un événement…), pour éviter les boucles. */
const MAX_EVENT_DEPTH = 5;

export function createUnitOfWork(tx: Tx, ctx: ServiceContext): UnitOfWork {
  let depth = 0;

  const uow: UnitOfWork = {
    tx,
    ctx,

    async emit(event) {
      const row = await tx.domainEvent.create({
        data: {
          type: event.type,
          entityType: event.entityType,
          entityId: event.entityId,
          payload: toJson(event.payload),
          actorId: ctx.userId,
        },
      });
      if (depth >= MAX_EVENT_DEPTH) {
        throw new Error(`Chaîne d'événements trop profonde (dernier : ${event.type}).`);
      }
      depth += 1;
      try {
        await dispatchToSubscribers(uow, row);
      } finally {
        depth -= 1;
      }
      return row;
    },

    async audit(entry) {
      await tx.auditLog.create({
        data: {
          actorId: ctx.userId,
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId,
          before: entry.before === undefined ? undefined : toJson(entry.before),
          after: entry.after === undefined ? undefined : toJson(entry.after),
        },
      });
    },

    async link(from, to, relation) {
      await tx.documentLink.upsert({
        where: {
          fromType_fromId_toType_toId_relation: {
            fromType: from.type,
            fromId: from.id,
            toType: to.type,
            toId: to.id,
            relation,
          },
        },
        create: { fromType: from.type, fromId: from.id, toType: to.type, toId: to.id, relation },
        update: {},
      });
    },

    nextRef(code, date) {
      return nextReference(tx, code, date);
    },
  };

  return uow;
}

/** Exécute `work` dans une transaction unique. Point d'entrée de toute écriture métier. */
export function runInTransaction<T>(ctx: ServiceContext, work: (uow: UnitOfWork) => Promise<T>): Promise<T> {
  return prisma.$transaction((tx) => work(createUnitOfWork(tx, ctx)), { timeout: 20_000 });
}
