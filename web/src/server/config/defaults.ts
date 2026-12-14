import "server-only";

import type { FeatureFlag, GrocySettings, SettingName } from "@/server/contracts";

// Owner WP: P1-03

/** Defaults of every legacy `Setting()` (config-dist.php). Keys and defaults are frozen by ADR-009. */
export const DEFAULT_SETTINGS: GrocySettings = {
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

/** Names of all settings, in `config-dist.php` order. */
export const SETTING_NAMES = Object.keys(DEFAULT_SETTINGS) as readonly SettingName[];

/**
 * Feature flags that ADR-011 forces to `false` (dropped features). Overrides are ignored with a
 * startup warning.
 */
export const FORCED_OFF_FEATURE_FLAGS: readonly FeatureFlag[] = [
  "BATTERIES",
  "TASKS",
  "EQUIPMENT",
  "CALENDAR",
  "LABEL_PRINTER",
  "THERMAL_PRINTER",
];

/**
 * Legacy `DefaultUserSetting()` list (config-dist.php): the value of a user setting that has no
 * stored row. Consumed by the user settings service (P2-01). Settings of dropped features
 * (batteries, tasks, calendar) are kept so stored rows and the settings API stay complete.
 */
export const DEFAULT_USER_SETTINGS: Readonly<Record<string, string | number | boolean>> = {
  night_mode: "follow-system",
  auto_night_mode_enabled: false,
  auto_night_mode_time_range_from: "20:00",
  auto_night_mode_time_range_to: "07:00",
  auto_night_mode_time_range_goes_over_midnight: true,
  night_mode_enabled_internal: false,
  auto_reload_on_db_change: false,
  show_clock_in_header: false,
  keep_screen_on: false,
  keep_screen_on_when_fullscreen_card: false,
  product_presets_location_id: -1,
  product_presets_product_group_id: -1,
  product_presets_qu_id: -1,
  product_presets_default_due_days: 0,
  product_presets_treat_opened_as_out_of_stock: true,
  product_presets_default_stock_label_type: 0,
  stock_decimal_places_amounts: 4,
  stock_decimal_places_prices_input: 2,
  stock_decimal_places_prices_display: 2,
  stock_auto_decimal_separator_prices: false,
  stock_due_soon_days: 5,
  stock_default_purchase_amount: 0,
  stock_default_consume_amount: 1,
  stock_default_consume_amount_use_quick_consume_amount: false,
  scan_mode_consume_enabled: false,
  scan_mode_purchase_enabled: false,
  show_icon_on_stock_overview_page_when_product_is_on_shopping_list: true,
  stock_overview_show_all_out_of_stock_products: false,
  show_purchased_date_on_purchase: false,
  show_warning_on_purchase_when_due_date_is_earlier_than_next: true,
  shopping_list_to_stock_workflow_auto_submit_when_prefilled: false,
  shopping_list_show_calendar: false,
  shopping_list_round_up: false,
  shopping_list_auto_add_below_min_stock_amount: false,
  shopping_list_auto_add_below_min_stock_amount_list_id: 1,
  shopping_list_print_show_header: true,
  shopping_list_print_group_by_product_group: true,
  shopping_list_print_layout_type: "table",
  recipe_ingredients_group_by_product_group: false,
  recipes_show_list_side_by_side: true,
  recipes_show_ingredient_checkbox: false,
  chores_due_soon_days: 5,
  chores_overview_swap_tracking_buttons: false,
  batteries_due_soon_days: 5,
  tasks_due_soon_days: 5,
  calendar_color_products: "#007bff",
  calendar_color_tasks: "#28a745",
  calendar_color_chores: "#ffc107",
  calendar_color_batteries: "#17a2b8",
  calendar_color_meal_plan: "#6c757d",
};
