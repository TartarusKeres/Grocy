// Owner WP: P5-08
"use client";

/**
 * The purchase form (port of `views/purchase.blade.php` + `public/viewjs/purchase.js`, ADR-011:
 * no label printing, no userfields). Exported on its own so a host page can show it in a dialog
 * (legacy `?embedded`, e.g. the shopping list's "Add to stock" workflow) and react to `onBooked`.
 */
import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useWatch } from "react-hook-form";
import { toast } from "sonner";

import { queryKeys } from "@/client/api";
import { DateField, formatValue, useBestBeforeNumberPad } from "@/components/grocy/date-picker";
import {
  GrocyForm,
  NumberField,
  SubmitButton,
  TextField,
  showGenericError,
  useGrocyForm,
} from "@/components/grocy/form";
import { showBookingToast } from "@/components/grocy/page-templates";
import { LocationPicker, ShoppingLocationPicker } from "@/components/grocy/pickers";
import {
  buildQuOptions,
  ProductAmountPicker,
  tareWeightLimits,
  toDisplayAmount,
} from "@/components/grocy/product-amount-picker";
import {
  fetchProductDetails,
  ProductPicker,
  withoutFlowParams,
  type ProductDetails,
  type ProductPickerController,
  type ProductSelection,
} from "@/components/grocy/product-picker";
import { useUserSettings } from "@/components/providers/user-settings";
import { uiSound } from "@/components/runtime/ui-sound";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

import {
  addProductToStock,
  deleteShoppingListItem,
  fetchBarcodeDefaults,
  undoTransaction,
  updateBarcodeLastPrice,
} from "../api";
import {
  defaultPriceType,
  DUE_EARLIER_WARNING,
  isDueEarlierThanNext,
  NEVER_OVERDUE,
  postedUnitPrice,
  prefillDueDate,
  prefillPrice,
  priceHint,
  SCAN_MODE_INCOMPLETE,
  settingBool,
  settingNumber,
  SHOPPING_LIST_FLOW,
  successMessage,
  unitPriceLabel,
  type PriceType,
} from "../logic";
import type { PurchasePageData, PurchaseValues } from "../types";

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

export interface PurchaseBookedEvent {
  readonly productId: number;
  readonly transactionId: string;
  /** "Added 2 Packs of Milk to stock". */
  readonly message: string;
  /** `listitemid` of the shopping list flow (already deleted). */
  readonly listItemId: number | null;
}

export interface PurchaseFormProps {
  readonly data: PurchasePageData;
  readonly picker: ProductPickerController;
  /** Scan mode (user setting `scan_mode_purchase_enabled`; always off when embedded). */
  readonly scanMode: boolean;
  /**
   * Host dialog: called after a booking instead of the standalone toast + reset (legacy posts
   * ProductChanged / AfterItemAdded / ShowSuccessMessage / CloseLastModal to the parent).
   */
  readonly onBooked?: (event: PurchaseBookedEvent) => void;
}

/** The `product` of `stock/products/<id>` with the columns this page reads. */
type DetailsProduct = NonNullable<ProductDetails["product"]> & {
  default_purchase_price_type?: number | null;
  default_best_before_days_after_freezing?: number | null;
};

function productOf(details: ProductDetails): DetailsProduct {
  return (details.product ?? {}) as DetailsProduct;
}

interface CurrentProduct {
  readonly selection: ProductSelection;
  readonly details: ProductDetails;
}

function emptyValues(defaultAmount: number, purchasedDate: string): PurchaseValues {
  return {
    product_id: null,
    display_amount: defaultAmount,
    qu_id: null,
    amount: null,
    purchased_date: purchasedDate,
    best_before_date: "",
    price: null,
    price_type: "unit-price",
    shopping_location_id: null,
    location_id: null,
    note: "",
  };
}

export function PurchaseForm({ data, picker, scanMode, onBooked }: PurchaseFormProps) {
  const { flags, query, formatOptions } = data;
  const { settings } = useUserSettings();
  const defaultAmount = settingNumber(settings.stock_default_purchase_amount, 1);
  const showPurchasedDate = settingBool(settings.show_purchased_date_on_purchase);
  const numberPad = useBestBeforeNumberPad();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const [today] = useState(() => new Date());
  const todayText = formatValue(today, "YYYY-MM-DD");

  const form = useGrocyForm<PurchaseValues>({
    defaultValues: emptyValues(defaultAmount, ""),
  });
  const { setValue, getValues } = form;

  // Purchased date starts with today (computed on the client, legacy `initWithNow`).
  useEffect(() => {
    if (showPurchasedDate && !getValues("purchased_date")) {
      setValue("purchased_date", todayText);
    }
  }, [showPurchasedDate, getValues, setValue, todayText]);

  const selection = picker.selection;
  const details = picker.details.data;
  const current = useMemo<CurrentProduct | null>(
    () =>
      selection && details && Number(details.product?.id) === selection.product_id
        ? { selection, details }
        : null,
    [selection, details],
  );
  const usedBarcodeId = useRef<number | null>(null);
  const product = current ? productOf(current.details) : null;
  const stockUnit = current?.details.quantity_unit_stock ?? null;
  const tare = Number(product?.enable_tare_weight_handling ?? 0) === 1;
  const tareWeight = tare ? Number(product?.tare_weight ?? 0) : null;

  const quOptions = useMemo(
    () =>
      current && stockUnit?.id !== undefined
        ? buildQuOptions(data.conversions, current.selection.product_id, Number(stockUnit.id))
        : [],
    [current, stockUnit, data.conversions],
  );
  const factorOf = useCallback(
    (quId: number | null | undefined) => quOptions.find((o) => o.id === quId)?.factor ?? 1,
    [quOptions],
  );

  const [quId, displayAmount, amount, price, priceType, locationId] = useWatch({
    control: form.control,
    name: ["qu_id", "display_amount", "amount", "price", "price_type", "location_id"],
  });
  const selectedUnit = quOptions.find((o) => o.id === quId) ?? null;

  const scanModeSubmit = useCallback(
    async (singleUnit: boolean) => {
      if (!scanMode) return;
      if (singleUnit) setValue("display_amount", 1, { shouldValidate: true });
      await tick();
      if (await form.trigger()) {
        formRef.current?.requestSubmit();
      } else {
        toast.warning(SCAN_MODE_INCOMPLETE);
        uiSound.error();
      }
    },
    [scanMode, setValue, form],
  );

  /** Port of the product picker `change` handler: fill unit, amount, store, location, price, due date. */
  const applyProduct = useCallback(
    async (selection: ProductSelection, details: ProductDetails) => {
      const p = productOf(details);
      const stockQuId = Number(details.quantity_unit_stock?.id);
      const options = buildQuOptions(data.conversions, selection.product_id, stockQuId);
      const factor = (id: number | null) => options.find((o) => o.id === id)?.factor ?? 1;
      const isTare = Number(p.enable_tare_weight_handling ?? 0) === 1;

      let unit = isTare
        ? stockQuId
        : Number(details.default_quantity_unit_purchase?.id ?? stockQuId);
      let display: number | null = defaultAmount;
      const decimals = formatOptions.decimalPlacesAmounts;
      if (query.flow === SHOPPING_LIST_FLOW && query.quId !== null) {
        unit = query.quId;
        display = toDisplayAmount(query.amount, factor(unit), decimals);
      }
      setValue("qu_id", unit);
      setValue("display_amount", display);

      if (flags.priceTracking) {
        const extra = details as { default_shopping_location_id?: number | null };
        setValue(
          "shopping_location_id",
          details.last_shopping_location_id ?? extra.default_shopping_location_id ?? null,
        );
        setValue(
          "price",
          prefillPrice(details.last_price, factor(unit), formatOptions.decimalPlacesPricesDisplay),
        );
      }
      const location = details.location ?? null;
      if (flags.locationTracking) setValue("location_id", location?.id ?? null);

      if (flags.bestBeforeTracking) {
        const isFreezer =
          Number(data.locations.find((l) => l.id === location?.id)?.is_freezer ?? 0) === 1;
        const next = prefillDueDate({
          product: p,
          isFreezer,
          freezing: flags.freezing,
          current: getValues("best_before_date"),
          today,
        });
        if (next !== null) setValue("best_before_date", next);
      }

      const type = defaultPriceType(p.default_purchase_price_type);
      if (type) setValue("price_type", type);

      setTimeout(() => form.setFocus("display_amount", { shouldSelect: true }), 0);

      await tick();
      if (
        query.flow === SHOPPING_LIST_FLOW &&
        settingBool(settings.shopping_list_to_stock_workflow_auto_submit_when_prefilled) &&
        (await form.trigger())
      ) {
        formRef.current?.requestSubmit();
        return;
      }

      usedBarcodeId.current = null;
      if (selection.barcode !== null) {
        const barcode = await fetchBarcodeDefaults(selection.barcode).catch(() => null);
        if (barcode) {
          usedBarcodeId.current = barcode.id;
          if (barcode.amount) setValue("display_amount", barcode.amount);
          if (barcode.qu_id) setValue("qu_id", barcode.qu_id);
          if (flags.priceTracking && barcode.shopping_location_id !== null) {
            setValue("shopping_location_id", barcode.shopping_location_id);
          }
          if (barcode.last_price) {
            setValue("price", barcode.last_price);
            setValue("price_type", "total-price");
          }
          if (barcode.note) setValue("note", barcode.note);
        }
        await scanModeSubmit(false);
      } else {
        await scanModeSubmit(true);
      }
    },
    [
      data.conversions,
      data.locations,
      defaultAmount,
      flags,
      form,
      formatOptions,
      getValues,
      query,
      scanModeSubmit,
      setValue,
      settings.shopping_list_to_stock_workflow_auto_submit_when_prefilled,
      today,
    ],
  );

  const applied = useRef<ProductSelection | null>(null);
  useEffect(() => {
    if (!current) {
      if (!selection) applied.current = null;
      return;
    }
    if (applied.current === current.selection) return;
    applied.current = current.selection;
    if (scanMode) uiSound.barcodeScannerBeep();
    void applyProduct(current.selection, current.details);
  }, [current, selection, applyProduct, scanMode]);

  // Freezer locations have their own default due date (legacy location picker `change`).
  const lastLocation = useRef<number | null>(null);
  useEffect(() => {
    if (lastLocation.current === locationId) return;
    lastLocation.current = locationId;
    if (!current || !flags.bestBeforeTracking || !flags.freezing) return;
    const isFreezer =
      Number(data.locations.find((l) => l.id === locationId)?.is_freezer ?? 0) === 1;
    const next = prefillDueDate({
      product: productOf(current.details),
      isFreezer,
      freezing: true,
      current: getValues("best_before_date"),
      today,
    });
    if (next !== null) setValue("best_before_date", next, { shouldValidate: true });
  }, [locationId, current, flags, data.locations, getValues, setValue, today]);

  const hint = flags.priceTracking
    ? priceHint({
        price,
        priceType,
        factor: selectedUnit?.factor ?? 1,
        displayAmount,
        tareWeight,
        amount,
        isStockUnit: !selectedUnit || selectedUnit.id === Number(stockUnit?.id),
        stockUnitName: stockUnit?.name ?? "",
        formatOptions,
      })
    : null;

  const tareMin = tare
    ? tareWeightLimits(
        "purchase",
        tareWeight ?? 0,
        Number(current?.details.stock_amount ?? 0),
        formatOptions.decimalPlacesAmounts,
      ).min
    : undefined;

  const reset = () => {
    form.reset(emptyValues(defaultAmount, getValues("purchased_date")));
    picker.clear();
    usedBarcodeId.current = null;
  };

  const onSubmit = async (values: PurchaseValues) => {
    const productId = values.product_id;
    if (productId === null) return;
    const fresh = await fetchProductDetails(productId);
    const p = productOf(fresh);
    const isTare = Number(p.enable_tare_weight_handling ?? 0) === 1;
    const postedAmount = Number(values.amount ?? 0);

    const transactionId = await addProductToStock(productId, {
      amount: postedAmount,
      note: values.note,
      price: flags.priceTracking
        ? postedUnitPrice({
            price: values.price,
            priceType: values.price_type,
            factor: factorOf(values.qu_id),
            displayAmount: values.display_amount,
            tareWeight: isTare ? Number(p.tare_weight ?? 0) : null,
            decimals: formatOptions.decimalPlacesPricesInput,
          })
        : 0,
      best_before_date: flags.bestBeforeTracking ? values.best_before_date : null,
      ...(showPurchasedDate ? { purchased_date: values.purchased_date } : {}),
      ...(flags.priceTracking ? { shopping_location_id: values.shopping_location_id } : {}),
      ...(flags.locationTracking ? { location_id: values.location_id } : {}),
    });

    if (usedBarcodeId.current !== null) {
      void updateBarcodeLastPrice(usedBarcodeId.current, values.price);
    }
    if (scanMode) uiSound.success();

    if (picker.pendingBarcode !== null) {
      try {
        await picker.savePendingBarcode({
          shopping_location_id: values.shopping_location_id,
          qu_id: values.qu_id,
          amount: values.display_amount,
          note: values.note,
        });
        router.replace(withoutFlowParams(pathname, new URLSearchParams(searchParams.toString())));
      } catch (error) {
        showGenericError("Error while saving, probably this item already exists", error);
      }
    }

    const message = successMessage({
      amount: postedAmount,
      productName: String(p.name ?? ""),
      stockUnit: {
        name: String(fresh.quantity_unit_stock?.name ?? ""),
        name_plural: fresh.quantity_unit_stock?.name_plural ?? null,
      },
      tare: isTare
        ? { stockAmount: Number(fresh.stock_amount ?? 0), tareWeight: Number(p.tare_weight ?? 0) }
        : null,
      formatOptions,
    });
    const refresh = () =>
      void queryClient.invalidateQueries({ queryKey: queryKeys.stock("products", productId) });
    refresh();

    const listItemId = query.flow === SHOPPING_LIST_FLOW ? query.listItemId : null;
    if (listItemId !== null) await deleteShoppingListItem(listItemId);

    const toastBooking = () =>
      showBookingToast({
        message,
        onUndo: () => undoTransaction(transactionId),
        undoneMessage: "Transaction successfully undone",
        afterUndo: refresh,
      });

    if (onBooked) {
      onBooked({ productId, transactionId, message, listItemId });
      return;
    }
    toastBooking();
    if (listItemId !== null && query.returnTo) {
      router.push(query.returnTo);
      return;
    }
    if (
      flags.bestBeforeTracking &&
      settingBool(settings.show_warning_on_purchase_when_due_date_is_earlier_than_next) &&
      isDueEarlierThanNext(values.best_before_date, current?.details.next_due_date)
    ) {
      toast.warning(DUE_EARLIER_WARNING);
    }
    reset();
  };

  return (
    <GrocyForm
      ref={formRef}
      id="purchase-form"
      form={form}
      initialFocus={query.embedded ? undefined : "product_id"}
      guardUnsavedChanges={false}
      className="grid gap-4"
      onSubmit={onSubmit}
    >
      <ProductPicker<PurchaseValues>
        products={data.products}
        controller={picker}
        nextInputSelector="#display_amount"
      />

      <ProductAmountPicker<PurchaseValues>
        productId={current?.selection.product_id ?? null}
        destinationQuId={stockUnit?.id === undefined ? null : Number(stockUnit.id)}
        conversions={data.conversions}
        quantityUnits={data.quantityUnits}
        defaultQuId={
          (tare ? stockUnit?.id : current?.details.default_quantity_unit_purchase?.id) ?? null
        }
        tareWeightHandling={tare}
        min={tareMin}
      />

      {showPurchasedDate ? (
        <DateField<PurchaseValues>
          name="purchased_date"
          label="Purchased date"
          invalidFeedback="A purchased date is required"
          numberPad={numberPad}
        />
      ) : null}

      {flags.bestBeforeTracking ? (
        <DateField<PurchaseValues>
          name="best_before_date"
          label="Due date"
          invalidFeedback="A due date is required"
          shortcut={{ value: NEVER_OVERDUE, label: "Never overdue" }}
          earlierThan={{
            limit: todayText,
            text: "The given date is earlier than today, are you sure?",
          }}
          numberPad={numberPad}
        />
      ) : null}

      {flags.priceTracking ? (
        <>
          <div className="grid gap-2">
            <NumberField<PurchaseValues>
              name="price"
              label="Price"
              kind="price"
              required={false}
              hint={hint ?? undefined}
            />
            <RadioGroup
              aria-label="Price type"
              className="flex flex-wrap gap-4"
              value={priceType}
              onValueChange={(v) => setValue("price_type", v as PriceType)}
            >
              <div className="flex items-center gap-2">
                <RadioGroupItem id="price-type-unit-price" value="unit-price" tabIndex={-1} />
                <Label htmlFor="price-type-unit-price" className="font-normal">
                  {current ? unitPriceLabel(selectedUnit?.name) : unitPriceLabel(null)}
                </Label>
              </div>
              <div className="flex items-center gap-2">
                <RadioGroupItem id="price-type-total-price" value="total-price" tabIndex={-1} />
                <Label htmlFor="price-type-total-price" className="font-normal">
                  Total price
                </Label>
              </div>
            </RadioGroup>
          </div>
          <ShoppingLocationPicker<PurchaseValues>
            shoppingLocations={data.shoppingLocations}
            label="Store"
          />
        </>
      ) : null}

      {flags.locationTracking ? (
        <LocationPicker<PurchaseValues> locations={data.locations} required={false} />
      ) : null}

      <TextField<PurchaseValues> name="note" label="Note" />

      <div>
        <SubmitButton id="save-purchase-button">OK</SubmitButton>
      </div>
    </GrocyForm>
  );
}
