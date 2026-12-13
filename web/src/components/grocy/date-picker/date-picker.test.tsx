import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { GrocyForm, SubmitButton, useGrocyForm } from "@/components/grocy/form";
import { ConfirmProvider } from "@/components/providers/confirm-dialog";

import { DateField } from "./date-field";
import { DatePicker, DateTimeago, type DatePickerProps } from "./date-picker";

// jsdom lacks what Radix popover/checkbox use.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.scrollIntoView ??= () => {};

const NOW = new Date(2026, 5, 15, 14, 30, 5); // 2026-06-15 14:30:05 local
const now = () => NOW;

afterEach(cleanup);

function Harness({ initial = "", ...props }: Partial<DatePickerProps> & { initial?: string }) {
  const [value, setValue] = useState(initial);
  return (
    <form>
      <label htmlFor="due">Due date</label>
      <DatePicker id="due" value={value} onChange={setValue} now={now} {...props} />
      <label htmlFor="price">Price</label>
      <input id="price" />
    </form>
  );
}

const dateInput = () => screen.getByLabelText("Due date") as HTMLInputElement;

describe("DatePicker keyboard shortcuts (legacy datetimepicker.js keyup handler)", () => {
  it.each([
    ["x", "2999-12-31"],
    ["X", "2999-12-31"],
    ["+1d", "2026-06-16"],
    ["-3d", "2026-06-12"],
    ["+2m", "2026-08-15"],
    ["+1y", "2027-06-15"],
    ["1224", "2026-12-24"],
    ["0101", "2027-01-01"],
    ["20270315", "2027-03-15"],
    ["202702e", "2027-02-28"],
    ["202702+", "2027-02-28"],
  ])("%s → %s and focus moves to the next input", async (typed, expected) => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(dateInput());
    await user.keyboard(typed);
    expect(dateInput().value).toBe(expected);
    expect(document.activeElement).toBe(screen.getByLabelText("Price"));
  });

  it("an arrow key in an empty input sets today and moves on", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(dateInput());
    await user.keyboard("{ArrowDown}");
    expect(dateInput().value).toBe("2026-06-15");
    expect(document.activeElement).toBe(screen.getByLabelText("Price"));
  });

  it.each([
    ["{ArrowUp}", "2026-02-28"],
    ["{ArrowDown}", "2026-03-02"],
    ["{ArrowLeft}", "2026-02-22"],
    ["{ArrowRight}", "2026-03-08"],
    ["{Shift>}{ArrowUp}{/Shift}", "2026-02-01"],
    ["{Shift>}{ArrowDown}{/Shift}", "2026-04-01"],
    ["{Shift>}{ArrowLeft}{/Shift}", "2025-03-01"],
    ["{Shift>}{ArrowRight}{/Shift}", "2027-03-01"],
  ])("%s on 2026-03-01 → %s, focus stays", async (keys, expected) => {
    const user = userEvent.setup();
    render(<Harness initial="2026-03-01" />);
    await user.click(dateInput());
    await user.keyboard(keys);
    expect(dateInput().value).toBe(expected);
    expect(document.activeElement).toBe(dateInput());
  });

  it("arrows repeat and keep the time in datetime format", async () => {
    const user = userEvent.setup();
    render(<Harness initial="2026-03-01 08:15:00" format="YYYY-MM-DD HH:mm:ss" />);
    await user.click(dateInput());
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(dateInput().value).toBe("2026-03-03 08:15:00");
  });

  it("plain typing is kept as typed", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(dateInput());
    await user.keyboard("2026-07-04");
    expect(dateInput().value).toBe("2026-07-04");
    expect(document.activeElement).toBe(dateInput());
  });

  it("calls onFocusNext instead of the next form field", async () => {
    const user = userEvent.setup();
    const onFocusNext = vi.fn();
    render(<Harness onFocusNext={onFocusNext} />);
    await user.click(dateInput());
    await user.keyboard("+1d");
    expect(onFocusNext).toHaveBeenCalledWith(dateInput());
  });

  it("numberPad sets the numeric keypad", () => {
    render(<Harness numberPad />);
    expect(dateInput().getAttribute("inputmode")).toBe("numeric");
  });
});

describe("DatePicker shortcut checkbox and earlier-than info", () => {
  const shortcut = { value: "2999-12-31", label: "Never overdue" };

  it("checking sets the shortcut value, locks the input and moves on; unchecking clears", async () => {
    const user = userEvent.setup();
    render(<Harness shortcut={shortcut} />);
    const box = screen.getByRole("checkbox", { name: "Never overdue" });
    expect(box.getAttribute("tabindex")).toBe("-1");
    await user.click(box);
    expect(dateInput().value).toBe("2999-12-31");
    expect(dateInput().hasAttribute("readonly")).toBe(true);
    expect(document.activeElement).toBe(screen.getByLabelText("Price"));
    await user.click(box);
    expect(dateInput().value).toBe("");
    expect(dateInput().hasAttribute("readonly")).toBe(false);
    expect(document.activeElement).toBe(dateInput());
  });

  it("typing x checks the shortcut", async () => {
    const user = userEvent.setup();
    render(<Harness shortcut={shortcut} />);
    await user.click(dateInput());
    await user.keyboard("x");
    expect(
      screen.getByRole("checkbox", { name: "Never overdue" }).getAttribute("aria-checked"),
    ).toBe("true");
    expect(dateInput().hasAttribute("readonly")).toBe(true);
  });

  it("shows the earlier-than info only for earlier dates", async () => {
    const user = userEvent.setup();
    render(
      <Harness
        earlierThan={{
          limit: "2026-06-15",
          text: "The given date is earlier than today, are you sure?",
        }}
      />,
    );
    await user.click(dateInput());
    await user.keyboard("-1d");
    expect(screen.getByText("The given date is earlier than today, are you sure?")).toBeTruthy();
    await user.click(dateInput());
    await user.keyboard("{ArrowDown}");
    expect(screen.queryByText(/earlier than today/)).toBeNull();
  });
});

describe("DatePicker calendar popover", () => {
  it("opens from the button and picks a day", async () => {
    const user = userEvent.setup();
    render(<Harness initial="2026-06-10" />);
    await user.click(screen.getByRole("button", { name: "Show calendar" }));
    await user.click(screen.getByRole("button", { name: /June 20th, 2026/ }));
    expect(dateInput().value).toBe("2026-06-20");
  });

  it("Today sets now; hidden when limited to now, later days disabled", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Show calendar" }));
    await user.click(screen.getByRole("button", { name: "Today" }));
    expect(dateInput().value).toBe("2026-06-15");
    unmount();
    render(<Harness limitEndToNow />);
    await user.click(screen.getByRole("button", { name: "Show calendar" }));
    expect(screen.queryByRole("button", { name: "Today" })).toBeNull();
    expect(screen.getByRole("button", { name: /June 16th, 2026/ }).hasAttribute("disabled")).toBe(
      true,
    );
  });
});

describe("DateTimeago", () => {
  it.each([
    ["2026-06-15", "Today"],
    ["2026-06-18", "in 2 days"],
    ["2026-04-15", "2 months ago"],
    ["2999-12-31", ""],
    ["2026-06", ""],
  ])("%s → %j", (value, text) => {
    render(<DateTimeago value={value} now={now} />);
    expect(document.querySelector("time")?.textContent).toBe(text);
    cleanup();
  });
});

describe("DateField", () => {
  function Form({ onSubmit }: { onSubmit: (v: { best_before_date: string }) => void }) {
    const form = useGrocyForm({
      schema: z.object({ best_before_date: z.string() }),
      defaultValues: { best_before_date: "" },
    });
    return (
      <GrocyForm form={form} onSubmit={(v) => onSubmit(v)}>
        <DateField
          name="best_before_date"
          label="Due date"
          invalidFeedback="A due date is required"
          now={now}
        />
        <SubmitButton action="return">OK</SubmitButton>
      </GrocyForm>
    );
  }

  it("shows the legacy feedback when empty and submits a valid date", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <ConfirmProvider>
        <Form onSubmit={onSubmit} />
      </ConfirmProvider>,
    );
    await user.click(screen.getByRole("button", { name: "OK" }));
    expect(await screen.findByText("A due date is required")).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
    await user.click(screen.getByLabelText(/Due date/));
    await user.keyboard("+3d");
    expect(screen.getByText("in 2 days")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "OK" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ best_before_date: "2026-06-18" }));
  });
});
