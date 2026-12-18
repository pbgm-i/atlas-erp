import type { Tx } from "@/server/db";

/** Préfixes des références lisibles, un par type de document. */
export const SEQUENCE_CODES = {
  DEV: "Devis",
  CMD: "Commande client",
  BL: "Bon de livraison",
  FAC: "Facture client",
  AVO: "Avoir",
  BCF: "Commande fournisseur",
  REC: "Réception",
  PAI: "Paiement",
  ECR: "Écriture comptable",
  PRJ: "Projet",
  DRA: "Demande de réapprovisionnement",
  INV: "Inventaire",
  FFO: "Facture fournisseur",
  BUL: "Bulletin de paie",
  TVA: "Déclaration de TVA",
  CLI: "Client",
  FOU: "Fournisseur",
  ART: "Article",
} as const;

export type SequenceCode = keyof typeof SEQUENCE_CODES;

/** Formate une référence : DEV-2026-0042. */
export function formatReference(code: SequenceCode, year: number, n: number): string {
  return `${code}-${year}-${String(n).padStart(4, "0")}`;
}

/**
 * Réserve le prochain numéro de la séquence (code, année) et renvoie la référence.
 * Doit être appelé DANS la transaction du document : si la transaction échoue,
 * le numéro n'est pas consommé (pas de trou dans la numérotation).
 */
export async function nextReference(tx: Tx, code: SequenceCode, date: Date = new Date()): Promise<string> {
  const year = date.getFullYear();
  const seq = await tx.sequence.upsert({
    where: { code_year: { code, year } },
    create: { code, year, nextNumber: 2 },
    update: { nextNumber: { increment: 1 } },
  });
  return formatReference(code, year, seq.nextNumber - 1);
}
