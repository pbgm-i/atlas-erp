/**
 * Données de démonstration — Riviera Équipements SAS.
 * IMPORTANT : tout est créé EN APPELANT LES SERVICES MÉTIER (jamais d'insertion directe),
 * pour que l'audit, les événements, les écritures et les liens soient cohérents.
 */
import { prisma } from "@/server/db";
import { seedFoundation } from "./01-socle";

async function main() {
  if (await prisma.company.count()) {
    console.log("  Les données de démonstration sont déjà présentes (rien à faire).");
    console.log("  Pour tout recharger : npm run reset-demo");
    return;
  }
  await seedFoundation();
}

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
