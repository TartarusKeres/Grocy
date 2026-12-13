// Owner WP: P5-05
/** Query parameters of `/products` (legacy `GetUriParam` / `UpdateUriParam` in `products.js`). */
import type { ProductStatusFilter, ProductsListQuery } from "./types";

type SearchParams = Readonly<Record<string, string | string[] | undefined>>;

const STATUS_VALUES: readonly ProductStatusFilter[] = ["all", "only_in_stock", "only_out_of_stock"];

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * `include_disabled` (present = on), `filter` (the Status option value; other values select
 * nothing and filter nothing, like legacy) and `product-group` (an id).
 */
export function parseProductsListQuery(params: SearchParams): ProductsListQuery {
  const filter = first(params.filter);
  const group = first(params["product-group"]);
  const groupId = group !== undefined && /^\d+$/.test(group.trim()) ? Number(group) : null;
  return {
    includeDisabled: params.include_disabled !== undefined,
    status:
      filter === undefined || filter === ""
        ? "all"
        : STATUS_VALUES.includes(filter as ProductStatusFilter)
          ? (filter as ProductStatusFilter)
          : null,
    productGroupId: groupId,
  };
}

/**
 * The `/products` URL after a server-side filter changed (legacy reloads the page with the
 * parameter added or removed). Other parameters are kept.
 */
export function productsListHref(
  current: string,
  change: { includeDisabled?: boolean; status?: ProductStatusFilter },
): string {
  const params = new URLSearchParams(current);
  if (change.includeDisabled !== undefined) {
    if (change.includeDisabled) params.set("include_disabled", "true");
    else params.delete("include_disabled");
  }
  if (change.status !== undefined) {
    if (change.status === "all") params.delete("filter");
    else params.set("filter", change.status);
  }
  const query = params.toString();
  return query ? `/products?${query}` : "/products";
}

/** Legacy `RemoveUriParam` for "Clear filter": drops `include_disabled` and `filter`. */
export function clearedProductsListHref(current: string): string {
  const params = new URLSearchParams(current);
  params.delete("include_disabled");
  params.delete("only_in_stock");
  params.delete("filter");
  params.delete("product-group");
  const query = params.toString();
  return query ? `/products?${query}` : "/products";
}

/** The search box value `all` clears the search (legacy quirk). */
export function effectiveProductSearch(search: string): string {
  return search === "all" ? "" : search;
}

/** Base64 of the UTF-8 file name (legacy `base64_encode` in the picture URL). */
export function base64FileName(name: string): string {
  return btoa(String.fromCharCode(...new TextEncoder().encode(name)));
}

/** Legacy picture URL of the "Product picture" column (64 px best fit). */
export function productPictureUrl(fileName: string): string {
  return `/api/files/productpictures/${encodeURIComponent(base64FileName(fileName))}?force_serve_as=picture&best_fit_width=64&best_fit_height=64`;
}

/** A same-origin path (`/…`, not `//…`), else null: `returnto` never leaves the app. */
export function safeReturnPath(value: string | null): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return null;
  }
  return value;
}
