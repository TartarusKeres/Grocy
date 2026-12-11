import { readFile } from "node:fs/promises";
import path from "node:path";
import { decodeBody, normalizeContentType, type DecodedBody } from "./decode.ts";
import { buildUrl, CookieJar, send, type Query, type RawResponse } from "./http.ts";
import { getOne } from "./jsonpath.ts";
import { maskBody, maskHeaders, maskString, type MaskContext } from "./normalize.ts";
import { repoRelative } from "./paths.ts";
import {
  afterStateLabel,
  stepLabel,
  type Auth,
  type LoadedScenario,
  type Scenario,
  type Step,
} from "./scenario.ts";
import type { TargetSession } from "./targets.ts";
import { substitute, substituteString, type Vars } from "./vars.ts";

/** Version of the golden file layout. */
export const GOLDEN_FORMAT = 1;

/** Response headers recorded for every step (when present). Others via `compareHeaders`. */
export const DEFAULT_HEADERS = [
  "content-type",
  "content-disposition",
  "cache-control",
  "location",
  "access-control-allow-origin",
  "access-control-allow-methods",
  "access-control-allow-headers",
];

/** Name of the API key header and query parameter (legacy default, setting API_KEY_HEADER). */
export const API_KEY_HEADER = "GROCY-API-KEY";

export interface RecordedResponse {
  status: number;
  headers: Record<string, string>;
  body: DecodedBody;
}

export interface StepRecord {
  name: string;
  request: { method: string; url: string };
  response: RecordedResponse;
}

/** The content of a golden file, and what a verify run produces for comparison. */
export interface RunRecord {
  format: number;
  scenario: string;
  scenarioSha256: string;
  fixture: string;
  now: string;
  env?: Record<string, string>;
  steps: StepRecord[];
  afterState?: Record<string, RecordedResponse>;
}

export interface RunResult {
  record: RunRecord;
  /** Failed `expect`s, failed captures, errors. A recording with problems is not written. */
  problems: string[];
}

interface RunState {
  scenario: Scenario;
  session: TargetSession;
  vars: Vars;
  maskCtx: (extra?: string[]) => MaskContext;
  jars: Map<string, CookieJar>;
  scenarioDir: string;
}

function originOf(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return url;
  }
}

/** Runs one scenario against a target that has already been reset. */
export async function runScenario(
  loaded: LoadedScenario,
  session: TargetSession,
): Promise<RunResult> {
  const { scenario } = loaded;
  const origin = originOf(session.baseUrl);
  const state: RunState = {
    scenario,
    session,
    vars: { apiKey: session.apiKey ?? "", now: scenario.now, today: scenario.now.slice(0, 10) },
    maskCtx: (extra = []) => ({
      now: scenario.now,
      origins: [origin, session.baseUrl.replace(/\/+$/, "")].filter(
        (o, i, a) => a.indexOf(o) === i,
      ),
      secrets: session.apiKey ? [session.apiKey] : [],
      paths: [...(scenario.mask ?? []), ...extra],
    }),
    jars: new Map(),
    scenarioDir: path.dirname(loaded.file),
  };

  const record: RunRecord = {
    format: GOLDEN_FORMAT,
    scenario: repoRelative(loaded.file),
    scenarioSha256: loaded.sha256,
    fixture: scenario.fixture,
    now: scenario.now,
    ...(scenario.env && Object.keys(scenario.env).length > 0 ? { env: scenario.env } : {}),
    steps: [],
  };
  const problems: string[] = [];

  for (const [index, step] of scenario.steps.entries()) {
    const label = stepLabel(step, index);
    try {
      record.steps.push(await runStep(state, step, label, problems));
    } catch (err) {
      problems.push(`${label}: ${(err as Error).message}`);
      break; // later steps usually depend on this one
    }
  }

  if (scenario.afterState && problems.length === 0) {
    record.afterState = {};
    for (const item of scenario.afterState) {
      const entity = typeof item === "string" ? item : item.entity;
      const query = typeof item === "string" ? undefined : (item.query as Query | undefined);
      const url = buildUrl(session.baseUrl, `/api/objects/${entity}`, query);
      const res = await sendWithAuth(state, "GET", url, {}, undefined, scenario.auth);
      const extraMask = typeof item === "string" ? [] : (item.mask ?? []);
      record.afterState[afterStateLabel(item)] = toRecorded(res, state.maskCtx(extraMask), []);
    }
  }
  return { record, problems };
}

async function runStep(
  state: RunState,
  step: Step,
  label: string,
  problems: string[],
): Promise<StepRecord> {
  const { session, vars } = state;
  const pathPart = substituteString(step.path, vars);
  const query = step.query ? (substitute(step.query, vars) as Query) : undefined;
  const headers = step.headers ? (substitute(step.headers, vars) as Record<string, string>) : {};
  let body: string | Uint8Array | undefined;
  if (step.body !== undefined) {
    body = JSON.stringify(substitute(step.body, vars));
    if (!Object.keys(headers).some((h) => h.toLowerCase() === "content-type")) {
      headers["Content-Type"] = "application/json";
    }
  } else if (step.rawBody !== undefined) {
    body = substituteString(step.rawBody, vars);
  } else if (step.bodyFile !== undefined) {
    body = new Uint8Array(await readFile(path.resolve(state.scenarioDir, step.bodyFile)));
  }

  const url = buildUrl(session.baseUrl, pathPart, query);
  const auth = step.auth ?? state.scenario.auth;
  const res = await sendWithAuth(state, step.method, url, headers, body, auth);
  const maskCtx = state.maskCtx(step.mask ?? []);

  if (step.expect?.status !== undefined && res.status !== step.expect.status) {
    problems.push(
      `${label}: expected status ${step.expect.status}, got ${res.status}${briefBody(res)}`,
    );
  }

  const decoded = decodeBody(res.bytes, res.headers["content-type"] ?? null);
  for (const [name, source] of Object.entries(step.capture ?? {})) {
    let value: unknown;
    if (source.startsWith("header:")) {
      value = res.headers[source.slice("header:".length).toLowerCase()];
    } else if (decoded.kind === "json") {
      value = getOne(decoded.value, source);
    }
    if (value === undefined) {
      throw new Error(`capture ${name}: ${source} not found in the response${briefBody(res)}`);
    }
    vars[name] = value;
  }

  const relativeUrl = url.slice(session.baseUrl.replace(/\/+$/, "").length);
  return {
    name: label,
    request: { method: step.method, url: maskString(relativeUrl, maskCtx) },
    response: toRecorded(res, maskCtx, step.compareHeaders ?? [], decoded),
  };
}

function briefBody(res: RawResponse): string {
  const text = new TextDecoder().decode(res.bytes.slice(0, 300)).trim();
  return text ? ` (body: ${text}${res.bytes.length > 300 ? "…" : ""})` : "";
}

function toRecorded(
  res: RawResponse,
  maskCtx: MaskContext,
  extraHeaders: string[],
  decoded = decodeBody(res.bytes, res.headers["content-type"] ?? null),
): RecordedResponse {
  const headers: Record<string, string> = {};
  for (const name of [...DEFAULT_HEADERS, ...extraHeaders.map((h) => h.toLowerCase())]) {
    const value = res.headers[name];
    if (value === undefined) continue;
    headers[name] = name === "content-type" ? (normalizeContentType(value) ?? "") : value.trim();
  }
  return {
    status: res.status,
    headers: maskHeaders(headers, maskCtx),
    body: maskBody(decoded, maskCtx),
  };
}

async function sendWithAuth(
  state: RunState,
  method: string,
  url: string,
  headers: Record<string, string>,
  body: string | Uint8Array | undefined,
  auth: Auth,
): Promise<RawResponse> {
  const h = { ...headers };
  let finalUrl = url;
  let jar: CookieJar | null = null;
  if (auth === "default") {
    if (state.session.apiKey) h[API_KEY_HEADER] = state.session.apiKey;
  } else if (auth === "none") {
    // no credentials
  } else if ("apiKey" in auth) {
    const key = substituteString(auth.apiKey, state.vars);
    if (auth.in === "query") finalUrl = buildUrl(url, "", { [API_KEY_HEADER]: key });
    else h[API_KEY_HEADER] = key;
  } else {
    jar = await login(state, auth.user, auth.password);
    const cookie = jar.header();
    if (cookie) h.Cookie = cookie;
  }
  const res = await send({ method, url: finalUrl, headers: h, body });
  jar?.store(res.setCookies);
  return res;
}

/** Logs in through the UI login form (POST /login) and keeps the session cookies per user. */
async function login(state: RunState, user: string, password: string): Promise<CookieJar> {
  const existing = state.jars.get(user);
  if (existing) return existing;
  const jar = new CookieJar();
  const res = await send({
    method: "POST",
    url: buildUrl(state.session.baseUrl, "/login"),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ username: user, password }).toString(),
  });
  jar.store(res.setCookies);
  const location = res.headers.location ?? "";
  if (res.status !== 302 || location.includes("invalid") || jar.header() === null) {
    throw new Error(`login as "${user}" failed (status ${res.status}, location "${location}")`);
  }
  state.jars.set(user, jar);
  return jar;
}
