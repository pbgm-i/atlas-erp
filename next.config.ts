import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dossier de build séparé pour les tests de bout en bout (permet de lancer `npm run dev` en parallèle).
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  // Le pilote SQLite natif ne doit pas être empaqueté par le bundler.
  serverExternalPackages: ["better-sqlite3", "@prisma/adapter-better-sqlite3"],
  typedRoutes: false,
  // Pas de fichier AGENTS.md généré automatiquement : les règles du projet sont dans CLAUDE.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
