import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6">
      <div className="max-w-md text-center">
        <p className="text-sm font-medium text-primary">Erreur 404</p>
        <h1 className="mt-2 text-2xl font-semibold">Cette page n&apos;existe pas</h1>
        <p className="mt-2 text-muted-foreground">
          Le lien est peut-être incorrect ou la page a été déplacée. Utilisez la recherche (Ctrl+K) pour
          retrouver ce que vous cherchez.
        </p>
        <Button asChild className="mt-6">
          <Link href="/">Retour à l&apos;accueil</Link>
        </Button>
      </div>
    </main>
  );
}
