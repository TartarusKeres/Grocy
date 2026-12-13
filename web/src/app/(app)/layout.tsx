// Owner WP: P1-13
import { cookies } from "next/headers";

import { AppShell } from "@/components/layout/app-shell";
import { loadShellData } from "@/components/layout/shell-data";
import { AppProviders } from "@/components/providers/app-providers";
import { RuntimeBehaviours } from "@/components/runtime/runtime-behaviours";
import { getPageRequestContext } from "@/server/auth";

/**
 * Layout of every authenticated page: global providers, the app shell (sidebar, top bar) and the
 * global runtime behaviours (P6-01: auto reload, keep screen on, header clock, manifest link).
 */
export default async function AppLayout({ children }: LayoutProps<"/">) {
  await getPageRequestContext(); // redirects to /login when not authenticated (P1-09)
  const shell = await loadShellData();
  const sidebarCookie = (await cookies()).get("sidebar_state")?.value;
  const { userSettings, ...clientShell } = shell;
  return (
    <AppProviders shell={clientShell} userSettings={userSettings}>
      <AppShell shell={shell} sidebarOpen={sidebarCookie !== "false"}>
        {children}
      </AppShell>
      <RuntimeBehaviours />
    </AppProviders>
  );
}
