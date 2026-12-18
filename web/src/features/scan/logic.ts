// Owner WP: ADD-001
/**
 * Pure logic of the quick scan page `/scan` (ADD-001, no legacy equivalent): the amount prefix,
 * the mode list, auto-book readiness per mode, the same-product increment and the session log.
 * Business rules (defaults, bodies, messages) come from the purchase, consume and
 * transfer/inventory features; this file only decides what the page does with a scan.
 */
import type { PermissionName } from "@/server/contracts/permissions";

export type ScanMode = "purchase" | "consume" | "transfer" | "inventory";

export interface ModeInfo {
  readonly mode: ScanMode;
  readonly label: string;
  /** Alt+<key> switches to this mode. */
  readonly key: "1" | "2" | "3" | "4";
  readonly permission: PermissionName;
}

export const MODES: readonly ModeInfo[] = [
  { mode: "purchase", label: "Purchase", key: "1", permission: "STOCK_PURCHASE" },
  { mode: "consume", label: "Consume", key: "2", permission: "STOCK_CONSUME" },
  { mode: "transfer", label: "Transfer", key: "3", permission: "STOCK_TRANSFER" },
  { mode: "inventory", label: "Inventory", key: "4", permission: "STOCK_INVENTORY" },
];

/**
 * The modes the user may use: permission per mode; Transfer also needs location tracking (the
 * sidebar hides `/transfer` without it).
 */
export function availableModes(
  permissions: ReadonlySet<PermissionName> | readonly PermissionName[],
  locationTracking: boolean,
): ScanMode[] {
  const has = (p: PermissionName) =>
    permissions instanceof Set
      ? permissions.has(p)
      : (permissions as readonly PermissionName[]).includes(p);
  return MODES.filter((m) => has(m.permission) && (m.mode !== "transfer" || locationTracking)).map(
    (m) => m.mode,
  );
}

/** The stored mode when the user may still use it, else the first available one. */
export function effectiveMode(
  stored: string | null,
  available: readonly ScanMode[],
): ScanMode | null {
  const found = available.find((m) => m === stored);
  return found ?? available[0] ?? null;
}

// --- scan input ------------------------------------------------------------------------------

export interface ParsedScan {
  /** The code or name to resolve (trimmed of the prefix only). */
  readonly code: string;
  /** Amount of the `<number>*` prefix, null without one. */
  readonly amount: number | null;
}

const PREFIX = /^(\d+(?:[.,]\d+)?)\*(.+)$/s;

/**
 * Splits the till-style amount prefix off a scan: `3*4006381333931` → amount 3. Only a number
 * followed by `*` at the very start counts; anything else (a code containing `*`, `*123`, `0*x`)
 * is passed through unchanged.
 */
export function parseScanInput(input: string): ParsedScan {
  const text = input.trim();
  const match = PREFIX.exec(text);
  if (match) {
    const amount = Number(match[1]!.replace(",", "."));
    if (Number.isFinite(amount) && amount > 0) return { code: match[2]!, amount };
  }
  return { code: text, amount: null };
}

/**
 * The amount after scanning the product of the open panel again: the current amount plus the
 * scan's prefix amount, else the barcode's default amount, else 1.
 */
export function incrementedAmount(
  current: number | null,
  prefixAmount: number | null,
  barcodeAmount: number | null,
): number {
  const step = prefixAmount ?? (barcodeAmount && barcodeAmount > 0 ? barcodeAmount : 1);
  return round((current ?? 0) + step);
}

function round(n: number): number {
  return Number(n.toFixed(6));
}

// --- auto booking ------------------------------------------------------------------------------

/** A panel field the page can focus and mark. */
export type PanelField =
  "amount" | "best_before_date" | "location_id" | "location_id_to" | "new_amount";

export interface ReadinessInput {
  readonly mode: ScanMode;
  /** The display amount in the panel (selected unit). */
  readonly amount: number | null;
  /** The amount in the stock unit. */
  readonly stockAmount: number | null;
  readonly tareWeightHandling: boolean;
  /** Best before tracking on (Purchase needs a due date then). */
  readonly bestBeforeTracking: boolean;
  readonly bestBeforeDate: string;
  readonly locationTracking: boolean;
  /** Consume: the location to consume from; Transfer: From. */
  readonly locationId: number | null;
  /** Transfer: To. */
  readonly toLocationId: number | null;
  /** Stock available at `locationId` (stock unit); null when unknown (no location tracking). */
  readonly available: number | null;
  /** Parent product: sub-products may be substituted, so no maximum. */
  readonly hasChilds: boolean;
}

export interface Blocker {
  readonly field: PanelField;
  readonly message: string;
}

export const NOT_IN_STOCK = "This product is not in stock";
export const NOT_ENOUGH_STOCK = "There is not enough stock for this amount";

/**
 * Whether a scan can be booked without the user (Auto on): `null` when every required value
 * could be defaulted, else the first field the user must fill. Inventory always needs a count.
 */
export function autoBookBlocker(input: ReadinessInput): Blocker | null {
  if (input.mode === "inventory") {
    return { field: "new_amount", message: "Enter the new stock amount" };
  }
  if (input.tareWeightHandling) {
    return {
      field: "amount",
      message: "Tare weight handling is enabled for this product: enter the weight",
    };
  }
  if (!input.amount || input.amount <= 0 || input.stockAmount === null) {
    return { field: "amount", message: "An amount is required" };
  }
  if (input.mode === "purchase") {
    if (input.bestBeforeTracking && !input.bestBeforeDate) {
      return { field: "best_before_date", message: "A due date is required" };
    }
    return null;
  }
  if (input.locationTracking && input.locationId === null) {
    return { field: "location_id", message: NOT_IN_STOCK };
  }
  if (!input.hasChilds && input.available !== null && input.stockAmount > input.available + 1e-9) {
    return {
      field: "amount",
      message: input.available <= 0 ? NOT_IN_STOCK : NOT_ENOUGH_STOCK,
    };
  }
  if (input.mode === "transfer" && input.toLocationId === null) {
    return { field: "location_id_to", message: "A location is required" };
  }
  return null;
}

// --- session log ---------------------------------------------------------------------------------

export interface LogRow {
  /** Local row id. */
  readonly id: string;
  /** ISO time of the booking. */
  readonly at: string;
  readonly mode: ScanMode | "open";
  readonly productId: number;
  readonly productName: string;
  /** "2 Packs" (already formatted). */
  readonly amount: string;
  readonly location: string | null;
  readonly transactionId: string;
  readonly undone: boolean;
}

export type LogAction =
  | { readonly type: "add"; readonly row: LogRow }
  | { readonly type: "undone"; readonly transactionId: string }
  | { readonly type: "clear" };

/** Rows kept in the session (oldest dropped). */
export const LOG_LIMIT = 200;

/** The session log reducer: newest first; Undo strikes a row through; Clear empties the list only. */
export function logReducer(rows: readonly LogRow[], action: LogAction): readonly LogRow[] {
  switch (action.type) {
    case "add":
      return [action.row, ...rows].slice(0, LOG_LIMIT);
    case "undone":
      return rows.map((r) =>
        r.transactionId === action.transactionId ? { ...r, undone: true } : r,
      );
    case "clear":
      return [];
  }
}

/** The newest row that can still be undone (Alt+Z). */
export function newestUndoable(rows: readonly LogRow[]): LogRow | null {
  return rows.find((r) => !r.undone && r.transactionId !== "") ?? null;
}

/** Parses the stored log; anything malformed counts as empty. */
export function parseLog(raw: string | null): readonly LogRow[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter(
      (r): r is LogRow =>
        typeof r === "object" &&
        r !== null &&
        typeof (r as LogRow).id === "string" &&
        typeof (r as LogRow).transactionId === "string" &&
        typeof (r as LogRow).productName === "string",
    );
  } catch {
    return [];
  }
}

// --- keyboard ----------------------------------------------------------------------------------

export type ShortcutAction =
  | { readonly type: "mode"; readonly mode: ScanMode }
  | { readonly type: "auto" }
  | { readonly type: "undo" }
  | { readonly type: "open" };

export interface KeyLike {
  readonly key: string;
  readonly code: string;
  readonly altKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
}

/**
 * The page shortcut of a key press, or null. Alt+1…4 (by physical key, so macOS Option
 * characters still work), Alt+A, Alt+Z, Alt+O anywhere; O alone only outside text fields.
 */
export function shortcutOf(e: KeyLike, inTextField: boolean): ShortcutAction | null {
  if (e.ctrlKey || e.metaKey) return null;
  if (e.altKey) {
    const digit = /^Digit([1-4])$/.exec(e.code)?.[1];
    const mode = MODES.find((m) => m.key === digit);
    if (mode) return { type: "mode", mode: mode.mode };
    if (e.code === "KeyA") return { type: "auto" };
    if (e.code === "KeyZ") return { type: "undo" };
    if (e.code === "KeyO") return { type: "open" };
    return null;
  }
  if (!inTextField && e.key.toLowerCase() === "o") return { type: "open" };
  return null;
}

export const KEYBOARD_MAP: readonly (readonly [string, string])[] = [
  ["Alt+1 … Alt+4", "Switch mode"],
  ["Alt+A", "Auto on/off"],
  ["Enter", "Book (in an empty scan field or a panel field)"],
  ["Esc", "Clear the panel"],
  ["O / Alt+O", "Mark as opened (Consume)"],
  ["Alt+Z", "Undo the newest booking"],
  ["3*<code>", "Book an amount of 3"],
];

/** Codes read by the camera are ignored for this long after they were read. */
export const CAMERA_REPEAT_MS = 2000;

/** Whether a camera read repeats the last one within the guard time. */
export function isCameraRepeat(
  last: { readonly code: string; readonly at: number } | null,
  code: string,
  now: number,
): boolean {
  return last !== null && last.code === code && now - last.at < CAMERA_REPEAT_MS;
}
