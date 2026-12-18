import type { RoleCode } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import { runInTransaction } from "@/server/core/uow";
import { BusinessError } from "@/server/core/errors";
import { verifyPassword } from "@/server/auth/password";
import { generateSessionToken, hashSessionToken } from "@/server/auth/tokens";

export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000; // 7 jours

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  roles: RoleCode[];
  theme: string;
  reduceMotion: boolean;
}

/**
 * Vérifie email + mot de passe et ouvre une session.
 * Renvoie le jeton (à placer dans le cookie) et sa date d'expiration.
 */
export async function login(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email: normalized }, include: { roles: true } });
  // Même message que l'email existe ou non : on ne révèle pas quels comptes existent.
  const invalid = new BusinessError("Email ou mot de passe incorrect.", {
    hint: "Vérifiez l'adresse et le mot de passe (attention aux majuscules). Les comptes de démonstration sont listés sous le formulaire.",
  });
  if (!user) throw invalid;
  if (!(await verifyPassword(password, user.passwordHash))) throw invalid;
  if (!user.isActive) {
    throw new BusinessError("Ce compte est désactivé.", {
      hint: "Demandez à un administrateur de le réactiver (Paramètres → Utilisateurs).",
    });
  }

  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  const ctx = { userId: user.id, roles: user.roles.map((r) => r.role) };
  await runInTransaction(ctx, async (uow) => {
    await uow.tx.session.create({ data: { tokenHash: hashSessionToken(token), userId: user.id, expiresAt } });
    // Nettoyage des sessions expirées de cet utilisateur.
    await uow.tx.session.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } });
    await uow.emit({
      type: "user.logged_in",
      entityType: "User",
      entityId: user.id,
      payload: { email: user.email },
    });
  });
  return { token, expiresAt };
}

/** Retrouve l'utilisateur d'un jeton de session, ou null si la session est absente / expirée / désactivée. */
export async function getUserBySessionToken(token: string): Promise<AuthenticatedUser | null> {
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashSessionToken(token) },
    include: { user: { include: { roles: true } } },
  });
  if (!session || session.expiresAt < new Date() || !session.user.isActive) return null;
  const u = session.user;
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    roles: u.roles.map((r) => r.role),
    theme: u.theme,
    reduceMotion: u.reduceMotion,
  };
}

export async function logout(token: string): Promise<void> {
  await prisma.session.deleteMany({ where: { tokenHash: hashSessionToken(token) } });
}
