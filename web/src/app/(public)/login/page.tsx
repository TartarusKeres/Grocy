// Owner WP: P5-01
// Legacy route (reference/ui-routes.md):
//   GET /login -> LoginController::LoginPage (views/login.blade.php, public/viewjs/login.js)
//   POST /login -> LoginController::ProcessLogin (Server Action `loginAction`)
import type { Metadata } from "next";

import { Separator } from "@/components/ui/separator";
import { LoginForm } from "@/features/system/login-form";
import { getPublicPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Login" };

/**
 * Login page (plain layout, no menu). Like legacy, it does not redirect when already logged in,
 * and a successful login always goes to `/`.
 */
export default async function Page({ searchParams }: PageProps<"/login">) {
  await getPublicPageRequestContext();
  const { invalid } = await searchParams;
  return (
    <main className="mx-auto w-full max-w-md px-4 py-10">
      <h1 className="text-center text-2xl font-medium tracking-tight">Login</h1>
      <Separator className="my-3" />
      <LoginForm invalid={invalid === "true"} />
    </main>
  );
}
