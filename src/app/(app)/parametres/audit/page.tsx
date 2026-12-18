import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { requirePermission } from "@/server/auth/session";
import { listAuditLog } from "@/server/queries/settings";
import { PageHeader } from "@/components/layout/page-header";
import { BackLink } from "@/components/back-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AuditDiff } from "./audit-diff";

export const metadata: Metadata = { title: "Journal d'audit" };

const ACTION_LABELS: Record<string, string> = {
  CREATE: "Création",
  UPDATE: "Modification",
  DELETE: "Suppression",
  POST: "Comptabilisation",
  CANCEL: "Annulation",
  LOGIN: "Connexion",
};

const ENTITY_LABELS: Record<string, string> = { Company: "Société", User: "Utilisateur" };

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; page?: string }>;
}) {
  await requirePermission("audit.view");
  const sp = await searchParams;
  const data = await listAuditLog({ entityType: sp.type || undefined, page: Number(sp.page) || 1 });
  const href = (params: { type?: string; page?: number }) => {
    const q = new URLSearchParams();
    if (params.type) q.set("type", params.type);
    if (params.page && params.page > 1) q.set("page", String(params.page));
    const s = q.toString();
    return `/parametres/audit${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <BackLink href="/parametres" label="Paramètres" />
      <PageHeader
        title="Journal d'audit"
        description="Chaque création, modification ou suppression est tracée : qui, quand, et les valeurs avant / après. Ce journal ne peut pas être modifié."
        icon={BookOpen}
        color="#475569"
      />
      <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Filtrer par type">
        <FilterChip href={href({})} active={!sp.type} label="Tout" />
        {data.entityTypes.map((t) => (
          <FilterChip key={t} href={href({ type: t })} active={sp.type === t} label={ENTITY_LABELS[t] ?? t} />
        ))}
        <span className="ml-auto text-sm text-muted-foreground">{data.total} entrée(s)</span>
      </div>
      <Card>
        {data.rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Aucune entrée pour ce filtre.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Par</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Objet</TableHead>
                <TableHead>Détail</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.rows.map((r) => (
                <TableRow key={r.id} className="align-top">
                  <TableCell className="whitespace-nowrap text-muted-foreground">
                    {formatDateTime(r.at)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{r.actorName}</TableCell>
                  <TableCell>
                    <Badge
                      variant={r.action === "DELETE" || r.action === "CANCEL" ? "destructive" : "secondary"}
                    >
                      {ACTION_LABELS[r.action] ?? r.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {ENTITY_LABELS[r.entityType] ?? r.entityType}
                  </TableCell>
                  <TableCell className="min-w-64">
                    <AuditDiff before={r.before} after={r.after} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
      {data.pageCount > 1 && (
        <nav className="mt-4 flex items-center justify-end gap-2" aria-label="Pagination">
          <Button variant="outline" size="sm" asChild>
            <Link
              aria-disabled={data.page <= 1}
              className={cn(data.page <= 1 && "pointer-events-none opacity-50")}
              href={href({ type: sp.type, page: data.page - 1 })}
            >
              Précédent
            </Link>
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {data.page} / {data.pageCount}
          </span>
          <Button variant="outline" size="sm" asChild>
            <Link
              aria-disabled={data.page >= data.pageCount}
              className={cn(data.page >= data.pageCount && "pointer-events-none opacity-50")}
              href={href({ type: sp.type, page: data.page + 1 })}
            >
              Suivant
            </Link>
          </Button>
        </nav>
      )}
    </>
  );
}

function FilterChip({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "true" : undefined}
      className={cn(
        "rounded-full border px-3 py-1 text-sm transition-colors",
        active ? "border-primary bg-primary/10 text-primary" : "bg-card hover:bg-accent",
      )}
    >
      {label}
    </Link>
  );
}
