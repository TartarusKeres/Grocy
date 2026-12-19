"use client";
// Owner WP: P1-13
/**
 * Global client providers of the app: TanStack Query (P1-11), user settings, night mode, shell data,
 * tooltips, the confirm-dialog service, the toaster and the in-app history tracker (ADD-002). Strings need no provider (P1-10: `useT()`).
 */
import type { ReactNode } from "react";

import { QueryProvider } from "@/client/api";
import { HistoryTracker } from "@/components/grocy/navigation/history-tracker";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useIsMobile } from "@/components/ui/use-mobile";

import { ConfirmProvider } from "./confirm-dialog";
import { NightModeProvider, useNightMode } from "./night-mode";
import { ShellProvider, type ClientShellData } from "./shell";
import { UserSettingsProvider, type UserSettings } from "./user-settings";

/** Success toasts: bottom-right on desktop, top on mobile, about 4 s (ui-guidelines.md). */
function AppToaster() {
  const dark = useNightMode();
  const mobile = useIsMobile();
  return (
    <Toaster
      theme={dark ? "dark" : "light"}
      position={mobile ? "top-center" : "bottom-right"}
      duration={4000}
      closeButton
    />
  );
}

export function AppProviders({
  shell,
  userSettings,
  children,
}: {
  shell: ClientShellData;
  userSettings: UserSettings;
  children: ReactNode;
}) {
  return (
    <QueryProvider>
      <ShellProvider data={shell}>
        <UserSettingsProvider initial={userSettings}>
          <NightModeProvider authenticated={shell.authenticated}>
            <TooltipProvider>
              <ConfirmProvider>
                {children}
                <AppToaster />
                <HistoryTracker />
              </ConfirmProvider>
            </TooltipProvider>
          </NightModeProvider>
        </UserSettingsProvider>
      </ShellProvider>
    </QueryProvider>
  );
}
