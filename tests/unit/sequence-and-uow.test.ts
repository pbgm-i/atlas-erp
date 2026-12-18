import { describe, expect, it } from "vitest";
import { prisma } from "@/server/db";
import { runInTransaction } from "@/server/core/uow";
import { SYSTEM_CONTEXT } from "@/server/core/context";
import { formatReference } from "@/server/core/sequence";
import { makeUser } from "./helpers";

describe("séquences de numérotation", () => {
  it("donne des références continues, par type et par année", async () => {
    const d2026 = new Date(2026, 5, 1);
    const refs = await runInTransaction(SYSTEM_CONTEXT, async (uow) => [
      await uow.nextRef("FAC", d2026),
      await uow.nextRef("FAC", d2026),
      await uow.nextRef("DEV", d2026),
      await uow.nextRef("FAC", new Date(2027, 0, 2)),
    ]);
    expect(refs).toEqual(["FAC-2026-0001", "FAC-2026-0002", "DEV-2026-0001", "FAC-2027-0001"]);
  });

  it("ne consomme pas de numéro si la transaction échoue (pas de trou)", async () => {
    const date = new Date(2026, 0, 10);
    await expect(
      runInTransaction(SYSTEM_CONTEXT, async (uow) => {
        await uow.nextRef("FAC", date);
        throw new Error("échec simulé");
      }),
    ).rejects.toThrow("échec simulé");
    const ref = await runInTransaction(SYSTEM_CONTEXT, (uow) => uow.nextRef("FAC", date));
    expect(ref).toBe("FAC-2026-0001");
  });

  it("formate sur 4 chiffres", () => {
    expect(formatReference("BL", 2026, 42)).toBe("BL-2026-0042");
  });
});

describe("unité de travail (transaction unique)", () => {
  it("enregistre audit, lien et événement, et déclenche les abonnés", async () => {
    const { user } = await makeUser("cible@test.fr", ["COMMERCIAL"]);
    await runInTransaction(SYSTEM_CONTEXT, async (uow) => {
      await uow.audit({
        action: "UPDATE",
        entityType: "User",
        entityId: user.id,
        before: { a: 1 },
        after: { a: 2 },
      });
      await uow.link({ type: "Quote", id: "q1" }, { type: "SalesOrder", id: "o1" }, "a généré");
      await uow.link({ type: "Quote", id: "q1" }, { type: "SalesOrder", id: "o1" }, "a généré"); // idempotent
      await uow.emit({
        type: "user.roles_changed",
        entityType: "User",
        entityId: user.id,
        payload: { email: user.email, before: ["COMMERCIAL"], after: ["COMMERCIAL", "COMPTABLE"] },
      });
    });
    expect(await prisma.auditLog.count()).toBe(1);
    expect(await prisma.documentLink.count()).toBe(1);
    expect(await prisma.domainEvent.count({ where: { type: "user.roles_changed" } })).toBe(1);
    // L'abonné « rôles modifiés » a notifié la personne concernée, dans la même transaction.
    const notifs = await prisma.notification.findMany({ where: { userId: user.id } });
    expect(notifs).toHaveLength(1);
    expect(notifs[0]?.title).toBe("Vos rôles ont été modifiés");
  });

  it("annule TOUT si une étape échoue : ni audit, ni événement, ni notification", async () => {
    const { user } = await makeUser("cible2@test.fr", ["RH"]);
    await expect(
      runInTransaction(SYSTEM_CONTEXT, async (uow) => {
        await uow.audit({ action: "UPDATE", entityType: "User", entityId: user.id });
        await uow.emit({
          type: "user.roles_changed",
          entityType: "User",
          entityId: user.id,
          payload: { email: user.email, before: ["RH"], after: ["ADMIN"] },
        });
        throw new Error("règle métier violée");
      }),
    ).rejects.toThrow();
    expect(await prisma.auditLog.count()).toBe(0);
    expect(await prisma.domainEvent.count()).toBe(0);
    expect(await prisma.notification.count()).toBe(0);
  });
});
