import { describe, expect, it } from "vitest";

import { evaluatePoll, MIN_IDLE_MS, parseChangedTime, type PollInput } from "./auto-reload";

const t1 = parseChangedTime("2026-12-13 10:00:00");
const t2 = parseChangedTime("2026-12-13 10:00:05");
const base: PollInput = {
  changedTime: t2,
  idleMs: MIN_IDLE_MS,
  enabled: true,
  dirtyForm: false,
  fullscreenCard: false,
};

describe("evaluatePoll (grocy_dbchangedhandling.js)", () => {
  it("first answer only sets the known time", () => {
    const r = evaluatePoll({ knownChangedTime: Number.NaN }, base);
    expect(r).toEqual({ reload: false, state: { knownChangedTime: t2 } });
  });

  it("reloads on a newer time when idle, enabled, clean and not fullscreen", () => {
    expect(evaluatePoll({ knownChangedTime: t1 }, base).reload).toBe(true);
  });

  it("does not reload on the same or an older time", () => {
    expect(evaluatePoll({ knownChangedTime: t2 }, base).reload).toBe(false);
    expect(evaluatePoll({ knownChangedTime: t2 }, { ...base, changedTime: t1 }).state).toEqual({
      knownChangedTime: t2,
    });
  });

  it.each([
    ["not idle long enough", { idleMs: MIN_IDLE_MS - 1 }],
    ["disabled", { enabled: false }],
    ["a dirty form", { dirtyForm: true }],
    ["a fullscreen card", { fullscreenCard: true }],
  ])("skips the reload with %s but still advances the known time", (_, patch) => {
    const r = evaluatePoll({ knownChangedTime: t1 }, { ...base, ...patch });
    expect(r).toEqual({ reload: false, state: { knownChangedTime: t2 } });
  });

  it("ignores failed polls", () => {
    const r = evaluatePoll({ knownChangedTime: t1 }, { ...base, changedTime: Number.NaN });
    expect(r).toEqual({ reload: false, state: { knownChangedTime: t1 } });
    expect(Number.isNaN(parseChangedTime(null))).toBe(true);
  });
});
