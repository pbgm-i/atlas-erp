// Configuration Prisma 7 : l'URL de la base est lue ici (et non plus dans schema.prisma).
// SQLite en local, PostgreSQL en ligne : voir prisma/database-target.ts.
import path from "node:path";
import { defineConfig } from "prisma/config";
import { databaseUrl, isPostgresUrl, writePostgresSchema } from "./prisma/database-target";

const url = databaseUrl();
const postgres = isPostgresUrl(url);

export default defineConfig({
  schema: postgres ? writePostgresSchema(path.resolve(import.meta.dirname)) : "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Les commandes de structure (db push) passent par la connexion directe si elle existe (Neon).
  datasource: {
    url: postgres && process.env.DATABASE_URL_UNPOOLED ? process.env.DATABASE_URL_UNPOOLED : url,
  },
});
