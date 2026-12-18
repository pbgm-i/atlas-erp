import { can, type Permission } from "@/lib/permissions";
import type { ServiceContext } from "@/server/core/context";
import { PermissionError } from "@/server/core/errors";

/** Vérifie la permission côté serveur (les boutons masqués dans l'interface ne suffisent pas). */
export function assertCan(ctx: ServiceContext, permission: Permission, what: string): void {
  if (!can(ctx.roles, permission)) throw new PermissionError(what);
}
