import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { createTestRequestContext } from "@/server/contracts/testing";
import { formatLocalDateTime } from "@/server/clock";

import { getExposedConfig } from "./config";
import {
  appRootPath,
  getChangelog,
  getInstalledVersion,
  getSystemTime,
  parseChangelogFileName,
  parseTimeOffset,
} from "./info";

describe("version and changelog", () => {
  it("reads version.json", async () => {
    expect(await getInstalledVersion()).toEqual({ Version: "4.7.1", ReleaseDate: "2026-09-04" });
  });

  it("parses changelog file names like legacy", () => {
    expect(parseChangelogFileName("85_4.7.1_2026-09-04.md")).toEqual({
      version: "4.7.1",
      release_date: "2026-09-04",
      release_number: 85,
    });
    expect(parseChangelogFileName("__TEMPLATE.md")).toBeNull();
  });

  it("lists the changelog newest first", async () => {
    const changelog = await getChangelog();
    const numbers = changelog.changelog_items.map((i) => i.release_number);
    expect(numbers).toEqual([...numbers].sort((a, b) => b - a));
    expect(changelog.newest_release_number).toBe(numbers[0]);
    expect(changelog.changelog_items.some((i) => i.version === "4.7.1")).toBe(true);
    expect(changelog.changelog_items[0]?.body.length).toBeGreaterThan(0);
    expect(path.isAbsolute(appRootPath())).toBe(true);
  });
});

describe("system time", () => {
  it("parses offsets like FILTER_VALIDATE_INT", () => {
    expect(parseTimeOffset(null)).toBe(0);
    expect(parseTimeOffset("60")).toBe(60);
    expect(parseTimeOffset(" -60 ")).toBe(-60);
    expect(parseTimeOffset("+5")).toBe(5);
    for (const bad of ["", "1.5", "abc", "007", "1e3"]) {
      expect(() => parseTimeOffset(bad), bad).toThrow(
        'Query parameter "offset" is not a valid integer',
      );
    }
  });

  it("returns local, UTC and unix time with the offset applied", () => {
    const ctx = createTestRequestContext();
    const base = Math.floor(ctx.clock.now().getTime() / 1000);
    const time = getSystemTime(ctx, 90);
    expect(time.timestamp).toBe(base + 90);
    expect(time.time_local).toBe(formatLocalDateTime(new Date((base + 90) * 1000)));
    expect(time.time_utc).toBe(
      new Date((base + 90) * 1000).toISOString().slice(0, 19).replace("T", " "),
    );
    expect(time.time_local_sqlite3).toBe(time.time_local);
    expect(time.offset).toBe(90);
    expect(time.timezone).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });
});

describe("exposed config", () => {
  it("keeps settings in order and hides the legacy-unset ones", () => {
    const ctx = createTestRequestContext({ locale: "en" });
    const config = getExposedConfig(ctx);
    expect(Object.keys(config)[0]).toBe("MODE");
    expect(config).not.toHaveProperty("LDAP_BIND_PW");
    expect(config).not.toHaveProperty("REVERSE_PROXY_AUTH_USE_ENV");
    expect(config.LOCALE).toBe("en");
    expect(os.type()).toBeTruthy();
  });
});
