import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import { parsePath } from "./jsonpath.ts";

/** Default fake instant of the legacy runner (oracle/legacy-runner, ORACLE_NOW). */
export const DEFAULT_NOW = "2026-01-15 12:00:00";

const jsonPath = z.string().refine(
  (expr) => {
    try {
      parsePath(expr);
      return true;
    } catch {
      return false;
    }
  },
  { message: "invalid JSONPath (supported: $, .key, ['key'], [0], [*], .*, ..key)" },
);

const capturePath = z.union([
  jsonPath,
  z.string().regex(/^header:[A-Za-z0-9-]+$/, "use $.json.path or header:<name>"),
]);

/**
 * How a request authenticates.
 * - "default": the target's API key in the GROCY-API-KEY header
 * - "none": no credentials
 * - { apiKey, in }: an explicit API key (default: the target's key, `${apiKey}`), sent as header or
 *   as the GROCY-API-KEY query parameter
 * - { user, password }: log in through POST /login and send the session cookie
 */
export const authSchema = z.union([
  z.literal("default"),
  z.literal("none"),
  z
    .object({
      apiKey: z.string().default("${apiKey}"),
      in: z.enum(["header", "query"]).default("header"),
    })
    .strict(),
  z.object({ user: z.string().min(1), password: z.string() }).strict(),
]);
export type Auth = z.infer<typeof authSchema>;

const scalar = z.union([z.string(), z.number(), z.boolean()]);

const unorderedSchema = z.union([z.boolean(), z.array(jsonPath)]);

export const stepSchema = z
  .object({
    name: z.string().optional(),
    method: z
      .string()
      .transform((m) => m.toUpperCase())
      .pipe(z.enum(["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"])),
    path: z.string().startsWith("/"),
    query: z.record(z.string(), z.union([scalar, z.array(scalar)])).optional(),
    headers: z.record(z.string(), z.string()).optional(),
    body: z.unknown().optional(),
    rawBody: z.string().optional(),
    bodyFile: z.string().optional(),
    auth: authSchema.optional(),
    expect: z.object({ status: z.number().int().optional() }).strict().optional(),
    capture: z.record(z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/), capturePath).optional(),
    mask: z.array(jsonPath).optional(),
    unordered: unorderedSchema.optional(),
    compareHeaders: z.array(z.string()).optional(),
    binary: z.enum(["auto", "hash", "type"]).optional(),
  })
  .strict()
  .refine(
    (s) => [s.body, s.rawBody, s.bodyFile].filter((b) => b !== undefined).length <= 1,
    "use only one of body, rawBody and bodyFile",
  );
export type Step = z.infer<typeof stepSchema>;

export const afterStateSchema = z.union([
  z.string().regex(/^[a-z_]+$/),
  z
    .object({
      entity: z.string().regex(/^[a-z_]+$/),
      query: z.record(z.string(), z.union([scalar, z.array(scalar)])).optional(),
      mask: z.array(jsonPath).optional(),
      unordered: unorderedSchema.optional(),
    })
    .strict(),
]);
export type AfterState = z.infer<typeof afterStateSchema>;

export const scenarioSchema = z
  .object({
    name: z.string().optional(),
    description: z.string().optional(),
    fixture: z.string().min(1),
    now: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/, "format YYYY-MM-DD HH:MM:SS")
      .default(DEFAULT_NOW),
    env: z.record(z.string().regex(/^GROCY_[A-Z0-9_]+$/), z.string()).optional(),
    auth: authSchema.default("default"),
    mask: z.array(jsonPath).optional(),
    steps: z.array(stepSchema).min(1),
    afterState: z.array(afterStateSchema).optional(),
  })
  .strict();
export type Scenario = z.infer<typeof scenarioSchema>;

export interface LoadedScenario {
  /** Absolute path of the YAML file. */
  file: string;
  /** sha256 of the file content; the golden file stores it to detect stale recordings. */
  sha256: string;
  scenario: Scenario;
}

export function parseScenario(text: string, file = "<inline>"): Scenario {
  let raw: unknown;
  try {
    raw = parseYaml(text);
  } catch (err) {
    throw new Error(`${file}: invalid YAML: ${(err as Error).message}`, { cause: err });
  }
  const result = scenarioSchema.safeParse(raw);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("\n");
    throw new Error(`${file}: invalid scenario:\n${issues}`);
  }
  return result.data;
}

export async function loadScenario(file: string): Promise<LoadedScenario> {
  const text = await readFile(file, "utf8");
  return {
    file,
    sha256: createHash("sha256").update(text).digest("hex"),
    scenario: parseScenario(text, file),
  };
}

export function stepLabel(step: Step, index: number): string {
  return `#${index + 1} ${step.name ?? `${step.method} ${step.path}`}`;
}

export function afterStateLabel(item: AfterState): string {
  if (typeof item === "string") return item;
  if (!item.query) return item.entity;
  const q = Object.entries(item.query)
    .map(([k, v]) => `${k}=${Array.isArray(v) ? v.join(",") : String(v)}`)
    .join("&");
  return `${item.entity}?${q}`;
}
