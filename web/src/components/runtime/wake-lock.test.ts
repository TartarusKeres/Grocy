import { describe, expect, it, vi } from "vitest";

import { ScreenWakeLock, wantsWakeLock } from "./wake-lock";

function fakeWakeLock(fail = false) {
  const sentinels: { released: boolean; release: ReturnType<typeof vi.fn> }[] = [];
  const request = vi.fn(() => {
    if (fail) return Promise.reject(new Error("NotAllowedError"));
    const s = {
      released: false,
      release: vi.fn(() => {
        s.released = true;
        return Promise.resolve();
      }),
    };
    sentinels.push(s);
    return Promise.resolve(s);
  });
  return { request, sentinels };
}

describe("wantsWakeLock", () => {
  it("keep_screen_on wins; the fullscreen setting needs a fullscreen card", () => {
    expect(wantsWakeLock(true, false, false)).toBe(true);
    expect(wantsWakeLock(false, true, false)).toBe(false);
    expect(wantsWakeLock(false, true, true)).toBe(true);
    expect(wantsWakeLock(false, false, true)).toBe(false);
  });
});

describe("ScreenWakeLock", () => {
  it("requests once, releases on disable", async () => {
    const wl = fakeWakeLock();
    const lock = new ScreenWakeLock(wl);
    lock.enable();
    lock.acquire();
    await vi.waitFor(() => expect(lock.active).toBe(true));
    expect(wl.request).toHaveBeenCalledTimes(1);
    lock.disable();
    expect(lock.active).toBe(false);
    expect(wl.sentinels[0]?.release).toHaveBeenCalled();
  });

  it("re-acquires after the browser released it", async () => {
    const wl = fakeWakeLock();
    const lock = new ScreenWakeLock(wl);
    lock.enable();
    await vi.waitFor(() => expect(lock.active).toBe(true));
    wl.sentinels[0]!.released = true;
    lock.acquire();
    await vi.waitFor(() => expect(wl.request).toHaveBeenCalledTimes(2));
  });

  it("survives a refused request and an unsupported browser", async () => {
    const wl = fakeWakeLock(true);
    const lock = new ScreenWakeLock(wl);
    lock.enable();
    await vi.waitFor(() => expect(wl.request).toHaveBeenCalled());
    expect(lock.active).toBe(false);
    expect(() => new ScreenWakeLock(undefined).enable()).not.toThrow();
  });
});
