import type { DecodedBody } from "./decode.ts";
import { query, type PathKey } from "./jsonpath.ts";

/** Replacement for values that are volatile or secret. */
export const MASK = "<masked>";
/** Replacement for `row_created_timestamp` values of rows created while the scenario ran. */
export const CREATED_MASK = "<created-during-scenario>";
/** Replacement for the target's own origin (`http://host:port`) inside strings. */
export const BASE_URL_MASK = "<base-url>";

/**
 * Keys whose values are masked wherever they occur (unless null): secrets and
 * implementation-specific details (ADR-003 accepted difference 1: `error_details`).
 */
export const MASKED_KEYS: ReadonlySet<string> = new Set([
  "error_details",
  "api_key",
  "session_key",
  "token",
  "access_token",
]);

const DATETIME = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}/;

export interface MaskContext {
  /** Scenario instant (`YYYY-MM-DD HH:MM:SS`). */
  now: string;
  /** Origins of the target, replaced by BASE_URL_MASK. */
  origins: string[];
  /** Literal secrets (API keys) replaced by MASK wherever they occur in strings. */
  secrets: string[];
  /** Extra JSONPath masks from the scenario and the step. */
  paths: string[];
}

export function maskString(value: string, ctx: MaskContext): string {
  let out = value;
  for (const origin of ctx.origins) {
    if (origin) out = out.split(origin).join(BASE_URL_MASK);
  }
  for (const secret of ctx.secrets) {
    if (secret) out = out.split(secret).join(MASK);
  }
  // iCal sharing links and similar: ...?secret=<token>
  out = out.replace(/([?&]secret=)[^&"'\s<>]+/g, `$1${MASK}`);
  return out;
}

function maskTree(value: unknown, key: PathKey | null, ctx: MaskContext): unknown {
  if (typeof key === "string" && MASKED_KEYS.has(key) && value !== null) return MASK;
  if (key === "row_created_timestamp" && typeof value === "string" && DATETIME.test(value)) {
    // Rows from the fixture are older than the scenario instant; rows created by the scenario get
    // the (fake) current time, which differs between implementations below second resolution.
    return value.replace("T", " ").slice(0, 19) >= ctx.now ? CREATED_MASK : value;
  }
  if (typeof value === "string") return maskString(value, ctx);
  if (Array.isArray(value)) return value.map((v, i) => maskTree(v, i, ctx));
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, maskTree(v, k, ctx)]));
  }
  return value;
}

function setAt(root: unknown, path: PathKey[], replacement: unknown): unknown {
  if (path.length === 0) return replacement;
  let node = root as Record<PathKey, unknown>;
  for (const key of path.slice(0, -1)) node = node[key] as Record<PathKey, unknown>;
  node[path.at(-1)!] = replacement;
  return root;
}

/** Applies all masking rules to a JSON value. Returns a new value. */
export function maskJson(value: unknown, ctx: MaskContext): unknown {
  let out = maskTree(value, null, ctx);
  for (const pattern of ctx.paths) {
    for (const match of query(out, pattern)) out = setAt(out, match.path, MASK);
  }
  return out;
}

export function maskBody(body: DecodedBody, ctx: MaskContext): DecodedBody {
  switch (body.kind) {
    case "json":
      return { kind: "json", value: maskJson(body.value, ctx) };
    case "text":
      return { kind: "text", value: maskString(body.value, ctx) };
    case "ics":
      return {
        kind: "ics",
        calendar: maskJson(body.calendar, ctx) as Record<string, string>,
        events: maskJson(body.events, ctx) as Array<Record<string, string>>,
      };
    default:
      return body;
  }
}

export function maskHeaders(
  headers: Record<string, string>,
  ctx: MaskContext,
): Record<string, string> {
  return Object.fromEntries(Object.entries(headers).map(([k, v]) => [k, maskString(v, ctx)]));
}
