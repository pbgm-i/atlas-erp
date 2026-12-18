import type { RoleCode } from "@/generated/prisma/enums";

/** Qui exécute l'action. `userId` vaut null pour les scripts système (installation, données de démo). */
export interface ServiceContext {
  userId: string | null;
  roles: readonly RoleCode[];
}

export const SYSTEM_CONTEXT: ServiceContext = { userId: null, roles: ["ADMIN"] };
