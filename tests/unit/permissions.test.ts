import { describe, expect, it } from "vitest";
import { can } from "@/lib/permissions";
import { visibleModules } from "@/lib/module-access";

describe("permissions par rôle", () => {
  it("l'administrateur peut tout faire", () => {
    expect(can(["ADMIN"], "settings.users.manage")).toBe(true);
    expect(can(["ADMIN"], "audit.view")).toBe(true);
  });
  it("seul l'administrateur gère les utilisateurs", () => {
    for (const role of ["DIRIGEANT", "COMMERCIAL", "COMPTABLE", "RH"] as const) {
      expect(can([role], "settings.users.manage")).toBe(false);
    }
  });
  it("le comptable consulte le journal d'audit, pas le commercial", () => {
    expect(can(["COMPTABLE"], "audit.view")).toBe(true);
    expect(can(["COMMERCIAL"], "audit.view")).toBe(false);
  });
  it("les rôles se cumulent", () => {
    expect(can(["COMMERCIAL", "COMPTABLE"], "audit.view")).toBe(true);
  });
  it("la navigation ne montre que les modules construits et autorisés", () => {
    const keys = visibleModules(["COMMERCIAL"]).map((m) => m.key);
    expect(keys).toContain("dashboard");
    expect(keys).not.toContain("settings");
    expect(visibleModules(["ADMIN"]).every((m) => m.available)).toBe(true);
  });
});
