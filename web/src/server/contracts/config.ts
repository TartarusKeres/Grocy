import "server-only";

/**
 * Configuration contract (frozen after GATE-1). Implemented by P1-03 (ADR-009).
 *
 * Every legacy `Setting()` of `config-dist.php` keeps its name and default
 * (reference/config-settings.md). Legacy keeps external values raw: an override file or a
 * `GROCY_<NAME>` environment variable yields `true`/`false` for the strings "true"/"false"
 * (case-insensitive) and **the string itself otherwise** (`ExternalSettingValue`, helpers/extensions.php).
 * The types below therefore allow `string` next to the default's type wherever an override can
 * produce one. `/api/system/config` returns these raw values, so do not coerce them silently.
 */

/** A setting whose default is `T`; external overrides may also produce a string. */
export type ExternalSetting<T> = T | string;

/** All 55 legacy settings (`GROCY_<NAME>` constants), with the default noted per key. */
export interface GrocySettings {
  /** Default `'production'`. One of `production`, `dev`, `demo`, `prerelease`. */
  readonly MODE: string;
  /** Default `'en'`. */
  readonly DEFAULT_LOCALE: string;
  /** Default `''` (locale default) or `'0'`..`'6'`. */
  readonly CALENDAR_FIRST_DAY_OF_WEEK: string;
  /** Default `true`. */
  readonly CALENDAR_SHOW_WEEK_OF_YEAR: ExternalSetting<boolean>;
  /** Default `''` or `'0'`..`'6'`. */
  readonly MEAL_PLAN_FIRST_DAY_OF_WEEK: string;
  /** Default `'USD'`. */
  readonly CURRENCY: string;
  /** Default `'kcal'`. */
  readonly ENERGY_UNIT: string;
  /** Default `''`. Next.js uses the build-time `GROCY_BASE_PATH` instead (ADR-009). */
  readonly BASE_PATH: string;
  /** Default `'/'`. Used at runtime for absolute URLs only. */
  readonly BASE_URL: string;
  /** Default `'OpenFoodFactsBarcodeLookupPlugin'`. */
  readonly STOCK_BARCODE_LOOKUP_PLUGIN: string;
  /** Default `false`. Obsolete: accepted, ignored, startup warning (ADR-009). */
  readonly DISABLE_URL_REWRITING: ExternalSetting<boolean>;
  /** Default `'stock'`. */
  readonly ENTRY_PAGE: string;
  /** Default `false`. */
  readonly DISABLE_AUTH: ExternalSetting<boolean>;
  /** Default `'Grocy\Middleware\Auth\DefaultAuthMiddleware'` (legacy class names are mapped, ADR-007). */
  readonly AUTH_CLASS: string;
  /** Default `'REMOTE_USER'`. */
  readonly REVERSE_PROXY_AUTH_HEADER: string;
  /** Default `false`. */
  readonly REVERSE_PROXY_AUTH_USE_ENV: ExternalSetting<boolean>;
  /**
   * Default `[]` (any peer). Not in legacy (FIX-007): addresses or CIDR ranges of the reverse
   * proxies, comma- or space-separated. When set, the reverse-proxy auth header is only accepted
   * from these peers, and `X-Forwarded-For` from them names the client for login throttling.
   */
  readonly REVERSE_PROXY_AUTH_TRUSTED_PROXIES: ExternalSetting<readonly string[]>;
  /** Default `''`. */
  readonly LDAP_ADDRESS: string;
  /** Default `''`. */
  readonly LDAP_BASE_DN: string;
  /** Default `''`. */
  readonly LDAP_BIND_DN: string;
  /** Default `''`. Never log it. */
  readonly LDAP_BIND_PW: string;
  /** Default `''`. */
  readonly LDAP_USER_FILTER: string;
  /** Default `''`. */
  readonly LDAP_UID_ATTR: string;
  /** Default `['ADMIN']`. */
  readonly DEFAULT_PERMISSIONS: ExternalSetting<readonly string[]>;
  /** Default `'2D'`. */
  readonly GROCYCODE_TYPE: string;
  /** Default `''`. */
  readonly LABEL_PRINTER_WEBHOOK: string;
  /** Default `true`. */
  readonly LABEL_PRINTER_RUN_SERVER: ExternalSetting<boolean>;
  /** Default `{ font_family: 'Source Sans Pro (Regular)' }`. */
  readonly LABEL_PRINTER_PARAMS: ExternalSetting<Readonly<Record<string, string>>>;
  /** Default `true`. */
  readonly LABEL_PRINTER_HOOK_JSON: ExternalSetting<boolean>;
  /** Default `false`. */
  readonly TPRINTER_IS_NETWORK_PRINTER: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly TPRINTER_PRINT_QUANTITY_NAME: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly TPRINTER_PRINT_NOTES: ExternalSetting<boolean>;
  /** Default `'127.0.0.1'`. */
  readonly TPRINTER_IP: string;
  /** Default `9100`. */
  readonly TPRINTER_PORT: ExternalSetting<number>;
  /** Default `'/dev/usb/lp0'`. */
  readonly TPRINTER_CONNECTOR: string;
  /** Default `true`. */
  readonly FEATURE_FLAG_STOCK: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_SHOPPINGLIST: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_RECIPES: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_CHORES: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_TASKS: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_BATTERIES: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_EQUIPMENT: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_CALENDAR: ExternalSetting<boolean>;
  /** Default `false`. */
  readonly FEATURE_FLAG_LABEL_PRINTER: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_STOCK_PRICE_TRACKING: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_STOCK_LOCATION_TRACKING: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_TRACKING: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_STOCK_PRODUCT_OPENED_TRACKING: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_STOCK_PRODUCT_FREEZING: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_STOCK_BEST_BEFORE_DATE_FIELD_NUMBER_PAD: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_SHOPPINGLIST_MULTIPLE_LISTS: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_RECIPES_MEALPLAN: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_CHORES_ASSIGNMENTS: ExternalSetting<boolean>;
  /** Default `false`. */
  readonly FEATURE_FLAG_THERMAL_PRINTER: ExternalSetting<boolean>;
  /** Default `false`. */
  readonly FEATURE_FLAG_DISABLE_BROWSER_BARCODE_CAMERA_SCANNING: ExternalSetting<boolean>;
  /** Default `true`. */
  readonly FEATURE_FLAG_AUTO_TORCH_ON_WITH_CAMERA: ExternalSetting<boolean>;
}

/** Name of a legacy setting, for example `"CURRENCY"`. */
export type SettingName = keyof GrocySettings;

/** A feature flag name without the `FEATURE_FLAG_` prefix, for example `"STOCK_PRICE_TRACKING"`. */
export type FeatureFlag = SettingName extends infer K
  ? K extends `FEATURE_FLAG_${infer F}`
    ? F
    : never
  : never;

/** Legacy run modes (`GROCY_MODE`). */
export type GrocyMode = "production" | "dev" | "demo" | "prerelease";

/** The resolved configuration of the running server (P1-03). */
export interface Config {
  /** All legacy settings after applying the ADR-009 precedence. */
  readonly settings: GrocySettings;
  /** `MODE`, validated. */
  readonly mode: GrocyMode;
  /** Absolute data directory (`GROCY_DATAPATH`): storage, setting overrides, plugins, `config.json`. */
  readonly dataPath: string;
  /** MongoDB connection string (`GROCY_MONGODB_URI`). Never log it with credentials. */
  readonly mongodbUri: string;
  /** Directory of the gettext catalogues (`GROCY_LOCALIZATION_PATH`, legacy `localization/`). */
  readonly localizationPath: string;
  /** Legacy `GROCY_IS_EMBEDDED_INSTALL` (an `embedded.txt` marker): auth is bypassed. */
  readonly isEmbeddedInstall: boolean;
  /**
   * Legacy truthiness of `FEATURE_FLAG_<flag>` (PHP `if (GROCY_FEATURE_FLAG_X)`), so a raw string
   * override such as `"0"` behaves as in PHP.
   */
  isFeatureEnabled(flag: FeatureFlag): boolean;
}
