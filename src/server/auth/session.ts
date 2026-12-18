import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { can, type Permission } from "@/lib/permissions";
import type { ServiceContext } from "@/server/core/context";
import { getUserBySessionToken, type AuthenticatedUser } from "@/server/services/auth-service";

export const SESSION_COOKIE = "atlas_session";

/** Utilisateur connecté (mis en cache pour la durée d'une requête). */
export const getCurrentUser = cache(async (): Promise<AuthenticatedUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return getUserBySessionToken(token);
});

/** Pour les pages : renvoie l'utilisateur ou redirige vers la connexion. */
export async function requireUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/connexion");
  return user;
}

/** Pour les pages : exige une permission, sinon redirige vers le tableau de bord avec un message. */
export async function requirePermission(permission: Permission): Promise<AuthenticatedUser> {
  const user = await requireUser();
  if (!can(user.roles, permission)) redirect("/acces-refuse");
  return user;
}

export function toContext(user: AuthenticatedUser): ServiceContext {
  return { userId: user.id, roles: user.roles };
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.ATLAS_INSECURE_COOKIE !== "1",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}
