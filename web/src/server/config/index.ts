import "server-only";

import type { Config, FeatureFlag } from "@/server/contracts";
import { createLogger } from "@/server/log";
import { loadConfig, type LoadedConfig } from "./load";

// Owner WP: P1-03

export {
  DEFAULT_SETTINGS,
  DEFAULT_USER_SETTINGS,
  FORCED_OFF_FEATURE_FLAGS,
  SETTING_NAMES,
} from "./defaults";
export {
  checkPrerequisites,
  loadConfig,
  resolveDataPath,
  type LoadConfigOptions,
  type LoadedConfig,
  type PrerequisiteOptions,
  type SettingSource,
} from "./load";
export { externalSettingValue, parseExternalValue, phpTruthy } from "./parse";
export {
  ALLOWED_ENTRY_PAGES,
  InvalidConfigError,
  authProviderName,
  validateConfig,
} from "./validate";

let loaded: LoadedConfig | undefined;

/** The process-wide configuration, loaded and validated on first use. Fails fast when invalid. */
export function getConfig(): Config {
  if (!loaded) {
    loaded = loadConfig();
    const logger = createLogger("config");
    for (const warning of loaded.warnings) logger.warn(warning);
  }
  return loaded.config;
}

/** Drops the cached configuration (tests, hot reload). */
export function resetConfigForTests(): void {
  loaded = undefined;
}

/** `isFeatureEnabled("STOCK_PRICE_TRACKING")` against the process-wide configuration. */
export function isFeatureEnabled(flag: FeatureFlag): boolean {
  return getConfig().isFeatureEnabled(flag);
}

/** Every feature flag as a plain boolean map, safe to pass to client components (JSON). */
export function serializeFeatureFlags(config: Config = getConfig()): Record<FeatureFlag, boolean> {
  const flags: Record<string, boolean> = {};
  for (const key of Object.keys(config.settings)) {
    if (key.startsWith("FEATURE_FLAG_")) {
      const flag = key.slice("FEATURE_FLAG_".length) as FeatureFlag;
      flags[flag] = config.isFeatureEnabled(flag);
    }
  }
  return flags as Record<FeatureFlag, boolean>;
}
