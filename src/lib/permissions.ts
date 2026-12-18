import type { RoleCode } from "@/generated/prisma/enums";

/**
 * Matrice des permissions : quel rôle peut faire quoi.
 * Les rôles sont attribués en base (UserRole) ; la correspondance rôle → permissions
 * est ici, lisible et testée. ADMIN possède toutes les permissions.
 */
export const PERMISSIONS = {
  "dashboard.view": ["DIRIGEANT", "COMMERCIAL", "MAGASINIER", "ACHETEUR", "COMPTABLE", "RH", "CHEF_PROJET"],
  "settings.view": ["DIRIGEANT", "COMPTABLE"],
  "settings.company.edit": ["DIRIGEANT"],
  "settings.users.manage": [],
  "settings.sequences.view": ["DIRIGEANT", "COMPTABLE"],
  "audit.view": ["DIRIGEANT", "COMPTABLE"],
} as const satisfies Record<string, readonly RoleCode[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(roles: readonly RoleCode[], permission: Permission): boolean {
  if (roles.includes("ADMIN")) return true;
  const allowed: readonly RoleCode[] = PERMISSIONS[permission];
  return roles.some((r) => allowed.includes(r));
}
