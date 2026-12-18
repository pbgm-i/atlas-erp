import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { listDemoAccounts } from "@/server/queries/demo";
import { getCompany } from "@/server/services/company-service";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/tableau-de-bord");
  const [company, demoAccounts] = await Promise.all([getCompany(), listDemoAccounts()]);
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <section className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary font-bold text-primary-foreground">
              A
            </div>
            <div>
              <p className="font-semibold leading-tight">Atlas ERP</p>
              {company && (
                <p className="text-xs text-muted-foreground">{`${company.name} ${company.legalForm}`}</p>
              )}
            </div>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">Connexion</h1>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">
            Saisissez votre email et votre mot de passe.
          </p>
          <LoginForm demoAccounts={demoAccounts} />
        </div>
      </section>
      <section className="relative hidden overflow-hidden bg-primary lg:flex lg:flex-col lg:justify-end lg:p-12">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.18),transparent_55%)]" />
        <div className="relative max-w-md text-primary-foreground">
          <p className="text-3xl leading-tight font-semibold">
            Un ERP où tout est connecté, et qui vous explique ce qu&apos;il fait.
          </p>
          <ul className="mt-6 space-y-2 text-sm opacity-90">
            <li>• Aperçu des conséquences avant chaque validation</li>
            <li>• Le fil de vie de chaque document, du devis à l&apos;encaissement</li>
            <li>• Le mode d&apos;emploi intégré, sur la vraie interface</li>
          </ul>
        </div>
      </section>
    </main>
  );
}
