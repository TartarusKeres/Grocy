import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BackLink } from "./back-link";
import {
  HISTORY_INDEX_KEY,
  canGoBackInApp,
  currentHistoryIndex,
  installHistoryTracker,
} from "./history";
import { StockPagesNav, stockPageHref } from "./stock-pages-nav";

const routerMock = vi.hoisted(() => ({ push: vi.fn(), back: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => routerMock }));

/** Sets the current entry directly, bypassing the tracker's wrapper (on the instance). */
function goTo(url: string, state: unknown = null) {
  History.prototype.replaceState.call(window.history, state, "", url);
}

beforeEach(() => {
  routerMock.push.mockClear();
  routerMock.back.mockClear();
  goTo("/", null);
});
afterEach(cleanup);

describe("history tracker", () => {
  it("counts in-app pushes and keeps the index on replace", () => {
    installHistoryTracker();
    installHistoryTracker(); // idempotent
    expect(currentHistoryIndex()).toBe(0);
    expect(canGoBackInApp()).toBe(false);
    window.history.pushState({ tree: 1 }, "", "/stockoverview");
    expect(currentHistoryIndex()).toBe(1);
    window.history.pushState(null, "", "/stockjournal");
    expect(currentHistoryIndex()).toBe(2);
    window.history.replaceState({ tree: 2 }, "", "/stockjournal?product=1");
    expect(currentHistoryIndex()).toBe(2);
    // Next.js' own state survives.
    expect((window.history.state as Record<string, unknown>).tree).toBe(2);
    expect(canGoBackInApp()).toBe(true);
  });

  it("treats a foreign or missing state as a direct landing", () => {
    goTo("/stockentries", { [HISTORY_INDEX_KEY]: "x" });
    expect(currentHistoryIndex()).toBe(0);
  });
});

describe("BackLink / useBack", () => {
  it("is a real link to the fallback", () => {
    render(<BackLink fallbackHref="/stockoverview" />);
    expect(screen.getByRole("link", { name: "Back" }).getAttribute("href")).toBe("/stockoverview");
  });

  it("prefers a safe ?returnto=", async () => {
    goTo("/product/5?returnto=%2Fstockoverview%3Fstatus%3Dexpired", { [HISTORY_INDEX_KEY]: 3 });
    render(<BackLink fallbackHref="/products" />);
    await userEvent.click(screen.getByRole("link", { name: "Back" }));
    expect(routerMock.push).toHaveBeenCalledWith("/stockoverview?status=expired");
    expect(routerMock.back).not.toHaveBeenCalled();
  });

  it("ignores a returnto that leaves the app", async () => {
    goTo("/product/5?returnto=%2F%5Cevil.example", null);
    render(<BackLink fallbackHref="/products" />);
    await userEvent.click(screen.getByRole("link", { name: "Back" }));
    expect(routerMock.push).toHaveBeenCalledWith("/products");
  });

  it("goes back when the previous entry is an app page", async () => {
    goTo("/chore/3", { [HISTORY_INDEX_KEY]: 1 });
    render(<BackLink fallbackHref="/chores" />);
    await userEvent.click(screen.getByRole("link", { name: "Back" }));
    expect(routerMock.back).toHaveBeenCalledTimes(1);
    expect(routerMock.push).not.toHaveBeenCalled();
  });

  it("uses the fallback on a direct landing", async () => {
    goTo("/stockentry/9", null);
    render(<BackLink fallbackHref="/stockentries" />);
    await userEvent.click(screen.getByRole("link", { name: "Back" }));
    expect(routerMock.push).toHaveBeenCalledWith("/stockentries");
    expect(routerMock.back).not.toHaveBeenCalled();
  });
});

describe("StockPagesNav", () => {
  it("links the four stock pages and marks the current one", () => {
    render(<StockPagesNav current="journal" />);
    const nav = screen.getByRole("navigation", { name: "Stock pages" });
    const links = Array.from(nav.querySelectorAll("a")).map((a) => [
      a.textContent,
      a.getAttribute("href"),
      a.getAttribute("aria-current"),
    ]);
    expect(links).toEqual([
      ["Stock overview", "/stockoverview", null],
      ["Stock entries", "/stockentries", null],
      ["Stock journal", "/stockjournal", "page"],
      ["Journal summary", "/stockjournal/summary", null],
    ]);
  });

  it("carries the product filter (product_id on the summary)", () => {
    render(<StockPagesNav current="entries" productId="7" />);
    expect(screen.getByRole("link", { name: "Stock journal" }).getAttribute("href")).toBe(
      "/stockjournal?product=7",
    );
    expect(screen.getByRole("link", { name: "Journal summary" }).getAttribute("href")).toBe(
      "/stockjournal/summary?product_id=7",
    );
    expect(screen.getByRole("link", { name: "Stock overview" }).getAttribute("href")).toBe(
      "/stockoverview",
    );
  });

  it("drops an empty product filter", () => {
    expect(stockPageHref("entries", "")).toBe("/stockentries");
    expect(stockPageHref("summary", 4)).toBe("/stockjournal/summary?product_id=4");
  });
});
