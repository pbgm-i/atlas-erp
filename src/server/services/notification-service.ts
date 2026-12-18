import type { RoleCode } from "@/generated/prisma/enums";
import type { UnitOfWork } from "@/server/core/uow";
import { runInTransaction } from "@/server/core/uow";
import type { ServiceContext } from "@/server/core/context";
import { BusinessError } from "@/server/core/errors";

export interface NotificationInput {
  title: string;
  body?: string;
  link?: string;
  eventId?: string;
}

/** Crée une notification pour chaque utilisateur, dans la transaction en cours. */
export async function notify(uow: UnitOfWork, userIds: readonly string[], input: NotificationInput) {
  const unique = [...new Set(userIds)];
  for (const userId of unique) {
    await uow.tx.notification.create({ data: { userId, ...input } });
  }
}

/** Notifie tous les utilisateurs actifs ayant l'un des rôles donnés. */
export async function notifyRoles(uow: UnitOfWork, roles: readonly RoleCode[], input: NotificationInput) {
  const users = await uow.tx.user.findMany({
    where: { isActive: true, roles: { some: { role: { in: [...roles] } } } },
    select: { id: true },
  });
  await notify(
    uow,
    users.map((u) => u.id),
    input,
  );
}

export async function markNotificationRead(ctx: ServiceContext, notificationId: string) {
  return runInTransaction(ctx, async ({ tx }) => {
    const n = await tx.notification.findUnique({ where: { id: notificationId } });
    if (!n || n.userId !== ctx.userId) throw new BusinessError("Cette notification n'existe pas.");
    if (!n.readAt) await tx.notification.update({ where: { id: n.id }, data: { readAt: new Date() } });
  });
}

export async function markAllNotificationsRead(ctx: ServiceContext): Promise<number> {
  if (!ctx.userId) return 0;
  const userId = ctx.userId;
  return runInTransaction(ctx, async ({ tx }) => {
    const res = await tx.notification.updateMany({
      where: { userId, readAt: null },
      data: { readAt: new Date() },
    });
    return res.count;
  });
}
