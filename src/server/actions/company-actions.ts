"use server";

import type { CompanyInput } from "@/schemas/company";
import * as companyService from "@/server/services/company-service";
import { runAction } from "@/server/actions/run-action";

export async function updateCompanyAction(input: CompanyInput) {
  return runAction(
    async (ctx) => {
      await companyService.updateCompany(ctx, input);
    },
    { revalidate: ["/"], message: "Fiche société enregistrée." },
  );
}
