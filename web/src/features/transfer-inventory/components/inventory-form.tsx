// Owner WP: P5-10
"use client";

/**
 * Port of `views/inventory.blade.php` + `public/viewjs/inventory.js`: set the new stock amount of
 * a product; the server books the difference (a purchase when higher, a consume when lower).
 * ADR-011: no userfields, no stock entry label.
 */
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { z } from "zod";

import { queryKeys } from "@/client/api";
import { ProductCard } from "@/components/grocy/cards/product-card";
import { DateField, useBestBeforeNumberPad } from "@/components/grocy/date-picker";
import {
  GrocyForm,
  NumberField,
  SubmitButton,
  TextField,
  useGrocyForm,
} from "@/components/grocy/form";
import { BookingPage, showBookingToast } from "@/components/grocy/page-templates";
import { LocationPicker, ShoppingLocationPicker } from "@/components/grocy/pickers";
import {
  buildQuOptions,
  ProductAmountPicker,
  tareWeightLimits,
  useProductConversions,
  useQuantityUnits,
} from "@/components/grocy/product-amount-picker";
import {
  fetchProductDetails,
  ProductPicker,
  useProductPicker,
} from "@/components/grocy/product-picker";
import { formatDate } from "@/lib/format/date";

import { fetchBarcodePrefill, inventoryProduct, undoTransaction, type InventoryPost } from "../api";
import {
  defaultDueDate,
  inventoryChange,
  inventoryMessage,
  inventoryPostedPrice,
  inventoryPriceHint,
  inventoryPricePrefill,
} from "../logic";
import type { InventoryPageData } from "../types";

const APPLIES_TO_ADDED = "This will apply to added products";

const schema = z.object({
  product_id: z.number().nullable(),
  display_amount: z.number().nullable(),
  qu_id: z.number().nullable(),
  amount: z.number().nullable(),
  purchased_date: z.string(),
  best_before_date: z.string(),
  price: z.number().nullable(),
  shopping_location_id: z.number().nullable(),
  location_id: z.number().nullable(),
  note: z.string(),
});
type InventoryValues = z.infer<typeof schema>;

/** `purchased_date` starts with today (legacy `initWithNow`); "" on the server render. */
function defaults(today = ""): InventoryValues {
  return {
    product_id: null,
    display_amount: null,
    qu_id: null,
    amount: null,
    purchased_date: today,
    best_before_date: "",
    price: null,
    shopping_location_id: null,
    location_id: null,
    note: "",
  };
}

export function InventoryForm({ data }: { data: InventoryPageData }) {
  const { formatOptions, flags } = data;
  const queryClient = useQueryClient();
  const picker = useProductPicker();
  const form = useGrocyForm<InventoryValues>({ schema, defaultValues: defaults() });
  const { setValue, watch } = form;
  const numberPad = useBestBeforeNumberPad();
  const [today] = useState(() => formatDate(new Date()));

  // The purchased date defaults to today in the browser's time zone (after hydration).
  useEffect(() => {
    if (form.getValues("purchased_date") === "") {
      setValue("purchased_date", formatDate(new Date()), { shouldDirty: false });
    }
  }, [form, setValue]);

  const productId = picker.selection?.product_id ?? null;
  const details = picker.details.data;
  const detailsReady = details !== undefined && details.product?.id === productId;
  const activeId = detailsReady ? productId : null;
  const stockQuId = detailsReady ? Number(details.quantity_unit_stock?.id ?? 0) || null : null;
  const stockAmount = detailsReady ? Number(details.stock_amount ?? 0) : 0;
  const tareHandling = detailsReady && Number(details.product?.enable_tare_weight_handling) === 1;
  const tareWeight = tareHandling ? Number(details.product?.tare_weight ?? 0) : null;
  const stockUnit = {
    name: details?.quantity_unit_stock?.name ?? "",
    name_plural: details?.quantity_unit_stock?.name_plural ?? null,
  };

  const conversions = useProductConversions(activeId);
  const quantityUnits = useQuantityUnits();
  const quId = watch("qu_id");
  const amount = watch("amount");
  const displayAmount = watch("display_amount");
  const price = watch("price");

  const selectedQu = useMemo(() => {
    if (activeId === null || stockQuId === null) return null;
    return (
      buildQuOptions(conversions.data ?? [], activeId, stockQuId).find((o) => o.id === quId) ?? null
    );
  }, [conversions.data, activeId, stockQuId, quId]);
  const factor = selectedQu?.factor ?? 1;

  const change =
    activeId === null
      ? { kind: null, text: null }
      : inventoryChange({
          newAmount: amount,
          stockAmount,
          tareWeight,
          unit: stockUnit,
          formatOptions,
        });
  const adding = change.kind === "add";
  const priceHint = inventoryPriceHint({
    amount,
    price,
    factor,
    selectedUnitName: selectedQu?.name ?? null,
    stockUnitName: stockUnit.name,
    formatOptions,
  });
  const limits = tareHandling
    ? tareWeightLimits(
        "inventory",
        tareWeight ?? 0,
        stockAmount,
        formatOptions.decimalPlacesAmounts,
      )
    : { min: 0, max: null };

  // Prefill once per selected product (legacy picker `change` handler).
  const prefilledFor = useRef<string | null>(null);
  useEffect(() => {
    if (activeId === null || !detailsReady) {
      if (productId === null) prefilledFor.current = null;
      return;
    }
    const key = `${activeId}:${picker.selection?.barcode ?? ""}`;
    if (prefilledFor.current === key) return;
    prefilledFor.current = key;

    setValue("display_amount", Number(details.stock_amount ?? 0));
    setValue("qu_id", stockQuId);
    setValue("price", inventoryPricePrefill(details.last_price, 1, formatOptions));
    if (flags.priceTracking) {
      setValue("shopping_location_id", Number(details.last_shopping_location_id ?? 0) || null);
    }
    if (flags.locationTracking) setValue("location_id", Number(details.location?.id ?? 0) || null);
    if (flags.bestBeforeTracking) {
      const due = defaultDueDate(
        Number(details.product?.default_best_before_days ?? 0),
        new Date(),
      );
      if (due !== null) setValue("best_before_date", due);
    }
    const barcode = picker.selection?.barcode;
    if (barcode && !picker.selection?.grocycode) {
      void fetchBarcodePrefill(barcode).then((prefill) => {
        if (prefill?.amount) setValue("display_amount", prefill.amount);
        if (prefill?.qu_id) setValue("qu_id", prefill.qu_id);
        if (prefill?.note) setValue("note", prefill.note);
      });
    }
    setTimeout(() => form.setFocus("display_amount", { shouldSelect: true }), 0);
  }, [
    activeId,
    detailsReady,
    details,
    productId,
    stockQuId,
    picker,
    flags,
    formatOptions,
    setValue,
    form,
  ]);

  const onSubmit = async (values: InventoryValues) => {
    if (values.product_id === null || values.amount === null) return;
    const productIdToBook = values.product_id;
    const body: InventoryPost = {
      new_amount: values.amount,
      best_before_date: values.best_before_date,
      note: values.note,
      // Legacy posts a hidden `price` of 0 when price tracking is off.
      price: flags.priceTracking ? inventoryPostedPrice(values.price, factor, formatOptions) : 0,
    };
    if (flags.priceTracking) body.shopping_location_id = values.shopping_location_id;
    if (flags.locationTracking) body.location_id = values.location_id;
    if (data.showPurchasedDate) body.purchased_date = values.purchased_date;
    const transactionId = await inventoryProduct(productIdToBook, body);
    await picker.savePendingBarcode({
      shopping_location_id: values.shopping_location_id,
      note: values.note,
    });

    const after = await fetchProductDetails(productIdToBook);
    showBookingToast({
      message: inventoryMessage({
        productName: after.product?.name ?? "",
        stockAmount: Number(after.stock_amount ?? 0),
        unit: {
          name: after.quantity_unit_stock?.name ?? "",
          name_plural: after.quantity_unit_stock?.name_plural ?? null,
        },
        formatOptions,
      }),
      onUndo: () => undoTransaction(transactionId),
      undoneMessage: "Transaction successfully undone",
      afterUndo: () =>
        void queryClient.invalidateQueries({ queryKey: queryKeys.stock("products") }),
    });
    void queryClient.invalidateQueries({ queryKey: queryKeys.stock("products", productIdToBook) });
    prefilledFor.current = null;
    picker.clear();
    form.reset(defaults(formatDate(new Date())));
  };

  return (
    <BookingPage
      title="Inventory"
      sideCardTitle="Product overview"
      sideCard={
        activeId !== null ? (
          <ProductCard productId={activeId} formatOptions={formatOptions} />
        ) : null
      }
    >
      <GrocyForm
        form={form}
        id="inventory-form"
        initialFocus="product_id"
        guardUnsavedChanges={false}
        className="grid gap-4"
        onSubmit={onSubmit}
      >
        <ProductPicker<InventoryValues>
          products={data.products}
          controller={picker}
          nextInputSelector="#display_amount"
        />
        <ProductAmountPicker<InventoryValues>
          productId={activeId}
          destinationQuId={stockQuId}
          conversions={conversions.data ?? []}
          quantityUnits={quantityUnits.data ?? []}
          defaultQuId={stockQuId}
          label="New stock amount"
          allowZero
          min={limits.min}
          notEqual={
            activeId === null
              ? null
              : Number((stockAmount * factor).toFixed(formatOptions.decimalPlacesAmounts))
          }
          tareWeightHandling={tareHandling}
        >
          {change.text && displayAmount !== null ? (
            <p
              id="inventory-change-info"
              className="text-sm text-muted-foreground"
              aria-live="polite"
            >
              {change.text}
            </p>
          ) : null}
        </ProductAmountPicker>
        {data.showPurchasedDate ? (
          <DateField<InventoryValues>
            name="purchased_date"
            label="Purchased date"
            hint={APPLIES_TO_ADDED}
            invalidFeedback="A purchased date is required"
            numberPad={numberPad}
          />
        ) : null}
        {flags.bestBeforeTracking ? (
          <DateField<InventoryValues>
            name="best_before_date"
            label="Due date"
            hint={APPLIES_TO_ADDED}
            required={adding}
            invalidFeedback="A due date is required"
            shortcut={{ value: "2999-12-31", label: "Never overdue" }}
            earlierThan={{
              limit: today,
              text: "The given date is earlier than today, are you sure?",
            }}
            numberPad={numberPad}
          />
        ) : null}
        {flags.priceTracking ? (
          <>
            <NumberField<InventoryValues>
              name="price"
              label="Price"
              kind="price"
              required={false}
              hint={priceHint ?? APPLIES_TO_ADDED}
            />
            <ShoppingLocationPicker<InventoryValues>
              shoppingLocations={data.shoppingLocations}
              label="Store"
              hint={APPLIES_TO_ADDED}
            />
          </>
        ) : null}
        {flags.locationTracking ? (
          <LocationPicker<InventoryValues>
            locations={data.locations}
            required={adding}
            hint={APPLIES_TO_ADDED}
          />
        ) : null}
        <TextField<InventoryValues>
          name="note"
          label="Note"
          hint={APPLIES_TO_ADDED}
          required={false}
        />
        <div>
          <SubmitButton id="save-inventory-button">OK</SubmitButton>
        </div>
      </GrocyForm>
    </BookingPage>
  );
}
