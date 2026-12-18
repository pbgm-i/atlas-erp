import type { RoleCode } from "@/generated/prisma/enums";

export const ALL_ROLES: readonly RoleCode[] = [
  "ADMIN",
  "DIRIGEANT",
  "COMMERCIAL",
  "MAGASINIER",
  "ACHETEUR",
  "COMPTABLE",
  "RH",
  "CHEF_PROJET",
] as const;

export const ROLE_LABELS: Record<RoleCode, string> = {
  ADMIN: "Administrateur",
  DIRIGEANT: "Dirigeant",
  COMMERCIAL: "Commercial",
  MAGASINIER: "Magasinier",
  ACHETEUR: "Acheteur",
  COMPTABLE: "Comptable",
  RH: "Ressources humaines",
  CHEF_PROJET: "Chef de projet",
};

export const ROLE_DESCRIPTIONS: Record<RoleCode, string> = {
  ADMIN: "Accès complet, gère les utilisateurs et les paramètres.",
  DIRIGEANT: "Vue d'ensemble de l'entreprise, consultation de tous les modules.",
  COMMERCIAL: "Pistes, opportunités, devis et commandes clients.",
  MAGASINIER: "Livraisons, réceptions, inventaires et emplacements.",
  ACHETEUR: "Réapprovisionnement, commandes et factures fournisseurs.",
  COMPTABLE: "Factures, paiements, écritures, TVA et états financiers.",
  RH: "Employés, congés et bulletins de paie.",
  CHEF_PROJET: "Projets, tâches et feuilles de temps.",
};

export function isRoleCode(value: string): value is RoleCode {
  return (ALL_ROLES as readonly string[]).includes(value);
}
