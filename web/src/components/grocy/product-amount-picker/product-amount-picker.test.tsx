// Owner WP: P4-06
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { GrocyForm, SubmitButton, useGrocyForm } from "@/components/grocy/form";
import { ConfirmProvider } from "@/components/providers/confirm-dialog";
import { UserSettingsProvider } from "@/components/providers/user-settings";

import { QU_REQUIRED_MESSAGE, TARE_WEIGHT_INFO, type ResolvedConversion } from "./conversions";
import { ProductAmountPicker, type ProductAmountPickerProps } from "./product-amount-picker";

// jsdom lacks what Radix Select uses.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const schema = z.object({
  display_amount: z.number().nullable(),
  qu_id: z.number().nullable(),
  amount: z.number().nullable(),
});
type Values = z.infer<typeof schema>;

const units = [
  { id: 2, name: "Piece", name_plural: "Pieces" },
  { id: 3, name: "Pack", name_plural: "Packs" },
  { id: 6, name: "Milliliter", name_plural: "Milliliters" },
];
const conv = (product: number, from: number, to: number, factor: number): ResolvedConversion => {
  const u = units.find((x) => x.id === to)!;
  return {
    product_id: product,
    from_qu_id: from,
    to_qu_id: to,
    to_qu_name: u.name,
    to_qu_name_plural: u.name_plural,
    factor,
  };
};
// Product 1: stock unit Piece, 1 Pack = 6 Pieces. Product 2: only Milliliter.
const conversions = [conv(1, 2, 2, 1), conv(1, 2, 3, 1 / 6), conv(1, 3, 2, 6), conv(2, 6, 6, 1)];

function Providers({ children }: { children: ReactNode }) {
  return (
    <UserSettingsProvider initial={{ stock_decimal_places_amounts: 2 }}>
      <ConfirmProvider>{children}</ConfirmProvider>
    </UserSettingsProvider>
  );
}

function TestForm({
  onSubmit,
  values = { display_amount: 1, qu_id: null, amount: null },
  ...props
}: Partial<ProductAmountPickerProps<Values>> & {
  onSubmit: (values: Values) => unknown;
  values?: Values;
}) {
  const form = useGrocyForm<Values>({ schema, defaultValues: values });
  return (
    <GrocyForm form={form} onSubmit={onSubmit} aria-label="Purchase">
      <ProductAmountPicker<Values>
        productId={1}
        destinationQuId={2}
        conversions={conversions}
        quantityUnits={units}
        {...props}
      />
      <SubmitButton action="save">OK</SubmitButton>
    </GrocyForm>
  );
}

async function chooseUnit(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole("combobox", { name: "Quantity unit" }));
  await user.click(within(screen.getByRole("listbox")).getByRole("option", { name }));
}

describe("ProductAmountPicker", () => {
  afterEach(cleanup);

  it("converts the amount to the stock unit and shows the hint", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<TestForm onSubmit={onSubmit} defaultQuId={3} />, { wrapper: Providers });
    expect(await screen.findByText("This equals 6 Pieces")).toBeTruthy();
    const amount = screen.getByRole("spinbutton", { name: "Amount" });
    await user.clear(amount);
    await user.type(amount, "2");
    expect(await screen.findByText("This equals 12 Pieces")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "OK" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({ display_amount: 2, qu_id: 3, amount: 12 });
  });

  it("hides the hint for the stock unit and lists one option per unit", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<TestForm onSubmit={onSubmit} defaultQuId={3} />, { wrapper: Providers });
    await screen.findByText("This equals 6 Pieces");
    await user.click(screen.getByRole("combobox", { name: "Quantity unit" }));
    expect(
      within(screen.getByRole("listbox"))
        .getAllByRole("option")
        .map((o) => o.textContent),
    ).toEqual(["Piece", "Pack"]);
    await user.click(screen.getByRole("option", { name: "Piece" }));
    await waitFor(() => expect(screen.queryByText(/This equals/)).toBeNull());
    await user.click(screen.getByRole("button", { name: "OK" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ qu_id: 2, amount: 1 });
  });

  it("selects and locks the only unit of a product", async () => {
    render(<TestForm onSubmit={vi.fn()} productId={2} destinationQuId={6} />, {
      wrapper: Providers,
    });
    const select = screen.getByRole("combobox", { name: "Quantity unit" });
    await waitFor(() => expect(select.textContent).toBe("Milliliter"));
    expect(select.hasAttribute("disabled")).toBe(true);
  });

  it("requires a unit and the legacy minimum amount", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <TestForm onSubmit={onSubmit} values={{ display_amount: 0, qu_id: null, amount: null }} />,
      {
        wrapper: Providers,
      },
    );
    await user.click(screen.getByRole("button", { name: "OK" }));
    expect(await screen.findByText(QU_REQUIRED_MESSAGE)).toBeTruthy();
    expect(
      screen.getByText(
        "This cannot be lower than 0.01 and needs to be a valid number with max. 2 decimal places",
      ),
    ).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("locks the stock unit and shows the info with tare weight handling", async () => {
    render(<TestForm onSubmit={vi.fn()} defaultQuId={3} tareWeightHandling min={300} />, {
      wrapper: Providers,
    });
    expect(screen.getByText(TARE_WEIGHT_INFO)).toBeTruthy();
    const select = screen.getByRole("combobox", { name: "Quantity unit" });
    await waitFor(() => expect(select.textContent).toBe("Piece"));
    expect(select.hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("spinbutton", { name: "Amount" }).getAttribute("aria-valuemin")).toBe(
      "300",
    );
  });

  it("offers every unit without conversion in any-unit mode", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<TestForm onSubmit={onSubmit} allowAnyQu defaultQuId={6} />, { wrapper: Providers });
    await chooseUnit(user, "Pack");
    expect(screen.queryByText(/This equals/)).toBeNull();
    await user.click(screen.getByRole("button", { name: "OK" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({ qu_id: 3, amount: 1 });
  });
});
