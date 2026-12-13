// Owner WP: P1-10
/**
 * Minimal sprintf for the legacy msgids (`%s`, `%d`, `%f`, `%.2f`, positional `%1$s`, `%%`).
 * Isomorphic: used by the server translator and by client components.
 */
export type SprintfArg = string | number;

const PLACEHOLDER = /%(?:(\d+)\$)?(?:\.(\d+))?([sdf%])/g;

/**
 * PHP's string conversion of a float (`precision = 14`): `0.1 + 0.2` gives `"0.3"`, `2.0` gives
 * `"2"`. Integers are printed as they are.
 */
export function phpNumberToString(value: number): string {
  if (Number.isInteger(value) || !Number.isFinite(value)) {
    return String(value);
  }
  return String(Number.parseFloat(value.toPrecision(14)));
}

function toText(arg: SprintfArg | undefined): string {
  if (arg === undefined) {
    return "";
  }
  return typeof arg === "number" ? phpNumberToString(arg) : arg;
}

function toNumber(arg: SprintfArg | undefined): number {
  if (arg === undefined) {
    return 0;
  }
  const value = typeof arg === "number" ? arg : Number.parseFloat(arg);
  return Number.isNaN(value) ? 0 : value;
}

/**
 * Substitutes placeholders like PHP `sprintf`/`vsprintf`. Sequential placeholders consume the
 * arguments in order; positional ones (`%2$s`) pick by index. A missing argument renders as an empty
 * string (`%s`) or `0` (`%d`, `%f`) instead of throwing.
 */
export function sprintf(format: string, ...args: SprintfArg[]): string {
  let next = 0;
  return format.replace(
    PLACEHOLDER,
    (_match, position: string | undefined, precision: string | undefined, type: string) => {
      if (type === "%") {
        return "%";
      }
      const arg = position === undefined ? args[next++] : args[Number(position) - 1];
      if (type === "d") {
        return String(Math.trunc(toNumber(arg)));
      }
      if (type === "f") {
        return toNumber(arg).toFixed(precision === undefined ? 6 : Number(precision));
      }
      return toText(arg);
    },
  );
}
