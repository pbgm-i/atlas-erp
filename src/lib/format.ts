/**
 * Formats français : montants « 1 234,56 € », dates « JJ/MM/AAAA ».
 * Les montants sont manipulés en CENTIMES (entiers) dans toute l'application.
 */
const moneyFormatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
const numberFormatter = new Intl.NumberFormat("fr-FR");
const dateFormatter = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "2-digit", year: "numeric" });
const dateTimeFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatMoney(cents: number): string {
  return moneyFormatter.format(cents / 100);
}

export function formatNumber(n: number): string {
  return numberFormatter.format(n);
}

/** Taux en points de base : 2000 → « 20 % », 550 → « 5,5 % ». */
export function formatRate(bp: number): string {
  return `${numberFormatter.format(bp / 100)} %`;
}

export function formatDate(d: Date | string): string {
  return dateFormatter.format(typeof d === "string" ? new Date(d) : d);
}

export function formatDateTime(d: Date | string): string {
  return dateTimeFormatter.format(typeof d === "string" ? new Date(d) : d);
}

/** « il y a 5 min », « il y a 2 h », « il y a 3 j », sinon la date. */
export function formatRelative(d: Date | string, now: Date = new Date()): string {
  const date = typeof d === "string" ? new Date(d) : d;
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
  if (seconds < 60) return "à l'instant";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 7) return `il y a ${days} j`;
  return formatDate(date);
}
