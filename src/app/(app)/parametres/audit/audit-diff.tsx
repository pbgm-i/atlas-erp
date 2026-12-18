/** Affiche les différences avant / après d'une entrée d'audit (champs techniques masqués). */
const HIDDEN = new Set(["id", "createdAt", "updatedAt", "passwordHash"]);

function display(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (Array.isArray(v)) return v.join(", ");
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

export function AuditDiff({ before, after }: { before: unknown; after: unknown }) {
  const b = (before && typeof before === "object" ? before : {}) as Record<string, unknown>;
  const a = (after && typeof after === "object" ? after : {}) as Record<string, unknown>;
  const keys = [...new Set([...Object.keys(b), ...Object.keys(a)])].filter((k) => !HIDDEN.has(k));
  const rows = keys.filter((k) => display(b[k]) !== display(a[k]));
  if (rows.length === 0) return <span className="text-muted-foreground">—</span>;
  return (
    <dl className="grid gap-0.5 text-xs">
      {rows.slice(0, 8).map((k) => (
        <div key={k} className="flex flex-wrap gap-x-1.5">
          <dt className="font-medium">{k} :</dt>
          {k in b && <dd className="text-destructive line-through">{display(b[k])}</dd>}
          {k in b && <span aria-hidden>→</span>}
          <dd className="text-success">{display(a[k])}</dd>
        </div>
      ))}
      {rows.length > 8 && <p className="text-muted-foreground">… et {rows.length - 8} autre(s) champ(s)</p>}
    </dl>
  );
}
