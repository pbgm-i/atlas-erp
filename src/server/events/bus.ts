import type { DomainEvent } from "@/generated/prisma/client";
import type { UnitOfWork } from "@/server/core/uow";
import { isDomainEventType, type DomainEventPayloads, type DomainEventType } from "@/server/events/types";
import { subscribers } from "@/server/events/subscribers";

/** Un abonné reçoit l'événement enregistré et l'unité de travail (donc la même transaction). */
export type Subscriber<T extends DomainEventType> = (
  uow: UnitOfWork,
  event: DomainEvent & { payload: DomainEventPayloads[T] },
) => Promise<void>;

export type SubscriberMap = { [T in DomainEventType]?: Subscriber<T>[] };

/** Exécute, dans l'ordre, les abonnés du type d'événement. Une erreur annule toute la transaction. */
export async function dispatchToSubscribers(uow: UnitOfWork, event: DomainEvent): Promise<void> {
  if (!isDomainEventType(event.type)) return;
  await runSubscribers(uow, event.type, event);
}

async function runSubscribers<T extends DomainEventType>(uow: UnitOfWork, type: T, event: DomainEvent) {
  const list = (subscribers as SubscriberMap)[type] as Subscriber<T>[] | undefined;
  if (!list) return;
  for (const handler of list) {
    await handler(uow, event as DomainEvent & { payload: DomainEventPayloads[T] });
  }
}
