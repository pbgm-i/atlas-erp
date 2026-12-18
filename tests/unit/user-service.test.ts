import { describe, expect, it } from "vitest";
import { prisma } from "@/server/db";
import { BusinessError, PermissionError } from "@/server/core/errors";
import * as userService from "@/server/services/user-service";
import * as authService from "@/server/services/auth-service";
import { makeUser } from "./helpers";

describe("service utilisateurs", () => {
  it("crée un utilisateur avec ses rôles, l'audit et l'événement", async () => {
    const { ctx } = await makeUser("admin@test.fr", ["ADMIN"]);
    const created = await userService.createUser(ctx, {
      name: "Jeanne Martin",
      email: "  Jeanne.Martin@Test.fr ",
      password: "motdepasse1",
      roles: ["COMPTABLE", "COMMERCIAL"],
    });
    expect(created.email).toBe("jeanne.martin@test.fr"); // normalisé
    expect(created.roles).toEqual(["COMMERCIAL", "COMPTABLE"]); // ordre officiel
    expect(await prisma.auditLog.count({ where: { entityId: created.id, action: "CREATE" } })).toBe(1);
    const ev = await prisma.domainEvent.findFirst({ where: { type: "user.created", entityId: created.id } });
    expect(ev?.actorId).toBe(ctx.userId);
    // Le hachage du mot de passe n'est jamais dans l'audit.
    const audit = await prisma.auditLog.findFirst({ where: { entityId: created.id } });
    expect(JSON.stringify(audit?.after)).not.toContain("passwordHash");
  });

  it("refuse un email déjà utilisé, avec une explication", async () => {
    const { ctx } = await makeUser("admin@test.fr", ["ADMIN"]);
    const input = { name: "Doublon", email: "admin@test.fr", password: "motdepasse1", roles: ["RH"] };
    const err = await userService.createUser(ctx, input).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(BusinessError);
    expect((err as BusinessError).hint).toBeTruthy();
    expect((err as BusinessError).fieldErrors?.email).toBeTruthy();
  });

  it("interdit la gestion des utilisateurs sans le rôle Administrateur", async () => {
    const { ctx } = await makeUser("compta@test.fr", ["COMPTABLE"]);
    await expect(
      userService.createUser(ctx, {
        name: "X Y",
        email: "x@test.fr",
        password: "motdepasse1",
        roles: ["RH"],
      }),
    ).rejects.toBeInstanceOf(PermissionError);
  });

  it("notifie la personne quand ses rôles changent", async () => {
    const { ctx } = await makeUser("admin@test.fr", ["ADMIN"]);
    const { user } = await makeUser("vendeur@test.fr", ["COMMERCIAL"]);
    await userService.setUserRoles(ctx, user.id, ["COMMERCIAL", "CHEF_PROJET"]);
    const roles = await prisma.userRole.findMany({ where: { userId: user.id } });
    expect(roles.map((r) => r.role).sort()).toEqual(["CHEF_PROJET", "COMMERCIAL"]);
    expect(await prisma.notification.count({ where: { userId: user.id } })).toBe(1);
  });

  it("empêche de retirer le dernier administrateur actif", async () => {
    const { ctx, user } = await makeUser("admin@test.fr", ["ADMIN"]);
    await expect(userService.setUserRoles(ctx, user.id, ["DIRIGEANT"])).rejects.toThrow(
      /dernier administrateur/,
    );
    // Avec un second administrateur, c'est possible.
    await makeUser("admin2@test.fr", ["ADMIN"]);
    await userService.setUserRoles(ctx, user.id, ["DIRIGEANT"]);
  });

  it("désactiver un compte ferme ses sessions et bloque la connexion", async () => {
    const { ctx } = await makeUser("admin@test.fr", ["ADMIN"]);
    const { user } = await makeUser("rh@test.fr", ["RH"], "secret123");
    const { token } = await authService.login("rh@test.fr", "secret123");
    expect(await authService.getUserBySessionToken(token)).not.toBeNull();
    await userService.setUserActive(ctx, user.id, false);
    expect(await authService.getUserBySessionToken(token)).toBeNull();
    await expect(authService.login("rh@test.fr", "secret123")).rejects.toThrow(/désactivé/);
  });

  it("on ne peut pas se désactiver soi-même", async () => {
    const { ctx, user } = await makeUser("admin@test.fr", ["ADMIN"]);
    await expect(userService.setUserActive(ctx, user.id, false)).rejects.toThrow(/propre compte/);
  });

  it("changer son mot de passe exige l'ancien", async () => {
    const { ctx } = await makeUser("moi@test.fr", ["RH"], "ancienmdp1");
    await expect(
      userService.changeOwnPassword(ctx, {
        currentPassword: "faux",
        newPassword: "nouveau123",
        confirmPassword: "nouveau123",
      }),
    ).rejects.toThrow(/incorrect/);
    await userService.changeOwnPassword(ctx, {
      currentPassword: "ancienmdp1",
      newPassword: "nouveau123",
      confirmPassword: "nouveau123",
    });
    await expect(authService.login("moi@test.fr", "nouveau123")).resolves.toHaveProperty("token");
  });
});

describe("authentification", () => {
  it("même message d'erreur pour un email inconnu ou un mauvais mot de passe", async () => {
    await makeUser("a@test.fr", ["RH"], "bonmdp123");
    const e1 = await authService.login("inconnu@test.fr", "x").catch((e: Error) => e.message);
    const e2 = await authService.login("a@test.fr", "mauvais").catch((e: Error) => e.message);
    expect(e1).toBe(e2);
  });

  it("ne stocke que le hachage du jeton de session", async () => {
    await makeUser("a@test.fr", ["RH"], "bonmdp123");
    const { token } = await authService.login("a@test.fr", "bonmdp123");
    const session = await prisma.session.findFirst();
    expect(session?.tokenHash).not.toBe(token);
    expect(session?.tokenHash).toHaveLength(64);
  });
});
