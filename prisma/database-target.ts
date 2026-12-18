/**
 * Choix automatique de la base de données selon DATABASE_URL :
 *  - en local (par défaut) : SQLite, un simple fichier, aucune installation ;
 *  - en ligne (Vercel + Neon) : PostgreSQL, dès que DATABASE_URL commence par postgres://.
 *
 * Le schéma de référence est prisma/schema.prisma (SQLite). La variante PostgreSQL
 * (prisma/postgres/schema.prisma) en est GÉNÉRÉE automatiquement : une seule source de vérité.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

export const DEFAULT_SQLITE_URL = "file:./prisma/dev.db";

export function databaseUrl(): string {
  return process.env.DATABASE_URL ?? DEFAULT_SQLITE_URL;
}

export function isPostgresUrl(url: string): boolean {
  return /^postgres(ql)?:\/\//i.test(url);
}

/** Écrit prisma/postgres/schema.prisma à partir du schéma SQLite et renvoie son chemin relatif. */
export function writePostgresSchema(root: string): string {
  const source = readFileSync(path.join(root, "prisma", "schema.prisma"), "utf8");
  const pg = source
    .replace(/provider\s*=\s*"sqlite"/, 'provider = "postgresql"')
    .replace('output   = "../src/generated/prisma"', 'output   = "../../src/generated/prisma"');
  if (!pg.includes('provider = "postgresql"') || !pg.includes("../../src/generated/prisma")) {
    throw new Error("Impossible de dériver le schéma PostgreSQL : vérifiez le bloc generator/datasource.");
  }
  const dir = path.join(root, "prisma", "postgres");
  mkdirSync(dir, { recursive: true });
  const header = "// FICHIER GÉNÉRÉ depuis prisma/schema.prisma — ne pas modifier à la main.\n";
  writeFileSync(path.join(dir, "schema.prisma"), header + pg);
  return "prisma/postgres/schema.prisma";
}
