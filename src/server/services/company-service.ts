import type { Company } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import type { ServiceContext } from "@/server/core/context";
import { runInTransaction } from "@/server/core/uow";
import { assertCan } from "@/server/core/guard";
import { changedFields } from "@/server/core/diff";
import { BusinessError } from "@/server/core/errors";
import { companySchema, type CompanyInput } from "@/schemas/company";

/** La société (Atlas gère une seule société). */
export async function getCompany(): Promise<Company | null> {
  return prisma.company.findFirst();
}

export async function requireCompany(): Promise<Company> {
  const c = await getCompany();
  if (!c) {
    throw new BusinessError("Aucune société n'est configurée.", {
      hint: "Lancez « npm run setup » pour créer la base et les données de démonstration.",
    });
  }
  return c;
}

/** Création initiale (installation). */
export async function initCompany(ctx: ServiceContext, input: CompanyInput) {
  const data = companySchema.parse(input);
  return runInTransaction(ctx, async (uow) => {
    if (await uow.tx.company.count()) throw new BusinessError("La société existe déjà.");
    const { latePenaltyRatePercent, ...rest } = data;
    const company = await uow.tx.company.create({
      data: { ...rest, latePenaltyRateBp: Math.round(latePenaltyRatePercent * 100) },
    });
    await uow.audit({ action: "CREATE", entityType: "Company", entityId: company.id, after: company });
    return company;
  });
}

/** Modification de la fiche société : audit avant/après + événement. */
export async function updateCompany(ctx: ServiceContext, input: CompanyInput) {
  assertCan(ctx, "settings.company.edit", "modifier la fiche société");
  const data = companySchema.parse(input);
  return runInTransaction(ctx, async (uow) => {
    const before = await uow.tx.company.findFirst();
    if (!before) throw new BusinessError("Aucune société n'est configurée.");
    const { latePenaltyRatePercent, ...rest } = data;
    const next = { ...rest, latePenaltyRateBp: Math.round(latePenaltyRatePercent * 100) };
    const fields = changedFields(before, next);
    if (fields.length === 0) return before;
    const after = await uow.tx.company.update({ where: { id: before.id }, data: next });
    await uow.audit({ action: "UPDATE", entityType: "Company", entityId: after.id, before, after });
    await uow.emit({
      type: "company.updated",
      entityType: "Company",
      entityId: after.id,
      payload: { name: after.name, changedFields: fields },
    });
    return after;
  });
}
