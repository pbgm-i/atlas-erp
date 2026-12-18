/** Résultat renvoyé par toute Server Action : succès avec données, ou erreur expliquée. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: { message: string; hint?: string; fieldErrors?: Record<string, string> } };
