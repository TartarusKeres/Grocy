// Owner WP: P1-13
// Legacy: views/errors/404.blade.php
import type { Metadata } from "next";
import { cookies } from "next/headers";

import { AppShell } from "@/components/layout/app-shell";
import { ErrorPanel } from "@/components/layout/error-panel";
import { RedirectAfter } from "@/components/layout/redirect-countdown";
import { loadShellData } from "@/components/layout/shell-data";
import { AppProviders } from "@/components/providers/app-providers";

export const metadata: Metadata = { title: "Page not found" };

/** 404 inside the app shell; redirects to the default page after 5 seconds, like legacy. */
export default async function NotFound() {
  const shell = await loadShellData();
  const sidebarCookie = (await cookies()).get("sidebar_state")?.value;
  const { userSettings, ...clientShell } = shell;
  return (
    <AppProviders shell={clientShell} userSettings={userSettings}>
      <AppShell shell={shell} sidebarOpen={sidebarCookie !== "false"}>
        <ErrorPanel title="This page does not exist">
          You will be redirected to the default page in 5 seconds
        </ErrorPanel>
        <RedirectAfter seconds={5} href="/" />
      </AppShell>
    </AppProviders>
  );
}
