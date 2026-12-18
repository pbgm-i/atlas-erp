/**
 * npm run setup       → crée la base (si besoin), applique les migrations, charge les données de démo.
 * npm run reset-demo  → efface la base et recharge les données de démo depuis zéro.
 *
 * Écrit en Node pur (pas de commande shell) pour fonctionner à l'identique sous Windows et macOS.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { assertDeployableDatabase, databaseUrl, isPostgresUrl } from "../prisma/database-target";

const root = path.resolve(import.meta.dirname, "..");
const reset = process.argv.includes("--reset");
const prismaCli = path.join(root, "node_modules", "prisma", "build", "index.js");

function run(label: string, args: string[]) {
  console.log(`\n▶ ${label}`);
  const res = spawnSync(process.execPath, args, { cwd: root, stdio: "inherit", env: process.env });
  if (res.status !== 0) {
    console.error(`\n✖ Échec : ${label}. Lisez le message ci-dessus.`);
    process.exit(res.status ?? 1);
  }
}

try {
  assertDeployableDatabase();
} catch (err) {
  console.error(`\n✖ ${(err as Error).message}`);
  process.exit(1);
}

if (isPostgresUrl(databaseUrl())) {
  // En ligne (PostgreSQL / Neon) : la structure est synchronisée depuis le schéma.
  // Les données existantes sont conservées d'un déploiement à l'autre.
  run(reset ? "Remise à zéro de la base PostgreSQL" : "Synchronisation de la structure PostgreSQL", [
    prismaCli,
    "db",
    "push",
    ...(reset ? ["--force-reset"] : []),
  ]);
} else if (reset) {
  run("Remise à zéro de la base", [prismaCli, "migrate", "reset", "--force"]);
} else {
  run("Application des migrations", [prismaCli, "migrate", "deploy"]);
}
run("Génération du client Prisma", [prismaCli, "generate"]);
// La condition « react-server » permet d'importer les services (protégés par `server-only`) hors de Next.js.
run("Chargement des données de démonstration", [
  "--conditions=react-server",
  "--import",
  "tsx",
  path.join(root, "prisma", "seed", "index.ts"),
]);
console.log("\n✔ Atlas est prêt. Lancez « npm run dev » puis ouvrez http://localhost:3000");
