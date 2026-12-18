import type { Metadata } from "next";
import Link from "next/link";
import { Settings } from "lucide-react";
import { requirePermission } from "@/server/auth/session";
import { PageHeader } from "@/components/layout/page-header";
import { visibleSettingsPages } from "@/lib/module-access";

export const metadata: Metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  const user = await requirePermission("settings.view");
  const pages = visibleSettingsPages(user.roles);
  return (
    <>
      <PageHeader
        title="Paramètres"
        description="Tout ce qui configure Atlas, au même endroit."
        icon={Settings}
        color="#475569"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        {pages.map((p) => {
          const Icon = p.icon;
          return (
            <Link
              key={p.href}
              href={p.href}
              className="flex gap-4 rounded-xl border bg-card p-5 shadow-xs transition-colors hover:bg-accent"
            >
              <Icon className="mt-0.5 size-5 text-muted-foreground" aria-hidden />
              <span>
                <span className="block font-medium">{p.label}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">{p.description}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </>
  );
}
