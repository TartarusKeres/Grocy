// Owner WP: P2-17
import "server-only";

/** PHP `is_numeric` (PHP 8: leading and trailing whitespace allowed). */
export function isPhpNumeric(value: unknown): boolean {
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value !== "string") return false;
  return /^[ \t\n\r\v\f]*[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?[ \t\n\r\v\f]*$/.test(value);
}

/** PHP `empty()` on a scalar. */
export function isPhpEmpty(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    value === false ||
    value === 0 ||
    value === "" ||
    value === "0"
  );
}

/**
 * PHP 8 loose `==` for the scalars plugins return (numbers, numeric strings, strings, null,
 * booleans): numeric operands compare as numbers, null equals `''`/0/false, else strict.
 */
export function phpLooseEquals(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || a === undefined || b === null || b === undefined) {
    const other = a === null || a === undefined ? b : a;
    // null converts to '' against strings and to false/0 otherwise
    return other === null || other === undefined || other === false || other === 0 || other === "";
  }
  if (typeof a === "boolean" || typeof b === "boolean") return phpBool(a) === phpBool(b);
  if (isPhpNumeric(a) && isPhpNumeric(b)) return Number(a) === Number(b);
  return String(a) === String(b);
}

/** PHP `(bool)` of a scalar. */
function phpBool(value: unknown): boolean {
  return !isPhpEmpty(value) && !(typeof value === "number" && Number.isNaN(value));
}
