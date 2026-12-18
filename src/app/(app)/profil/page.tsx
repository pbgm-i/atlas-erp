import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import { requireUser } from "@/server/auth/session";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/roles";
import { PasswordForm, PreferencesForm } from "./profile-forms";

export const metadata: Metadata = { title: "Mon profil" };

export default async function ProfilePage() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="Mon profil" description={user.email} icon={UserRound} color="#4f46e5" />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{user.name}</CardTitle>
            <CardDescription>Vos rôles déterminent les modules auxquels vous avez accès.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3">
            {user.roles.map((r) => (
              <div key={r}>
                <Badge variant="secondary">{ROLE_LABELS[r]}</Badge>
                <p className="mt-1 text-sm text-muted-foreground">{ROLE_DESCRIPTIONS[r]}</p>
              </div>
            ))}
          </CardContent>
        </Card>
        <PreferencesForm theme={user.theme} reduceMotion={user.reduceMotion} />
        <PasswordForm />
      </div>
    </>
  );
}
