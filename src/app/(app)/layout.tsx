import { requireUser } from "@/server/auth/session";
import { getCompany } from "@/server/services/company-service";
import { getNotifications } from "@/server/queries/notifications";
import { AppShell } from "@/components/layout/app-shell";
import { visibleModules } from "@/lib/module-access";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [company, notifications] = await Promise.all([getCompany(), getNotifications(user.id)]);
  return (
    <AppShell
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        roles: user.roles,
        theme: user.theme,
        reduceMotion: user.reduceMotion,
      }}
      companyName={company ? `${company.name} ${company.legalForm}` : "Atlas"}
      moduleKeys={visibleModules(user.roles).map((m) => m.key)}
      notifications={notifications}
    >
      {children}
    </AppShell>
  );
}
