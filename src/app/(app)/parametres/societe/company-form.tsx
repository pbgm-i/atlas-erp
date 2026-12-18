"use client";
import * as React from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/ui/form-field";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { companySchema, type CompanyData, type CompanyInput } from "@/schemas/company";
import { updateCompanyAction } from "@/server/actions/company-actions";
import { useSaveShortcut } from "@/components/use-save-shortcut";

type FormValues = CompanyInput;

export function CompanyForm({ defaultValues }: { defaultValues: FormValues }) {
  const form = useForm<FormValues, unknown, CompanyData>({
    resolver: zodResolver(companySchema),
    defaultValues,
    mode: "onBlur",
  });
  const { errors, isSubmitting, isDirty } = form.formState;

  const onSubmit = form.handleSubmit(async () => {
    // On envoie les valeurs saisies : le serveur revalide avec le même schéma Zod.
    const raw = form.getValues();
    const res = await updateCompanyAction(raw);
    if (!res.ok) {
      for (const [field, message] of Object.entries(res.error.fieldErrors ?? {})) {
        form.setError(field as FieldPath<FormValues>, { message });
      }
      toast.error(res.error.message, { description: res.error.hint });
      return;
    }
    form.reset(raw);
    toast.success(res.message ?? "Enregistré.");
  });

  useSaveShortcut(() => void onSubmit());

  const field = (
    name: keyof FormValues,
    label: string,
    props: React.ComponentProps<"input"> = {},
    description?: string,
  ) => (
    <FormField id={name} label={label} error={errors[name]?.message} description={description}>
      <Input id={name} aria-invalid={!!errors[name]} {...props} {...form.register(name)} />
    </FormField>
  );

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Identité</CardTitle>
          <CardDescription>Raison sociale et identifiants légaux.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {field("name", "Raison sociale")}
          {field("legalForm", "Forme juridique", {}, "SAS, SARL, EURL…")}
          {field("siret", "SIRET", { inputMode: "numeric" }, "14 chiffres.")}
          {field("vatNumber", "N° de TVA intracommunautaire", {}, "Ex. FR42845123654")}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Coordonnées</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {field("addressLine1", "Adresse")}
          {field("addressLine2", "Complément d'adresse")}
          {field("postalCode", "Code postal", { inputMode: "numeric" })}
          {field("city", "Ville")}
          {field("email", "Email", { type: "email" })}
          {field("phone", "Téléphone", { type: "tel" })}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Conditions de paiement</CardTitle>
          <CardDescription>
            Reprises automatiquement sur les factures (mentions obligatoires).
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {field(
            "defaultPaymentTermDays",
            "Délai de paiement par défaut (jours)",
            { type: "number", min: 0, max: 60 },
            "60 jours maximum (Code de commerce).",
          )}
          {field(
            "latePenaltyRatePercent",
            "Taux des pénalités de retard (%)",
            { type: "number", step: "0.01", min: 0 },
            "Au minimum 3 fois le taux d'intérêt légal.",
          )}
        </CardContent>
        <CardFooter className="justify-between">
          <p className="text-xs text-muted-foreground">
            {isDirty ? "Modifications non enregistrées." : "Tout est enregistré."} Raccourci : Ctrl+S
          </p>
          <Button type="submit" disabled={isSubmitting || !isDirty}>
            <Save /> {isSubmitting ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
