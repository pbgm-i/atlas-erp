import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const DATABASE_URL = "file:./tests/.tmp/e2e.db";

/**
 * Tests de bout en bout : un serveur Atlas dédié (port 3100) sur une base dédiée,
 * recréée avec les données de démonstration avant chaque exécution (commande du webServer).
 * Navigateur : `npx playwright install chromium` (une fois), ou un Chromium existant
 * via la variable PLAYWRIGHT_CHROMIUM_EXECUTABLE.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    trace: "off",
    ...devices["Desktop Chrome"],
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
      : {},
  },
  webServer: {
    // La base e2e est remise à zéro (données de démo comprises) juste avant le démarrage du serveur.
    command: `node --import tsx tests/e2e/prepare-db.ts && node node_modules/next/dist/bin/next dev -p ${PORT}`,
    url: `http://localhost:${PORT}/connexion`,
    reuseExistingServer: false,
    timeout: 180_000,
    env: { DATABASE_URL, NEXT_DIST_DIR: ".next-e2e" },
  },
});
