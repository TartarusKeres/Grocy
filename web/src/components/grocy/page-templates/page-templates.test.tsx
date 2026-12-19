import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ConfirmProvider } from "@/components/providers/confirm-dialog";
import {
  UserSettingsProvider,
  type UserSettings,
  type UserSettingsTransport,
} from "@/components/providers/user-settings";

import { BookingPage, showBookingToast } from "./booking-page";
import { DetailPage } from "./detail-page";
import { EditFooter, EditPage, EditSection } from "./edit-page";
import { EmptyState } from "./empty-state";
import { FilterBar, SearchFilter, SelectFilter, SwitchFilter } from "./filter-bar";
import { JournalPage, JournalPager, useJournalUndo } from "./journal-page";
import { ListPage } from "./list-page";
import { OverviewPage, StatusSummary } from "./overview-page";
import {
  SETTING_SAVE_DEBOUNCE_MS,
  SettingNumber,
  SettingSwitch,
  SettingText,
  SettingsGroup,
  SettingsPage,
} from "./settings-page";

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
const routerMock = vi.hoisted(() => ({ push: vi.fn(), back: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => routerMock }));
vi.mock("sonner", () => ({ toast: toastMock }));

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

function fakeTransport() {
  const saved: [string, unknown][] = [];
  const transport: UserSettingsTransport = {
    save(key, value) {
      saved.push([key, value]);
      return Promise.resolve();
    },
    remove: () => Promise.resolve(),
  };
  return Object.assign(transport, { saved });
}

function withProviders(
  ui: React.ReactNode,
  settings: UserSettings = {},
  transport = fakeTransport(),
) {
  render(
    <UserSettingsProvider initial={settings} transport={transport}>
      <ConfirmProvider>{ui}</ConfirmProvider>
    </UserSettingsProvider>,
  );
  return transport;
}

beforeEach(() => {
  toastMock.success.mockReset();
  toastMock.error.mockReset();
});
afterEach(cleanup);

describe("ListPage", () => {
  it("renders title, primary action, filters and the table slot", async () => {
    const user = userEvent.setup();
    const onClear = vi.fn();
    const onShowDisabled = vi.fn();
    render(
      <ListPage
        title="Locations"
        primaryAction={{ label: "Add", href: "/location/new" }}
        filters={
          <FilterBar onClear={onClear}>
            <SearchFilter value="" onChange={() => {}} />
            <SwitchFilter label="Show disabled" checked={false} onChange={onShowDisabled} />
          </FilterBar>
        }
      >
        <EmptyState title="No locations yet" />
      </ListPage>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Locations" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Add" }).getAttribute("href")).toBe("/location/new");
    expect(screen.getByRole("searchbox", { name: "Search" })).toBeTruthy();
    await user.click(screen.getByRole("switch", { name: "Show disabled" }));
    expect(onShowDisabled).toHaveBeenCalledWith(true);
    await user.click(screen.getByRole("button", { name: "Clear filter" }));
    expect(onClear).toHaveBeenCalled();
    expect(screen.getByText("No locations yet")).toBeTruthy();
  });
});

describe("FilterBar", () => {
  const options = [{ value: "2", label: "Fridge" }];

  it("folds the filters behind a phone Filter button counting the active ones", async () => {
    const user = userEvent.setup();
    render(
      <FilterBar onClear={() => {}}>
        <SearchFilter value="" onChange={() => {}} />
        <>
          <SelectFilter label="Location" value="2" onChange={() => {}} options={options} />
          <SelectFilter label="Product group" value="" onChange={() => {}} options={options} />
        </>
        <SwitchFilter label="Show disabled" checked onChange={() => {}} />
      </FilterBar>,
    );
    const bar = screen.getByRole("group", { name: "Filters" });
    const toggle = within(bar).getByRole("button", { name: "Filter 2 active" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(bar).toHaveAttribute("data-expanded", "false");
    // The search is marked to stay visible while folded (CSS hides the other children).
    expect(screen.getByLabelText("Search").closest("[data-filter=search]")).not.toBeNull();
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(bar).toHaveAttribute("data-expanded", "true");
  });

  it("has no Filter button when only a search is there, and honours activeCount", () => {
    const { unmount } = render(
      <FilterBar onClear={() => {}}>
        <SearchFilter value="x" onChange={() => {}} />
      </FilterBar>,
    );
    expect(screen.queryByRole("button", { name: /^Filter/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Clear filter" })).toBeInTheDocument();
    unmount();
    render(
      <FilterBar activeCount={3}>
        <div>Date range</div>
      </FilterBar>,
    );
    expect(screen.getByRole("button", { name: "Filter 3 active" })).toBeInTheDocument();
  });
});

describe("StatusSummary", () => {
  function Harness({ onChange }: { onChange: (value: string | null) => void }) {
    const [value, setValue] = useState<string | null>(null);
    return (
      <OverviewPage
        title="Stock overview"
        summary={
          <StatusSummary
            value={value}
            onChange={(next) => {
              setValue(next);
              onChange(next);
            }}
            items={[
              { id: "due", label: "due soon", count: 3, tone: "warning" },
              {
                id: "expired",
                label: "expired",
                count: 0,
                tone: "destructive",
                hideWhenZero: true,
              },
              { id: "overdue", label: "overdue", count: 0, tone: "destructive" },
            ]}
          />
        }
      >
        table
      </OverviewPage>
    );
  }

  it("toggles one status filter and labels counts in text", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const group = screen.getByRole("group", { name: "Status filter" });
    expect(within(group).queryByRole("button", { name: /expired/ })).toBeNull();
    const due = within(group).getByRole("button", { name: "3 due soon" });
    expect(due.getAttribute("aria-pressed")).toBe("false");
    await user.click(due);
    expect(onChange).toHaveBeenLastCalledWith("due");
    expect(due.getAttribute("aria-pressed")).toBe("true");
    await user.click(due);
    expect(onChange).toHaveBeenLastCalledWith(null);
    expect(within(group).getByRole("button", { name: "0 overdue" })).toBeTruthy();
  });
});

describe("EditPage", () => {
  it("page mode: h1 title, sections as cards, Cancel links back", () => {
    render(
      <EditPage title="Edit location">
        <form>
          <EditSection title="General">field</EditSection>
          <EditFooter cancelHref="/locations">
            <button type="submit">Save</button>
          </EditFooter>
        </form>
      </EditPage>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Edit location" })).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "General" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Cancel" }).getAttribute("href")).toBe("/locations");
    // Save comes first in the DOM (Enter / tab order), Cancel after it.
    const footer = screen.getByRole("button", { name: "Save" }).parentElement!;
    expect(footer.dataset.slot).toBe("edit-footer");
    expect(footer.lastElementChild?.textContent).toBe("Cancel");
  });

  it("page mode: shows Back only when `back` is set (ADD-002)", () => {
    const { unmount } = render(
      <EditPage title="Edit chore" back={{ fallbackHref: "/chores" }}>
        <form />
      </EditPage>,
    );
    const back = screen.getByRole("link", { name: "Back" });
    expect(back.getAttribute("href")).toBe("/chores");
    // Above the title, inside the header.
    expect(back.closest("header")).toBeTruthy();
    unmount();
    render(
      <ListPage title="Products">
        <div />
      </ListPage>,
    );
    expect(screen.queryByRole("link", { name: "Back" })).toBeNull();
  });

  it("page mode: Cancel goes back through the in-app history (ADD-002)", async () => {
    const user = userEvent.setup();
    routerMock.back.mockClear();
    routerMock.push.mockClear();
    window.history.replaceState({ __grocyNavIndex: 2 }, "");
    render(
      <EditPage title="Edit location">
        <form>
          <EditFooter cancelHref="/locations">
            <button type="submit">Save</button>
          </EditFooter>
        </form>
      </EditPage>,
    );
    await user.click(screen.getByRole("link", { name: "Cancel" }));
    expect(routerMock.back).toHaveBeenCalledTimes(1);
    expect(routerMock.push).not.toHaveBeenCalled();
    window.history.replaceState(null, "");
  });

  it("dialog mode: renders in a dialog and Cancel closes it", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <EditPage mode="dialog" open onOpenChange={onOpenChange} title="Create product">
        <form>
          <EditSection title="General">field</EditSection>
          <EditFooter>
            <button type="submit">Save</button>
          </EditFooter>
        </form>
      </EditPage>,
    );
    const dialog = screen.getByRole("dialog", { name: "Create product" });
    expect(within(dialog).queryByRole("heading", { level: 1 })).toBeNull();
    await user.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe("BookingPage", () => {
  it("shows the side card beside the form and as a mobile disclosure", async () => {
    const user = userEvent.setup();
    render(
      <BookingPage title="Purchase" sideCard={<p>Milk card</p>} sideCardTitle="Product overview">
        <input aria-label="Product" />
      </BookingPage>,
    );
    expect(screen.getByRole("complementary", { name: "Product overview" })).toBeTruthy();
    const trigger = screen.getByRole("button", { name: "Product overview" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await user.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getAllByText("Milk card")).toHaveLength(2);
  });

  it("has no side card until something is picked", () => {
    render(
      <BookingPage title="Purchase" sideCard={null}>
        <input aria-label="Product" />
      </BookingPage>,
    );
    expect(screen.queryByRole("complementary")).toBeNull();
  });

  it("showBookingToast offers Undo, then reports the undo", async () => {
    const onUndo = vi.fn(() => Promise.resolve());
    const afterUndo = vi.fn();
    showBookingToast({ message: "Added 1 Pack of Milk to stock", onUndo, afterUndo });
    const [message, options] = toastMock.success.mock.calls[0]!;
    expect(message).toBe("Added 1 Pack of Milk to stock");
    expect(options.action.label).toBe("Undo");
    options.action.onClick();
    await waitFor(() => expect(afterUndo).toHaveBeenCalled());
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(toastMock.success).toHaveBeenLastCalledWith("Booking successfully undone");
  });

  it("showBookingToast shows the API error when undo fails", async () => {
    showBookingToast({
      message: "Added",
      onUndo: () =>
        Promise.reject({ error_message: "Booking does not exist or was already undone" }),
    });
    toastMock.success.mock.calls[0]![1].action.onClick();
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith("Booking does not exist or was already undone"),
    );
  });

  it("showBookingToast has no action without an undo call", () => {
    showBookingToast({ message: "Chore tracked" });
    expect(toastMock.success.mock.calls[0]![1].action).toBeUndefined();
  });
});

describe("JournalPage", () => {
  function UndoHarness({ run, onDone }: { run: () => Promise<unknown>; onDone: () => void }) {
    const undo = useJournalUndo();
    return (
      <JournalPage title="Stock journal">
        <button type="button" onClick={() => void undo({ run, onDone })}>
          Undo transaction
        </button>
      </JournalPage>
    );
  }

  it("asks before undoing and reports success", async () => {
    const user = userEvent.setup();
    const run = vi.fn(() => Promise.resolve());
    const onDone = vi.fn();
    withProviders(<UndoHarness run={run} onDone={onDone} />);
    await user.click(screen.getByRole("button", { name: "Undo transaction" }));
    await user.click(await screen.findByRole("button", { name: "No" }));
    expect(run).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Undo transaction" }));
    expect(screen.getByRole("alertdialog").textContent).toContain(
      "Are you sure you want to undo this booking?",
    );
    await user.click(screen.getByRole("button", { name: "Yes" }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(run).toHaveBeenCalledTimes(1);
    expect(toastMock.success).toHaveBeenCalledWith("Booking successfully undone");
  });

  it("pager moves between pages and disables at the ends", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(<JournalPager page={1} pageCount={3} totalItems={23} onPageChange={onPageChange} />);
    expect(screen.getByText("Page 1 of 3 (23 entries)")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Previous" }).hasAttribute("disabled")).toBe(true);
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });
});

describe("SettingsPage", () => {
  it("saves a switch at once as boolean and shows Saved", async () => {
    const user = userEvent.setup();
    const transport = withProviders(
      <SettingsPage title="Stock settings">
        <SettingsGroup title="Stock overview">
          <SettingSwitch settingKey="show_icon" label="Show an icon" />
        </SettingsGroup>
      </SettingsPage>,
      { show_icon: "0" },
    );
    expect(screen.getByRole("heading", { level: 2, name: "Stock overview" })).toBeTruthy();
    const toggle = screen.getByRole("switch", { name: "Show an icon" });
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    await user.click(toggle);
    expect(transport.saved).toEqual([["show_icon", true]]);
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Saved"));
  });

  it("debounces text while typing and saves on blur", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      const transport = withProviders(
        <SettingsPage title="Settings">
          <SettingsGroup title="Group">
            <SettingText settingKey="note" label="Note" />
          </SettingsGroup>
        </SettingsPage>,
      );
      const input = screen.getByRole("textbox", { name: "Note" });
      await user.type(input, "abc");
      expect(transport.saved).toEqual([]);
      expect((input as HTMLInputElement).value).toBe("abc");
      await act(() => vi.advanceTimersByTimeAsync(SETTING_SAVE_DEBOUNCE_MS + 10));
      expect(transport.saved).toEqual([["note", "abc"]]);
      await user.type(input, "d");
      await user.tab();
      expect(transport.saved).toEqual([
        ["note", "abc"],
        ["note", "abcd"],
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not save an invalid number", async () => {
    const user = userEvent.setup();
    const transport = withProviders(
      <SettingsPage title="Settings">
        <SettingsGroup title="Group">
          <SettingNumber settingKey="stock_due_soon_days" label="Due soon days" min={1} />
        </SettingsGroup>
      </SettingsPage>,
      { stock_due_soon_days: "5" },
    );
    const input = screen.getByRole("spinbutton", { name: "Due soon days" });
    expect((input as HTMLInputElement).value).toBe("5");
    await user.clear(input);
    await user.type(input, "0");
    await user.tab();
    expect(transport.saved).toEqual([]);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    await user.clear(input);
    await user.type(input, "7");
    await user.tab();
    expect(transport.saved).toEqual([["stock_due_soon_days", 7]]);
    expect(input.getAttribute("aria-invalid")).toBeNull();
  });
});

describe("DetailPage", () => {
  it("shows the empty hint until an item is selected, and Back clears it", async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    const { rerender } = render(
      <DetailPage
        title="Recipes"
        list={<p>list</p>}
        detail={null}
        emptyDetail="Select a recipe"
        onBack={onBack}
      />,
    );
    expect(screen.getByText("Select a recipe")).toBeTruthy();
    rerender(
      <DetailPage title="Recipes" list={<p>list</p>} detail={<p>Pancakes</p>} onBack={onBack} />,
    );
    expect(screen.getByText("Pancakes")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(onBack).toHaveBeenCalled();
  });
});
