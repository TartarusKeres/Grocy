import { act, cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { UserSettingsProvider, type UserSettings } from "@/components/providers/user-settings";

import { CustomJs, resetCustomJsForTests } from "./custom-js";
import { hasDirtyForm, markFormClean } from "./dirty-forms";
import { setFullscreenCard, toggleFullscreenCard, useFullscreenCard } from "./fullscreen-card";
import { AutoReload, DirtyFormTracker, formatClockLong, HeaderClock } from "./runtime-behaviours";

const getChangedTime = vi.hoisted(() => vi.fn());
vi.mock("@/client/api", () => ({ api: { GET: getChangedTime }, basePath: "" }));

const transport = { save: () => Promise.resolve(), remove: () => Promise.resolve() };
function withSettings(settings: UserSettings, children: ReactNode) {
  return (
    <UserSettingsProvider initial={settings} transport={transport}>
      {children}
    </UserSettingsProvider>
  );
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.body.className = "";
});

describe("HeaderClock", () => {
  it("ticks inside the shell slot when show_clock_in_header is on", async () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 13, 6, 0, 0), toFake: ["Date", "setInterval"] });
    render(
      withSettings(
        { show_clock_in_header: true },
        <>
          <span data-slot="header-clock" />
          <HeaderClock />
        </>,
      ),
    );
    await act(() => vi.advanceTimersByTime(1000));
    const clock = screen.getByTestId("header-clock");
    expect(clock.parentElement).toHaveAttribute("data-slot", "header-clock");
    expect(clock).toHaveTextContent("12/13/2026 6:00 AM");
    expect(clock).toHaveTextContent("Sunday, December 13, 2026 6:00 AM");
    await act(() => vi.advanceTimersByTime(60_000));
    expect(clock).toHaveTextContent("6:01 AM");
  });

  it("renders nothing when the setting is off", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval"] });
    render(withSettings({ show_clock_in_header: "0" }, <span data-slot="header-clock" />));
    render(withSettings({ show_clock_in_header: "0" }, <HeaderClock />));
    await act(() => vi.advanceTimersByTime(2000));
    expect(screen.queryByTestId("header-clock")).toBeNull();
  });

  it("formats moment LLLL", () => {
    expect(formatClockLong(new Date(2026, 0, 2, 15, 4))).toBe("Friday, January 2, 2026 3:04 PM");
  });
});

describe("DirtyFormTracker", () => {
  it("marks the form dirty on input and markFormClean resets it", () => {
    render(
      <>
        <DirtyFormTracker />
        <form>
          <input aria-label="Amount" />
        </form>
      </>,
    );
    expect(hasDirtyForm()).toBe(false);
    const input = screen.getByLabelText("Amount");
    input.dispatchEvent(new KeyboardEvent("keyup", { bubbles: true }));
    expect(input).toHaveClass("is-dirty");
    expect(hasDirtyForm()).toBe(true);
    markFormClean(input.closest("form")!);
    expect(hasDirtyForm()).toBe(false);
    expect(input).not.toHaveClass("is-dirty");
  });
});

describe("fullscreen card", () => {
  function Probe() {
    return <span>{useFullscreenCard() ? "on" : "off"}</span>;
  }

  it("toggles the body and card classes and notifies subscribers", async () => {
    render(<Probe />);
    const card = document.createElement("div");
    expect(screen.getByText("off")).toBeInTheDocument();
    await act(async () => {
      expect(toggleFullscreenCard(card)).toBe(true);
    });
    expect(document.body).toHaveClass("fullscreen-card");
    expect(card).toHaveClass("fullscreen");
    expect(screen.getByText("on")).toBeInTheDocument();
    await act(async () => setFullscreenCard(false, card));
    expect(card).not.toHaveClass("fullscreen");
    expect(screen.getByText("off")).toBeInTheDocument();
  });
});

describe("AutoReload", () => {
  beforeEach(() => getChangedTime.mockReset());

  async function run(settings: UserSettings, times: string[], setup?: () => void) {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    for (const t of times) getChangedTime.mockResolvedValueOnce({ data: { changed_time: t } });
    const reload = vi.fn();
    render(withSettings(settings, <AutoReload reload={reload} />));
    setup?.();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    return reload;
  }

  it("reloads after an external change while idle", async () => {
    const reload = await run({ auto_reload_on_db_change: "1" }, [
      "2026-12-13 10:00:00",
      "2026-12-13 10:00:30",
    ]);
    expect(getChangedTime).toHaveBeenCalledWith("/system/db-changed-time");
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("does not poll when disabled", async () => {
    const reload = await run({ auto_reload_on_db_change: false }, []);
    expect(getChangedTime).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it("pauses while a fullscreen card is shown", async () => {
    const reload = await run(
      { auto_reload_on_db_change: true },
      ["2026-12-13 10:00:00", "2026-12-13 10:00:30"],
      () => setFullscreenCard(true),
    );
    expect(getChangedTime).toHaveBeenCalledTimes(2);
    expect(reload).not.toHaveBeenCalled();
  });

  it("does not reload after recent activity", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    getChangedTime
      .mockResolvedValueOnce({ data: { changed_time: "2026-12-13 10:00:00" } })
      .mockResolvedValueOnce({ data: { changed_time: "2026-12-13 10:00:30" } });
    const reload = vi.fn();
    render(withSettings({ auto_reload_on_db_change: true }, <AutoReload reload={reload} />));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(20_000);
      window.dispatchEvent(new MouseEvent("mousemove"));
      await vi.advanceTimersByTimeAsync(40_000);
    });
    expect(getChangedTime).toHaveBeenCalledTimes(2);
    expect(reload).not.toHaveBeenCalled();
  });
});

describe("CustomJs", () => {
  // jsdom does not run scripts; execution is covered by tests/e2e/runtime.spec.ts.
  it("inserts the markup once, with live script elements", () => {
    resetCustomJsForTests();
    const html = "<script>window.customJsRuns = 1</script><p>Hello</p>";
    render(<CustomJs html={html} />);
    render(<CustomJs html={html} />);
    expect(screen.getAllByText("Hello")).toHaveLength(1);
    expect(document.querySelectorAll("[data-custom-html=js] script")).toHaveLength(1);
  });
});
