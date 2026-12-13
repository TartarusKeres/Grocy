// Owner WP: P1-13
/**
 * The app shell (server component): sidebar + top bar + main content. Pages render inside
 * `<main id="page-content">`; page chrome (title, actions) comes from the P4-11 templates.
 */
import type { ReactNode } from "react";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import { AppSidebar } from "./app-sidebar";
import { buildNavigation, buildUserMenu } from "./navigation";
import type { ShellData } from "./shell-data";
import { TopBar } from "./top-bar";

export function AppShell({
  shell,
  sidebarOpen,
  children,
}: {
  shell: ShellData;
  /** Desktop expanded/collapsed state from the `sidebar_state` cookie. */
  sidebarOpen: boolean;
  children: ReactNode;
}) {
  const navigation = buildNavigation({
    flags: shell.featureFlags,
    permissions: shell.permissions,
  });
  const userMenu =
    shell.showUserMenu && shell.user
      ? buildUserMenu({ userId: shell.user.id, externallyManagedAuth: shell.externallyManagedAuth })
      : null;

  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <a
        href="#page-content"
        className="sr-only z-50 rounded-md bg-background px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      <AppSidebar navigation={navigation} />
      <SidebarInset>
        <TopBar
          settings={navigation.settings}
          userMenu={userMenu}
          userDisplayName={shell.user?.username ?? null}
        />
        <main id="page-content" tabIndex={-1} className="flex-1 p-4 outline-none lg:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
