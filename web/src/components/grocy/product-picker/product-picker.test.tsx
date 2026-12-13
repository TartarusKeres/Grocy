// Owner WP: P4-04
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { QueryProvider } from "@/client/api";
import { GrocyForm, SubmitButton, useGrocyForm } from "@/components/grocy/form";
import { ConfirmProvider } from "@/components/providers/confirm-dialog";
import { UserSettingsProvider } from "@/components/providers/user-settings";

import type { ProductSelection } from "./match";
import {
  NOT_IN_STOCK_MESSAGE,
  ProductPicker,
  type BarcodeSource,
  type ExternalBarcodeLookup,
} from "./product-picker";
import { useProductPicker, type ProductPickerController } from "./use-product-picker";

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  search: "",
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, replace: nav.replace }),
  usePathname: () => "/purchase",
  useSearchParams: () => new URLSearchParams(nav.search),
}));

const apiMock = vi.hoisted(() => ({
  existsAsProductOrBarcode: vi.fn<(input: string) => Promise<boolean>>(),
  fetchProductDetails: vi.fn(),
  addBarcodeToProduct: vi.fn<(id: number, barcode: string, extras?: unknown) => Promise<number>>(),
}));
vi.mock("./api", () => apiMock);

const toastMock = vi.hoisted(() => ({ error: vi.fn(), warning: vi.fn() }));
vi.mock("sonner", () => ({ toast: toastMock }));

const products = [
  { id: 1, name: "Cookies", barcodes: "4006381333931,ABC123" },
  { id: 2, name: "Chocolate", barcodes: null },
  { id: 3, name: "Milk", barcodes: "9900" },
];

const schema = z.object({ product_id: z.number().nullable() });
type Values = z.infer<typeof schema>;

function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <UserSettingsProvider initial={{}}>
        <ConfirmProvider>{children}</ConfirmProvider>
      </UserSettingsProvider>
    </QueryProvider>
  );
}

interface HarnessProps {
  onSubmit?: (v: Values) => void;
  onSelection?: (s: ProductSelection | null) => void;
  onController?: (c: ProductPickerController) => void;
  prefillById?: number;
  prefillByName?: string;
  disallowAdd?: boolean;
  disallowAll?: boolean;
  sources?: BarcodeSource[];
  externalLookup?: ExternalBarcodeLookup;
}

function Harness({
  onSubmit = () => {},
  onSelection,
  onController,
  prefillById,
  prefillByName,
  disallowAdd,
  disallowAll,
  sources,
  externalLookup,
}: HarnessProps) {
  const form = useGrocyForm<Values>({ schema, defaultValues: { product_id: null } });
  const picker = useProductPicker({ loadDetails: false });
  onController?.(picker);
  return (
    <GrocyForm form={form} onSubmit={(v) => onSubmit(v)} aria-label="Purchase">
      <ProductPicker<Values>
        products={products}
        controller={picker}
        onSelectionChange={onSelection}
        prefillById={prefillById}
        prefillByName={prefillByName}
        nextInputSelector="#amount"
        disallowAddProductWorkflows={disallowAdd}
        disallowAllProductWorkflows={disallowAll}
        barcodeSources={sources}
        externalLookup={externalLookup}
      />
      <input id="amount" aria-label="Amount" />
      <SubmitButton action="return">Save</SubmitButton>
    </GrocyForm>
  );
}

function input(): HTMLInputElement {
  return screen.getByRole("combobox", { name: /Product/ }) as HTMLInputElement;
}

beforeEach(() => {
  nav.search = "";
  nav.push.mockReset();
  nav.replace.mockReset();
  apiMock.existsAsProductOrBarcode.mockReset().mockResolvedValue(false);
  apiMock.addBarcodeToProduct.mockReset().mockResolvedValue(10);
  toastMock.warning.mockReset();
});
afterEach(cleanup);

describe("ProductPicker selection", () => {
  it("requires a product with the legacy message", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />, { wrapper: Providers });
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("You have to select a product")).toBeTruthy();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("searches names and barcodes and picks with the keyboard", async () => {
    const user = userEvent.setup();
    const onSelection = vi.fn();
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} onSelection={onSelection} />, { wrapper: Providers });
    await user.type(input(), "choc{Enter}");
    expect(input().value).toBe("Chocolate");
    expect(onSelection).toHaveBeenLastCalledWith({
      product_id: 2,
      barcode: null,
      grocycode: false,
      stock_entry_id: null,
    });
    await user.clear(input());
    await user.type(input(), "40063");
    await user.click(screen.getByRole("option", { name: "Cookies" }));
    expect(input().value).toBe("Cookies");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ product_id: 1 }));
  });

  it("selects a scanned barcode on Enter (USB scanner) and remembers the code", async () => {
    const user = userEvent.setup();
    const onSelection = vi.fn();
    render(<Harness onSelection={onSelection} />, { wrapper: Providers });
    // A partial barcode would filter "Cookies"; the full one must resolve, not pick the list.
    await user.type(input(), "abc123{Enter}");
    expect(input().value).toBe("Cookies");
    expect(onSelection).toHaveBeenLastCalledWith({
      product_id: 1,
      barcode: "abc123",
      grocycode: false,
      stock_entry_id: null,
    });
    expect(apiMock.existsAsProductOrBarcode).not.toHaveBeenCalled();
  });

  it("selects product and stock entry grocycodes on Tab", async () => {
    const user = userEvent.setup();
    const onSelection = vi.fn();
    render(<Harness onSelection={onSelection} />, { wrapper: Providers });
    await user.type(input(), "grcy:p:3:65a1b2c3d4e5f{Tab}");
    expect(input().value).toBe("Milk");
    expect(onSelection).toHaveBeenLastCalledWith({
      product_id: 3,
      barcode: "grcy:p:3:65a1b2c3d4e5f",
      grocycode: true,
      stock_entry_id: "65a1b2c3d4e5f",
    });
  });

  it("resolves an exact name on blur and keeps partial text unselected", async () => {
    const user = userEvent.setup();
    render(<Harness />, { wrapper: Providers });
    await user.type(input(), "milk");
    await user.click(document.body);
    expect(input().value).toBe("Milk");
    await user.clear(input());
    await user.type(input(), "Coo");
    await user.click(document.body);
    // Some name contains it: no workflow, the text stays, nothing is selected.
    expect(input().value).toBe("Coo");
    expect(apiMock.existsAsProductOrBarcode).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("prefills by name (barcode first) and by id, then focuses the next input", async () => {
    render(<Harness prefillByName="9900" />, { wrapper: Providers });
    await waitFor(() => expect(input().value).toBe("Milk"));
    expect(document.activeElement?.id).toBe("amount");
    cleanup();
    render(<Harness prefillById={2} />, { wrapper: Providers });
    await waitFor(() => expect(input().value).toBe("Chocolate"));
  });

  it("prefills from ?product-name= after creating a product and strips the flow params", async () => {
    nav.search = "flow=InplaceNewProductWithName&product-name=Cookies&list=2";
    render(<Harness />, { wrapper: Providers });
    await waitFor(() => expect(input().value).toBe("Cookies"));
    expect(nav.replace).toHaveBeenCalledWith("/purchase?list=2", { scroll: false });
  });
});

describe("ProductPicker unknown input workflows", () => {
  async function openDialog(text: string, props: HarnessProps = {}) {
    const user = userEvent.setup();
    render(<Harness {...props} />, { wrapper: Providers });
    await user.type(input(), `${text}{Enter}`);
    const dialog = await screen.findByRole("dialog", { name: "Create or assign product" });
    return { user, dialog };
  }

  it("asks how to proceed and offers the legacy workflows", async () => {
    const { dialog } = await openDialog("12345");
    expect(apiMock.existsAsProductOrBarcode).toHaveBeenCalledWith("12345");
    expect(dialog.textContent).toContain(
      '"12345" could not be resolved to a product, how do you want to proceed?',
    );
    for (const name of [
      "Cancel",
      "Add as new product",
      "Add as barcode to existing product",
      "Add as new product and prefill barcode",
    ]) {
      expect(screen.getByRole("button", { name })).toBeTruthy();
    }
    expect(screen.queryByRole("button", { name: /External barcode lookup/ })).toBeNull();
  });

  it("P creates a product, returning here with its name", async () => {
    const { user } = await openDialog("Oat milk");
    await user.keyboard("p");
    expect(nav.push).toHaveBeenCalledWith(
      "/product/new?flow=InplaceNewProductWithName&name=Oat+milk&returnto=%2Fpurchase%3Fflow%3DInplaceNewProductWithName",
    );
  });

  it("A creates a product and returns in the add-barcode flow", async () => {
    const { user } = await openDialog("12345");
    await user.click(
      screen.getByRole("button", { name: "Add as new product and prefill barcode" }),
    );
    const url = new URL(nav.push.mock.calls[0]![0] as string, "http://x");
    expect(url.searchParams.get("flow")).toBe("InplaceNewProductWithBarcode");
    expect(url.searchParams.get("returnto")).toBe(
      "/purchase?flow=InplaceAddBarcodeToExistingProduct&barcode=12345",
    );
  });

  it("B adds the barcode to the product picked next, on submit", async () => {
    let picker: ProductPickerController | undefined;
    const onSubmit = vi.fn();
    const { user } = await openDialog("12345", {
      onController: (c) => (picker = c),
      onSubmit: (v) => {
        onSubmit(v);
        void picker!.savePendingBarcode({ amount: 2 });
      },
    });
    await user.keyboard("b");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(input().value).toBe("");
    expect(
      screen.getByText(/will be added to the list of barcodes for the selected product on submit/),
    ).toBeTruthy();
    expect(screen.getByText("Barcode lookup is disabled")).toBeTruthy();
    await waitFor(() => expect(document.activeElement).toBe(input()));
    await user.type(input(), "Choc{Enter}");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(apiMock.addBarcodeToProduct).toHaveBeenCalledWith(2, "12345", { amount: 2 }),
    );
    await waitFor(() => expect(screen.queryByText("Barcode lookup is disabled")).toBeNull());
    // The barcode now belongs to Chocolate: scanning it selects the product.
    act(() => picker!.clear());
    await user.type(input(), "12345{Enter}");
    expect(input().value).toBe("Chocolate");
  });

  it("returns from creating a product with a barcode with the barcode pending", async () => {
    nav.search = "flow=InplaceAddBarcodeToExistingProduct&barcode=777&product-name=Milk";
    render(<Harness />, { wrapper: Providers });
    await waitFor(() => expect(input().value).toBe("Milk"));
    expect(screen.getByText("777")).toBeTruthy();
    expect(nav.replace).toHaveBeenCalledWith("/purchase", { scroll: false });
  });

  it("Cancel / Escape closes the dialog and selects the text again", async () => {
    const { user } = await openDialog("12345");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(input()));
    expect(input().value).toBe("12345");
  });

  it("hides the add-product workflows when disallowed", async () => {
    await openDialog("12345", { disallowAdd: true });
    expect(screen.queryByRole("button", { name: "Add as new product" })).toBeNull();
    expect(screen.getByRole("button", { name: "Add as barcode to existing product" })).toBeTruthy();
  });

  it("starts no workflow when all are disallowed", async () => {
    const user = userEvent.setup();
    render(<Harness disallowAll />, { wrapper: Providers });
    expect(screen.queryByText(/start a workflow/)).toBeNull();
    await user.type(input(), "12345{Enter}");
    expect(apiMock.existsAsProductOrBarcode).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("says 'not in stock' for a known product the picker does not offer", async () => {
    apiMock.existsAsProductOrBarcode.mockResolvedValue(true);
    const user = userEvent.setup();
    render(<Harness />, { wrapper: Providers });
    await user.type(input(), "Flour{Enter}");
    expect(await screen.findByText(NOT_IN_STOCK_MESSAGE)).toBeTruthy();
    expect(input().value).toBe("");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("E runs the external lookup extension and edits the created product", async () => {
    const lookup = vi.fn<ExternalBarcodeLookup["lookup"]>().mockResolvedValue({ id: 42 });
    const { user } = await openDialog("12345", {
      externalLookup: { name: "OpenFoodFacts", lookup },
    });
    expect(screen.getByRole("button", { name: /External barcode lookup/ }).textContent).toContain(
      "OpenFoodFacts",
    );
    await user.keyboard("e");
    expect(lookup).toHaveBeenCalledWith("12345");
    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith(
        "/product/42?flow=InplaceNewProductByExternalBarcodeLookupPlugin&returnto=%2Fpurchase%3Fflow%3DInplaceNewProductWithName",
      ),
    );
  });

  it("E warns when the lookup finds nothing", async () => {
    const lookup = vi.fn<ExternalBarcodeLookup["lookup"]>().mockResolvedValue(null);
    const { user } = await openDialog("12345", { externalLookup: { name: "X", lookup } });
    await user.keyboard("e");
    await waitFor(() =>
      expect(toastMock.warning).toHaveBeenCalledWith("Nothing was found for the given barcode"),
    );
  });

  it("barcode sources render next to the input, scan into it and offer C", async () => {
    let scan: ((b: string) => void) | undefined;
    const source: BarcodeSource = {
      id: "fake-camera",
      Control: ({ onScan }) => (
        <button type="button" onClick={() => onScan("9900")}>
          Scan
        </button>
      ),
      retry: { label: "Scan again", start: (onScan) => (scan = onScan) },
    };
    const onSelection = vi.fn();
    const { user } = await openDialog("12345", { sources: [source], onSelection });
    await user.keyboard("c");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    act(() => scan!("ABC123"));
    await waitFor(() => expect(input().value).toBe("Cookies"));
    await user.click(screen.getByRole("button", { name: "Scan" }));
    await waitFor(() => expect(input().value).toBe("Milk"));
    expect(onSelection).toHaveBeenLastCalledWith(
      expect.objectContaining({ product_id: 3, barcode: "9900" }),
    );
  });
});
