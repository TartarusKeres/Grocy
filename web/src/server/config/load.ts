import "server-only";

import { existsSync, readFileSync } from "node:fs";
import { access, constants, mkdir } from "node:fs/promises";
import path from "node:path";

import type {
  Config,
  FeatureFlag,
  GrocyMode,
  GrocySettings,
  SettingName,
} from "@/server/contracts";
import {
  DEFAULT_SETTINGS,
  DEFAULT_USER_SETTINGS,
  FORCED_OFF_FEATURE_FLAGS,
  SETTING_NAMES,
} from "./defaults";
import { parseExternalValue, parseJsonValue, phpTruthy } from "./parse";
import { InvalidConfigError, validateConfig } from "./validate";

// Owner WP: P1-03

/** Where a setting value came from, highest precedence first (ADR-009). */
export type SettingSource = "settingoverride" | "environment" | "config.json" | "default";

export interface LoadConfigOptions {
  /** Defaults to `process.env`. */
  readonly env?: Readonly<Record<string, string | undefined>>;
  /** Repository root, used for the development defaults (`<root>/data`, `<root>/localization`). */
  readonly repoRoot?: string;
  /** Whether the process runs in Docker (data path `/data`). Defaults to a `/.dockerenv` check. */
  readonly inDocker?: boolean;
}

export interface LoadedConfig {
  readonly config: Config;
  readonly sources: Readonly<Record<SettingName, SettingSource>>;
  /** Startup warnings (obsolete or forced settings, unknown keys in config.json). */
  readonly warnings: readonly string[];
}

/** Default repo root: `web/` is the working directory of the Next.js app, the repo is its parent. */
function defaultRepoRoot(): string {
  return path.resolve(process.cwd(), "..");
}

/**
 * Resolves `GROCY_DATAPATH`. Precedence: env, legacy `embedded.txt` marker, `/data` in Docker,
 * `<repo>/data` during development.
 */
export function resolveDataPath(options: LoadConfigOptions = {}): string {
  const env = options.env ?? process.env;
  const root = options.repoRoot ?? defaultRepoRoot();
  const fromEnv = env.GROCY_DATAPATH;
  if (fromEnv !== undefined && fromEnv !== "") return path.resolve(fromEnv);
  const embedded = path.join(root, "embedded.txt");
  if (existsSync(embedded)) {
    const value = readFileSync(embedded, "utf8").trim();
    if (value !== "") return path.resolve(root, value);
  }
  const inDocker = options.inDocker ?? existsSync("/.dockerenv");
  return inDocker ? "/data" : path.join(root, "data");
}

function readConfigJson(dataPath: string): Record<string, unknown> {
  const file = path.join(dataPath, "config.json");
  if (!existsSync(file)) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new InvalidConfigError(
      `${file} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new InvalidConfigError(`${file} must contain a JSON object of settings`);
  }
  return parsed as Record<string, unknown>;
}

function readOverrideFile(dataPath: string, name: string): string | undefined {
  const file = path.join(dataPath, "settingoverrides", `${name}.txt`);
  if (!existsSync(file)) return undefined;
  return readFileSync(file, "utf8");
}

/** Resolves one setting by the ADR-009 precedence. */
function resolveValue(
  name: string,
  fallback: unknown,
  dataPath: string,
  env: Readonly<Record<string, string | undefined>>,
  json: Record<string, unknown>,
): { value: unknown; source: SettingSource } {
  const override = readOverrideFile(dataPath, name);
  if (override !== undefined) {
    return { value: parseExternalValue(override, fallback), source: "settingoverride" };
  }
  const fromEnv = env[`GROCY_${name}`];
  if (fromEnv !== undefined) {
    return { value: parseExternalValue(fromEnv, fallback), source: "environment" };
  }
  if (Object.hasOwn(json, name)) {
    return { value: parseJsonValue(json[name], fallback), source: "config.json" };
  }
  return { value: fallback, source: "default" };
}

/**
 * Loads and validates the configuration (port of `Setting()` + `ConfigurationValidator`).
 * Pure with respect to the process: pass `env` and `repoRoot` in tests.
 */
export function loadConfig(options: LoadConfigOptions = {}): LoadedConfig {
  const env = options.env ?? process.env;
  const dataPath = resolveDataPath(options);
  const json = readConfigJson(dataPath);
  const warnings: string[] = [];

  const settings: Record<string, unknown> = {};
  const sources: Record<string, SettingSource> = {};
  for (const name of SETTING_NAMES) {
    const { value, source } = resolveValue(name, DEFAULT_SETTINGS[name], dataPath, env, json);
    settings[name] = value;
    sources[name] = source;
  }

  for (const key of Object.keys(json)) {
    if (!(SETTING_NAMES as readonly string[]).includes(key)) {
      warnings.push(`Unknown setting "${key}" in config.json is ignored`);
    }
  }

  // ADR-009: obsolete, accepted and ignored.
  if (sources.DISABLE_URL_REWRITING !== "default") {
    warnings.push("DISABLE_URL_REWRITING is obsolete and has no effect");
  }

  // ADR-011: dropped features are forced off, `DEFAULT_LOCALE` is fixed.
  for (const flag of FORCED_OFF_FEATURE_FLAGS) {
    const key = `FEATURE_FLAG_${flag}`;
    if (sources[key] !== "default" && phpTruthy(settings[key])) {
      warnings.push(`FEATURE_FLAG_${flag} belongs to a dropped feature and stays disabled`);
    }
    settings[key] = false;
  }

  const typed = settings as unknown as GrocySettings;

  const userSettings: Record<string, unknown> = { ...DEFAULT_USER_SETTINGS };
  const root = options.repoRoot ?? defaultRepoRoot();
  const hint = `Check your settings: ${path.join(dataPath, "config.json")}, GROCY_<NAME> environment variables or ${path.join(dataPath, "settingoverrides")}. Defaults are listed in config-dist.php.`;
  validateConfig(typed, userSettings, hint);

  const mongodb = resolveValue(
    "MONGODB_URI",
    "mongodb://127.0.0.1:27017/grocy?replicaSet=rs0",
    dataPath,
    env,
    json,
  );
  const localization = resolveValue(
    "LOCALIZATION_PATH",
    path.join(root, "localization"),
    dataPath,
    env,
    json,
  );
  const embeddedRaw = env.GROCY_IS_EMBEDDED_INSTALL;
  const isEmbeddedInstall =
    embeddedRaw !== undefined
      ? phpTruthy(parseExternalValue(embeddedRaw, false))
      : existsSync(path.join(root, "embedded.txt"));

  const config: Config = {
    settings: typed,
    mode: typed.MODE as GrocyMode,
    dataPath,
    mongodbUri: String(mongodb.value),
    localizationPath: path.resolve(String(localization.value)),
    isEmbeddedInstall,
    isFeatureEnabled: (flag: FeatureFlag) => phpTruthy(typed[`FEATURE_FLAG_${flag}`]),
  };

  return { config, sources: sources as Record<SettingName, SettingSource>, warnings };
}

export interface PrerequisiteOptions {
  /**
   * Hook for the MongoDB replica-set check (transactions need a replica set). P1-04 supplies the
   * implementation that talks to the server; it throws a readable error on failure.
   */
  readonly checkMongo?: (mongodbUri: string) => Promise<void>;
}

/**
 * Port of `PrerequisiteChecker` without the PHP/SQLite checks: creates the data and `storage`
 * directories, verifies they are writable, then runs the MongoDB hook.
 */
export async function checkPrerequisites(
  config: Config,
  options: PrerequisiteOptions = {},
): Promise<void> {
  for (const dir of [config.dataPath, path.join(config.dataPath, "storage")]) {
    try {
      await mkdir(dir, { recursive: true });
      await access(dir, constants.W_OK);
    } catch {
      throw new InvalidConfigError(`Data directory "${dir}" is not writable`);
    }
  }
  await options.checkMongo?.(config.mongodbUri);
}
