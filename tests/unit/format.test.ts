import { describe, expect, it } from "vitest";
import { formatDate, formatMoney, formatRate, formatRelative } from "@/lib/format";

// Intl utilise des espaces insécables : on les normalise pour comparer.
const norm = (s: string) => s.replace(/[\u202f\u00a0]/g, " ");

describe("formats français", () => {
  it("affiche les montants en euros à partir des centimes", () => {
    expect(norm(formatMoney(123456))).toBe("1 234,56 €");
    expect(norm(formatMoney(0))).toBe("0,00 €");
    expect(norm(formatMoney(-4000))).toBe("-40,00 €");
  });
  it("affiche les taux en points de base", () => {
    expect(norm(formatRate(2000))).toBe("20 %");
    expect(norm(formatRate(550))).toBe("5,5 %");
  });
  it("affiche les dates au format JJ/MM/AAAA", () => {
    expect(formatDate(new Date(2026, 11, 3))).toBe("03/12/2026");
  });
  it("affiche des durées relatives", () => {
    const now = new Date(2026, 11, 18, 12, 0, 0);
    expect(formatRelative(new Date(2026, 11, 18, 11, 55), now)).toBe("il y a 5 min");
    expect(formatRelative(new Date(2026, 11, 18, 9, 0), now)).toBe("il y a 3 h");
    expect(formatRelative(new Date(2026, 10, 1), now)).toBe("01/11/2026");
  });
});
