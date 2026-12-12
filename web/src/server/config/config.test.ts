import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_SETTINGS, DEFAULT_USER_SETTINGS } from "./defaults";
import { checkPrerequisites, loadConfig, resolveDataPath } from "./load";
import { externalSettingValue, parseExternalValue, phpTruthy } from "./parse";
import { serializeFeatureFlags } from "./index";
import { InvalidConfigError, authProviderName } from "./validate";

let root: string;
let dataPath: string;

const load = (env: Record<string, string> = {}) =>
  loadConfig({ env: { GROCY_DATAPATH: dataPath, ...env }, repoRoot: root, inDocker: false });

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "grocy-config-"));
  dataPath = path.join(root, "data");
  mkdirSync(path.join(dataPath, "settingoverrides"), { recursive: true });
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("externalSettingValue", () => {
  it("maps true/false case-insensitively and strips trailing newlines", () => {
    expect(externalSettingValue("TRUE\r\n")).toBe(true);
    expect(externalSettingValue("False\n")).toBe(false);
    expect(externalSettingValue("EUR\n")).toBe("EUR");
    expect(externalSettingValue("1")).toBe("1");
  });
});

describe("parseExternalValue", () => {
  it("parses lists from comma separated text and JSON", () => {
    expect(parseExternalValue("ADMIN, STOCK\n", ["ADMIN"])).toEqual(["ADMIN", "STOCK"]);
    expect(parseExternalValue('["A","B"]', ["ADMIN"])).toEqual(["A", "B"]);
    expect(parseExternalValue("", ["ADMIN"])).toEqual([]);
  });
  it("parses objects from JSON and keeps garbage raw", () => {
    const fallback = { font_family: "x" };
    expect(parseExternalValue('{"font_family":"Arial"}', fallback)).toEqual({
      font_family: "Arial",
    });
    expect(parseExternalValue("not json", fallback)).toBe("not json");
  });
  it("parses integers only for numeric defaults", () => {
    expect(parseExternalValue("9101", 9100)).toBe(9101);
    expect(parseExternalValue("abc", 9100)).toBe("abc");
    expect(parseExternalValue("5", "x")).toBe("5");
  });
});

describe("phpTruthy", () => {
  it("follows PHP", () => {
    expect([phpTruthy(""), phpTruthy("0"), phpTruthy(0), phpTruthy([]), phpTruthy(false)]).toEqual([
      false,
      false,
      false,
      false,
      false,
    ]);
    expect([phpTruthy("false"), phpTruthy("1"), phpTruthy(true)]).toEqual([true, true, true]);
  });
});

describe("loadConfig", () => {
  it("returns the legacy defaults (dropped flags forced off)", () => {
    const { config, warnings } = load();
    expect(config.settings.CURRENCY).toBe("USD");
    expect(config.settings.DEFAULT_PERMISSIONS).toEqual(["ADMIN"]);
    expect(config.settings.LABEL_PRINTER_PARAMS).toEqual(DEFAULT_SETTINGS.LABEL_PRINTER_PARAMS);
    expect(config.isFeatureEnabled("STOCK")).toBe(true);
    expect(config.isFeatureEnabled("TASKS")).toBe(false);
    expect(config.mode).toBe("production");
    expect(config.dataPath).toBe(dataPath);
    expect(warnings).toEqual([]);
  });

  it("applies precedence: override file > env > config.json > default", () => {
    writeFileSync(
      path.join(dataPath, "config.json"),
      JSON.stringify({ CURRENCY: "GBP", ENERGY_UNIT: "kJ", BASE_URL: "/json" }),
    );
    const env = { GROCY_CURRENCY: "CHF", GROCY_ENERGY_UNIT: "cal" };
    writeFileSync(path.join(dataPath, "settingoverrides", "CURRENCY.txt"), "EUR\n");
    const { config, sources } = load(env);
    expect(config.settings.CURRENCY).toBe("EUR");
    expect(sources.CURRENCY).toBe("settingoverride");
    expect(config.settings.ENERGY_UNIT).toBe("cal");
    expect(sources.ENERGY_UNIT).toBe("environment");
    expect(config.settings.BASE_URL).toBe("/json");
    expect(sources.BASE_URL).toBe("config.json");
    expect(sources.ENTRY_PAGE).toBe("default");
  });

  it("parses array settings from every source", () => {
    writeFileSync(
      path.join(dataPath, "config.json"),
      JSON.stringify({ DEFAULT_PERMISSIONS: ["STOCK"], LABEL_PRINTER_PARAMS: { a: "b" } }),
    );
    expect(load().config.settings.DEFAULT_PERMISSIONS).toEqual(["STOCK"]);
    expect(load().config.settings.LABEL_PRINTER_PARAMS).toEqual({ a: "b" });
    expect(
      load({ GROCY_DEFAULT_PERMISSIONS: "ADMIN,SHOPPINGLIST" }).config.settings.DEFAULT_PERMISSIONS,
    ).toEqual(["ADMIN", "SHOPPINGLIST"]);
    writeFileSync(
      path.join(dataPath, "settingoverrides", "LABEL_PRINTER_PARAMS.txt"),
      '{"font_family":"Mono"}\n',
    );
    expect(load().config.settings.LABEL_PRINTER_PARAMS).toEqual({ font_family: "Mono" });
  });

  it("keeps raw string overrides for flags and uses PHP truthiness", () => {
    const { config } = load({
      GROCY_FEATURE_FLAG_STOCK_PRICE_TRACKING: "0",
      GROCY_FEATURE_FLAG_RECIPES: "false",
    });
    expect(config.settings.FEATURE_FLAG_STOCK_PRICE_TRACKING).toBe("0");
    expect(config.isFeatureEnabled("STOCK_PRICE_TRACKING")).toBe(false);
    expect(config.isFeatureEnabled("RECIPES")).toBe(false);
  });

  it("forces dropped feature flags off and warns", () => {
    const { config, warnings } = load({
      GROCY_FEATURE_FLAG_TASKS: "true",
      GROCY_DISABLE_URL_REWRITING: "true",
    });
    expect(config.isFeatureEnabled("TASKS")).toBe(false);
    expect(warnings.join("\n")).toContain("FEATURE_FLAG_TASKS");
    expect(warnings.join("\n")).toContain("DISABLE_URL_REWRITING");
  });

  it("serialises feature flags", () => {
    const flags = serializeFeatureFlags(load().config);
    expect(flags.STOCK).toBe(true);
    expect(flags.BATTERIES).toBe(false);
    expect(Object.keys(flags)).toHaveLength(21);
  });

  it("fails fast with legacy messages", () => {
    expect(() => load({ GROCY_MODE: "foo" })).toThrow(
      'Invalid mode "foo" set, only production, dev, demo, prerelease allowed',
    );
    expect(() => load({ GROCY_CURRENCY: "EURO" })).toThrow(
      "CURRENCY is not in ISO 4217 format (three letter code)",
    );
    expect(() => load({ GROCY_ENTRY_PAGE: "tasks" })).toThrow(InvalidConfigError);
    expect(() => load({ GROCY_MEAL_PLAN_FIRST_DAY_OF_WEEK: "7" })).toThrow(
      "Invalid value for MEAL_PLAN_FIRST_DAY_OF_WEEK",
    );
    expect(() => load({ GROCY_MEAL_PLAN_FIRST_DAY_OF_WEEK: "-1" })).not.toThrow();
    expect(() => load({ GROCY_DEFAULT_LOCALE: "de" })).toThrow(/Invalid locale/);
    expect(() => load({ GROCY_AUTH_CLASS: "Nope" })).toThrow(
      'Configured AUTH_CLASS "Nope" does not exist',
    );
  });

  it("rejects invalid config.json", () => {
    writeFileSync(path.join(dataPath, "config.json"), "{nope");
    expect(() => load()).toThrow(/not valid JSON/);
  });

  it("maps legacy auth classes", () => {
    expect(authProviderName("Grocy\\Middleware\\Auth\\ReverseProxyAuthMiddleware")).toBe(
      "reverse-proxy",
    );
    expect(authProviderName("Grocy\\Middleware\\Auth\\LdapAuthMiddleware")).toBeUndefined();
  });

  it("exports default user settings", () => {
    expect(DEFAULT_USER_SETTINGS.night_mode).toBe("follow-system");
    expect(DEFAULT_USER_SETTINGS.stock_due_soon_days).toBe(5);
    expect(DEFAULT_USER_SETTINGS.auto_night_mode_enabled).toBe(false);
    expect(Object.keys(DEFAULT_USER_SETTINGS)).toHaveLength(50);
  });
});

describe("data path", () => {
  it("resolves env, docker and development defaults", () => {
    expect(resolveDataPath({ env: {}, repoRoot: root, inDocker: true })).toBe("/data");
    expect(resolveDataPath({ env: {}, repoRoot: root, inDocker: false })).toBe(
      path.join(root, "data"),
    );
    expect(resolveDataPath({ env: { GROCY_DATAPATH: "/x/y" }, repoRoot: root })).toBe("/x/y");
  });

  it("creates storage and runs the mongo hook", async () => {
    const { config } = load();
    let uri = "";
    await checkPrerequisites(config, {
      checkMongo: (u) => {
        uri = u;
        return Promise.resolve();
      },
    });
    expect(uri).toBe(config.mongodbUri);
    await expect(
      checkPrerequisites(config, { checkMongo: () => Promise.reject(new Error("no replica set")) }),
    ).rejects.toThrow("no replica set");
    const { existsSync } = await import("node:fs");
    expect(existsSync(path.join(dataPath, "storage"))).toBe(true);
  });
});
