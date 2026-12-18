import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AccessDeniedPage() {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <ShieldAlert className="mx-auto size-10 text-warning" aria-hidden />
      <h1 className="mt-4 text-xl font-semibold">Cette page n&apos;est pas accessible avec votre rôle</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Si vous en avez besoin pour votre travail, demandez à un administrateur de vous attribuer le rôle
        nécessaire (Paramètres → Utilisateurs et rôles).
      </p>
      <Button asChild className="mt-6">
        <Link href="/tableau-de-bord">Retour au tableau de bord</Link>
      </Button>
    </div>
  );
}
