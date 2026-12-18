import type { RoleCode } from "@/generated/prisma/enums";

/**
 * Catalogue TYPÉ de tous les événements métier d'Atlas.
 * Chaque clé est un type d'événement, chaque valeur la forme de sa charge utile.
 * Les événements sont enregistrés en base (table DomainEvent) et alimentent :
 * le fil d'activité, les notifications, le Fil de vie des documents et
 * la validation des tutoriels d'Atlas Academy.
 *
 * Les phases suivantes complètent ce catalogue au fur et à mesure des modules.
 */
export interface DomainEventPayloads {
  // --- Socle ---
  "company.updated": { name: string; changedFields: string[] };
  "user.created": { email: string; name: string; roles: RoleCode[] };
  "user.updated": { email: string; changedFields: string[] };
  "user.roles_changed": { email: string; before: RoleCode[]; after: RoleCode[] };
  "user.deactivated": { email: string };
  "user.reactivated": { email: string };
  "user.password_changed": { email: string; byAdmin: boolean };
  "user.logged_in": { email: string };
}

export type DomainEventType = keyof DomainEventPayloads;

/** Un événement prêt à être publié. */
export interface DomainEventInput<T extends DomainEventType = DomainEventType> {
  type: T;
  entityType: string;
  entityId: string;
  payload: DomainEventPayloads[T];
}

/** Libellés français affichés dans le fil d'activité. */
export const EVENT_LABELS: Record<DomainEventType, string> = {
  "company.updated": "Fiche société modifiée",
  "user.created": "Utilisateur créé",
  "user.updated": "Utilisateur modifié",
  "user.roles_changed": "Rôles modifiés",
  "user.deactivated": "Utilisateur désactivé",
  "user.reactivated": "Utilisateur réactivé",
  "user.password_changed": "Mot de passe changé",
  "user.logged_in": "Connexion",
};

export function isDomainEventType(value: string): value is DomainEventType {
  return Object.prototype.hasOwnProperty.call(EVENT_LABELS, value);
}
