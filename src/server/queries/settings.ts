import { prisma } from "@/server/db";
import { SEQUENCE_CODES, formatReference, type SequenceCode } from "@/server/core/sequence";

export async function listSequences() {
  const rows = await prisma.sequence.findMany({ orderBy: [{ year: "desc" }, { code: "asc" }] });
  return rows.map((s) => ({
    id: s.id,
    code: s.code,
    label: SEQUENCE_CODES[s.code as SequenceCode] ?? s.code,
    year: s.year,
    issued: s.nextNumber - 1,
    nextReference: formatReference(s.code as SequenceCode, s.year, s.nextNumber),
  }));
}

export const AUDIT_PAGE_SIZE = 50;

export async function listAuditLog(params: { entityType?: string; page?: number }) {
  const page = Math.max(1, params.page ?? 1);
  const where = params.entityType ? { entityType: params.entityType } : {};
  const [rows, total, entityTypes] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      orderBy: { at: "desc" },
      skip: (page - 1) * AUDIT_PAGE_SIZE,
      take: AUDIT_PAGE_SIZE,
    }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      distinct: ["entityType"],
      select: { entityType: true },
      orderBy: { entityType: "asc" },
    }),
  ]);
  const actorIds = [...new Set(rows.map((r) => r.actorId).filter((x): x is string => !!x))];
  const actors = await prisma.user.findMany({
    where: { id: { in: actorIds } },
    select: { id: true, name: true },
  });
  const names = new Map(actors.map((a) => [a.id, a.name]));
  return {
    page,
    total,
    pageCount: Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE)),
    entityTypes: entityTypes.map((e) => e.entityType),
    rows: rows.map((r) => ({
      id: r.id,
      at: r.at,
      action: r.action,
      entityType: r.entityType,
      entityId: r.entityId,
      actorName: r.actorId ? (names.get(r.actorId) ?? "Utilisateur supprimé") : "Système",
      before: r.before,
      after: r.after,
    })),
  };
}
