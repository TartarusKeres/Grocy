import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type * as ClientApi from "@/client/api";
import { ShellProvider, type ClientShellData } from "@/components/providers/shell";
import { TooltipProvider } from "@/components/ui/tooltip";
import { DEFAULT_FORMAT_OPTIONS, humanizeDuration } from "@/lib/format";

import type { PriceHistoryPoint, ProductDetails } from "./view-model";

vi.mock("react-chartjs-2", () => {
  function Line({
    data,
    "aria-label": label,
  }: {
    data: { datasets: { label?: string }[] };
    "aria-label": string;
  }) {
    return (
      <canvas
        role="img"
        aria-label={label}
        data-series={data.datasets.map((d) => d.label).join("|")}
      />
    );
  }
  return { Line, Bar: Line, Doughnut: Line };
});
vi.mock("next/navigation", () => ({ usePathname: () => "/purchase" }));

const get = vi.fn();
vi.mock("@/client/api", async (orig) => ({
  ...(await orig<typeof ClientApi>()),
  api: { GET: (path: string, init: unknown) => get(path, init) },
}));

const {
  ProductCard,
  ProductCardDialog,
  averageShelfLifeText,
  buildPriceHistorySeries,
  buildProductCardView,
  spoilRateText,
} = await import("./index");

const now = new Date(2026, 11, 13, 12, 0, 0);
const opts = DEFAULT_FORMAT_OPTIONS;

const details: ProductDetails = {
  product: { id: 7, name: "Milk", description: "<p>Fresh <b>whole</b> milk</p>", no_own_stock: 0 },
  quantity_unit_stock: { id: 1, name: "Piece", name_plural: "Pieces" },
  quantity_unit_price: { id: 2, name: "Pack", name_plural: "Packs" },
  location: { id: 3, name: "Fridge" },
  last_purchased: "2026-12-08",
  last_used: null,
  stock_amount: 3.5,
  stock_value: 4.2,
  stock_amount_opened: 1,
  stock_amount_aggregated: 5,
  stock_amount_opened_aggregated: 2,
  is_aggregated_amount: 1,
  last_price: 0.2,
  avg_price: null,
  average_shelf_life_days: 45,
  spoil_rate_percent: 12.5,
  qu_conversion_factor_price_to_stock: 6,
};

const history: PriceHistoryPoint[] = [
  { date: "2026-11-01", price: 0.25, shopping_location: { id: 1, name: "Shop A" } },
  { date: "2026-11-15", price: 0.2, shopping_location: null },
  { date: "2026-12-01", price: 0.2, shopping_location: { id: 1, name: "Shop A" } },
];

function shell(flags: Record<string, boolean>): ClientShellData {
  return { featureFlags: flags, permissions: [] } as unknown as ClientShellData;
}

function wrap(children: ReactNode, flags?: Record<string, boolean>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const inner = <TooltipProvider>{children}</TooltipProvider>;
  return (
    <QueryClientProvider client={client}>
      {flags ? <ShellProvider data={shell(flags)}>{inner}</ShellProvider> : inner}
    </QueryClientProvider>
  );
}

beforeEach(() => {
  get.mockImplementation((path: string) =>
    Promise.resolve({ data: path.endsWith("/price-history") ? history : details }),
  );
});
afterEach(() => {
  cleanup();
  get.mockReset();
});

describe("view model", () => {
  it("formats amounts, prices and dates like productcard.js", () => {
    const v = buildProductCardView(details, opts, now);
    expect(v.stockAmount).toBe("3.5");
    expect(v.stockUnit).toBe("Pieces");
    expect(v.stockOpened).toBe("1 opened");
    expect(v.aggregated).toEqual({ amount: "5", unit: "Pieces", opened: "2 opened" });
    expect(v.stockValue).toBe("$4.20");
    expect(v.location).toBe("Fridge");
    expect(v.lastPurchased).toEqual({ date: "2026-12-08", relative: "6 days ago" });
    expect(v.lastUsed).toEqual({ date: "Never", relative: "" });
    expect(v.lastPrice).toEqual({ text: "$1.20 per Pack", tooltip: "$0.20 per Piece" });
    expect(v.averagePrice).toEqual({ text: "Unknown", tooltip: null });
    expect(v.averageShelfLife).toBe("a month");
    expect(v.spoilRate).toBe("13%");
  });

  it("handles empty stock, no aggregation and singular units", () => {
    const v = buildProductCardView(
      {
        ...details,
        stock_amount: 1,
        stock_amount_opened: 0,
        is_aggregated_amount: 0,
        stock_value: null,
        location: null,
      },
      opts,
      now,
    );
    expect(v.stockUnit).toBe("Piece");
    expect(v.stockOpened).toBe("");
    expect(v.aggregated).toBeNull();
    expect(v.stockValue).toBe("$0.00");
    expect(v.location).toBe("");
  });

  it("ports the average shelf life and spoil rate rules", () => {
    expect(averageShelfLifeText(-1)).toBe("Unknown");
    expect(averageShelfLifeText(80000)).toBe("Unlimited");
    expect(averageShelfLifeText(5)).toBe("5 days");
    expect(averageShelfLifeText(0)).toBe("a few seconds");
    expect(humanizeDuration(400 * 864e5)).toBe("a year");
    expect(spoilRateText(0)).toBe("0%");
    expect(spoilRateText(null)).toBe("0%");
  });

  it("builds one price series per store with the price unit factor", () => {
    const series = buildPriceHistorySeries(history, details);
    expect(series.map((s) => s.label)).toEqual(["Shop A", "Unknown store"]);
    expect(series[0]?.points.map((p) => p.y)).toEqual([1.5, 1.2000000000000002]);
    expect(series[1]?.points).toEqual([{ x: "2026-11-15", y: 1.2000000000000002 }]);
  });
});

describe("ProductCard", () => {
  it("renders the product details, links and price history", async () => {
    render(wrap(<ProductCard productId={7} formatOptions={opts} now={now} />));
    expect(await screen.findByRole("heading", { name: "Milk" })).toBeTruthy();
    expect(get).toHaveBeenCalledWith("/stock/products/{productId}", {
      params: { path: { productId: 7 } },
    });
    const card = screen.getByTestId("product-card");
    expect(card.textContent).toContain("Stock amount: 3.5 Pieces1 opened");
    expect(card.textContent).toContain("Stock value: $4.20");
    expect(card.textContent).toContain("Default location: Fridge");
    expect(card.textContent).toContain("Last purchased: 2026-12-086 days ago");
    expect(card.textContent).toContain("Last used: Never");
    expect(card.textContent).toContain("Average price: Unknown");
    expect(card.textContent).toContain("Spoil rate: 13%");
    expect(screen.getByLabelText("Aggregated")).toBeTruthy();

    expect(screen.getByRole("link", { name: "Edit product" }).getAttribute("href")).toBe(
      "/product/7?returnto=%2Fpurchase",
    );
    expect(screen.getByRole("link", { name: "Stock journal" }).getAttribute("href")).toBe(
      "/stockjournal?product=7",
    );
    expect(screen.getByRole("link", { name: "Stock entries" }).getAttribute("href")).toBe(
      "/stockentries?product=7",
    );
    expect(screen.getByRole("link", { name: "Add to shopping list" })).toBeTruthy();

    const chart = await screen.findByRole("img", { name: "Price history" });
    expect(chart.getAttribute("data-series")).toContain("Shop A|Unknown store");
  });

  it("shows the downscaled product picture (legacy best_fit_width=400)", async () => {
    get.mockImplementation(() =>
      Promise.resolve({
        data: { ...details, product: { ...details.product, picture_file_name: "tomatoes.jpg" } },
      }),
    );
    render(wrap(<ProductCard productId={7} formatOptions={opts} now={now} />));
    const picture = await screen.findByRole("img", { name: "Picture of Milk" });
    expect(picture.getAttribute("src")).toBe(
      "/api/files/productpictures/dG9tYXRvZXMuanBn?force_serve_as=picture&best_fit_width=400",
    );
  });

  it("toggles the description", async () => {
    const user = userEvent.setup();
    render(wrap(<ProductCard productId={7} formatOptions={opts} now={now} />));
    const more = await screen.findByRole("button", { name: "Show more" });
    await user.click(more);
    expect(screen.getByRole("button", { name: "Show less" }).getAttribute("aria-expanded")).toBe(
      "true",
    );
  });

  it("hides rows of disabled features and the own amount with no_own_stock", async () => {
    get.mockImplementation(() =>
      Promise.resolve({ data: { ...details, product: { ...details.product, no_own_stock: 1 } } }),
    );
    render(
      wrap(<ProductCard productId={7} formatOptions={opts} now={now} />, {
        STOCK_PRICE_TRACKING: false,
        STOCK_LOCATION_TRACKING: false,
        STOCK_BEST_BEFORE_DATE_TRACKING: false,
        SHOPPINGLIST: false,
      }),
    );
    await screen.findByRole("heading", { name: "Milk" });
    const card = screen.getByTestId("product-card");
    expect(card.textContent).not.toContain("Stock value");
    expect(card.textContent).not.toContain("Default location");
    expect(card.textContent).not.toContain("Last price");
    expect(card.textContent).not.toContain("Average shelf life");
    expect(card.textContent).not.toContain("3.5 Pieces");
    expect(card.textContent).toContain("5 Pieces");
    expect(screen.queryByRole("link", { name: "Add to shopping list" })).toBeNull();
    expect(screen.queryByText("Price history")).toBeNull();
    expect(get).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("img", { name: /^Picture of/ })).toBeNull();
  });

  it("shows the empty price history hint and API errors", async () => {
    get.mockImplementation((path: string) =>
      path.endsWith("/price-history")
        ? Promise.resolve({ data: [] })
        : Promise.resolve({ data: details }),
    );
    render(wrap(<ProductCard productId={7} formatOptions={opts} now={now} />));
    expect(await screen.findByText("No price history available")).toBeTruthy();
    cleanup();

    get.mockImplementation(() =>
      Promise.reject(new Error("Product does not exist or is inactive")),
    );
    render(wrap(<ProductCard productId={99} formatOptions={opts} now={now} />));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Product does not exist or is inactive",
    );
  });

  it("renders nothing without a product and works as a dialog", async () => {
    const { container } = render(wrap(<ProductCard productId={null} formatOptions={opts} />));
    expect(container.textContent).toBe("");
    expect(get).not.toHaveBeenCalled();
    cleanup();

    const onOpenChange = vi.fn();
    const user = userEvent.setup();
    render(
      wrap(
        <ProductCardDialog
          productId={7}
          formatOptions={opts}
          now={now}
          open
          onOpenChange={onOpenChange}
        />,
      ),
    );
    const dialog = await screen.findByRole("dialog", { name: "Product overview" });
    expect(await within(dialog).findByRole("heading", { name: "Milk" })).toBeTruthy();
    await user.click(within(dialog).getAllByRole("button", { name: "Close" }).at(-1)!);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
