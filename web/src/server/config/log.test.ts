import { afterEach, describe, expect, it } from "vitest";

import { createLogger, isQueryLoggingEnabled, log } from "../log";

afterEach(() => {
  delete process.env.GROCY_LOG_QUERIES;
  delete process.env.GROCY_MODE;
});

describe("log", () => {
  it("creates child loggers", () => {
    expect(typeof createLogger("x").info).toBe("function");
    expect(typeof log.warn).toBe("function");
  });
  it("switches query logging by env and mode", () => {
    expect(isQueryLoggingEnabled()).toBe(false);
    process.env.GROCY_MODE = "dev";
    expect(isQueryLoggingEnabled()).toBe(true);
    process.env.GROCY_LOG_QUERIES = "false";
    expect(isQueryLoggingEnabled()).toBe(false);
    process.env.GROCY_LOG_QUERIES = "true";
    process.env.GROCY_MODE = "production";
    expect(isQueryLoggingEnabled()).toBe(true);
  });
});
