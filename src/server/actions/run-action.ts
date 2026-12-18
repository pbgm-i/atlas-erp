import "server-only";
import { revalidatePath } from "next/cache";
import { ZodError } from "zod";
import type { ActionResult } from "@/lib/action-result";
import type { ServiceContext } from "@/server/core/context";
import { BusinessError } from "@/server/core/errors";
import { getCurrentUser, toContext } from "@/server/auth/session";

/** Transforme une erreur quelconque en message français compréhensible. */
export function toActionError(err: unknown): Extract<ActionResult, { ok: false }> {
  if (err instanceof BusinessError) {
    return { ok: false, error: { message: err.message, hint: err.hint, fieldErrors: err.fieldErrors } };
  }
  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of err.issues) {
      const key = issue.path.join(".") || "_";
      fieldErrors[key] ??= issue.message;
    }
    return {
      ok: false,
      error: {
        message: "Certains champs ne sont pas valides.",
        hint: "Corrigez les champs signalés en rouge puis réessayez.",
        fieldErrors,
      },
    };
  }
  console.error("[Atlas] Erreur inattendue :", err);
  return {
    ok: false,
    error: {
      message: "Une erreur inattendue s'est produite. Rien n'a été enregistré.",
      hint: "Réessayez. Si le problème persiste, notez l'heure et contactez l'administrateur.",
    },
  };
}

/**
 * Enveloppe commune des Server Actions :
 * 1. vérifie que l'utilisateur est connecté,
 * 2. appelle le service métier avec le contexte (qui, quels rôles),
 * 3. rafraîchit les pages concernées,
 * 4. renvoie un résultat sérialisable (jamais d'exception vers le navigateur).
 */
export async function runAction<T>(
  work: (ctx: ServiceContext) => Promise<T>,
  options: { revalidate?: string[]; message?: string } = {},
): Promise<ActionResult<T>> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      error: { message: "Votre session a expiré.", hint: "Reconnectez-vous pour continuer." },
    };
  }
  try {
    const data = await work(toContext(user));
    for (const path of options.revalidate ?? []) revalidatePath(path, "layout");
    return { ok: true, data, message: options.message };
  } catch (err) {
    return toActionError(err);
  }
}
