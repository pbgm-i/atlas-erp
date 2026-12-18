import type { SubscriberMap } from "@/server/events/bus";
import { notifyUserOfRoleChange, notifyUserOfPasswordReset } from "@/server/events/subscribers/user";

/**
 * Registre des abonnés : « quand tel événement se produit, faire ceci ».
 * Tous s'exécutent dans la transaction de l'action d'origine.
 */
export const subscribers: SubscriberMap = {
  "user.roles_changed": [notifyUserOfRoleChange],
  "user.password_changed": [notifyUserOfPasswordReset],
};
