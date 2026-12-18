import { beforeEach } from "vitest";
import { resetDatabase } from "./helpers";

// Chaque test part d'une base vide.
beforeEach(async () => {
  await resetDatabase();
});
