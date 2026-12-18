import type { LucideIcon } from "lucide-react";

/** En-tête de page : icône à la couleur du module, titre, description, actions. */
export function PageHeader({
  title,
  description,
  icon: Icon,
  color,
  actions,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  color?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex items-start gap-3">
        {Icon && (
          <span
            className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${color ?? "#4f46e5"}1f`, color: color ?? "#4f46e5" }}
          >
            <Icon className="size-5" aria-hidden />
          </span>
        )}
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
