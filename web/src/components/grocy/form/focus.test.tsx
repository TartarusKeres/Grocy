import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { focusNextField } from "./focus";

describe("focusNextField", () => {
  afterEach(cleanup);

  it("moves to the next enabled control of the form and selects it", () => {
    render(
      <form>
        <input aria-label="Barcode" />
        <input aria-label="Skipped" disabled />
        <input aria-label="Hidden" type="hidden" />
        <input aria-label="Amount" defaultValue="12" />
        <button type="submit">Save</button>
      </form>,
    );
    const barcode = screen.getByLabelText("Barcode");
    const amount = screen.getByLabelText<HTMLInputElement>("Amount");
    expect(focusNextField(barcode)).toBe(true);
    expect(document.activeElement).toBe(amount);
    expect(amount.selectionEnd! - amount.selectionStart!).toBe(2);
    expect(focusNextField(amount)).toBe(false);
  });
});
