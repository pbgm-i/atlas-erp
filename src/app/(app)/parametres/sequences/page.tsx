import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { requirePermission } from "@/server/auth/session";
import { listSequences } from "@/server/queries/settings";
import { SEQUENCE_CODES } from "@/server/core/sequence";
import { PageHeader } from "@/components/layout/page-header";
import { BackLink } from "@/components/back-link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const metadata: Metadata = { title: "Numérotation des documents" };

export default async function SequencesPage() {
  await requirePermission("settings.sequences.view");
  const sequences = await listSequences();
  return (
    <>
      <BackLink href="/parametres" label="Paramètres" />
      <PageHeader
        title="Numérotation des documents"
        description="Chaque document reçoit une référence unique et continue, par type et par année. La numérotation des factures ne peut pas avoir de trou (obligation légale) : un numéro n'est consommé que si le document est réellement enregistré."
        icon={FileText}
        color="#475569"
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Séquences utilisées</CardTitle>
          </CardHeader>
          <CardContent>
            {sequences.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Aucun document numéroté pour l&apos;instant. Les séquences apparaissent ici dès le premier
                devis, commande ou facture.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Document</TableHead>
                    <TableHead>Année</TableHead>
                    <TableHead className="text-right">Émis</TableHead>
                    <TableHead>Prochaine référence</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sequences.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>{s.label}</TableCell>
                      <TableCell>{s.year}</TableCell>
                      <TableCell className="text-right">{s.issued}</TableCell>
                      <TableCell className="font-mono text-xs">{s.nextReference}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Préfixes</CardTitle>
            <CardDescription>Format : PRÉFIXE-ANNÉE-NUMÉRO</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              {Object.entries(SEQUENCE_CODES).map(([code, label]) => (
                <div key={code} className="contents">
                  <dt className="font-mono text-xs font-medium leading-5">{code}</dt>
                  <dd className="text-muted-foreground">{label}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
