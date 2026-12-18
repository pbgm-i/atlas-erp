"use server";

import type { ChangeOwnPasswordInput, PreferencesInput } from "@/schemas/user";
import * as userService from "@/server/services/user-service";
import * as notificationService from "@/server/services/notification-service";
import { runAction } from "@/server/actions/run-action";

export async function changeOwnPasswordAction(input: ChangeOwnPasswordInput) {
  return runAction((ctx) => userService.changeOwnPassword(ctx, input), {
    message: "Mot de passe modifié.",
  });
}

export async function updatePreferencesAction(input: PreferencesInput) {
  return runAction((ctx) => userService.updatePreferences(ctx, input), { revalidate: ["/"] });
}

export async function markNotificationReadAction(id: string) {
  return runAction((ctx) => notificationService.markNotificationRead(ctx, id), { revalidate: ["/"] });
}

export async function markAllNotificationsReadAction() {
  return runAction((ctx) => notificationService.markAllNotificationsRead(ctx), { revalidate: ["/"] });
}
