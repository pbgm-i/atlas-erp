import bcrypt from "bcryptjs";

/** Coût bcrypt : 10 tours, bon compromis sécurité / rapidité pour un poste de démonstration. */
const BCRYPT_ROUNDS = 10;

export const PASSWORD_MIN_LENGTH = 8;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
