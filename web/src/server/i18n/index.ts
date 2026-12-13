import "server-only";

// Owner WP: P1-10
/**
 * Server side of the English-only strings and formatting (ADR-011): no `.po` catalogues, no
 * locale resolution (`ctx.locale` is always `en`).
 */
import type { RequestContext, Translator } from "@/server/contracts";
import { serverTranslator } from "@/i18n";
import { DEFAULT_FORMAT_OPTIONS, type FormatOptions } from "@/lib/format";

/** Port of `LocalizationService` (`__t`, `__n`) for server code; English pass-through. */
export function getTranslator(_ctx?: Pick<RequestContext, "locale">): Translator {
  return serverTranslator;
}

function toInteger(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number.parseInt(String(value), 10);
  return Number.isFinite(n) ? n : fallback;
}

/** `FormatOptions` for `@/lib/format` from the config (`CURRENCY`, `ENERGY_UNIT`) and user settings. */
export async function getFormatOptions(
  ctx: Pick<RequestContext, "config" | "userSettings">,
): Promise<FormatOptions> {
  const [amounts, pricesDisplay, pricesInput] = await Promise.all([
    ctx.userSettings.get("stock_decimal_places_amounts"),
    ctx.userSettings.get("stock_decimal_places_prices_display"),
    ctx.userSettings.get("stock_decimal_places_prices_input"),
  ]);
  return {
    currency: String(ctx.config.settings.CURRENCY || DEFAULT_FORMAT_OPTIONS.currency),
    energyUnit: String(ctx.config.settings.ENERGY_UNIT),
    decimalPlacesAmounts: toInteger(amounts, DEFAULT_FORMAT_OPTIONS.decimalPlacesAmounts),
    decimalPlacesPricesDisplay: toInteger(
      pricesDisplay,
      DEFAULT_FORMAT_OPTIONS.decimalPlacesPricesDisplay,
    ),
    decimalPlacesPricesInput: toInteger(
      pricesInput,
      DEFAULT_FORMAT_OPTIONS.decimalPlacesPricesInput,
    ),
  };
}
