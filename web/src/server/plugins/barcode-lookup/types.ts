// Owner WP: P2-17
import "server-only";

import type { TableRow, UserSettingValue } from "@/server/contracts";

/**
 * What a barcode lookup plugin gets besides the barcode. Port of the constructor arguments of
 * `BaseBarcodeLookupPlugin` (`$this->Locations`, `$this->QuantityUnits`, `$this->UserSettings`),
 * plus the `fetch` to use for HTTP (injectable, so tests replay recorded responses).
 */
export interface BarcodeLookupContext {
  /** Active locations, in id order (legacy `locations()->where('active = 1')`). */
  readonly locations: readonly TableRow<"locations">[];
  /** Active quantity units, in id order. */
  readonly quantityUnits: readonly TableRow<"quantity_units">[];
  /** All settings of the current user (`UsersService::GetUserSettings`: defaults + stored). */
  readonly userSettings: Readonly<Record<string, UserSettingValue>>;
  /** `fetch` for HTTP requests (the global one in production). */
  readonly fetch: typeof fetch;
}

/**
 * A barcode lookup plugin (port of `BaseBarcodeLookupPlugin`).
 *
 * `lookup` returns `null`/`undefined` when nothing was found, otherwise a plain object with the
 * product columns to create (`name`, `location_id`, `qu_id_purchase`, `qu_id_stock` required) and
 * the virtual properties `__qu_factor_purchase_to_stock`, `__barcode` (required) and
 * `__image_url` (optional). The output is validated by {@link lookupWithPlugin}. Throwing reports
 * the error message to the caller.
 */
export interface BarcodeLookupPlugin {
  /** Display name (legacy `PLUGIN_NAME`). */
  readonly name: string;
  lookup(barcode: string, context: BarcodeLookupContext): unknown;
}

/** Validated plugin output. */
export type BarcodeLookupResult = Record<string, unknown> & {
  name: unknown;
  location_id: unknown;
  qu_id_purchase: unknown;
  qu_id_stock: unknown;
  __qu_factor_purchase_to_stock: unknown;
  __barcode: unknown;
  __image_url?: unknown;
};
