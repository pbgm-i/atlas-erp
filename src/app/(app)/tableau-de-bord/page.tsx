import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, LayoutDashboard } from "lucide-react";
import { requirePermission } from "@/server/auth/session";
import { getRecentActivity } from "@/server/queries/activity";
import { PageHeader } from "@/components/layout/page-header";
import { ActivityFeed } from "@/components/activity-feed";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { visibleModules } from "@/lib/module-access";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/roles";

export const metadata: Metadata = { title: "Tableau de bord" };

function greeting(now: Date): string {
  const h = now.getHours();
  return h < 18 ? "Bonjour" : "Bonsoir";
}

export default async function DashboardPage() {
  const user = await requirePermission("dashboard.view");
  const activity = await getRecentActivity(15);
  const modules = visibleModules(user.roles).filter((m) => m.key !== "dashboard");
  const firstName = user.name.split(" ")[0] ?? user.name;

  return (
    <>
      <PageHeader
        title={`${greeting(new Date())} ${firstName}`}
        description={user.roles.map((r) => `${ROLE_LABELS[r]} — ${ROLE_DESCRIPTIONS[r]}`).join(" ")}
        icon={LayoutDashboard}
        color="#4f46e5"
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Activité récente</CardTitle>
            <CardDescription>Ce qui s&apos;est passé dans l&apos;entreprise, en direct.</CardDescription>
          </CardHeader>
          <CardContent>
            <ActivityFeed items={activity} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Vos accès</CardTitle>
            <CardDescription>Les modules ouverts à votre rôle.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            {modules.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Le tableau de bord est votre seul module pour le moment.
              </p>
            )}
            {modules.map((m) => {
              const Icon = m.icon;
              return (
                <Link
                  key={m.key}
                  href={m.href}
                  className="group flex min-w-0 items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-accent"
                >
                  <span
                    className="flex size-8 items-center justify-center rounded-md"
                    style={{ backgroundColor: `${m.color}1f`, color: m.color }}
                  >
                    <Icon className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{m.label}</span>
                    <span className="block truncate text-xs text-muted-foreground">{m.description}</span>
                  </span>
                  <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
