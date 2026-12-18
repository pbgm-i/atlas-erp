"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ActionResult } from "@/lib/action-result";
import { loginSchema, type LoginInput } from "@/schemas/user";
import * as authService from "@/server/services/auth-service";
import { SESSION_COOKIE, clearSessionCookie, setSessionCookie } from "@/server/auth/session";
import { toActionError } from "@/server/actions/run-action";

export async function loginAction(input: LoginInput): Promise<ActionResult> {
  try {
    const data = loginSchema.parse(input);
    const { token, expiresAt } = await authService.login(data.email, data.password);
    await setSessionCookie(token, expiresAt);
    return { ok: true, data: undefined };
  } catch (err) {
    return toActionError(err);
  }
}

export async function logoutAction(): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) await authService.logout(token);
  await clearSessionCookie();
  redirect("/connexion");
}
