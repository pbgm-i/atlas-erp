import "server-only";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { databaseUrl, isPostgresUrl } from "../../prisma/database-target";

/**
 * Client Prisma unique de l'application.
 * La base est choisie selon DATABASE_URL : SQLite en local (fichier prisma/dev.db),
 * PostgreSQL en ligne (Vercel + Neon). Le code métier est identique dans les deux cas.
 */
const url = databaseUrl();

function createClient(): PrismaClient {
  const adapter = isPostgresUrl(url)
    ? new PrismaPg({ connectionString: url })
    : new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/** Client utilisable à l'intérieur d'une transaction. */
export type Tx = Omit<PrismaClient, "$connect" | "$disconnect" | "$on" | "$transaction" | "$extends">;
