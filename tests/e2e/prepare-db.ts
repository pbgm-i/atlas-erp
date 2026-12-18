/**
 * Prépare la base JETABLE des tests de bout en bout (tests/.tmp/e2e.db) :
 * suppression du fichier de test, migrations, puis données de démonstration
 * (même script que `npm run setup`). Ne touche jamais à la base de développement.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..", "..");
const dir = path.join(root, "tests", ".tmp");
mkdirSync(dir, { recursive: true });
for (const f of ["e2e.db", "e2e.db-journal"]) rmSync(path.join(dir, f), { force: true });

const res = spawnSync(process.execPath, ["--import", "tsx", path.join(root, "scripts", "setup.ts")], {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: "file:./tests/.tmp/e2e.db" },
});
process.exit(res.status ?? 1);
