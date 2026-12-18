import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";

/** Crée une base de test neuve à partir des migrations (identique à la production). */
export default function setup() {
  const root = path.resolve(import.meta.dirname, "..", "..");
  const dir = path.join(root, "tests", ".tmp");
  mkdirSync(dir, { recursive: true });
  for (const f of ["test.db", "test.db-journal"]) rmSync(path.join(dir, f), { force: true });
  const res = spawnSync(
    process.execPath,
    [path.join(root, "node_modules", "prisma", "build", "index.js"), "migrate", "deploy"],
    { cwd: root, env: { ...process.env, DATABASE_URL: "file:./tests/.tmp/test.db" }, encoding: "utf8" },
  );
  if (res.status !== 0)
    throw new Error(`Migration de la base de test impossible :\n${res.stdout}\n${res.stderr}`);
}
