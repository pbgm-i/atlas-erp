import type { RoleCode } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import { hashPassword } from "@/server/auth/password";
import type { ServiceContext } from "@/server/core/context";

/** Vide toutes les tables (sauf l'historique des migrations). */
export async function resetDatabase() {
  const tables = await prisma.$queryRawUnsafe<{ name: string }[]>(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE '\\_prisma%' ESCAPE '\\' AND name NOT LIKE 'sqlite_%'",
  );
  await prisma.$executeRawUnsafe("PRAGMA foreign_keys = OFF");
  for (const { name } of tables) await prisma.$executeRawUnsafe(`DELETE FROM "${name}"`);
  await prisma.$executeRawUnsafe("PRAGMA foreign_keys = ON");
}

/** Crée directement un utilisateur de test (hors service, pour préparer un scénario). */
export async function makeUser(email: string, roles: RoleCode[], password = "motdepasse") {
  const user = await prisma.user.create({
    data: {
      email,
      name: email.split("@")[0] ?? email,
      passwordHash: await hashPassword(password),
      roles: { create: roles.map((role) => ({ role })) },
    },
  });
  const ctx: ServiceContext = { userId: user.id, roles };
  return { user, ctx };
}
