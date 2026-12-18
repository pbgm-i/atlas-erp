"use server";

import type { CreateUserInput, UpdateUserInput } from "@/schemas/user";
import * as userService from "@/server/services/user-service";
import { runAction } from "@/server/actions/run-action";

const USERS_PATH = "/parametres/utilisateurs";

export async function createUserAction(input: CreateUserInput) {
  return runAction((ctx) => userService.createUser(ctx, input), {
    revalidate: [USERS_PATH],
    message: "Utilisateur créé.",
  });
}

export async function updateUserAction(userId: string, input: UpdateUserInput) {
  return runAction((ctx) => userService.updateUser(ctx, userId, input), {
    revalidate: [USERS_PATH],
    message: "Utilisateur modifié.",
  });
}

export async function setUserRolesAction(userId: string, roles: string[]) {
  return runAction((ctx) => userService.setUserRoles(ctx, userId, roles), {
    revalidate: [USERS_PATH],
    message: "Rôles mis à jour.",
  });
}

export async function setUserActiveAction(userId: string, active: boolean) {
  return runAction((ctx) => userService.setUserActive(ctx, userId, active), {
    revalidate: [USERS_PATH],
    message: active ? "Compte réactivé." : "Compte désactivé : la personne a été déconnectée.",
  });
}

export async function resetUserPasswordAction(userId: string, newPassword: string) {
  return runAction((ctx) => userService.resetUserPassword(ctx, userId, newPassword), {
    revalidate: [USERS_PATH],
    message: "Mot de passe réinitialisé. La personne a été prévenue.",
  });
}
