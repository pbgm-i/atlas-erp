import type { Metadata } from "next";
import { Briefcase } from "lucide-react";
import { requirePermission } from "@/server/auth/session";
import { requireCompany } from "@/server/services/company-service";
import { PageHeader } from "@/components/layout/page-header";
import { BackLink } from "@/components/back-link";
import { CompanyForm } from "./company-form";

export const metadata: Metadata = { title: "Société" };

export default async function CompanySettingsPage() {
  await requirePermission("settings.company.edit");
  const c = await requireCompany();
  return (
    <>
      <BackLink href="/parametres" label="Paramètres" />
      <PageHeader
        title="Fiche société"
        description="Ces informations apparaissent sur vos devis et factures (mentions obligatoires)."
        icon={Briefcase}
        color="#475569"
      />
      <CompanyForm
        defaultValues={{
          name: c.name,
          legalForm: c.legalForm,
          siret: c.siret,
          vatNumber: c.vatNumber,
          addressLine1: c.addressLine1,
          addressLine2: c.addressLine2 ?? "",
          postalCode: c.postalCode,
          city: c.city,
          email: c.email ?? "",
          phone: c.phone ?? "",
          defaultPaymentTermDays: c.defaultPaymentTermDays,
          latePenaltyRatePercent: c.latePenaltyRateBp / 100,
        }}
      />
    </>
  );
}
