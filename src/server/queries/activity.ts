import { prisma } from "@/server/db";
import { EVENT_LABELS, isDomainEventType } from "@/server/events/types";

/** Types d'événements trop « techniques » pour le fil d'activité de l'entreprise. */
const HIDDEN_FROM_FEED = new Set(["user.logged_in"]);

export interface ActivityItem {
  id: string;
  type: string;
  label: string;
  summary: string;
  actorName: string;
  occurredAt: Date;
}

/** Résumé lisible d'un événement à partir de sa charge utile. */
function summarize(type: string, payload: unknown): string {
  const p = (payload ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof p[k] === "string" ? (p[k] as string) : "");
  switch (type) {
    case "company.updated":
      return `${str("name")} — ${Array.isArray(p.changedFields) ? p.changedFields.length : 0} champ(s) modifié(s)`;
    case "user.created":
      return `${str("name")} (${str("email")})`;
    default:
      return str("ref") || str("email") || str("name");
  }
}

export async function getRecentActivity(limit = 20): Promise<ActivityItem[]> {
  const events = await prisma.domainEvent.findMany({
    where: { type: { notIn: [...HIDDEN_FROM_FEED] } },
    orderBy: { occurredAt: "desc" },
    take: limit,
  });
  const actorIds = [...new Set(events.map((e) => e.actorId).filter((x): x is string => !!x))];
  const actors = await prisma.user.findMany({
    where: { id: { in: actorIds } },
    select: { id: true, name: true },
  });
  const names = new Map(actors.map((a) => [a.id, a.name]));
  return events.map((e) => ({
    id: e.id,
    type: e.type,
    label: isDomainEventType(e.type) ? EVENT_LABELS[e.type] : e.type,
    summary: summarize(e.type, e.payload),
    actorName: e.actorId ? (names.get(e.actorId) ?? "Utilisateur supprimé") : "Système",
    occurredAt: e.occurredAt,
  }));
}
