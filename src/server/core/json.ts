import type { Prisma } from "@/generated/prisma/client";

/** Convertit une valeur quelconque en JSON stockable (dates → chaînes ISO, undefined retirés). */
export function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value ?? null)) as Prisma.InputJsonValue;
}
