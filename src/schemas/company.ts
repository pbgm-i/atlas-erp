import { z } from "zod";

const optionalText = z
  .string()
  .trim()
  .max(200)
  .transform((v) => (v === "" ? null : v))
  .nullable();

export const companySchema = z.object({
  name: z.string().trim().min(2, "Saisissez la raison sociale.").max(120),
  legalForm: z.string().trim().min(2, "Saisissez la forme juridique (SAS, SARL…).").max(20),
  siret: z
    .string()
    .transform((v) => v.replace(/\s/g, ""))
    .pipe(z.string().regex(/^\d{14}$/, "Le SIRET comporte exactement 14 chiffres.")),
  vatNumber: z
    .string()
    .transform((v) => v.replace(/\s/g, "").toUpperCase())
    .pipe(
      z.string().regex(/^FR[0-9A-Z]{2}\d{9}$/, "Format attendu : FR + 2 caractères + 9 chiffres (SIREN)."),
    ),
  addressLine1: z.string().trim().min(3, "Saisissez l'adresse.").max(200),
  addressLine2: optionalText,
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "Le code postal comporte 5 chiffres."),
  city: z.string().trim().min(2, "Saisissez la ville.").max(100),
  email: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : v))
    .pipe(z.email("Adresse email invalide.").nullable()),
  phone: optionalText,
  defaultPaymentTermDays: z.coerce
    .number<string | number>()
    .int("Nombre de jours entier.")
    .min(0, "Le délai ne peut pas être négatif.")
    .max(60, "La loi limite le délai de paiement à 60 jours (art. L441-10 du Code de commerce)."),
  // Saisi en pourcentage (ex. 12,15) ; stocké en points de base par le service.
  latePenaltyRatePercent: z.coerce
    .number<string | number>()
    .min(0, "Le taux ne peut pas être négatif.")
    .max(100, "Taux trop élevé."),
});

export type CompanyInput = z.input<typeof companySchema>;
export type CompanyData = z.output<typeof companySchema>;
