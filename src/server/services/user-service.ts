import type { RoleCode } from "@/generated/prisma/enums";
import { prisma } from "@/server/db";
import type { ServiceContext } from "@/server/core/context";
import { runInTransaction, type UnitOfWork } from "@/server/core/uow";
import { assertCan } from "@/server/core/guard";
import { BusinessError, NotFoundError } from "@/server/core/errors";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { ALL_ROLES } from "@/lib/roles";
import {
  changeOwnPasswordSchema,
  createUserSchema,
  passwordSchema,
  preferencesSchema,
  rolesSchema,
  updateUserSchema,
  type ChangeOwnPasswordInput,
  type CreateUserInput,
  type PreferencesInput,
  type UpdateUserInput,
} from "@/schemas/user";

/** Trie les rôles dans l'ordre officiel et retire les doublons. */
function normalizeRoles(roles: readonly string[]): RoleCode[] {
  return ALL_ROLES.filter((r) => roles.includes(r));
}

/** Données publiques d'un utilisateur (jamais le hachage du mot de passe). */
function publicUser(u: { id: string; email: string; name: string; isActive: boolean }, roles: RoleCode[]) {
  return { id: u.id, email: u.email, name: u.name, isActive: u.isActive, roles };
}

async function assertEmailFree(uow: UnitOfWork, email: string, exceptId?: string) {
  const existing = await uow.tx.user.findUnique({ where: { email } });
  if (existing && existing.id !== exceptId) {
    throw new BusinessError("Cette adresse email est déjà utilisée.", {
      hint: "Chaque utilisateur doit avoir une adresse unique. Si la personne a déjà un compte, modifiez-le plutôt que d'en créer un nouveau.",
      fieldErrors: { email: "Adresse déjà utilisée par un autre compte." },
    });
  }
}

/** Empêche de retirer le dernier administrateur actif (sinon plus personne ne peut gérer les accès). */
async function assertAnotherActiveAdmin(uow: UnitOfWork, userId: string) {
  const others = await uow.tx.user.count({
    where: { id: { not: userId }, isActive: true, roles: { some: { role: "ADMIN" } } },
  });
  if (others === 0) {
    throw new BusinessError("Impossible : c'est le dernier administrateur actif.", {
      hint: "Donnez d'abord le rôle Administrateur à un autre utilisateur, puis recommencez.",
    });
  }
}

export async function listUsers(ctx: ServiceContext) {
  assertCan(ctx, "settings.users.manage", "consulter la liste des utilisateurs");
  const users = await prisma.user.findMany({ include: { roles: true }, orderBy: { name: "asc" } });
  return users.map((u) => ({
    ...publicUser(u, normalizeRoles(u.roles.map((r) => r.role))),
    createdAt: u.createdAt,
  }));
}

export async function createUser(ctx: ServiceContext, input: CreateUserInput) {
  assertCan(ctx, "settings.users.manage", "créer un utilisateur");
  const data = createUserSchema.parse(input);
  const roles = normalizeRoles(data.roles);
  const passwordHash = await hashPassword(data.password);
  return runInTransaction(ctx, async (uow) => {
    await assertEmailFree(uow, data.email);
    const user = await uow.tx.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash,
        roles: { create: roles.map((role) => ({ role })) },
      },
    });
    const after = publicUser(user, roles);
    await uow.audit({ action: "CREATE", entityType: "User", entityId: user.id, after });
    await uow.emit({
      type: "user.created",
      entityType: "User",
      entityId: user.id,
      payload: { email: user.email, name: user.name, roles },
    });
    return after;
  });
}

export async function updateUser(ctx: ServiceContext, userId: string, input: UpdateUserInput) {
  assertCan(ctx, "settings.users.manage", "modifier un utilisateur");
  const data = updateUserSchema.parse(input);
  return runInTransaction(ctx, async (uow) => {
    const before = await uow.tx.user.findUnique({ where: { id: userId } });
    if (!before) throw new NotFoundError("Cet utilisateur");
    await assertEmailFree(uow, data.email, userId);
    const changed = (["name", "email"] as const).filter((k) => before[k] !== data[k]);
    if (changed.length === 0) return;
    const after = await uow.tx.user.update({ where: { id: userId }, data });
    await uow.audit({
      action: "UPDATE",
      entityType: "User",
      entityId: userId,
      before: { name: before.name, email: before.email },
      after: { name: after.name, email: after.email },
    });
    await uow.emit({
      type: "user.updated",
      entityType: "User",
      entityId: userId,
      payload: { email: after.email, changedFields: changed },
    });
  });
}

export async function setUserRoles(ctx: ServiceContext, userId: string, rolesInput: string[]) {
  assertCan(ctx, "settings.users.manage", "modifier les rôles");
  const roles = normalizeRoles(rolesSchema.parse(rolesInput));
  return runInTransaction(ctx, async (uow) => {
    const user = await uow.tx.user.findUnique({ where: { id: userId }, include: { roles: true } });
    if (!user) throw new NotFoundError("Cet utilisateur");
    const before = normalizeRoles(user.roles.map((r) => r.role));
    if (before.join() === roles.join()) return;
    if (before.includes("ADMIN") && !roles.includes("ADMIN") && user.isActive) {
      await assertAnotherActiveAdmin(uow, userId);
    }
    await uow.tx.userRole.deleteMany({ where: { userId } });
    await uow.tx.userRole.createMany({ data: roles.map((role) => ({ userId, role })) });
    await uow.audit({
      action: "UPDATE",
      entityType: "User",
      entityId: userId,
      before: { roles: before },
      after: { roles },
    });
    await uow.emit({
      type: "user.roles_changed",
      entityType: "User",
      entityId: userId,
      payload: { email: user.email, before, after: roles },
    });
  });
}

export async function setUserActive(ctx: ServiceContext, userId: string, active: boolean) {
  assertCan(ctx, "settings.users.manage", active ? "réactiver un utilisateur" : "désactiver un utilisateur");
  if (!active && userId === ctx.userId) {
    throw new BusinessError("Vous ne pouvez pas désactiver votre propre compte.", {
      hint: "Demandez à un autre administrateur de le faire.",
    });
  }
  return runInTransaction(ctx, async (uow) => {
    const user = await uow.tx.user.findUnique({ where: { id: userId }, include: { roles: true } });
    if (!user) throw new NotFoundError("Cet utilisateur");
    if (user.isActive === active) return;
    if (!active && user.roles.some((r) => r.role === "ADMIN")) await assertAnotherActiveAdmin(uow, userId);
    await uow.tx.user.update({ where: { id: userId }, data: { isActive: active } });
    // Un compte désactivé est déconnecté immédiatement.
    if (!active) await uow.tx.session.deleteMany({ where: { userId } });
    await uow.audit({
      action: "UPDATE",
      entityType: "User",
      entityId: userId,
      before: { isActive: user.isActive },
      after: { isActive: active },
    });
    await uow.emit({
      type: active ? "user.reactivated" : "user.deactivated",
      entityType: "User",
      entityId: userId,
      payload: { email: user.email },
    });
  });
}

/** Réinitialisation par un administrateur. */
export async function resetUserPassword(ctx: ServiceContext, userId: string, newPassword: string) {
  assertCan(ctx, "settings.users.manage", "réinitialiser un mot de passe");
  const password = passwordSchema.parse(newPassword);
  const passwordHash = await hashPassword(password);
  return runInTransaction(ctx, async (uow) => {
    const user = await uow.tx.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError("Cet utilisateur");
    await uow.tx.user.update({ where: { id: userId }, data: { passwordHash } });
    // Les sessions ouvertes avec l'ancien mot de passe sont fermées.
    await uow.tx.session.deleteMany({ where: { userId } });
    await uow.audit({
      action: "UPDATE",
      entityType: "User",
      entityId: userId,
      after: { password: "réinitialisé" },
    });
    await uow.emit({
      type: "user.password_changed",
      entityType: "User",
      entityId: userId,
      payload: { email: user.email, byAdmin: true },
    });
  });
}

/** Changement de son propre mot de passe (vérifie l'ancien). */
export async function changeOwnPassword(ctx: ServiceContext, input: ChangeOwnPasswordInput) {
  const userId = ctx.userId;
  if (!userId) throw new BusinessError("Vous devez être connecté.");
  const data = changeOwnPasswordSchema.parse(input);
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("Votre compte");
  if (!(await verifyPassword(data.currentPassword, user.passwordHash))) {
    throw new BusinessError("Le mot de passe actuel est incorrect.", {
      hint: "Si vous l'avez oublié, demandez à un administrateur de le réinitialiser.",
      fieldErrors: { currentPassword: "Mot de passe incorrect." },
    });
  }
  const passwordHash = await hashPassword(data.newPassword);
  return runInTransaction(ctx, async (uow) => {
    await uow.tx.user.update({ where: { id: userId }, data: { passwordHash } });
    await uow.audit({
      action: "UPDATE",
      entityType: "User",
      entityId: userId,
      after: { password: "modifié" },
    });
    await uow.emit({
      type: "user.password_changed",
      entityType: "User",
      entityId: userId,
      payload: { email: user.email, byAdmin: false },
    });
  });
}

export async function updatePreferences(ctx: ServiceContext, input: PreferencesInput) {
  const userId = ctx.userId;
  if (!userId) throw new BusinessError("Vous devez être connecté.");
  const data = preferencesSchema.parse(input);
  await prisma.user.update({ where: { id: userId }, data });
}
