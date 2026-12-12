import "server-only";

// Owner WP: P1-03

/**
 * Port of `ExternalSettingValue` (helpers/extensions.php): trailing CR/LF are removed, the strings
 * `true`/`false` (case-insensitive) become booleans, anything else stays the raw string.
 */
export function externalSettingValue(value: string): string | boolean {
  const trimmed = value.replace(/[\r\n]+$/, "");
  const lower = trimmed.toLowerCase();
  if (lower === "true") return true;
  if (lower === "false") return false;
  return trimmed;
}

/**
 * Parses a raw external value (override file or environment variable) for a setting whose default
 * is `fallback`. Legacy keeps raw strings; the new system additionally understands the types the
 * defaults imply, so `DEFAULT_PERMISSIONS=ADMIN,STOCK` or a JSON object for `LABEL_PRINTER_PARAMS`
 * work from a text file:
 *
 * - boolean (`true`/`false`) as in legacy;
 * - integer-like text for a numeric default becomes a number;
 * - a list default accepts a JSON array or a comma-separated list;
 * - an object default accepts a JSON object;
 * - everything else stays the raw string (like legacy), including unparseable JSON.
 */
export function parseExternalValue(raw: string, fallback: unknown): unknown {
  const base = externalSettingValue(raw);
  if (typeof base === "boolean") return base;

  if (typeof fallback === "number" && /^-?\d+$/.test(base.trim())) {
    return Number(base.trim());
  }

  if (Array.isArray(fallback)) {
    const text = base.trim();
    if (text.startsWith("[")) {
      const parsed = tryJson(text);
      if (Array.isArray(parsed)) return parsed.map(String);
      return base;
    }
    if (text === "") return [];
    return text
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part !== "");
  }

  if (fallback !== null && typeof fallback === "object") {
    const parsed = tryJson(base.trim());
    if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
    return base;
  }

  return base;
}

/** Normalises a value that came from `config.json` (already typed): only strings are re-parsed. */
export function parseJsonValue(value: unknown, fallback: unknown): unknown {
  return typeof value === "string" ? parseExternalValue(value, fallback) : value;
}

function tryJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** PHP truthiness of a setting value (`if (GROCY_FEATURE_FLAG_X)`): `""`, `"0"`, `0`, `[]`, `false`. */
export function phpTruthy(value: unknown): boolean {
  if (typeof value === "string") return value !== "" && value !== "0";
  if (Array.isArray(value)) return value.length > 0;
  if (value !== null && typeof value === "object") return Object.keys(value).length > 0;
  return Boolean(value);
}

/** PHP `is_numeric` for settings values. */
export function isNumeric(value: unknown): boolean {
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "string") return false;
  return /^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*$/.test(value);
}
