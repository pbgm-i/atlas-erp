import { createHash, randomBytes } from "node:crypto";

/** Jeton de session aléatoire (envoyé au navigateur dans un cookie httpOnly). */
export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Seul le hachage du jeton est stocké en base : une fuite de la base ne donne pas accès aux sessions. */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
