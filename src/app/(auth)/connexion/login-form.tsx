"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { loginSchema, type LoginInput } from "@/schemas/user";
import { loginAction } from "@/server/actions/auth-actions";
import { ROLE_LABELS } from "@/lib/roles";
import type { RoleCode } from "@/generated/prisma/enums";

export function LoginForm({
  demoAccounts,
}: {
  demoAccounts: { email: string; name: string; role: RoleCode }[];
}) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<{ message: string; hint?: string } | null>(null);
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    const res = await loginAction(values);
    if (!res.ok) {
      setServerError(res.error);
      return;
    }
    router.replace("/tableau-de-bord");
    router.refresh();
  });

  const fillDemo = (email: string) => {
    form.setValue("email", email, { shouldValidate: true });
    form.setValue("password", "demo1234", { shouldValidate: true });
  };

  return (
    <>
      <form onSubmit={onSubmit} className="grid gap-4" noValidate>
        <FormField id="email" label="Email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="username"
            autoFocus
            aria-invalid={!!errors.email}
            {...form.register("email")}
          />
        </FormField>
        <FormField id="password" label="Mot de passe" error={errors.password?.message}>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...form.register("password")}
          />
        </FormField>
        {serverError && (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/8 px-3 py-2 text-sm"
          >
            <p className="font-medium text-destructive">{serverError.message}</p>
            {serverError.hint && <p className="mt-0.5 text-muted-foreground">{serverError.hint}</p>}
          </div>
        )}
        <Button type="submit" disabled={isSubmitting} className="mt-1">
          <LogIn /> {isSubmitting ? "Connexion…" : "Se connecter"}
        </Button>
      </form>

      {demoAccounts.length > 0 && (
        <div className="mt-8">
          <p className="text-xs font-medium text-muted-foreground">
            Comptes de démonstration (mot de passe <code className="font-mono">demo1234</code>) — cliquez pour
            remplir :
          </p>
          <ul className="mt-2 grid grid-cols-2 gap-1.5">
            {demoAccounts.map((a) => (
              <li key={a.email}>
                <button
                  type="button"
                  onClick={() => fillDemo(a.email)}
                  className="w-full rounded-md border bg-card px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-accent"
                >
                  <span className="block font-medium">{ROLE_LABELS[a.role]}</span>
                  <span className="block truncate text-muted-foreground">{a.email}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
