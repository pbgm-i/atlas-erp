import { formatDateTime, formatRelative } from "@/lib/format";
import type { ActivityItem } from "@/server/queries/activity";

/** Fil d'activité : alimenté par les événements métier enregistrés en base. */
export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  if (items.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        Aucune activité pour l&apos;instant. Chaque action enregistrée (création, validation, modification)
        apparaîtra ici.
      </p>
    );
  }
  return (
    <ol className="relative space-y-4 border-l pl-5">
      {items.map((e) => (
        <li key={e.id} className="relative">
          <span
            className="absolute top-1.5 -left-[25px] size-2.5 rounded-full border-2 border-card bg-primary"
            aria-hidden
          />
          <p className="text-sm">
            <span className="font-medium">{e.label}</span>
            {e.summary && <span className="text-muted-foreground"> — {e.summary}</span>}
          </p>
          <p className="text-xs text-muted-foreground">
            {e.actorName} ·{" "}
            <time dateTime={e.occurredAt.toISOString()} title={formatDateTime(e.occurredAt)}>
              {formatRelative(e.occurredAt)}
            </time>
          </p>
        </li>
      ))}
    </ol>
  );
}
