"use client";
import * as React from "react";
import { useTheme } from "next-themes";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changeOwnPasswordSchema, type ChangeOwnPasswordInput } from "@/schemas/user";
import { changeOwnPasswordAction, updatePreferencesAction } from "@/server/actions/profile-actions";
import { cn } from "@/lib/utils";

const THEMES = [
  { value: "light", label: "Clair" },
  { value: "dark", label: "Sombre" },
  { value: "system", label: "Comme le système" },
] as const;

export function PreferencesForm({ theme, reduceMotion }: { theme: string; reduceMotion: boolean }) {
  const { setTheme } = useTheme();
  const [current, setCurrent] = React.useState(theme);
  const [motion, setMotion] = React.useState(reduceMotion);
  const [pending, start] = React.useTransition();

  const save = (nextTheme: string, nextMotion: boolean) =>
    start(async () => {
      if (nextTheme !== "light" && nextTheme !== "dark" && nextTheme !== "system") return;
      setCurrent(nextTheme);
      setMotion(nextMotion);
      setTheme(nextTheme);
      document.documentElement.classList.toggle("reduce-motion", nextMotion);
      const res = await updatePreferencesAction({ theme: nextTheme, reduceMotion: nextMotion });
      if (res.ok) toast.success("Préférences enregistrées.");
      else toast.error(res.error.message, { description: res.error.hint });
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Apparence</CardTitle>
        <CardDescription>
          Enregistrée dans votre profil : vous la retrouvez sur tous vos appareils.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        <div className="grid gap-2" role="radiogroup" aria-label="Thème">
          <p className="text-sm font-medium">Thème</p>
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={current === t.value}
                disabled={pending}
                onClick={() => save(t.value, motion)}
                className={cn(
                  "rounded-md border px-3 py-2 text-sm transition-colors hover:bg-accent",
                  current === t.value && "border-primary bg-primary/10 font-medium text-primary",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Checkbox
            id="reduce-motion"
            checked={motion}
            disabled={pending}
            onCheckedChange={(c) => save(current, c === true)}
            className="mt-0.5"
          />
          <Label htmlFor="reduce-motion" className="grid gap-1 font-normal">
            <span className="font-medium">Réduire les animations</span>
            <span className="text-xs text-muted-foreground">
              Désactive les transitions et remplace les vues 3D par leur version 2D.
            </span>
          </Label>
        </div>
      </CardContent>
    </Card>
  );
}

export function PasswordForm() {
  const form = useForm<ChangeOwnPasswordInput>({
    resolver: zodResolver(changeOwnPasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const onSubmit = form.handleSubmit(async (values) => {
    const res = await changeOwnPasswordAction(values);
    if (!res.ok) {
      for (const [f, m] of Object.entries(res.error.fieldErrors ?? {})) {
        form.setError(f as FieldPath<ChangeOwnPasswordInput>, { message: m });
      }
      toast.error(res.error.message, { description: res.error.hint });
      return;
    }
    form.reset();
    toast.success(res.message ?? "Mot de passe modifié.");
  });
  return (
    <Card className="lg:col-span-2">
      <form onSubmit={onSubmit} noValidate>
        <CardHeader>
          <CardTitle>Mot de passe</CardTitle>
          <CardDescription>8 caractères minimum.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <FormField id="currentPassword" label="Mot de passe actuel" error={errors.currentPassword?.message}>
            <Input
              id="currentPassword"
              type="password"
              autoComplete="current-password"
              aria-invalid={!!errors.currentPassword}
              {...form.register("currentPassword")}
            />
          </FormField>
          <FormField id="newPassword" label="Nouveau mot de passe" error={errors.newPassword?.message}>
            <Input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              aria-invalid={!!errors.newPassword}
              {...form.register("newPassword")}
            />
          </FormField>
          <FormField id="confirmPassword" label="Confirmation" error={errors.confirmPassword?.message}>
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              aria-invalid={!!errors.confirmPassword}
              {...form.register("confirmPassword")}
            />
          </FormField>
        </CardContent>
        <CardFooter className="justify-end">
          <Button type="submit" disabled={isSubmitting}>
            Changer le mot de passe
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
