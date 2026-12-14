// Owner WP: P5-06
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ConfirmProvider } from "@/components/providers/confirm-dialog";
import { UserSettingsProvider } from "@/components/providers/user-settings";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DEFAULT_FORMAT_OPTIONS } from "@/lib/format/number";

import type { ProductFormData, ProductFormQuery, ProductRow } from "../types";
import { ProductForm } from "./product-form";

// jsdom lacks what Radix uses.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const router = { push: vi.fn(), refresh: vi.fn(), replace: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const api = vi.hoisted(() => ({
  POST: vi.fn(),
  PUT: vi.fn(),
  DELETE: vi.fn(),
}));
vi.mock("@/client/api", () => ({ api }));

// Tiptap needs a real layout engine; a textarea stands in for the editor.
vi.mock("@/components/grocy/rich-text", () => ({
  RichTextEditor: ({
    id,
    value,
    onChange,
  }: {
    id: string;
    value: string;
    onChange: (v: string) => void;
  }) => <textarea id={id} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />,
}));

const FLAGS = {
  stock: true,
  locationTracking: true,
  priceTracking: true,
  bestBeforeTracking: true,
  openedTracking: true,
  freezing: true,
  recipes: true,
};
const units = [
  { id: 2, name: "Piece", name_plural: "Pieces" },
  { id: 3, name: "Pack", name_plural: "Packs" },
];

function data(over: Partial<ProductFormData> = {}): ProductFormData {
  return {
    product: null,
    locations: [{ id: 1, name: "Pantry" }],
    shoppingLocations: [],
    productGroups: [],
    quantityUnits: units,
    selectableQuantityUnits: units,
    parentProducts: [
      { id: 5, name: "Cheese", cumulate_min_stock_amount_of_sub_products: 1 },
      { id: 6, name: "Pasta", cumulate_min_stock_amount_of_sub_products: 0 },
    ],
    isParentOfOthers: false,
    barcodes: [],
    conversions: [],
    presets: {
      location_id: 1,
      product_group_id: -1,
      qu_id: 2,
      default_due_days: 0,
      treat_opened_as_out_of_stock: true,
    },
    flags: FLAGS,
    formatOptions: DEFAULT_FORMAT_OPTIONS,
    ...over,
  };
}

const QUERY: ProductFormQuery = {
  flow: null,
  name: null,
  returnto: null,
  closeAfterCreation: false,
};

function Providers({ children }: { children: ReactNode }) {
  return (
    <UserSettingsProvider initial={{ stock_decimal_places_amounts: 2 }}>
      <TooltipProvider>
        <ConfirmProvider>{children}</ConfirmProvider>
      </TooltipProvider>
    </UserSettingsProvider>
  );
}

function renderForm(d: ProductFormData, query = QUERY) {
  return render(<ProductForm data={d} query={query} />, { wrapper: Providers });
}

beforeEach(() => {
  vi.clearAllMocks();
  api.POST.mockResolvedValue({ data: { created_object_id: 42 } });
  api.PUT.mockResolvedValue({});
  api.DELETE.mockResolvedValue({});
});
afterEach(cleanup);

describe("ProductForm (create)", () => {
  it("shows the create title, the presets and the save hint", () => {
    renderForm(data());
    expect(screen.getByRole("heading", { name: "Create product" })).toBeTruthy();
    expect(
      screen.getByText("Save & continue to add quantity unit conversions & barcodes"),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Save & return to products" })).toBeTruthy();
    expect(screen.queryByText("Barcodes")).toBeNull();
  });

  it("requires a name", async () => {
    const user = userEvent.setup();
    renderForm(data());
    await user.click(screen.getByRole("button", { name: "Save & continue" }));
    expect(await screen.findByText("A name is required")).toBeTruthy();
    expect(api.POST).not.toHaveBeenCalled();
  });

  it("posts the product and continues to its page", async () => {
    const user = userEvent.setup();
    renderForm(data());
    await user.type(screen.getByLabelText("Name"), "Kiwi");
    await user.click(screen.getByRole("button", { name: "Save & continue" }));
    await waitFor(() => expect(api.POST).toHaveBeenCalledTimes(1));
    const [, init] = api.POST.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(init.body).toMatchObject({
      name: "Kiwi",
      active: 1,
      location_id: 1,
      qu_id_stock: 2,
      qu_id_purchase: 2,
      qu_id_consume: 2,
      qu_id_price: 2,
      treat_opened_as_out_of_stock: 1,
      parent_product_id: null,
    });
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/product/42"));
  });

  it("uploads a chosen picture after creating the product", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderForm(data());
    expect(screen.getByText("No picture available")).toBeTruthy();
    await user.type(screen.getByLabelText("Name"), "Kiwi");
    const file = new File(["x"], "My Kiwi.png", { type: "image/png" });
    await user.upload(screen.getByLabelText("Picture"), file);
    expect(screen.getByTestId("product-picture-label").textContent).toBe("My Kiwi.png");
    await user.click(screen.getByRole("button", { name: "Save & continue" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/product/42"));
    const [, init] = api.POST.mock.calls[0] as [string, { body: Record<string, unknown> }];
    const name = init.body.picture_file_name as string;
    expect(name).toMatch(/^[0-9a-z]+mykiwi\.png$/);
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/files/productpictures/${btoa(name)}`,
      expect.objectContaining({ method: "PUT", body: file }),
    );
    vi.unstubAllGlobals();
  });

  it("returns to the caller with the new name in the in-place flow", async () => {
    const user = userEvent.setup();
    renderForm(data(), {
      flow: "InplaceNewProductWithName",
      name: "Kiwi",
      returnto: "/purchase?embedded",
      closeAfterCreation: false,
    });
    expect(screen.getByLabelText<HTMLInputElement>("Name").value).toBe("Kiwi");
    expect(screen.queryByRole("button", { name: "Save & return to products" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Save & continue" }));
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith("/purchase?embedded&product-name=Kiwi"),
    );
  });
});

const product: ProductRow = {
  id: 7,
  name: "Gouda",
  description: "<p>Hard cheese</p>",
  product_group_id: null,
  active: 1,
  location_id: 1,
  shopping_location_id: null,
  qu_id_purchase: 3,
  qu_id_stock: 2,
  qu_id_consume: 2,
  qu_id_price: 2,
  min_stock_amount: 2,
  default_best_before_days: 30,
  default_best_before_days_after_open: 0,
  default_best_before_days_after_freezing: 0,
  default_best_before_days_after_thawing: 0,
  enable_tare_weight_handling: 0,
  tare_weight: 0,
  not_check_stock_fulfillment_for_recipes: 0,
  parent_product_id: 5,
  calories: null,
  cumulate_min_stock_amount_of_sub_products: 0,
  due_type: 2,
  quick_consume_amount: 1,
  quick_open_amount: 1,
  hide_on_stock_overview: 0,
  should_not_be_frozen: 0,
  treat_opened_as_out_of_stock: 0,
  no_own_stock: 0,
  picture_file_name: null,
  default_consume_location_id: null,
  move_on_open: 0,
  disable_open: 0,
  default_purchase_price_type: 1,
};

describe("ProductForm (edit)", () => {
  const edit = () =>
    data({
      product,
      barcodes: [
        {
          id: 3,
          product_id: 7,
          barcode: "4001",
          qu_id: 3,
          amount: 1,
          shopping_location_id: null,
          last_price: null,
          note: null,
        },
      ],
      conversions: [{ id: 9, product_id: 7, from_qu_id: 3, to_qu_id: 2, factor: 6 }],
    });

  it("disables min. stock amount under an accumulating parent and leaves it out of the PUT", async () => {
    const user = userEvent.setup();
    renderForm(edit());
    expect(screen.getByRole("heading", { name: "Edit product" })).toBeTruthy();
    expect(screen.getByLabelText<HTMLInputElement>("Minimum stock amount").disabled).toBe(true);
    expect(screen.getByLabelText<HTMLInputElement>("Tare weight").disabled).toBe(true);
    await user.click(screen.getByRole("button", { name: "Save & return to products" }));
    await waitFor(() => expect(api.PUT).toHaveBeenCalledTimes(1));
    const [, init] = api.PUT.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(init.body).not.toHaveProperty("min_stock_amount");
    expect(init.body).not.toHaveProperty("tare_weight");
    expect(init.body).toMatchObject({ name: "Gouda", due_type: 2, parent_product_id: 5 });
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/products?product=7"));
  });

  it("shows the current picture and deletes it on save", async () => {
    const fetchMock = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    renderForm(data({ ...edit(), product: { ...product, picture_file_name: "a.jpg" } }));
    expect(screen.getByRole("img", { name: "Current picture" }).getAttribute("src")).toBe(
      "/api/files/productpictures/YS5qcGc=?force_serve_as=picture&best_fit_width=400",
    );
    await user.click(screen.getByRole("button", { name: "Delete picture" }));
    expect(screen.getByText("The current picture will be deleted on save")).toBeTruthy();
    expect(screen.queryByRole("img", { name: "Current picture" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Save & return to products" }));
    await waitFor(() => expect(api.PUT).toHaveBeenCalledTimes(1));
    const [, init] = api.PUT.mock.calls[0] as [string, { body: Record<string, unknown> }];
    expect(init.body.picture_file_name).toBeNull();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/files/productpictures/YS5qcGc=",
      expect.objectContaining({ method: "DELETE" }),
    );
    vi.unstubAllGlobals();
  });

  it("lists barcodes and conversions with the legacy meaning text", () => {
    renderForm(edit());
    expect(screen.getAllByText("4001").length).toBeGreaterThan(0);
    expect(screen.getAllByText("This means 1 Pack is the same as 6 Pieces").length).toBeGreaterThan(
      0,
    );
    expect(screen.getByTestId("product-grocycode").textContent).toBe("grcy:p:7");
  });

  it("deletes a barcode after confirmation", async () => {
    const user = userEvent.setup();
    renderForm(edit());
    const table = screen.getByRole("table", { name: "Barcodes" });
    await user.click(within(table).getAllByRole("button", { name: "Delete this item" })[0]!);
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Are you sure you want to remove this barcode?")).toBeTruthy();
    await user.click(within(dialog).getByRole("button", { name: "Yes" }));
    await waitFor(() => expect(api.DELETE).toHaveBeenCalledTimes(1));
    expect(api.DELETE.mock.calls[0]![1]).toEqual({
      params: { path: { entity: "product_barcodes", objectId: 3 } },
    });
    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
  });

  it("disables the parent picker for a parent of others", () => {
    renderForm(data({ product: { ...product, parent_product_id: null }, isParentOfOthers: true }));
    expect(
      screen.getByText(
        "Not possible because this product is already used as a parent product in another product",
      ),
    ).toBeTruthy();
  });
});
