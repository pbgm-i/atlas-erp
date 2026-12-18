import type { RoleCode } from "@/generated/prisma/enums";
import { MODULES, SETTINGS_PAGES } from "@/lib/navigation";
import { can } from "@/lib/permissions";

/** Modules construits ET autorisés pour ces rôles. */
export function visibleModules(roles: readonly RoleCode[]) {
  return MODULES.filter((m) => m.available && can(roles, m.permission));
}

export function visibleSettingsPages(roles: readonly RoleCode[]) {
  return SETTINGS_PAGES.filter((p) => can(roles, p.permission));
}
