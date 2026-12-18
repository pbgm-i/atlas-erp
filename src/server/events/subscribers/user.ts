import type { Subscriber } from "@/server/events/bus";
import { ROLE_LABELS } from "@/lib/roles";
import { notify } from "@/server/services/notification-service";

/** Quand un administrateur change les rôles de quelqu'un, la personne est prévenue. */
export const notifyUserOfRoleChange: Subscriber<"user.roles_changed"> = async (uow, event) => {
  if (event.entityId === uow.ctx.userId) return; // inutile de se notifier soi-même
  const roles = event.payload.after.map((r) => ROLE_LABELS[r]).join(", ");
  await notify(uow, [event.entityId], {
    title: "Vos rôles ont été modifiés",
    body: `Vous avez maintenant : ${roles}.`,
    link: "/profil",
    eventId: event.id,
  });
};

/** Mot de passe réinitialisé par un administrateur → la personne est prévenue. */
export const notifyUserOfPasswordReset: Subscriber<"user.password_changed"> = async (uow, event) => {
  if (!event.payload.byAdmin) return;
  await notify(uow, [event.entityId], {
    title: "Votre mot de passe a été réinitialisé",
    body: "Un administrateur a défini un nouveau mot de passe. Pensez à le changer depuis votre profil.",
    link: "/profil",
    eventId: event.id,
  });
};
