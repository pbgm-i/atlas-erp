/** Liste les champs dont la valeur change entre `before` et `after` (comparaison sur les clés de `after`). */
export function changedFields<T extends Record<string, unknown>>(
  before: T,
  after: Partial<T>,
): (keyof T & string)[] {
  return (Object.keys(after) as (keyof T & string)[]).filter((k) => {
    const a = before[k];
    const b = after[k];
    if (a instanceof Date && b instanceof Date) return a.getTime() !== b.getTime();
    return (a ?? null) !== (b ?? null);
  });
}
