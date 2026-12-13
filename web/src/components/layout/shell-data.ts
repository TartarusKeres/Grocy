// Owner WP: P1-13
import "server-only";

import { cache } from "react";

import {
  DEFAULT_USER_SETTINGS,
  authProviderName,
  getConfig,
  phpTruthy,
  serializeFeatureFlags,
} from "@/server/config";
import type {
  FeatureFlag,
  PermissionName,
  RequestUser,
  UserSettingValue,
} from "@/server/contracts";
import { PERMISSION, tryGetRequestContext } from "@/server/contracts";

/**
 * Everything the app shell needs from the server, as plain serialisable data (passed to client
 * components). Port of the globals `views/layout/default.blade.php` writes into `Grocy.*`.
 */
export interface ShellData {
  readonly user: RequestUser | null;
  readonly authenticated: boolean;
  readonly permissions: readonly PermissionName[];
  readonly featureFlags: Readonly<Record<FeatureFlag, boolean>>;
  /** Every legacy user setting key with its current value (`Grocy.UserSettings`). */
  readonly userSettings: Readonly<Record<string, UserSettingValue>>;
  readonly locale: string;
  readonly dir: "ltr" | "rtl";
  readonly entryPage: string;
  /** Legacy: the user menu is hidden for embedded installs and with `DISABLE_AUTH`. */
  readonly showUserMenu: boolean;
  /** `reverse-proxy` auth (legacy `GROCY_EXTERNALLY_MANAGED_AUTHENTICATION`): "Edit user" instead of "Change password". */
  readonly externallyManagedAuth: boolean;
  /** Legacy `Grocy.CalendarFirstDayOfWeek` / `Grocy.CalendarShowWeekNumbers` (date pickers, calendars). */
  readonly calendar: CalendarSettings;
}

export interface CalendarSettings {
  /** 0 = Sunday … 6 = Saturday; the `en` locale default (Sunday) when the setting is empty. */
  readonly firstDayOfWeek: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  readonly showWeekNumbers: boolean;
}

/** `CALENDAR_FIRST_DAY_OF_WEEK` as moment's `dow` (legacy `Number.parseInt`, empty = locale default). */
export function calendarFirstDayOfWeek(value: unknown): CalendarSettings["firstDayOfWeek"] {
  const day = Number.parseInt(String(value ?? ""), 10);
  return day >= 0 && day <= 6 ? (day as CalendarSettings["firstDayOfWeek"]) : 0;
}

/**
 * The fallback user while no request context exists (P1-09 not wired yet): like
 * `SessionService::GetDefaultUser()` in the auth-bypass modes, user 1 with every permission.
 */
const FALLBACK_USER: RequestUser = {
  id: 1,
  username: "admin",
  first_name: null,
  last_name: null,
  display_name: "admin",
  picture_file_name: null,
};

/** Right-to-left UI locales (legacy: `he_IL`). English only today (ADR-011), kept for the `dir` attribute. */
export function textDirection(locale: string): "ltr" | "rtl" {
  return /^(he|ar|fa)(_|-|$)/i.test(locale) ? "rtl" : "ltr";
}

/**
 * Loads the shell data from the current request context. Without one (before P1-09 wraps page
 * rendering in `runWithRequestContext`) it uses the default user, all permissions and the legacy
 * default user settings.
 */
export const loadShellData = cache(async (): Promise<ShellData> => {
  const ctx = tryGetRequestContext();
  const config = ctx?.config ?? getConfig();
  const settings = config.settings;

  const userSettings: Record<string, UserSettingValue> = { ...DEFAULT_USER_SETTINGS };
  if (ctx) {
    for (const key of Object.keys(DEFAULT_USER_SETTINGS)) {
      userSettings[key] = await ctx.userSettings.get(key);
    }
  }

  const user = ctx ? ctx.user : FALLBACK_USER;
  const authenticated = ctx ? ctx.authenticated : true;
  const locale = ctx?.locale ?? "en";
  const disableAuth = phpTruthy(settings.DISABLE_AUTH);

  return {
    user,
    authenticated,
    permissions: ctx ? [...ctx.permissions] : (Object.values(PERMISSION) as PermissionName[]),
    featureFlags: serializeFeatureFlags(config),
    userSettings,
    locale,
    dir: textDirection(locale),
    entryPage: settings.ENTRY_PAGE,
    showUserMenu: authenticated && !config.isEmbeddedInstall && !disableAuth,
    externallyManagedAuth: authProviderName(settings.AUTH_CLASS) === "reverse-proxy",
    calendar: {
      firstDayOfWeek: calendarFirstDayOfWeek(settings.CALENDAR_FIRST_DAY_OF_WEEK),
      showWeekNumbers: phpTruthy(settings.CALENDAR_SHOW_WEEK_OF_YEAR),
    },
  };
});
