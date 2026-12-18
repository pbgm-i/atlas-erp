import type { RoleCode } from "@/generated/prisma/enums";
import { SYSTEM_CONTEXT } from "@/server/core/context";
import { initCompany } from "@/server/services/company-service";
import { createUser } from "@/server/services/user-service";

export const DEMO_PASSWORD = "demo1234";

/** Un compte par rôle (identifiants affichés dans le README et sur la page de connexion). */
export const DEMO_USERS: { name: string; email: string; roles: RoleCode[] }[] = [
  { name: "Camille Arnaud", email: "admin@atlas.demo", roles: ["ADMIN"] },
  { name: "Hélène Marchetti", email: "dirigeant@atlas.demo", roles: ["DIRIGEANT"] },
  { name: "Julien Ferrero", email: "commercial@atlas.demo", roles: ["COMMERCIAL"] },
  { name: "Karim Belkacem", email: "magasinier@atlas.demo", roles: ["MAGASINIER"] },
  { name: "Sophie Giraud", email: "acheteur@atlas.demo", roles: ["ACHETEUR"] },
  { name: "Thomas Rinaldi", email: "comptable@atlas.demo", roles: ["COMPTABLE"] },
  { name: "Laura Costa", email: "rh@atlas.demo", roles: ["RH"] },
  { name: "Nicolas Bianchi", email: "projets@atlas.demo", roles: ["CHEF_PROJET"] },
];

export async function seedFoundation() {
  console.log("  • Société Riviera Équipements SAS");
  await initCompany(SYSTEM_CONTEXT, {
    name: "Riviera Équipements",
    legalForm: "SAS",
    siret: "84512365400027",
    vatNumber: "FR42845123654",
    addressLine1: "12 quai des Docks",
    addressLine2: "Port Lympia",
    postalCode: "06300",
    city: "Nice",
    email: "contact@riviera-equipements.example",
    phone: "04 93 00 00 00",
    defaultPaymentTermDays: 30,
    latePenaltyRatePercent: 12.15,
  });

  console.log(`  • ${DEMO_USERS.length} utilisateurs (mot de passe : ${DEMO_PASSWORD})`);
  for (const u of DEMO_USERS) {
    await createUser(SYSTEM_CONTEXT, { ...u, password: DEMO_PASSWORD });
  }
}
