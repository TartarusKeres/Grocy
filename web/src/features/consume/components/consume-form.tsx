// Owner WP: P5-09
"use client";

/**
 * The consume page (port of `views/consume.blade.php` + `public/viewjs/consume.js`): product
 * picker (in-stock products), amount + unit, location (the product's stock locations), spoiled,
 * a specific stock entry, recipe link, tare weight "Consume exact amount"; OK consumes, "Mark as
 * opened" opens. Success toasts carry Undo (`stock/transactions/{id}/undo`). Scan mode submits
 * automatically once every field could be filled from the product / barcode defaults.
 */
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { queryKeys } from "@/client/api";
import { ProductCard } from "@/components/grocy/cards/product-card";
import {
  CheckboxField,
  GrocyForm,
  SelectField,
  SubmitButton,
  useGrocyForm,
} from "@/components/grocy/form";
import { useNumberSettings } from "@/components/grocy/number-input";
import { BookingPage, showBookingToast } from "@/components/grocy/page-templates";
import { RecipePicker } from "@/components/grocy/pickers";
import {
  ProductAmountPicker,
  buildQuOptions,
  toDisplayAmount,
  useProductConversions,
  useQuantityUnits,
} from "@/components/grocy/product-amount-picker";
import {
  ProductPicker,
  fetchProductDetails,
  useProductPicker,
  type ProductDetails,
  type ProductSelection,
} from "@/components/grocy/product-picker";
import { useOptionalShell } from "@/components/providers/shell";
import { useUserSetting } from "@/components/providers/user-settings";
import { uiSound } from "@/components/runtime/ui-sound";
import { Button } from "@/components/ui/button";
import type { FeatureFlag } from "@/server/contracts/config";
import { cn } from "@/lib/utils";

import {
  consumeProduct,
  fetchBarcodeDefaults,
  openProduct,
  undoTransaction,
  useStockEntries,
  useStockLocations,
} from "../api";
import {
  NO_UNITS_MESSAGE,
  SCAN_MODE_WARNING,
  amountLimits,
  canMarkOpened,
  consumeBody,
  defaultLocationOf,
  entriesAtLocation,
  locationOptions,
  openBody,
  openedMessage,
  removedMessage,
  type ToastProduct,
} from "../logic";
import type { ConsumeFormValues, ConsumePageData, ConsumeQuery } from "../types";

const SCAN_MODE_HINT =
  "When enabled, after changing/scanning a product and if all fields could be automatically populated (by product and/or barcode defaults), the transaction is automatically submitted";
const SPECIFIC_ENTRY_HINT =
  "The first item in this list would be picked by the default rule consume rule (Opened first, then first due first, then first in first out)";
const SPECIFIC_ENTRY_REQUIRED = "You have to select a stock entry";

function makeSchema(locationTracking: boolean) {
  return z
    .object({
      product_id: z.number().nullable(),
      display_amount: z.number().nullable(),
      qu_id: z.number().nullable(),
      amount: z.number().nullable(),
      location_id: z.number().nullable(),
      consume_exact_amount: z.boolean(),
      spoiled: z.boolean(),
      use_specific_stock_entry: z.boolean(),
      specific_stock_entry: z.string().nullable(),
      recipe_id: z.number().nullable(),
    })
    .superRefine((v, ctx) => {
      if (locationTracking && v.location_id === null) {
        ctx.addIssue({ code: "custom", path: ["location_id"], message: "A location is required" });
      }
      if (v.use_specific_stock_entry && !v.specific_stock_entry) {
        ctx.addIssue({
          code: "custom",
          path: ["specific_stock_entry"],
          message: SPECIFIC_ENTRY_REQUIRED,
        });
      }
    }) as unknown as z.ZodType<ConsumeFormValues, ConsumeFormValues>;
}

function emptyValues(displayAmount: number | null): ConsumeFormValues {
  return {
    product_id: null,
    display_amount: displayAmount,
    qu_id: null,
    amount: null,
    location_id: null,
    consume_exact_amount: false,
    spoiled: false,
    use_specific_stock_entry: false,
    specific_stock_entry: null,
    recipe_id: null,
  };
}

const numOrNull = (v: unknown): number | null =>
  v === null || v === undefined || v === "" ? null : Number(v);
const isOn = (v: unknown) => v === true || v === 1 || v === "1" || v === "true";

/** Feature flag; outside a ShellProvider (tests) every flag counts as on, like the product card. */
function useFlag(flag: FeatureFlag): boolean {
  const shell = useOptionalShell();
  return shell ? shell.featureFlags[flag] === true : true;
}

function toastProduct(details: ProductDetails): ToastProduct {
  const product = (details.product ?? {}) as Record<string, unknown>;
  return {
    name: String(product.name ?? ""),
    quName: String(details.quantity_unit_stock?.name ?? ""),
    quNamePlural: details.quantity_unit_stock?.name_plural ?? null,
    tareWeightHandling: Number(product.enable_tare_weight_handling) === 1,
    tareWeight: Number(product.tare_weight) || 0,
    stockAmount: Number(details.stock_amount) || 0,
  };
}

export interface ConsumeFormProps {
  readonly data: ConsumePageData;
  readonly query: ConsumeQuery;
  /** Called after a successful consume/open (a host dialog can close itself). */
  readonly onBooked?: (productId: number) => void;
}

export function ConsumeForm({ data, query, onBooked }: ConsumeFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const shell = useOptionalShell();
  const locationTracking = useFlag("STOCK_LOCATION_TRACKING");
  const recipesEnabled = useFlag("RECIPES");
  const openedTracking = useFlag("STOCK_PRODUCT_OPENED_TRACKING");
  const mayOpen = shell ? shell.permissionSet.has("STOCK_OPEN") : true;
  const { decimals } = useNumberSettings("amount");

  const [scanSetting, setScanSetting] = useUserSetting("scan_mode_consume_enabled");
  const [defaultAmountSetting] = useUserSetting("stock_default_consume_amount");
  const [useQuickSetting] = useUserSetting("stock_default_consume_amount_use_quick_consume_amount");
  const scanMode = !query.embedded && isOn(scanSetting);
  const defaultAmount = numOrNull(defaultAmountSetting) ?? 1;

  const schema = useMemo(() => makeSchema(locationTracking), [locationTracking]);
  const form = useGrocyForm<ConsumeFormValues>({
    schema,
    defaultValues: emptyValues(defaultAmount),
  });
  const formRef = useRef<HTMLFormElement>(null);
  const picker = useProductPicker();
  const selection = picker.selection;
  const productId = selection?.product_id ?? null;
  const details = picker.details.data;
  const detailsReady = details !== undefined && Number(details.product?.id) === productId;
  const product = (detailsReady ? details.product : undefined) as
    Record<string, unknown> | undefined;

  const conversions = useProductConversions(productId);
  const quantityUnits = useQuantityUnits();
  const stockLocations = useStockLocations(productId);
  const stockEntries = useStockEntries(productId);

  const stockQuId = detailsReady ? numOrNull(details.quantity_unit_stock?.id) : null;
  const quOptions = useMemo(
    () =>
      productId === null || stockQuId === null
        ? []
        : buildQuOptions(conversions.data ?? [], productId, stockQuId),
    [conversions.data, productId, stockQuId],
  );

  const locations = useMemo(
    () =>
      detailsReady
        ? locationOptions(
            stockLocations.data ?? [],
            defaultLocationOf(
              numOrNull(product?.default_consume_location_id),
              numOrNull(details.location?.id),
            ),
          )
        : { options: [], selected: null },
    [detailsReady, stockLocations.data, product, details],
  );

  const [locationId, quId, useSpecific, specificEntry, exactAmount, amount] = useWatch({
    control: form.control,
    name: [
      "location_id",
      "qu_id",
      "use_specific_stock_entry",
      "specific_stock_entry",
      "consume_exact_amount",
      "amount",
    ],
  });
  const atLocation = useMemo(
    () => entriesAtLocation(stockEntries.data ?? [], locationId),
    [stockEntries.data, locationId],
  );
  const chosenEntry =
    useSpecific && specificEntry
      ? (stockEntries.data ?? []).find((e) => e.stock_id === specificEntry)
      : undefined;
  const available = chosenEntry ? Number(chosenEntry.amount) || 0 : atLocation.sum;
  const tareWeightHandling = Number(product?.enable_tare_weight_handling) === 1;
  const tareWeight = Number(product?.tare_weight) || 0;
  const hasChilds = detailsReady && details.has_childs === true;
  const factor = quOptions.find((o) => o.id === quId)?.factor ?? 1;
  const limits = detailsReady
    ? amountLimits({
        available,
        factor,
        tareWeightHandling,
        tareWeight,
        exactAmount,
        hasChilds,
        decimals,
      })
    : { max: null };
  const openEnabled =
    detailsReady &&
    mayOpen &&
    canMarkOpened({
      amount,
      sum: atLocation.sum,
      sumOpened: atLocation.sumOpened,
      tareWeightHandling,
      disableOpen: Number(product?.disable_open) === 1,
    });

  // Changing the location (by hand) or unticking the checkbox drops the chosen stock entry.
  const lastLocation = useRef<number | null>(null);
  useEffect(() => {
    if (lastLocation.current === locationId) return;
    lastLocation.current = locationId;
    form.setValue("use_specific_stock_entry", false);
    form.setValue("specific_stock_entry", null);
  }, [locationId, form]);
  useEffect(() => {
    if (!useSpecific && form.getValues("specific_stock_entry") !== null) {
      form.setValue("specific_stock_entry", null);
    }
  }, [useSpecific, form]);

  // Initialise the fields once per selection, when everything the legacy page fetched is there.
  const initialisedFor = useRef<ProductSelection | null>(null);
  const queryApplied = useRef(false);
  const ready =
    detailsReady &&
    conversions.isSuccess &&
    quantityUnits.isSuccess &&
    stockLocations.isSuccess &&
    stockEntries.isSuccess;

  useEffect(() => {
    if (selection === null) {
      initialisedFor.current = null;
      return;
    }
    if (!ready || initialisedFor.current === selection) return;
    initialisedFor.current = selection;
    const current = selection;
    void (async () => {
      const p = (details.product ?? {}) as Record<string, unknown>;
      const consumeQuId = numOrNull(details.default_quantity_unit_consume?.id);
      const consumeFactor = quOptions.find((o) => o.id === consumeQuId)?.factor ?? 1;
      let displayAmount = isOn(useQuickSetting)
        ? toDisplayAmount(Number(p.quick_consume_amount) || 0, consumeFactor, decimals)
        : defaultAmount;
      let nextQuId = consumeQuId;
      let nextLocation = locations.selected;
      let specific: string | null = null;
      const entries = stockEntries.data ?? [];

      // `?locationId=&stockId=` (stock entries menu) apply to the prefilled product only.
      if (!queryApplied.current) {
        queryApplied.current = true;
        if (query.locationId !== null) nextLocation = query.locationId;
        const entry = query.stockId ? entries.find((e) => e.stock_id === query.stockId) : undefined;
        if (entry) {
          nextLocation = numOrNull(entry.location_id);
          specific = entry.stock_id;
        }
      }
      // Product grocycode with a stock id: that entry, its location and amount.
      if (current.stock_entry_id) {
        const entry = entries.find((e) => e.stock_id === current.stock_entry_id);
        if (entry) {
          nextLocation = numOrNull(entry.location_id);
          specific = entry.stock_id;
          displayAmount = Number(entry.amount);
        }
      }
      let submit = false;
      if (current.barcode !== null && !current.grocycode) {
        const defaults = await fetchBarcodeDefaults(current.barcode).catch(() => null);
        if (initialisedFor.current !== current) return;
        if (defaults?.amount !== null && defaults?.amount !== undefined) {
          displayAmount = defaults.amount;
        }
        if (defaults?.qu_id !== null && defaults?.qu_id !== undefined) nextQuId = defaults.qu_id;
        submit = defaults !== null;
      } else if (scanMode) {
        displayAmount = 1;
        submit = true;
      }

      lastLocation.current = nextLocation;
      form.setValue("qu_id", nextQuId);
      form.setValue("display_amount", displayAmount);
      form.setValue("location_id", nextLocation);
      form.setValue("consume_exact_amount", false);
      form.setValue("use_specific_stock_entry", specific !== null);
      form.setValue("specific_stock_entry", specific);
      if (scanMode && submit) {
        // Submit once the amount picker has caught up with the values set above.
        setTimeout(() => {
          void form.trigger().then((valid) => {
            if (valid) formRef.current?.requestSubmit();
            else {
              toast.warning(SCAN_MODE_WARNING);
              uiSound.error();
            }
          });
        }, 0);
      } else setTimeout(() => form.setFocus("display_amount", { shouldSelect: true }), 0);
    })();
  }, [
    selection,
    ready,
    details,
    quOptions,
    locations.selected,
    stockEntries.data,
    query.locationId,
    query.stockId,
    useQuickSetting,
    defaultAmount,
    decimals,
    scanMode,
    form,
  ]);

  const onSelectionChange = useCallback(
    (next: ProductSelection | null) => {
      if (next !== null && scanMode) uiSound.barcodeScannerBeep();
      lastLocation.current = null;
      form.setValue("location_id", null);
      form.setValue("use_specific_stock_entry", false);
      form.setValue("specific_stock_entry", null);
      form.setValue("consume_exact_amount", false);
    },
    [form, scanMode],
  );

  const afterBooking = useCallback(
    (id: number) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.stock("products", id) });
      router.refresh();
    },
    [queryClient, router],
  );

  const onSubmit = async (values: ConsumeFormValues, { action }: { action: string }) => {
    const id = values.product_id;
    if (id === null) return;
    const before = await fetchProductDetails(id);
    const info = toastProduct(before);
    const opts = data.formatOptions;
    const bookedAmount = values.amount ?? 0;
    if (action === "open") {
      const transactionId = await openProduct(id, openBody(values));
      showBookingToast({
        message: openedMessage(bookedAmount, info, opts),
        onUndo: () => undoTransaction(transactionId),
        undoneMessage: "Transaction successfully undone",
        afterUndo: () => afterBooking(id),
      });
      const raw = before as unknown as {
        product?: { move_on_open?: unknown };
        default_consume_location?: { name?: string } | null;
      };
      if (Number(raw.product?.move_on_open) === 1 && raw.default_consume_location) {
        toast.info(`Moved to ${raw.default_consume_location.name ?? ""}`);
      }
    } else {
      const transactionId = await consumeProduct(
        id,
        consumeBody(values, { locationTracking, recipes: recipesEnabled }),
      );
      if (scanMode) uiSound.success();
      if (picker.pendingBarcode !== null) await picker.savePendingBarcode();
      showBookingToast({
        message: removedMessage(bookedAmount, values.consume_exact_amount, info, opts),
        onUndo: () => undoTransaction(transactionId),
        undoneMessage: "Transaction successfully undone",
        afterUndo: () => afterBooking(id),
      });
    }
    initialisedFor.current = null;
    lastLocation.current = null;
    form.reset(emptyValues(defaultAmount));
    picker.clear();
    afterBooking(id);
    onBooked?.(id);
  };

  const scanButton = query.embedded ? null : (
    <Button
      type="button"
      variant="outline"
      id="scan-mode-button"
      aria-pressed={scanMode}
      title={SCAN_MODE_HINT}
      className={cn(
        scanMode
          ? "border-green-600 text-green-700 dark:text-green-400"
          : "border-red-600 text-red-700 dark:text-red-400",
      )}
      onClick={() => {
        if (!scanMode) uiSound.askForPermission();
        void setScanSetting(!scanMode);
      }}
    >
      Scan mode <span id="scan-mode-status">{scanMode ? "on" : "off"}</span>
    </Button>
  );

  const sideCard =
    query.embedded || productId === null ? null : (
      <ProductCard productId={productId} formatOptions={data.formatOptions} />
    );

  return (
    <BookingPage
      title="Consume"
      actions={scanButton}
      sideCard={sideCard}
      sideCardTitle="Product overview"
    >
      <GrocyForm
        form={form}
        ref={formRef}
        id="consume-form"
        initialFocus="product_id"
        guardUnsavedChanges={false}
        className="flex flex-col gap-4"
        onSubmit={onSubmit}
      >
        <ProductPicker<ConsumeFormValues>
          products={data.products}
          controller={picker}
          onSelectionChange={onSelectionChange}
          nextInputSelector="#display_amount"
          disallowAddProductWorkflows
        />
        {tareWeightHandling ? (
          <CheckboxField<ConsumeFormValues>
            name="consume_exact_amount"
            id="consume-exact-amount"
            label="Consume exact amount"
          />
        ) : null}
        <ProductAmountPicker<ConsumeFormValues>
          productId={productId}
          destinationQuId={stockQuId}
          conversions={conversions.data ?? []}
          quantityUnits={quantityUnits.data ?? []}
          defaultQuId={detailsReady ? numOrNull(details.default_quantity_unit_consume?.id) : null}
          tareWeightHandling={tareWeightHandling && !exactAmount}
          min={limits.min}
          max={limits.max}
        >
          {detailsReady && ready && !hasChilds && available === 0 ? (
            <p className="text-sm text-destructive" data-slot="no-units">
              {NO_UNITS_MESSAGE}
            </p>
          ) : null}
        </ProductAmountPicker>
        {locationTracking ? (
          <SelectField<ConsumeFormValues>
            name="location_id"
            label="Location"
            required
            options={locations.options}
            emptyOption=""
          />
        ) : null}
        <CheckboxField<ConsumeFormValues> name="spoiled" label="Spoiled" />
        <div className="flex flex-col gap-2">
          <CheckboxField<ConsumeFormValues>
            name="use_specific_stock_entry"
            label="Use a specific stock item"
            hint={SPECIFIC_ENTRY_HINT}
          />
          <SelectField<ConsumeFormValues>
            name="specific_stock_entry"
            label="Stock entry"
            disabled={!useSpecific}
            required={useSpecific}
            options={atLocation.options}
            emptyOption=""
          />
        </div>
        {recipesEnabled ? (
          <RecipePicker<ConsumeFormValues>
            recipes={data.recipes}
            required={false}
            hint="This is for statistical purposes only"
          />
        ) : null}
        <div className="flex flex-wrap gap-2">
          <SubmitButton id="save-consume-button">OK</SubmitButton>
          {openedTracking ? (
            <SubmitButton
              id="save-mark-as-open-button"
              action="open"
              variant="secondary"
              disabled={!openEnabled}
            >
              Mark as opened
            </SubmitButton>
          ) : null}
        </div>
      </GrocyForm>
    </BookingPage>
  );
}
