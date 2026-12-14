import "server-only";

import type { Clock } from "./clock";
import type { Config, FeatureFlag, GrocyMode, GrocySettings } from "./config";
import type { PermissionName } from "./permissions";
import type {
  RequestContext,
  RequestUser,
  UserSettingValue,
  UserSettingsReader,
} from "./request-context";

/**
 * Minimal in-memory implementations of the contracts for **unit tests** of foundation code that
 * must not depend on P1-03/P1-09 yet (query engine, translator, formatting, …).
 * Integration tests use the real modules and the fixtures (P1-12). Never use this in app code.
 */

/** The instant all oracle fixtures are frozen at (P0-01 default `ORACLE_NOW`, TZ UTC). */
export const TEST_NOW = "2026-01-15 12:00:00";

const pad = (n: number) => String(n).padStart(2, "0");

/** A clock frozen at `local` (`YYYY-MM-DD HH:mm:ss`), interpreted in the process time zone. */
export function createFixedClock(local: string = TEST_NOW): Clock {
  const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/.exec(local);
  if (!match) {
    throw new Error(`Expected YYYY-MM-DD HH:mm:ss, got "${local}"`);
  }
  const [, y, mo, d, h, mi, s] = match.map(Number) as [number, ...number[]];
  const instant = new Date(y!, mo! - 1, d!, h!, mi!, s!);
  const format = (date: Date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return {
    now: () => new Date(instant.getTime()),
    nowLocalString: () =>
      `${format(instant)} ${pad(instant.getHours())}:${pad(instant.getMinutes())}:${pad(instant.getSeconds())}`,
    today: () => format(instant),
  };
}

/** Legacy defaults of every setting (config-dist.php). P1-03 owns the real loader. */
export const TEST_SETTINGS: GrocySettings = {
  MODE: "production",
  DEFAULT_LOCALE: "en",
  CALENDAR_FIRST_DAY_OF_WEEK: "",
  CALENDAR_SHOW_WEEK_OF_YEAR: true,
  MEAL_PLAN_FIRST_DAY_OF_WEEK: "",
  CURRENCY: "USD",
  ENERGY_UNIT: "kcal",
  BASE_PATH: "",
  BASE_URL: "/",
  STOCK_BARCODE_LOOKUP_PLUGIN: "OpenFoodFactsBarcodeLookupPlugin",
  DISABLE_URL_REWRITING: false,
  ENTRY_PAGE: "stock",
  DISABLE_AUTH: false,
  AUTH_CLASS: "Grocy\\Middleware\\Auth\\DefaultAuthMiddleware",
  REVERSE_PROXY_AUTH_HEADER: "REMOTE_USER",
  REVERSE_PROXY_AUTH_USE_ENV: false,
  REVERSE_PROXY_AUTH_TRUSTED_PROXIES: [],
  LDAP_ADDRESS: "",
  LDAP_BASE_DN: "",
  LDAP_BIND_DN: "",
  LDAP_BIND_PW: "",
  LDAP_USER_FILTER: "",
  LDAP_UID_ATTR: "",
  DEFAULT_PERMISSIONS: ["ADMIN"],
  GROCYCODE_TYPE: "2D",
  LABEL_PRINTER_WEBHOOK: "",
  LABEL_PRINTER_RUN_SERVER: true,
  LABEL_PRINTER_PARAMS: { font_family: "Source Sans Pro (Regular)" },
  LABEL_PRINTER_HOOK_JSON: true,
  TPRINTER_IS_NETWORK_PRINTER: false,
  TPRINTER_PRINT_QUANTITY_NAME: true,
  TPRINTER_PRINT_NOTES: true,
  TPRINTER_IP: "127.0.0.1",
  TPRINTER_PORT: 9100,
  TPRINTER_CONNECTOR: "/dev/usb/lp0",
  FEATURE_FLAG_STOCK: true,
  FEATURE_FLAG_SHOPPINGLIST: true,
  FEATURE_FLAG_RECIPES: true,
  FEATURE_FLAG_CHORES: true,
  FEATURE_FLAG_TASKS: true,
  FEATURE_FLAG_BATTERIES: true,
  FEATURE_FLAG_EQUIPMENT: true,
  FEATURE_FLAG_CALENDAR: true,
  FEATURE_FLAG_LABEL_PRINTER: false,
  FEATURE_FLAG_STOCK_PRICE_TRACKING: true,
  FEATURE_FLAG_STOCK_LOCATION_TRACKING: true,
  FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_TRACKING: true,
  FEATURE_FLAG_STOCK_PRODUCT_OPENED_TRACKING: true,
  FEATURE_FLAG_STOCK_PRODUCT_FREEZING: true,
  FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_FIELD_NUMBER_PAD: true,
  FEATURE_FLAG_SHOPPINGLIST_MULTIPLE_LISTS: true,
  FEATURE_FLAG_RECIPES_MEALPLAN: true,
  FEATURE_FLAG_CHORES_ASSIGNMENTS: true,
  FEATURE_FLAG_THERMAL_PRINTER: false,
  FEATURE_FLAG_DISABLE_BROWSER_BARCODE_CAMERA_SCANNING: false,
  FEATURE_FLAG_AUTO_TORCH_ON_WITH_CAMERA: true,
};

/** PHP truthiness of a setting value (`if (GROCY_FEATURE_FLAG_X)`). */
function phpTruthy(value: unknown): boolean {
  if (typeof value === "string") return value !== "" && value !== "0";
  if (Array.isArray(value)) return value.length > 0;
  return Boolean(value);
}

/** A test {@link Config} with legacy defaults, optionally overridden. */
export function createTestConfig(settings: Partial<GrocySettings> = {}): Config {
  const merged: GrocySettings = { ...TEST_SETTINGS, ...settings };
  return {
    settings: merged,
    mode: merged.MODE as GrocyMode,
    dataPath: "/tmp/grocy-test-data",
    mongodbUri: "mongodb://127.0.0.1:27017/?replicaSet=rs0",
    localizationPath: "../localization",
    isEmbeddedInstall: false,
    isFeatureEnabled: (flag: FeatureFlag) => phpTruthy(merged[`FEATURE_FLAG_${flag}`]),
  };
}

/** User 1 of the fixtures (`admin`). */
export const TEST_USER: RequestUser = {
  id: 1,
  username: "admin",
  first_name: null,
  last_name: null,
  display_name: "admin",
  picture_file_name: null,
};

/** Overrides for {@link createTestRequestContext}. */
export interface TestRequestContextOptions {
  readonly user?: RequestUser | null;
  readonly permissions?: Iterable<PermissionName>;
  readonly locale?: string;
  readonly clock?: Clock;
  readonly settings?: Partial<GrocySettings>;
  /** Stored user settings; unknown keys resolve to `null`. */
  readonly userSettings?: Readonly<Record<string, UserSettingValue>>;
  readonly database?: string;
}

/**
 * An in-memory {@link RequestContext}: user 1 with `ADMIN` (no permission resolution: list implied
 * permissions explicitly), locale `en`, a clock frozen at {@link TEST_NOW}. `afterCommit` runs the
 * callback immediately (there is no transaction).
 */
export function createTestRequestContext(options: TestRequestContextOptions = {}): RequestContext {
  const config = createTestConfig(options.settings);
  const stored = options.userSettings ?? {};
  const userSettings: UserSettingsReader = {
    get: (key) => Promise.resolve(stored[key] ?? null),
  };
  const user = options.user === undefined ? TEST_USER : options.user;
  return {
    requestId: "test",
    user,
    authenticated: user !== null,
    permissions: new Set(options.permissions ?? ["ADMIN"]),
    locale: options.locale ?? "en",
    mode: config.mode,
    config,
    clock: options.clock ?? createFixedClock(),
    userSettings,
    database: options.database ?? "grocy_test",
    cache: new Map(),
    afterCommit: (fn) => {
      void fn();
    },
  };
}
