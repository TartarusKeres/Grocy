// Owner WP: P4-04
"use client";

import { Loader2, ScanBarcode } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useController, type FieldPath, type FieldValues } from "react-hook-form";
import { toast } from "sonner";

import {
  createCameraBarcodeSource,
  externalBarcodeLookup,
  useCameraScanningEnabled,
} from "@/components/grocy/barcode-scanner";
import { showGenericError } from "@/components/grocy/form";
import { useGrocyFormContext } from "@/components/grocy/form/grocy-form";
import { useOptionalShell } from "@/components/providers/shell";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";

import { existsAsProductOrBarcode } from "./api";
import {
  externalLookupProductUrl,
  newProductUrl,
  newProductWithBarcodeUrl,
  readPickerFlow,
  withoutFlowParams,
} from "./flows";
import {
  barcodesOf,
  findProductPrefill,
  plainSelection,
  productForName,
  productOptions,
  resolveProductCode,
  someNameContains,
  type PickerProduct,
  type ProductSelection,
} from "./match";
import { ProductCombobox } from "./product-combobox";
import { useProductPicker, type ProductPickerController } from "./use-product-picker";
import { WorkflowDialog, type WorkflowAction } from "./workflow-dialog";

/** Legacy hint of the picker label (a tooltip there, visible text here). */
export const WORKFLOW_HINT =
  "Type a new product name or barcode and hit TAB or ENTER to start a workflow";
export const NOT_IN_STOCK_MESSAGE = "This product is not in stock";

/** Props a barcode source's control gets. */
export interface BarcodeSourceProps {
  /** Hand a scanned code to the picker (legacy `Grocy.BarcodeScanned` with target `@productpicker`). */
  onScan: (barcode: string) => void;
  disabled: boolean;
}

/**
 * Extension point for other barcode inputs (P4-10's camera scanner): rendered next to the picker
 * input. Keyboard/USB scanners need no source: they type into the input and press Enter.
 */
export interface BarcodeSource {
  readonly id: string;
  /** The control next to the input (e.g. a camera button). */
  readonly Control: ComponentType<BarcodeSourceProps>;
  /** Offered in the "Create or assign product" dialog as "C" (legacy "retry camera scanning"). */
  readonly retry?: {
    readonly label: ReactNode;
    start: (onScan: (barcode: string) => void) => void;
  };
}

/**
 * Extension point for the external barcode lookup (P4-10, legacy plugin): adds the "E" workflow.
 * `lookup` runs `stock/barcodes/external-lookup/<barcode>?add=true` and answers the created
 * product's id, or null when nothing was found.
 */
export interface ExternalBarcodeLookup {
  /** Plugin name shown as a badge on the button. */
  readonly name: string;
  lookup: (barcode: string) => Promise<{ id: number } | null>;
}

export interface ProductPickerProps<T extends FieldValues> {
  /** Offered products (legacy `products_view` rows; `barcodes` make them scannable). */
  products: readonly PickerProduct[];
  /** Form field, `product_id` by default. */
  name?: FieldPath<T>;
  /** Input id, `product_id` by default. */
  id?: string;
  label?: ReactNode;
  hint?: ReactNode;
  /** Legacy `isRequired`, default true. */
  required?: boolean;
  /** Legacy `validationMessage`. */
  validationMessage?: string;
  disabled?: boolean;
  className?: string;
  /** Legacy `prefillById` (wins over `?product=`). */
  prefillById?: number | null;
  /** Legacy `prefillByName` (wins over `?product-name=`). */
  prefillByName?: string | null;
  /** Legacy `nextInputSelector`: focused after a prefill selected a product. */
  nextInputSelector?: string;
  /** Legacy `disallowAddProductWorkflows`: only "Add as barcode to existing product" remains. */
  disallowAddProductWorkflows?: boolean;
  /** Legacy `disallowAllProductWorkflows`: unresolved text starts no workflow. */
  disallowAllProductWorkflows?: boolean;
  /** Page handle (details, pending barcode, clear, custom error…); created internally if omitted. */
  controller?: ProductPickerController;
  /** Called whenever the selection changes (also to null). */
  onSelectionChange?: (selection: ProductSelection | null) => void;
  /**
   * Extra barcode inputs next to the field. Default: the camera scanner (P4-10) unless
   * `FEATURE_FLAG_DISABLE_BROWSER_BARCODE_CAMERA_SCANNING`; pass `[]` for none.
   */
  barcodeSources?: readonly BarcodeSource[];
  /**
   * The "E" workflow. Default: the configured lookup plugin (shell `externalBarcodeLookupPluginName`,
   * legacy `Grocy.ExternalBarcodeLookupPluginName`); pass `null` for none.
   */
  externalLookup?: ExternalBarcodeLookup | null;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}

/**
 * Port of `components/productpicker`: product combobox bound to a `GrocyForm` field. Searches
 * names and barcodes; a scanned/typed barcode or product grocycode (`grcy:p:<id>[:<stock_id>]`)
 * selects its product on Enter/Tab/blur; unknown text opens the "Create or assign product"
 * workflows, which return here (`?product-name=`) instead of legacy's iframe/URL flows.
 */
export function ProductPicker<T extends FieldValues>({
  products,
  name = "product_id" as FieldPath<T>,
  id = "product_id",
  label = "Product",
  hint,
  required = true,
  validationMessage = "You have to select a product",
  disabled,
  className,
  prefillById,
  prefillByName,
  nextInputSelector,
  disallowAddProductWorkflows = false,
  disallowAllProductWorkflows = false,
  controller,
  onSelectionChange,
  barcodeSources: barcodeSourcesProp,
  externalLookup: externalLookupProp,
  onKeyDown,
}: ProductPickerProps<T>) {
  const shell = useOptionalShell();
  const cameraEnabled = useCameraScanningEnabled();
  const [cameraSource] = useState(() => createCameraBarcodeSource());
  const barcodeSources = useMemo(
    () => barcodeSourcesProp ?? (cameraEnabled ? [cameraSource] : []),
    [barcodeSourcesProp, cameraEnabled, cameraSource],
  );
  const pluginName = shell?.externalBarcodeLookupPluginName;
  const externalLookup = useMemo(
    () =>
      externalLookupProp === undefined ? externalBarcodeLookup(pluginName) : externalLookupProp,
    [externalLookupProp, pluginName],
  );
  const ctl = useController<T, FieldPath<T>>({ name, disabled });
  const { ref: fieldRef, ...field } = ctl.field;
  const fieldError = ctl.fieldState.error?.message;
  const { registerValidator } = useGrocyFormContext();
  const own = useProductPicker({ loadDetails: false });
  const c = controller ?? own;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const origin = withoutFlowParams(pathname, new URLSearchParams(searchParams.toString()));

  const value = typeof field.value === "number" ? field.value : null;
  const [draft, setDraft] = useState<string | null>(null);
  const [dialogInput, setDialogInput] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dialogOpen = useRef(false);
  const checking = useRef<string | null>(null);

  const allProducts = useMemo(
    () =>
      products.map((p) => {
        const added = c.addedBarcodes.get(p.id);
        return added ? { ...p, barcodes: [...barcodesOf(p), ...added] } : p;
      }),
    [products, c.addedBarcodes],
  );
  const options = useMemo(() => productOptions(allProducts), [allProducts]);

  useEffect(
    () =>
      registerValidator(name, (v) =>
        required && (v === null || v === undefined || v === "") ? validationMessage : null,
      ),
    [registerValidator, name, required, validationMessage],
  );

  const fieldOnChange = field.onChange;
  const { internal, hideError, showError, focus, clear } = c;
  const setInput = internal.setInput;
  const selectionChange = useRef(onSelectionChange);
  useEffect(() => {
    selectionChange.current = onSelectionChange;
  });

  useEffect(() => {
    internal.bind({ setProductId: (pid) => fieldOnChange(pid), resetDraft: () => setDraft(null) });
    return () => internal.bind(null);
  }, [internal, fieldOnChange]);

  // Emit selection changes, including ones made through the controller (clear).
  const emitted = useRef<ProductSelection | null>(null);
  useEffect(() => {
    if (emitted.current === c.selection) return;
    emitted.current = c.selection;
    selectionChange.current?.(c.selection);
  }, [c.selection]);

  // Keep the selection in step with the form value when the form changes it (reset, setValue).
  const selection = c.selection;
  useEffect(() => {
    if ((selection?.product_id ?? null) === value) return;
    internal.setSelection(value === null ? null : plainSelection(value));
  }, [value, selection, internal]);

  const select = useCallback(
    (next: ProductSelection | null) => {
      setDraft(null);
      hideError();
      internal.setSelection(next);
      fieldOnChange(next?.product_id ?? null);
    },
    [hideError, internal, fieldOnChange],
  );

  const commit = useCallback(
    (text: string) => {
      if (dialogOpen.current || checking.current === text) return;
      if (text.trim() === "") return select(null);
      const code = resolveProductCode(allProducts, text);
      if (code) return select(code);
      const byName = productForName(allProducts, text);
      if (byName) return select(plainSelection(byName.id));

      // Unresolved: keep the text (legacy `clearIfNoMatch: false`), select nothing.
      internal.setSelection(null);
      fieldOnChange(null);
      if (
        disallowAllProductWorkflows ||
        c.pendingBarcode !== null ||
        someNameContains(allProducts, text)
      ) {
        return;
      }
      // The picker may list only in-stock products: a known product/barcode is "not in stock".
      checking.current = text;
      setBusy(true);
      existsAsProductOrBarcode(text)
        .then((exists) => {
          if (exists) {
            clear();
            showError(NOT_IN_STOCK_MESSAGE);
            focus();
          } else {
            dialogOpen.current = true;
            setDialogInput(text);
          }
        })
        .catch(() => {
          // Legacy only logs failed lookups.
        })
        .finally(() => {
          checking.current = null;
          setBusy(false);
        });
    },
    [
      allProducts,
      select,
      internal,
      fieldOnChange,
      disallowAllProductWorkflows,
      c.pendingBarcode,
      clear,
      showError,
      focus,
    ],
  );

  const handleScan = useCallback(
    (barcode: string) => {
      setDraft(barcode);
      commit(barcode);
    },
    [commit],
  );

  // Legacy prefill (props win over `?product-name=` / `?product=`) and return from workflows.
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current || allProducts.length === 0) return;
    prefilled.current = true;
    const flow = readPickerFlow(new URLSearchParams(searchParams.toString()));
    const prefill = (productId: number) => {
      internal.setSelection(plainSelection(productId));
      fieldOnChange(productId);
    };
    let focusNext = false;
    const byName = prefillByName || flow.productName;
    if (byName) {
      const product = findProductPrefill(allProducts, byName);
      if (product) {
        prefill(product.id);
        focusNext = true;
      }
    }
    const byId = prefillById ?? flow.productId;
    if (byId !== null && byId !== undefined) {
      if (allProducts.some((p) => p.id === byId)) {
        prefill(byId);
        focusNext = true;
      } else {
        focus();
      }
    }
    if (flow.pendingBarcode !== null) internal.setPendingBarcode(flow.pendingBarcode);
    if (focusNext && nextInputSelector) {
      document.querySelector<HTMLElement>(nextInputSelector)?.focus();
    }
    const current = new URLSearchParams(searchParams.toString()).toString();
    if (origin !== (current ? `${pathname}?${current}` : pathname)) {
      router.replace(origin, { scroll: false });
    }
  }, [
    allProducts,
    searchParams,
    prefillByName,
    prefillById,
    nextInputSelector,
    fieldOnChange,
    focus,
    internal,
    router,
    origin,
    pathname,
  ]);

  function closeDialog() {
    dialogOpen.current = false;
    setDialogInput(null);
  }

  function refocus() {
    setTimeout(() => focus(true), 0);
  }

  function handleAction(action: WorkflowAction) {
    const input = dialogInput;
    if (input === null) return;
    closeDialog();
    switch (action) {
      case "add-new-product":
        router.push(newProductUrl(origin, input));
        return;
      case "add-new-product-with-barcode":
        router.push(newProductWithBarcodeUrl(origin, input));
        return;
      case "add-barcode":
        c.beginAddBarcode(input);
        refocus();
        return;
      case "external-lookup": {
        if (!externalLookup) return;
        setBusy(true);
        externalLookup
          .lookup(input)
          .then((product) => {
            if (product === null) {
              toast.warning("Nothing was found for the given barcode");
              refocus();
            } else {
              router.push(externalLookupProductUrl(origin, product.id));
            }
          })
          .catch((err: unknown) =>
            showGenericError("Error while executing the barcode lookup plugin", err),
          )
          .finally(() => setBusy(false));
        return;
      }
      case "retry-scan": {
        const source = barcodeSources.find((s) => s.retry);
        setDraft(null);
        source?.retry?.start(handleScan);
        return;
      }
    }
  }

  const isDisabled = field.disabled ?? disabled ?? false;
  const loading = busy || c.details.isLoading;
  const error = fieldError ?? c.error ?? undefined;
  const hints = [!disallowAllProductWorkflows ? WORKFLOW_HINT : null, hint ?? null].filter(
    (h) => h !== null,
  );
  const describedBy = [
    hints.length ? `${id}-hint` : null,
    c.pendingBarcode !== null ? `${id}-flow-info` : null,
    error ? `${id}-error` : null,
  ]
    .filter(Boolean)
    .join(" ");
  const retry = barcodeSources.find((s) => s.retry)?.retry ?? null;

  return (
    <Field
      data-invalid={error ? true : undefined}
      className={className}
      aria-busy={loading || undefined}
    >
      <FieldLabel htmlFor={id}>
        {label}
        <span className="ml-auto flex items-center gap-1 text-muted-foreground">
          {loading ? <Loader2 className="size-4 animate-spin" aria-label="Loading" /> : null}
          {c.pendingBarcode !== null ? (
            <span className="text-xs">Barcode lookup is disabled</span>
          ) : (
            <ScanBarcode className="size-4" aria-hidden />
          )}
        </span>
      </FieldLabel>
      <div className="flex items-center gap-2">
        <ProductCombobox
          id={id}
          name={field.name}
          ref={(el) => {
            setInput(el);
            fieldRef(el);
          }}
          options={options}
          value={value}
          draft={draft}
          onDraftChange={setDraft}
          onPick={(pid) => select(pid === null ? null : plainSelection(pid))}
          onCommit={commit}
          commitFirst={(text) =>
            resolveProductCode(allProducts, text) !== null || text.startsWith("grcy")
          }
          onBlur={field.onBlur}
          disabled={isDisabled}
          onKeyDown={onKeyDown}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          aria-required={required || undefined}
        />
        {barcodeSources.map(({ id: sourceId, Control }) => (
          <Control key={sourceId} onScan={handleScan} disabled={isDisabled} />
        ))}
      </div>
      {hints.length ? (
        <FieldDescription id={`${id}-hint`}>
          {hints.map((h, i) => (
            <span key={i} className="block">
              {h}
            </span>
          ))}
        </FieldDescription>
      ) : null}
      {c.pendingBarcode !== null ? (
        <p id={`${id}-flow-info`} className="text-sm text-muted-foreground">
          <strong>{c.pendingBarcode}</strong> will be added to the list of barcodes for the selected
          product on submit
        </p>
      ) : null}
      <FieldError id={`${id}-error`}>{error}</FieldError>
      <WorkflowDialog
        input={dialogInput}
        disallowAdd={disallowAddProductWorkflows}
        externalLookupName={externalLookup?.name ?? null}
        retryLabel={retry?.label ?? null}
        onAction={handleAction}
        onCancel={() => {
          closeDialog();
          refocus();
        }}
      />
    </Field>
  );
}
