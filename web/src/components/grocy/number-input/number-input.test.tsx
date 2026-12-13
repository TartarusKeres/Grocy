import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";

import { UserSettingsProvider, type UserSettings } from "@/components/providers/user-settings";

import { NumberInput, type NumberInputProps } from "./number-input";

function Harness({
  initial = null,
  settings = {},
  ...props
}: Partial<NumberInputProps> & { initial?: number | null; settings?: UserSettings }) {
  const [value, setValue] = useState<number | null>(initial);
  return (
    <UserSettingsProvider initial={settings}>
      <label htmlFor="amount">Amount</label>
      <NumberInput id="amount" {...props} value={value} onChange={setValue} />
      <output data-testid="value">{String(value)}</output>
      <button type="button" onClick={() => setValue(7)}>
        set 7
      </button>
    </UserSettingsProvider>
  );
}

const input = () => screen.getByRole("spinbutton", { name: "Amount" });
const value = () => screen.getByTestId("value").textContent;

describe("NumberInput", () => {
  afterEach(cleanup);

  it("formats the initial value and reports typed values", async () => {
    const user = userEvent.setup();
    render(<Harness initial={1.5} kind="price" />);
    expect(input()).toHaveProperty("value", "1.50");
    await user.clear(input());
    await user.type(input(), "2,5");
    expect(value()).toBe("2.5");
    await user.tab();
    expect(input()).toHaveProperty("value", "2.50");
  });

  it("steps with the buttons and the arrow keys (legacy +/-1)", async () => {
    const user = userEvent.setup();
    render(<Harness kind="amount" />);
    await user.click(screen.getByRole("button", { name: "Increase" }));
    expect(value()).toBe("1");
    await user.click(screen.getByRole("button", { name: "Increase" }));
    await user.click(screen.getByRole("button", { name: "Decrease" }));
    expect(value()).toBe("1");
    input().focus();
    await user.keyboard("{ArrowUp}{ArrowUp}");
    expect(value()).toBe("3");
    expect(input()).toHaveProperty("value", "3");
    expect(screen.getByRole("button", { name: "Increase" }).tabIndex).toBe(-1);
  });

  it("applies the auto decimal separator when the setting is on", async () => {
    const user = userEvent.setup();
    render(<Harness kind="price" settings={{ stock_auto_decimal_separator_prices: "1" }} />);
    await user.type(input(), "1234");
    await user.tab();
    expect(value()).toBe("12.34");
    expect(input()).toHaveProperty("value", "12.34");
  });

  it("leaves prices alone without the setting", async () => {
    const user = userEvent.setup();
    render(<Harness kind="price" />);
    await user.type(input(), "1234");
    await user.tab();
    expect(value()).toBe("1234");
    expect(input()).toHaveProperty("value", "1234.00");
  });

  it("keeps unparseable text and reports NaN", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.type(input(), "abc");
    await user.tab();
    expect(value()).toBe("NaN");
    expect(input()).toHaveProperty("value", "abc");
  });

  it("follows outside value changes and shows the unit", async () => {
    const user = userEvent.setup();
    render(<Harness initial={1} unit="Pack" />);
    await user.click(screen.getByRole("button", { name: "set 7" }));
    expect(input()).toHaveProperty("value", "7");
    expect(screen.getByText("Pack")).toBeTruthy();
  });

  it("does not step when disabled", () => {
    render(<Harness initial={1} disabled />);
    fireEvent.click(screen.getByRole("button", { name: "Increase" }));
    expect(value()).toBe("1");
  });
});
