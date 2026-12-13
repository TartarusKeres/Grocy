// Owner WP: P4-04
"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useRef, useState, type RefObject } from "react";

import { queryKeys } from "@/client/api";

import {
  addBarcodeToProduct,
  fetchProductDetails,
  type PendingBarcodeExtras,
  type ProductDetails,
} from "./api";
import type { ProductSelection } from "./match";

/** Legacy `Grocy.Api.Get('stock/products/<id>')` as a query; disabled while `productId` is null. */
export function useProductDetails(productId: number | null, enabled = true) {
  return useQuery({
    queryKey: queryKeys.stock("products", productId),
    queryFn: () => fetchProductDetails(productId as number),
    enabled: enabled && productId !== null,
  });
}

/** Hooks the picker registers so the controller can act on it. */
interface PickerBinding {
  setProductId: (id: number | null) => void;
  resetDraft: () => void;
}

/**
 * Handle on a `ProductPicker` for the page that hosts it: the legacy
 * `Grocy.Components.ProductPicker.*` API (Clear, ShowCustomError, FinishFlow, InAnyFlow…) plus the
 * selected product's details. Create it with `useProductPicker()` and pass it as `controller`.
 */
export interface ProductPickerController {
  /** The current selection (product + scanned code + stock entry), null when none. */
  readonly selection: ProductSelection | null;
  /** Barcode of the add-barcode workflow, added to the selected product on submit. */
  readonly pendingBarcode: string | null;
  /** Custom error under the picker (legacy `ShowCustomError`). */
  readonly error: string | null;
  /** `stock/products/<id>` of the selection (when `loadDetails`), with its loading state. */
  readonly details: {
    readonly data: ProductDetails | undefined;
    readonly isLoading: boolean;
    readonly isError: boolean;
  };
  /** Barcodes added in this session (by `finishFlow`), per product, so scans find them at once. */
  readonly addedBarcodes: ReadonlyMap<number, readonly string[]>;
  readonly inputRef: RefObject<HTMLInputElement | null>;
  /** Focus the picker input; `select` also selects its text. */
  focus(select?: boolean): void;
  /** Legacy `Clear`: no product, empty text, no scanned code. */
  clear(): void;
  showError(text: string): void;
  hideError(): void;
  /** Start the add-barcode workflow for `barcode` (dialog button "B"). */
  beginAddBarcode(barcode: string): void;
  /**
   * Legacy `FinishFlow`: the pending barcode now belongs to the selected product (the page saved
   * it); remember it locally and leave the workflow.
   */
  finishFlow(): void;
  /**
   * Posts the pending barcode for the selected product (legacy page JS after a successful submit
   * in the add-barcode flow), then `finishFlow()`. Does nothing without a pending barcode or
   * selection. Errors propagate (legacy shows a generic error).
   */
  savePendingBarcode(extras?: PendingBarcodeExtras): Promise<void>;
  /** @internal Used by `ProductPicker`. */
  readonly internal: {
    bind(binding: PickerBinding | null): void;
    setSelection(selection: ProductSelection | null): void;
    setPendingBarcode(barcode: string | null): void;
    setInput(el: HTMLInputElement | null): void;
  };
}

export interface UseProductPickerOptions {
  /** Load `stock/products/<id>` for the selection (exposed as `details`). Default true. */
  loadDetails?: boolean;
}

export function useProductPicker({
  loadDetails = true,
}: UseProductPickerOptions = {}): ProductPickerController {
  const [selection, setSelection] = useState<ProductSelection | null>(null);
  const [pendingBarcode, setPendingBarcode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [addedBarcodes, setAddedBarcodes] = useState<ReadonlyMap<number, readonly string[]>>(
    () => new Map(),
  );
  const inputRef = useRef<HTMLInputElement | null>(null);
  const binding = useRef<PickerBinding | null>(null);
  const query = useProductDetails(selection?.product_id ?? null, loadDetails);

  const focus = useCallback((select = false) => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    if (select) input.select();
  }, []);

  const clear = useCallback(() => {
    setSelection(null);
    binding.current?.resetDraft();
    binding.current?.setProductId(null);
  }, []);

  const finishFlow = useCallback(() => {
    if (pendingBarcode !== null && selection !== null) {
      const productId = selection.product_id;
      const barcode = pendingBarcode;
      setAddedBarcodes((map) => {
        const next = new Map(map);
        next.set(productId, [...(map.get(productId) ?? []), barcode]);
        return next;
      });
    }
    setPendingBarcode(null);
  }, [pendingBarcode, selection]);

  const savePendingBarcode = useCallback(
    async (extras?: PendingBarcodeExtras) => {
      if (pendingBarcode === null || selection === null) return;
      await addBarcodeToProduct(selection.product_id, pendingBarcode, extras);
      finishFlow();
    },
    [pendingBarcode, selection, finishFlow],
  );

  return useMemo<ProductPickerController>(
    () => ({
      selection,
      pendingBarcode,
      error,
      details: { data: query.data, isLoading: query.isLoading, isError: query.isError },
      addedBarcodes,
      inputRef,
      focus,
      clear,
      showError: setError,
      hideError: () => setError(null),
      beginAddBarcode: (barcode) => {
        setPendingBarcode(barcode);
        setSelection(null);
        binding.current?.resetDraft();
        binding.current?.setProductId(null);
      },
      finishFlow,
      savePendingBarcode,
      internal: {
        bind: (b) => {
          binding.current = b;
        },
        setSelection,
        setPendingBarcode,
        setInput: (el) => {
          inputRef.current = el;
        },
      },
    }),
    [
      selection,
      pendingBarcode,
      error,
      query.data,
      query.isLoading,
      query.isError,
      addedBarcodes,
      focus,
      clear,
      finishFlow,
      savePendingBarcode,
    ],
  );
}
