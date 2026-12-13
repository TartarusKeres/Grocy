// Owner WP: P7-03
import { describe, expect, it } from "vitest";

import {
  backupFileName,
  DEFAULT_KEEP_DAYS,
  expiredBackups,
  isBackupFileName,
  main,
  parseArgs,
  resolveBackupFile,
  UsageError,
} from "./backup";

const DAY = 24 * 60 * 60 * 1000;

describe("backupFileName", () => {
  it("uses the update.sh pattern in local time", () => {
    const name = backupFileName(new Date(2026, 0, 2, 3, 4, 5));
    expect(name).toBe("backup_2026-01-02_03-04-05.tgz");
    expect(isBackupFileName(name)).toBe(true);
    expect(isBackupFileName("backup_2026-01-02.tgz")).toBe(false);
  });
});

describe("expiredBackups", () => {
  const now = 1_000 * DAY;
  it("deletes like find -mtime +60: only whole days strictly above the limit", () => {
    const files = [
      { name: "a.tgz", mtimeMs: now - 60 * DAY },
      { name: "b.tgz", mtimeMs: now - 61 * DAY + 1 },
      { name: "c.tgz", mtimeMs: now - 61 * DAY },
      { name: "d.tgz", mtimeMs: now - 400 * DAY },
      { name: "notes.txt", mtimeMs: now - 400 * DAY },
    ];
    expect(expiredBackups(files, now, DEFAULT_KEEP_DAYS)).toEqual(["c.tgz", "d.tgz"]);
    expect(expiredBackups(files, now, 0)).toEqual(["a.tgz", "b.tgz", "c.tgz", "d.tgz"]);
  });
});

describe("parseArgs", () => {
  it("parses the commands", () => {
    expect(parseArgs([])).toEqual({ name: "help" });
    expect(parseArgs(["backup"])).toEqual({ name: "backup", keepDays: 60 });
    expect(parseArgs(["backup", "--keep-days", "7"])).toEqual({ name: "backup", keepDays: 7 });
    expect(parseArgs(["prune", "--keep-days=0"])).toEqual({ name: "prune", keepDays: 0 });
    expect(parseArgs(["list"])).toEqual({ name: "list" });
    expect(parseArgs(["restore", "x.tgz", "--yes"])).toEqual({
      name: "restore",
      file: "x.tgz",
      yes: true,
    });
    expect(parseArgs(["restore", "x.tgz"])).toMatchObject({ yes: false });
  });

  it("rejects bad input", () => {
    expect(() => parseArgs(["frobnicate"])).toThrow(UsageError);
    expect(() => parseArgs(["backup", "--keep-days", "-1"])).toThrow(UsageError);
    expect(() => parseArgs(["backup", "--keep-days", "x"])).toThrow(UsageError);
    expect(() => parseArgs(["backup", "--force"])).toThrow(UsageError);
    expect(() => parseArgs(["restore"])).toThrow(UsageError);
    expect(() => parseArgs(["restore", "a", "b"])).toThrow(UsageError);
  });
});

describe("resolveBackupFile", () => {
  it("resolves bare names in data/backups and keeps paths", () => {
    expect(resolveBackupFile("b.tgz", "/data")).toBe("/data/backups/b.tgz");
    expect(resolveBackupFile("/tmp/b.tgz", "/data")).toBe("/tmp/b.tgz");
  });
});

describe("main", () => {
  it("refuses a restore without --yes before touching anything", () => {
    const code = main(["restore", "missing.tgz"], {
      GROCY_MONGODB_URI: "mongodb://127.0.0.1:1/grocy",
      GROCY_DATAPATH: "/nonexistent",
    });
    expect(code).toBe(1);
  });

  it("needs GROCY_MONGODB_URI", () => {
    expect(main(["list"], {})).toBe(1);
  });
});
