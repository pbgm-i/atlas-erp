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

/**
 * URL de la base à utiliser. Les intégrations Vercel (Neon, Prisma Postgres…) ne nomment pas
 * toutes leur variable de la même façon : on prend la première URL PostgreSQL directe trouvée.
 */
export function databaseUrl(): string {
  const candidates = [process.env.DATABASE_URL, process.env.POSTGRES_URL, process.env.DATABASE_URL_UNPOOLED];
  const postgres = candidates.find((u): u is string => !!u && isPostgresUrl(u));
  if (postgres) return postgres;
  if (process.env.VERCEL) {
    // En ligne, SQLite ne peut pas fonctionner (disque non persistant) : on s'arrête avec une explication.
    throw new Error(
      "Aucune base PostgreSQL trouvée. Dans Vercel : Storage → ajoutez une base (Prisma Postgres ou Neon) " +
        "et connectez-la au projet, puis redéployez.",
    );
  }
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
