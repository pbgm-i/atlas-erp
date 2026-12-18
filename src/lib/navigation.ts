import {
  BookOpen,
  Briefcase,
  Calculator,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Target,
  Truck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/lib/permissions";

/**
 * Les modules d'Atlas. Chaque module a une couleur d'identité, réutilisée
 * dans la barre latérale, les en-têtes et la carte 3D d'Atlas Academy.
 *
 * `available` : un module n'apparaît dans la navigation (barre latérale, Ctrl+K)
 * que lorsqu'il est réellement construit — jamais de page « en construction ».
 */
export interface ModuleDefinition {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  color: string; // couleur d'identité (hex)
  description: string;
  permission: Permission;
  available: boolean;
}

export const MODULES: readonly ModuleDefinition[] = [
  {
    key: "dashboard",
    label: "Tableau de bord",
    href: "/tableau-de-bord",
    icon: LayoutDashboard,
    color: "#4f46e5",
    description: "Vos indicateurs et l'activité récente de l'entreprise.",
    permission: "dashboard.view",
    available: true,
  },
  {
    key: "crm",
    label: "CRM",
    href: "/crm",
    icon: Target,
    color: "#db2777",
    description: "Pistes, opportunités et activités commerciales.",
    permission: "dashboard.view",
    available: false,
  },
  {
    key: "sales",
    label: "Ventes",
    href: "/ventes",
    icon: ShoppingCart,
    color: "#2563eb",
    description: "Devis et commandes clients.",
    permission: "dashboard.view",
    available: false,
  },
  {
    key: "stock",
    label: "Stock",
    href: "/stock",
    icon: Package,
    color: "#d97706",
    description: "Emplacements, mouvements, livraisons et réceptions.",
    permission: "dashboard.view",
    available: false,
  },
  {
    key: "purchase",
    label: "Achats",
    href: "/achats",
    icon: Truck,
    color: "#0891b2",
    description: "Réapprovisionnement et commandes fournisseurs.",
    permission: "dashboard.view",
    available: false,
  },
  {
    key: "invoicing",
    label: "Facturation",
    href: "/facturation",
    icon: FileText,
    color: "#059669",
    description: "Factures, avoirs et encaissements.",
    permission: "dashboard.view",
    available: false,
  },
  {
    key: "accounting",
    label: "Comptabilité",
    href: "/comptabilite",
    icon: Calculator,
    color: "#7c3aed",
    description: "Écritures, grand livre, balance, TVA, bilan.",
    permission: "dashboard.view",
    available: false,
  },
  {
    key: "hr",
    label: "RH",
    href: "/rh",
    icon: Users,
    color: "#e11d48",
    description: "Employés, congés et paie.",
    permission: "dashboard.view",
    available: false,
  },
  {
    key: "projects",
    label: "Projets",
    href: "/projets",
    icon: FolderKanban,
    color: "#65a30d",
    description: "Projets, tâches et feuilles de temps.",
    permission: "dashboard.view",
    available: false,
  },
  {
    key: "academy",
    label: "Academy",
    href: "/academy",
    icon: BookOpen,
    color: "#0f766e",
    description: "Le mode d'emploi interactif d'Atlas.",
    permission: "dashboard.view",
    available: false,
  },
  {
    key: "settings",
    label: "Paramètres",
    href: "/parametres",
    icon: Settings,
    color: "#475569",
    description: "Société, utilisateurs, séquences et journal d'audit.",
    permission: "settings.view",
    available: true,
  },
];

/** Sous-pages des paramètres. */
export const SETTINGS_PAGES: readonly {
  href: string;
  label: string;
  description: string;
  permission: Permission;
  icon: LucideIcon;
}[] = [
  {
    href: "/parametres/societe",
    label: "Société",
    description: "Raison sociale, SIRET, adresse, conditions de paiement.",
    permission: "settings.company.edit",
    icon: Briefcase,
  },
  {
    href: "/parametres/utilisateurs",
    label: "Utilisateurs et rôles",
    description: "Créer des comptes, attribuer des rôles, désactiver un accès.",
    permission: "settings.users.manage",
    icon: Users,
  },
  {
    href: "/parametres/sequences",
    label: "Numérotation des documents",
    description: "Prochain numéro de chaque type de document (DEV, CMD, FAC…).",
    permission: "settings.sequences.view",
    icon: FileText,
  },
  {
    href: "/parametres/audit",
    label: "Journal d'audit",
    description: "Qui a créé, modifié ou supprimé quoi, et quand.",
    permission: "audit.view",
    icon: BookOpen,
  },
];
