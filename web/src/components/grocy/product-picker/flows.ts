// Owner WP: P4-04
/**
 * Return-to-origin URLs of the product picker workflows. Legacy chained pages through
 * `?flow=…&returnto=…`; the product form (P5-06) still speaks that protocol, so creating a product
 * navigates there and comes back with `product-name=<name>`. Adding a barcode to an existing
 * product no longer reloads the page: the picker keeps the pending barcode in state.
 */

export const FLOW = {
  NEW_PRODUCT_WITH_NAME: "InplaceNewProductWithName",
  NEW_PRODUCT_WITH_BARCODE: "InplaceNewProductWithBarcode",
  ADD_BARCODE_TO_EXISTING_PRODUCT: "InplaceAddBarcodeToExistingProduct",
  NEW_PRODUCT_BY_EXTERNAL_LOOKUP: "InplaceNewProductByExternalBarcodeLookupPlugin",
} as const;

/** Query parameters the picker reads on return and removes once handled. */
export const FLOW_PARAMS = ["flow", "barcode", "product-name"] as const;

/** The picker's view of the current URL's workflow parameters. */
export interface PickerFlowState {
  /** Legacy `?product-name=` (set by the product form on return): prefill by name. */
  readonly productName: string | null;
  /** Legacy `?product=`: prefill by id. */
  readonly productId: number | null;
  /** `?flow=InplaceAddBarcodeToExistingProduct&barcode=…`: barcode to add on submit. */
  readonly pendingBarcode: string | null;
  /** Any picker flow is active (legacy `InAnyFlow`). */
  readonly inFlow: boolean;
}

export function readPickerFlow(params: URLSearchParams): PickerFlowState {
  const flow = params.get("flow");
  const product = params.get("product");
  const productId = product !== null && /^\d+$/.test(product) ? Number(product) : null;
  return {
    productName: params.get("product-name"),
    productId,
    pendingBarcode:
      flow === FLOW.ADD_BARCODE_TO_EXISTING_PRODUCT ? (params.get("barcode") ?? null) : null,
    inFlow: flow === FLOW.NEW_PRODUCT_WITH_NAME || flow === FLOW.ADD_BARCODE_TO_EXISTING_PRODUCT,
  };
}

const PICKER_FLOWS: ReadonlySet<string> = new Set(Object.values(FLOW));

/**
 * `pathname?search` without the picker's flow parameters (legacy `RemoveUriParam` in `FinishFlow`).
 * `flow` is removed only when it is one of the picker's own workflows: other pages' flows (the
 * purchase page's `flow=shoppinglistitemtostock`) must survive the picker (P8-02a).
 */
export function withoutFlowParams(pathname: string, params: URLSearchParams): string {
  const rest = new URLSearchParams(params);
  for (const key of FLOW_PARAMS) {
    if (key === "flow" && !PICKER_FLOWS.has(rest.get("flow") ?? "")) continue;
    rest.delete(key);
  }
  const query = rest.toString();
  return query ? `${pathname}?${query}` : pathname;
}

function withParams(path: string, extra: Record<string, string>): string {
  const [base = "", query = ""] = path.split("?", 2);
  const params = new URLSearchParams(query);
  for (const [k, v] of Object.entries(extra)) params.set(k, v);
  return `${base}?${params.toString()}`;
}

/** "Add as new product": the product form with the name, returning here with `product-name`. */
export function newProductUrl(origin: string, name: string): string {
  const returnTo = withParams(origin, { flow: FLOW.NEW_PRODUCT_WITH_NAME });
  return `/product/new?${new URLSearchParams({
    flow: FLOW.NEW_PRODUCT_WITH_NAME,
    name,
    returnto: returnTo,
  }).toString()}`;
}

/**
 * "Add as new product and prefill barcode": the product form, returning here in the
 * add-barcode flow so the barcode is added to the new product on submit.
 */
export function newProductWithBarcodeUrl(origin: string, barcode: string): string {
  const returnTo = withParams(origin, { flow: FLOW.ADD_BARCODE_TO_EXISTING_PRODUCT, barcode });
  return `/product/new?${new URLSearchParams({
    flow: FLOW.NEW_PRODUCT_WITH_BARCODE,
    barcode,
    returnto: returnTo,
  }).toString()}`;
}

/** External lookup created product `productId`: edit it, then return here with its name. */
export function externalLookupProductUrl(origin: string, productId: number): string {
  const returnTo = withParams(origin, { flow: FLOW.NEW_PRODUCT_WITH_NAME });
  return `/product/${productId}?${new URLSearchParams({
    flow: FLOW.NEW_PRODUCT_BY_EXTERNAL_LOOKUP,
    returnto: returnTo,
  }).toString()}`;
}
