// Owner WP: P4-02
"use client";

import { boolVal } from "@/components/layout/night-mode";
import { useUserSettings } from "@/components/providers/user-settings";

import { decimalsForKind, type NumberKind } from "./number";

/** Decimal places for a kind from the user settings, and the auto decimal separator flag. */
export function useNumberSettings(kind: NumberKind): {
  decimals: number;
  autoDecimalSeparator: boolean;
} {
  const { settings } = useUserSettings();
  return {
    decimals: decimalsForKind(kind, settings),
    autoDecimalSeparator:
      kind === "price" && boolVal(settings.stock_auto_decimal_separator_prices ?? null),
  };
}
