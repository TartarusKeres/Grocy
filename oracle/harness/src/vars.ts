/**
 * `${name}` substitution in request paths, query values, headers and bodies.
 *
 * - A string that is exactly `${name}` is replaced by the variable's value with its type
 *   (a captured number stays a number in a JSON body).
 * - Inside a longer string the value is inserted as text.
 * - `$${` escapes a literal `${`.
 * - An unknown variable is an error, so typos do not silently send "${id}" to the server.
 */

export type Vars = Record<string, unknown>;

const WHOLE = /^\$\{([A-Za-z_][A-Za-z0-9_]*)\}$/;
const ANY = /\$?\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g;

function lookup(vars: Vars, name: string): unknown {
  if (!Object.hasOwn(vars, name)) {
    const known = Object.keys(vars).sort().join(", ") || "(none)";
    throw new Error(`Unknown variable \${${name}} (known: ${known})`);
  }
  return vars[name];
}

function asText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value === null || value === undefined) return "";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function substituteString(input: string, vars: Vars): string {
  return input.replace(ANY, (match, name: string) =>
    match.startsWith("$$") ? match.slice(1) : asText(lookup(vars, name)),
  );
}

export function substitute(value: unknown, vars: Vars): unknown {
  if (typeof value === "string") {
    const whole = WHOLE.exec(value);
    if (whole) return lookup(vars, whole[1]!);
    return substituteString(value, vars);
  }
  if (Array.isArray(value)) return value.map((v) => substitute(v, vars));
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, substitute(v, vars)]));
  }
  return value;
}
