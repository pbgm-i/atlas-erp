/**
 * Erreur métier : message en français clair + indication de ce qu'il faut faire.
 * Toute erreur prévisible levée par un service doit être une BusinessError.
 */
export class BusinessError extends Error {
  readonly hint?: string;
  readonly code: string;
  readonly fieldErrors?: Record<string, string>;

  constructor(
    message: string,
    options: { hint?: string; code?: string; fieldErrors?: Record<string, string> } = {},
  ) {
    super(message);
    this.name = "BusinessError";
    this.hint = options.hint;
    this.code = options.code ?? "BUSINESS_RULE";
    this.fieldErrors = options.fieldErrors;
  }
}

export class PermissionError extends BusinessError {
  constructor(what: string) {
    super(`Vous n'avez pas le droit de ${what}.`, {
      code: "FORBIDDEN",
      hint: "Demandez à un administrateur de vous attribuer le rôle nécessaire (Paramètres → Utilisateurs).",
    });
  }
}

export class NotFoundError extends BusinessError {
  constructor(what: string) {
    super(`${what} est introuvable.`, {
      code: "NOT_FOUND",
      hint: "L'enregistrement a peut-être été supprimé ou archivé. Rechargez la page.",
    });
  }
}
