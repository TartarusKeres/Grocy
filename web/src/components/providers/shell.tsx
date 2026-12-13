"use client";
// Owner WP: P1-13
/**
 * Shell data on the client: the current user, permissions and feature flags (legacy
 * `Grocy.UserId`, `Grocy.UserPermissions`, `Grocy.FeatureFlags`). Read-only; hydrated once by the
 * (app) layout. Use it to hide UI for disabled features and missing permissions, exactly where
 * legacy does.
 */
import { createContext, useContext, useMemo, type ReactNode } from "react";

import type { ShellData } from "@/components/layout/shell-data";
import type { FeatureFlag } from "@/server/contracts/config";
import type { PermissionName } from "@/server/contracts/permissions";

export type ClientShellData = Omit<ShellData, "userSettings">;

interface ShellValue extends ClientShellData {
  readonly permissionSet: ReadonlySet<PermissionName>;
}

const ShellContext = createContext<ShellValue | null>(null);

export function ShellProvider({ data, children }: { data: ClientShellData; children: ReactNode }) {
  const value = useMemo(() => ({ ...data, permissionSet: new Set(data.permissions) }), [data]);
  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

export function useShell(): ShellValue {
  const value = useContext(ShellContext);
  if (!value) {
    throw new Error("useShell must be used inside <ShellProvider>");
  }
  return value;
}

/** The shell data, or `null` outside `<ShellProvider>` (shared components with fallbacks). */
export function useOptionalShell(): ShellValue | null {
  return useContext(ShellContext);
}

/** Legacy `Grocy.FeatureFlags.GROCY_FEATURE_FLAG_<flag>`. */
export function useFeatureFlag(flag: FeatureFlag): boolean {
  return useShell().featureFlags[flag] === true;
}

/** Whether the current user holds `permission` (implied permissions included). */
export function useHasPermission(permission: PermissionName): boolean {
  return useShell().permissionSet.has(permission);
}
