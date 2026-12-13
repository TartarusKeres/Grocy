// Owner WP: P4-03
"use client";

import type { CalendarSettings } from "@/components/layout/shell-data";
import { useOptionalShell } from "@/components/providers/shell";

/** `en` locale defaults (Sunday first, as moment's `en`) used outside the app shell. */
export const DEFAULT_CALENDAR_SETTINGS: CalendarSettings = {
  firstDayOfWeek: 0,
  showWeekNumbers: true,
};

/** Legacy `Grocy.CalendarFirstDayOfWeek` / `Grocy.CalendarShowWeekNumbers`. */
export function useCalendarSettings(): CalendarSettings {
  return useOptionalShell()?.calendar ?? DEFAULT_CALENDAR_SETTINGS;
}

/**
 * Legacy `activateNumberPad => GROCY_FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_FIELD_NUMBER_PAD` (purchase,
 * inventory and stock entry forms): pass the result as `numberPad`.
 */
export function useBestBeforeNumberPad(): boolean {
  return useOptionalShell()?.featureFlags.STOCK_BEST_BEFORE_DATE_FIELD_NUMBER_PAD === true;
}
