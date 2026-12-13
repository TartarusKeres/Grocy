"use server";

// Owner WP: P5-01
import { redirect } from "next/navigation";

import { processLogin } from "@/server/auth";

/** The legacy form value of a ticked checkbox (`remember_me=on`). */
const CHECKED = "on";

/**
 * Port of `LoginController::ProcessLogin` (`POST /login`): checks the credentials, sets the session
 * cookies and redirects to `/` on success, else to `/login?invalid=true`. The password arrives as
 * a plain form field (the Server Action posts it over the same connection; the legacy
 * `password_base64` transport encoding is not needed, decision `p5-01-login-server-action`).
 */
export async function loginAction(formData: FormData): Promise<never> {
  const username = formField(formData, "username");
  const password = formField(formData, "password");
  const rememberMe = formField(formData, "remember_me") === CHECKED;
  const ok = await processLogin(username, password, rememberMe);
  redirect(ok ? "/" : "/login?invalid=true");
}

function formField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}
