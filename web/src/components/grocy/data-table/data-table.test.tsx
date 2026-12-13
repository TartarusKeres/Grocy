import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ConfirmProvider } from "@/components/providers/confirm-dialog";
import {
  UserSettingsProvider,
  type UserSettings,
  type UserSettingsTransport,
} from "@/components/providers/user-settings";
import { TooltipProvider } from "@/components/ui/tooltip";

import { DataTable, type DataTableProps } from "./data-table";
import { serializeLayout, serializeRowGroup } from "./state";
import type { DataTableColumn } from "./types";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
Element.prototype.scrollIntoView ??= () => {};

interface Product {
  id: number;
  name: string;
  location: string;
  amount: number;
  note: string;
}

const products: Product[] = [
  { id: 1, name: "Milk", location: "Fridge", amount: 2, note: "" },
  { id: 2, name: "Crème fraîche", location: "Fridge", amount: 10, note: "opened" },
  { id: 3, name: "Bread", location: "Pantry", amount: 1, note: "" },
];

const columns: DataTableColumn<Product>[] = [
  { id: "name", header: "Name", accessor: (p) => p.name, mobilePriority: 1 },
  { id: "location", header: "Location", accessor: (p) => p.location, allowGrouping: true },
  { id: "amount", header: "Amount", accessor: (p) => p.amount, align: "end", mobilePriority: 2 },
  { id: "note", header: "Note", accessor: (p) => p.note, defaultHidden: true },
  { id: "secret", header: "Secret", accessor: (p) => `code${p.id}`, disabled: true },
];

function fakeTransport() {
  const saved: [string, unknown][] = [];
  const removed: string[] = [];
  const transport: UserSettingsTransport = {
    save(key, value) {
      saved.push([key, value]);
      return Promise.resolve();
    },
    remove(key) {
      removed.push(key);
      return Promise.resolve();
    },
  };
  return Object.assign(transport, { saved, removed });
}

function setup(
  props: Partial<DataTableProps<Product>> = {},
  settings: UserSettings = {},
  transport = fakeTransport(),
) {
  const user = userEvent.setup();
  render(
    <UserSettingsProvider initial={settings} transport={transport}>
      <ConfirmProvider>
        <TooltipProvider>
          <DataTable
            tableId="products-table"
            label="Products"
            data={products}
            columns={columns}
            getRowId={(p) => String(p.id)}
            defaultSort={[{ id: "name", desc: false }]}
            {...props}
          />
        </TooltipProvider>
      </ConfirmProvider>
    </UserSettingsProvider>,
  );
  return { user, transport };
}

const headers = () =>
  screen.getAllByRole("columnheader", { hidden: true }).map((th) => th.textContent?.trim() ?? "");
/** First text cell (after the actions cell) of every body row. */
const firstColumn = () =>
  within(screen.getByRole("table", { hidden: true }))
    .getAllByRole("row", { hidden: true })
    .slice(1)
    .map((row) => within(row).queryAllByRole("cell", { hidden: true })[1]?.textContent ?? "");

function setWidth(width: number) {
  Object.defineProperty(window, "innerWidth", { configurable: true, value: width });
  window.matchMedia = vi.fn().mockImplementation(() => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
}

describe("DataTable", () => {
  beforeEach(() => setWidth(1280));
  afterEach(cleanup);

  it("renders visible columns in order, sorted by the default sort", () => {
    setup();
    expect(headers()).toEqual(["", "Name", "Location", "Amount"]);
    expect(firstColumn()).toEqual(["Bread", "Crème fraîche", "Milk"]);
    expect(screen.getByRole("columnheader", { name: "Name" })).toHaveProperty(
      "ariaSort",
      "ascending",
    );
  });

  it("sorts on header click (asc/desc, no unsorted state) and persists the new layout", async () => {
    const { user, transport } = setup();
    await user.click(screen.getByRole("button", { name: "Amount" }));
    expect(firstColumn()).toEqual(["Bread", "Milk", "Crème fraîche"]);
    await user.click(screen.getByRole("button", { name: "Amount" }));
    expect(firstColumn()).toEqual(["Crème fraîche", "Milk", "Bread"]);
    await user.click(screen.getByRole("button", { name: "Amount" }));
    expect(firstColumn()).toEqual(["Bread", "Milk", "Crème fraîche"]);
    const [key, value] = transport.saved.at(-1)!;
    expect(key).toBe("datatables_state_products-table");
    expect(JSON.parse(String(value))).toEqual({
      v: 1,
      order: ["name", "location", "amount", "note"],
      hidden: ["note"],
      sort: [{ id: "amount", desc: false }],
    });
  });

  it("searches accent-neutrally across all searchable columns, hidden and disabled ones too", () => {
    setup({ search: "creme" });
    expect(firstColumn()).toEqual(["Crème fraîche"]);
    cleanup();
    setup({ search: "opened" });
    expect(firstColumn()).toEqual(["Crème fraîche"]);
    cleanup();
    setup({ search: "code3" });
    expect(firstColumn()).toEqual(["Bread"]);
    cleanup();
    setup({ search: "fridge milk" });
    expect(firstColumn()).toEqual(["Milk"]);
    cleanup();
    setup({ search: "nothing" });
    expect(screen.getByText("No matching records found")).toBeTruthy();
  });

  it("shows empty and loading states", () => {
    setup({ data: [] });
    expect(screen.getByText("No data available in table")).toBeTruthy();
    cleanup();
    setup({ data: [], emptyState: "No products yet" });
    expect(screen.getByText("No products yet")).toBeTruthy();
    cleanup();
    setup({ loading: true });
    expect(screen.getByRole("table").getAttribute("aria-busy")).toBe("true");
    expect(screen.queryByText("Milk")).toBeNull();
  });

  it("restores a stored layout and ignores legacy values", () => {
    setup(
      {},
      {
        "datatables_state_products-table": serializeLayout({
          order: ["amount", "name", "location", "note"],
          hidden: ["location"],
          sort: [{ id: "amount", desc: true }],
        }),
      },
    );
    expect(headers()).toEqual(["", "Amount", "Name", "Note"]);
    expect(firstColumn()).toEqual(["10", "2", "1"]);
    cleanup();
    setup(
      {},
      {
        "datatables_state_products-table": '{"time":1,"order":[[2,"desc"]],"columns":[]}',
        "datatables_rowGroup_products-table": '{"enable":true,"dataSrc":"2"}',
      },
    );
    expect(headers()).toEqual(["", "Name", "Location", "Amount"]);
    expect(screen.queryByRole("button", { expanded: true })).toBeNull();
  });

  it("groups rows by the stored group column and collapses groups", async () => {
    const { user } = setup(
      {},
      { "datatables_rowGroup_products-table": serializeRowGroup("location") },
    );
    const fridge = screen.getByRole("button", { name: /Fridge/ });
    expect(fridge.getAttribute("aria-expanded")).toBe("true");
    expect(firstColumn()).toEqual(["", "Crème fraîche", "Milk", "", "Bread"]);
    await user.click(fridge);
    expect(fridge.getAttribute("aria-expanded")).toBe("false");
    expect(firstColumn()).toEqual(["", "", "Bread"]);
  });

  it("changes visibility, order and grouping in the options dialog, and resets", async () => {
    const { user, transport } = setup();
    await user.click(screen.getByRole("button", { name: "Table options" }));
    const dialog = screen.getByRole("dialog", { name: "Table options" });

    await user.click(within(dialog).getByRole("checkbox", { name: "Note" }));
    await user.click(within(dialog).getByRole("checkbox", { name: "Location" }));
    await user.click(within(dialog).getByRole("button", { name: "Move Amount up" }));
    expect(headers()).toEqual(["", "Name", "Amount", "Note"]);

    await user.click(within(dialog).getByRole("radio", { name: "Location" }));
    expect(transport.saved.at(-1)).toEqual([
      "datatables_rowGroup_products-table",
      serializeRowGroup("location"),
    ]);
    expect(screen.getAllByRole("button", { name: /Fridge|Pantry/, hidden: true })).toHaveLength(2);

    await user.click(within(dialog).getByRole("button", { name: "Reset" }));
    await user.click(await screen.findByRole("button", { name: "Yes" }));
    expect(transport.removed).toEqual([
      "datatables_rowGroup_products-table",
      "datatables_state_products-table",
    ]);
    expect(headers()).toEqual(["", "Name", "Location", "Amount"]);
    expect(screen.queryByRole("button", { name: /Pantry/, hidden: true })).toBeNull();
  });

  it("offers row actions inline and in a menu", async () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const { user } = setup({
      rowActions: (p) => [
        { label: "Edit", icon: <span>E</span>, inline: true, onSelect: () => onEdit(p.id) },
        { label: "Delete", destructive: true, onSelect: () => onDelete(p.id) },
      ],
    });
    const milkRow = screen.getByRole("row", { name: /Milk/ });
    await user.click(within(milkRow).getByRole("button", { name: "Edit" }));
    expect(onEdit).toHaveBeenCalledWith(1);
    await user.click(within(milkRow).getByRole("button", { name: "Actions for Milk" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete" }));
    expect(onDelete).toHaveBeenCalledWith(1);
  });

  it("applies row status classes", () => {
    setup({ rowClassName: (p) => (p.amount < 2 ? "bg-destructive/10" : undefined) });
    expect(screen.getByRole("row", { name: /Bread/ }).className).toContain("bg-destructive/10");
  });

  it("switches to cards below md", async () => {
    setWidth(500);
    setup({ rowActions: () => [{ label: "Edit", onSelect: () => {} }] });
    await act(async () => {});
    expect(screen.queryByRole("table")).toBeNull();
    const list = screen.getByRole("list", { name: "Products" });
    const cards = within(list).getAllByRole("listitem");
    expect(cards.map((card) => card.firstElementChild?.firstElementChild?.textContent)).toEqual([
      "Bread",
      "Crème fraîche",
      "Milk",
    ]);
    // Title + subtitle, then the other visible columns as labelled details.
    expect(within(cards[0]!).getByText("Location")).toBeTruthy();
    expect(within(cards[0]!).getByRole("button", { name: "Actions for Bread" })).toBeTruthy();
  });
});

describe("DataTable with 2 000 rows", () => {
  beforeEach(() => {
    setWidth(1280);
    // jsdom has no layout: give the scroll area a viewport so the virtualizer renders a window.
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(1200);
  });
  afterEach(cleanup);

  const many: Product[] = Array.from({ length: 2000 }, (_, i) => ({
    id: i + 1,
    name: `Product ${String(2000 - i).padStart(4, "0")}`,
    location: ["Fridge", "Pantry", "Freezer"][i % 3]!,
    amount: i % 17,
    note: i % 5 === 0 ? "opened" : "",
  }));

  it("virtualizes automatically and sorts and searches quickly", async () => {
    const started = performance.now();
    const { user } = setup({ data: many });
    const rendered = screen.getAllByRole("row").length;
    expect(rendered).toBeGreaterThan(5);
    expect(rendered).toBeLessThan(200);
    await user.click(screen.getByRole("button", { name: "Name" }));
    expect(firstColumn()[0]).toBe("Product 2000");
    cleanup();
    setup({ data: many, search: "product 0001" });
    expect(firstColumn()).toEqual(["Product 0001"]);
    expect(performance.now() - started).toBeLessThan(5000);
  });

  it("renders every row when virtualization is off", () => {
    setup({ data: many, virtualize: false });
    expect(screen.getAllByRole("row")).toHaveLength(2001);
  });
});
