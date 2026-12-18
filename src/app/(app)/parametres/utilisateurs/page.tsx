import type { Metadata } from "next";
import { Users } from "lucide-react";
import { requirePermission, toContext } from "@/server/auth/session";
import { listUsers } from "@/server/services/user-service";
import { PageHeader } from "@/components/layout/page-header";
import { BackLink } from "@/components/back-link";
import { UsersManager } from "./users-manager";

export const metadata: Metadata = { title: "Utilisateurs et rôles" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ nouveau?: string }> }) {
  const me = await requirePermission("settings.users.manage");
  const users = await listUsers(toContext(me));
  const { nouveau } = await searchParams;
  return (
    <>
      <BackLink href="/parametres" label="Paramètres" />
      <PageHeader
        title="Utilisateurs et rôles"
        description="Chaque rôle ouvre l'accès aux modules correspondants. Un utilisateur peut cumuler plusieurs rôles."
        icon={Users}
        color="#475569"
      />
      <UsersManager
        currentUserId={me.id}
        openCreate={nouveau === "1"}
        users={users.map((u) => ({ ...u, createdAt: u.createdAt.toISOString() }))}
      />
    </>
  );
}
