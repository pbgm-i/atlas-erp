import { describe, expect, it } from "vitest";
import { ZodError } from "zod";
import { prisma } from "@/server/db";
import { SYSTEM_CONTEXT } from "@/server/core/context";
import * as companyService from "@/server/services/company-service";
import type { CompanyInput } from "@/schemas/company";
import { makeUser } from "./helpers";

const base: CompanyInput = {
  name: "Test SAS",
  legalForm: "SAS",
  siret: "845 123 654 00027",
  vatNumber: "fr42845123654",
  addressLine1: "1 rue du Port",
  addressLine2: "",
  postalCode: "06000",
  city: "Nice",
  email: "",
  phone: "",
  defaultPaymentTermDays: 30,
  latePenaltyRatePercent: 12.15,
};

describe("service société", () => {
  it("normalise et stocke la fiche (SIRET sans espaces, taux en points de base)", async () => {
    const c = await companyService.initCompany(SYSTEM_CONTEXT, base);
    expect(c.siret).toBe("84512365400027");
    expect(c.vatNumber).toBe("FR42845123654");
    expect(c.latePenaltyRateBp).toBe(1215);
    expect(c.email).toBeNull();
  });

  it("trace la modification et publie un événement listant les champs modifiés", async () => {
    await companyService.initCompany(SYSTEM_CONTEXT, base);
    const { ctx } = await makeUser("dir@test.fr", ["DIRIGEANT"]);
    await companyService.updateCompany(ctx, { ...base, city: "Antibes", postalCode: "06600" });
    const ev = await prisma.domainEvent.findFirst({ where: { type: "company.updated" } });
    expect((ev?.payload as { changedFields: string[] }).changedFields.sort()).toEqual(["city", "postalCode"]);
    expect(await prisma.auditLog.count({ where: { entityType: "Company", action: "UPDATE" } })).toBe(1);
  });

  it("n'enregistre rien si rien n'a changé", async () => {
    await companyService.initCompany(SYSTEM_CONTEXT, base);
    const { ctx } = await makeUser("dir@test.fr", ["DIRIGEANT"]);
    await companyService.updateCompany(ctx, base);
    expect(await prisma.domainEvent.count({ where: { type: "company.updated" } })).toBe(0);
  });

  it("refuse un SIRET invalide et un délai de paiement illégal", async () => {
    await expect(
      companyService.initCompany(SYSTEM_CONTEXT, { ...base, siret: "123" }),
    ).rejects.toBeInstanceOf(ZodError);
    await expect(
      companyService.initCompany(SYSTEM_CONTEXT, { ...base, defaultPaymentTermDays: 90 }),
    ).rejects.toThrow(/60 jours/);
  });

  it("un commercial ne peut pas modifier la fiche société", async () => {
    await companyService.initCompany(SYSTEM_CONTEXT, base);
    const { ctx } = await makeUser("com@test.fr", ["COMMERCIAL"]);
    await expect(companyService.updateCompany(ctx, { ...base, city: "Cannes" })).rejects.toThrow(/droit/);
  });
});
