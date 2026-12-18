import { z } from "zod";
import { ALL_ROLES } from "@/lib/roles";

const PASSWORD_MIN = 8;

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `Le mot de passe doit contenir au moins ${PASSWORD_MIN} caractères.`)
  .max(128, "Le mot de passe est trop long (128 caractères maximum).");

export const roleSchema = z.enum(ALL_ROLES as [string, ...string[]], { message: "Rôle inconnu." });

export const rolesSchema = z.array(roleSchema).min(1, "Choisissez au moins un rôle.");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Adresse email invalide (exemple : prenom.nom@entreprise.fr)."));

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Saisissez votre mot de passe."),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Saisissez le nom complet (2 caractères minimum).").max(80),
  email: emailSchema,
  password: passwordSchema,
  roles: rolesSchema,
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2, "Saisissez le nom complet (2 caractères minimum).").max(80),
  email: emailSchema,
});

export const changeOwnPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Saisissez votre mot de passe actuel."),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Les deux mots de passe ne sont pas identiques.",
    path: ["confirmPassword"],
  });

export const preferencesSchema = z.object({
  theme: z.enum(["light", "dark", "system"]),
  reduceMotion: z.boolean(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ChangeOwnPasswordInput = z.infer<typeof changeOwnPasswordSchema>;
export type PreferencesInput = z.infer<typeof preferencesSchema>;
