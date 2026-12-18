import { prisma } from "@/server/db";
import { ALL_ROLES } from "@/lib/roles";
import type { RoleCode } from "@/generated/prisma/enums";

/** Le mot de passe des comptes de démonstration (aussi indiqué dans le README). */
export const DEMO_PASSWORD = "demo1234";

/**
 * Comptes de démonstration affichés sous le formulaire de connexion (lus en base).
 * Désactivable en production avec ATLAS_DEMO_LOGIN=0.
 */
export async function listDemoAccounts(): Promise<{ email: string; name: string; role: RoleCode }[]> {
  if (process.env.ATLAS_DEMO_LOGIN === "0") return [];
  const users = await prisma.user.findMany({
    where: { email: { endsWith: "@atlas.demo" }, isActive: true },
    include: { roles: true },
  });
  return users
    .map((u) => ({ email: u.email, name: u.name, role: u.roles[0]?.role ?? "ADMIN" }))
    .sort((a, b) => ALL_ROLES.indexOf(a.role) - ALL_ROLES.indexOf(b.role));
}
