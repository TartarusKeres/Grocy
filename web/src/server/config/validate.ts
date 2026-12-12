import "server-only";

import type { GrocySettings } from "@/server/contracts";
import { isNumeric } from "./parse";

// Owner WP: P1-03

/** Port of `EInvalidConfig` (helpers/ConfigurationValidator.php). */
export class InvalidConfigError extends Error {
  constructor(message: string, hint?: string) {
    super(hint ? `${message}\n${hint}` : message);
    this.name = "InvalidConfigError";
  }
}

export const ALLOWED_MODES = ["production", "dev", "demo", "prerelease"] as const;

/** Legacy list minus the pages of dropped features (tasks, batteries, equipment, calendar; ADR-011). */
export const ALLOWED_ENTRY_PAGES = ["stock", "shoppinglist", "recipes", "chores", "mealplan"];

/** Authentication providers (ADR-007) and the legacy PHP class names that map to them. */
export const AUTH_CLASS_MAP: Readonly<Record<string, "default" | "reverse-proxy">> = {
  default: "default",
  "reverse-proxy": "reverse-proxy",
  "Grocy\\Middleware\\Auth\\DefaultAuthMiddleware": "default",
  "Grocy\\Middleware\\Auth\\ReverseProxyAuthMiddleware": "reverse-proxy",
};

/** Maps `AUTH_CLASS` to a provider name, or `undefined` for an unknown class. */
export function authProviderName(authClass: string): "default" | "reverse-proxy" | undefined {
  return AUTH_CLASS_MAP[authClass.replace(/^\\+/, "")];
}

const TIME_PATTERN = /^(?:2[0-3]|[01][0-9]):[0-5][0-9]$/;
const CURRENCY_PATTERN = /^[A-Za-z]{3}$/;

/**
 * Port of `ConfigurationValidator::validateConfig`. Fails fast with the first problem, using the
 * legacy messages where they still apply (English only, ADR-011).
 */
export function validateConfig(
  settings: GrocySettings,
  userSettings: Readonly<Record<string, unknown>>,
  hint?: string,
): void {
  const fail = (message: string): never => {
    throw new InvalidConfigError(message, hint);
  };

  if (!(ALLOWED_MODES as readonly string[]).includes(settings.MODE)) {
    fail(`Invalid mode "${settings.MODE}" set, only ${ALLOWED_MODES.join(", ")} allowed`);
  }

  if (settings.DEFAULT_LOCALE !== "en") {
    fail(`Invalid locale "${settings.DEFAULT_LOCALE}" set, only "en" is supported`);
  }

  if (!CURRENCY_PATTERN.test(settings.CURRENCY)) {
    fail("CURRENCY is not in ISO 4217 format (three letter code)");
  }

  if (!ALLOWED_ENTRY_PAGES.includes(settings.ENTRY_PAGE)) {
    fail(
      `Invalid entry page "${settings.ENTRY_PAGE}" set, only ${ALLOWED_ENTRY_PAGES.join(", ")} allowed`,
    );
  }

  const mealPlanDay = settings.MEAL_PLAN_FIRST_DAY_OF_WEEK;
  if (!(
    mealPlanDay === "" ||
    (isNumeric(mealPlanDay) && Number(mealPlanDay) >= -1 && Number(mealPlanDay) <= 6)
  )) {
    fail("Invalid value for MEAL_PLAN_FIRST_DAY_OF_WEEK");
  }

  for (const key of ["auto_night_mode_time_range_from", "auto_night_mode_time_range_to"]) {
    const value = userSettings[key];
    if (typeof value !== "string" || !TIME_PATTERN.test(value)) {
      fail(`${key} is not in HH:mm format (${String(value)})`);
    }
  }

  if (authProviderName(settings.AUTH_CLASS) === undefined) {
    fail(`Configured AUTH_CLASS "${settings.AUTH_CLASS}" does not exist`);
  }
}
