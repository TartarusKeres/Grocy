// Owner WP: P5-10
"use client";

/**
 * Port of `views/transfer.blade.php` + `public/viewjs/transfer.js`: move stock of a product from
 * one location to another, optionally one specific stock entry.
 */
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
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
import { BookingPage, showBookingToast } from "@/components/grocy/page-templates";
import {
  buildQuOptions,
  ProductAmountPicker,
  useProductConversions,
  useQuantityUnits,
} from "@/components/grocy/product-amount-picker";
import { ProductPicker, useProductPicker } from "@/components/grocy/product-picker";

import {
  fetchBarcodePrefill,
  transferProduct,
  undoTransaction,
  useStockEntries,
  useStockLocations,
} from "../api";
import {
  entriesAt,
  freezerHints,
  fromLocationOptions,
  NO_UNITS_AT_LOCATION,
  stockEntryLabel,
  TARE_WEIGHT_NOT_SUPPORTED,
  toLocationOptions,
  transferMax,
  transferMessage,
} from "../logic";
import type { TransferPageData, TransferQuery } from "../types";

const LOCATION_REQUIRED = "A location is required";

const schema = z
  .object({
    product_id: z.number().nullable(),
    location_id_from: z.number().nullable(),
    display_amount: z.number().nullable(),
    qu_id: z.number().nullable(),
    amount: z.number().nullable(),
    location_id_to: z.number().nullable(),
    use_specific_stock_entry: z.boolean(),
    specific_stock_entry: z.string().nullable(),
  })
  .superRefine((v, ctx) => {
    if (v.location_id_from === null) {
      ctx.addIssue({ code: "custom", path: ["location_id_from"], message: LOCATION_REQUIRED });
    }
    if (v.location_id_to === null) {
      ctx.addIssue({ code: "custom", path: ["location_id_to"], message: LOCATION_REQUIRED });
    }
    if (v.use_specific_stock_entry && !v.specific_stock_entry) {
      ctx.addIssue({
        code: "custom",
        path: ["specific_stock_entry"],
        message: "This field is required",
      });
    }
  });
type TransferValues = z.infer<typeof schema>;

function defaults(amount: number): TransferValues {
  return {
    product_id: null,
    location_id_from: null,
    display_amount: amount,
    qu_id: null,
    amount: null,
    location_id_to: null,
    use_specific_stock_entry: false,
    specific_stock_entry: null,
  };
}

export function TransferForm({ data, query }: { data: TransferPageData; query: TransferQuery }) {
  const { formatOptions } = data;
  const queryClient = useQueryClient();
  const picker = useProductPicker();
  const form = useGrocyForm<TransferValues>({
    schema,
    defaultValues: defaults(data.defaultTransferAmount),
  });
  const { setValue, watch } = form;

  const productId = picker.selection?.product_id ?? null;
  const details = picker.details.data;
  const detailsReady = details !== undefined && details.product?.id === productId;
  const tareWeight = detailsReady && Number(details.product?.enable_tare_weight_handling) === 1;
  const activeId = detailsReady && !tareWeight ? productId : null;
  const stockQuId = detailsReady ? Number(details.quantity_unit_stock?.id ?? 0) || null : null;

  const conversions = useProductConversions(activeId);
  const quantityUnits = useQuantityUnits();
  const stockLocations = useStockLocations(activeId);
  const entries = useStockEntries(activeId);

  const from = watch("location_id_from");
  const to = watch("location_id_to");
  const quId = watch("qu_id");
  const useSpecific = watch("use_specific_stock_entry");
  const specificEntry = watch("specific_stock_entry");

  const fromOptions = useMemo(
    () =>
      fromLocationOptions(stockLocations.data ?? [], Number(details?.location?.id ?? 0) || null),
    [stockLocations.data, details?.location?.id],
  );
  const toOptions = useMemo(() => toLocationOptions(data.locations, from), [data.locations, from]);
  const entryOptions = useMemo(
    () =>
      entriesAt(entries.data ?? [], from).map((e) => ({
        value: e.stock_id,
        label: stockEntryLabel(e),
      })),
    [entries.data, from],
  );
  const factor = useMemo(() => {
    if (activeId === null || stockQuId === null) return 1;
    const options = buildQuOptions(conversions.data ?? [], activeId, stockQuId);
    return options.find((o) => o.id === quId)?.factor ?? 1;
  }, [conversions.data, activeId, stockQuId, quId]);
  const max = transferMax(
    entries.data ?? [],
    from,
    useSpecific ? specificEntry : null,
    factor,
    formatOptions.decimalPlacesAmounts,
  );

  // Legacy: tare weight products cannot be transferred (error under the picker, picker cleared).
  useEffect(() => {
    if (!tareWeight) return;
    picker.clear();
    picker.showError(TARE_WEIGHT_NOT_SUPPORTED);
  }, [tareWeight, picker]);

  // Prefill once per selected product: From location, targeted stock entry, barcode amount/unit.
  const prefilledFor = useRef<string | null>(null);
  useEffect(() => {
    if (activeId === null) {
      prefilledFor.current = null;
      return;
    }
    if (!stockLocations.data || !entries.data) return;
    const key = `${activeId}:${picker.selection?.barcode ?? ""}`;
    if (prefilledFor.current === key) return;
    prefilledFor.current = key;
    picker.hideError();

    const stockId = picker.selection?.stock_entry_id ?? query.stockId;
    const targeted = stockId ? entries.data.find((e) => e.stock_id === stockId) : undefined;
    const offered = (id: number | null) => fromOptions.options.some((o) => o.value === id);
    let fromId = fromOptions.selected;
    if (offered(query.locationId)) fromId = query.locationId;
    if (targeted && offered(Number(targeted.location_id))) fromId = Number(targeted.location_id);
    setValue("location_id_from", fromId);
    setValue("location_id_to", null);
    setValue("use_specific_stock_entry", targeted !== undefined);
    setValue("specific_stock_entry", targeted?.stock_id ?? null);

    const barcode = picker.selection?.barcode;
    if (barcode && !picker.selection?.grocycode) {
      void fetchBarcodePrefill(barcode).then((prefill) => {
        if (prefill?.amount !== null && prefill?.amount !== undefined) {
          setValue("display_amount", prefill.amount);
        }
        if (prefill?.qu_id) setValue("qu_id", prefill.qu_id);
      });
    }
    setTimeout(() => form.setFocus("display_amount", { shouldSelect: true }), 0);
  }, [activeId, stockLocations.data, entries.data, fromOptions, query, picker, setValue, form]);

  // The To location cannot be the From location; the entry must be one of the From location.
  useEffect(() => {
    if (from !== null && to === from) setValue("location_id_to", null);
  }, [from, to, setValue]);
  useEffect(() => {
    if (specificEntry !== null && !entryOptions.some((o) => o.value === specificEntry)) {
      if (entries.data) setValue("specific_stock_entry", null);
    }
  }, [specificEntry, entryOptions, entries.data, setValue]);
  useEffect(() => {
    if (!useSpecific) setValue("specific_stock_entry", null);
  }, [useSpecific, setValue]);

  const onSubmit = async (values: TransferValues) => {
    if (!details || values.product_id === null || values.amount === null) return;
    if (values.location_id_from === null || values.location_id_to === null) return;
    const fromOption = fromOptions.options.find((o) => o.value === values.location_id_from);
    const toOption = toOptions.find((o) => o.value === values.location_id_to);
    const transactionId = await transferProduct(values.product_id, {
      amount: values.amount,
      location_id_from: values.location_id_from,
      location_id_to: values.location_id_to,
      ...(values.use_specific_stock_entry && values.specific_stock_entry
        ? { stock_entry_id: values.specific_stock_entry }
        : {}),
    });
    await picker.savePendingBarcode();

    const unit = {
      name: details.quantity_unit_stock?.name ?? "",
      name_plural: details.quantity_unit_stock?.name_plural ?? null,
    };
    showBookingToast({
      message: transferMessage({
        amount: values.amount,
        unit,
        productName: details.product?.name ?? "",
        fromName: fromOption?.label ?? "",
        toName: toOption?.label ?? "",
        formatOptions,
      }),
      onUndo: () => undoTransaction(transactionId),
      undoneMessage: "Transaction successfully undone",
      afterUndo: () =>
        void queryClient.invalidateQueries({ queryKey: queryKeys.stock("products") }),
    });
    for (const hint of freezerHints(
      fromOption?.isFreezer ?? false,
      toOption?.isFreezer ?? false,
      Number(details.product?.should_not_be_frozen) === 1,
    )) {
      if (hint.tone === "warning") toast.warning(hint.text);
      else toast.info(hint.text);
    }

    void queryClient.invalidateQueries({
      queryKey: queryKeys.stock("products", values.product_id),
    });
    prefilledFor.current = null;
    picker.clear();
    form.reset(defaults(data.defaultTransferAmount));
  };

  const noUnits = from !== null && entries.data !== undefined && max === 0;

  return (
    <BookingPage
      title="Transfer"
      sideCardTitle="Product overview"
      sideCard={
        activeId !== null ? (
          <ProductCard productId={activeId} formatOptions={formatOptions} />
        ) : null
      }
    >
      <GrocyForm
        form={form}
        id="transfer-form"
        initialFocus="product_id"
        guardUnsavedChanges={false}
        className="grid gap-4"
        onSubmit={onSubmit}
      >
        <ProductPicker<TransferValues>
          products={data.products}
          controller={picker}
          nextInputSelector="#display_amount"
        />
        <SelectField<TransferValues>
          name="location_id_from"
          id="location_id_from"
          label="From location"
          required
          options={fromOptions.options}
          emptyOption=""
        />
        <ProductAmountPicker<TransferValues>
          productId={activeId}
          destinationQuId={stockQuId}
          conversions={conversions.data ?? []}
          quantityUnits={quantityUnits.data ?? []}
          defaultQuId={stockQuId}
          max={max}
        >
          {noUnits ? <p className="text-sm text-destructive">{NO_UNITS_AT_LOCATION}</p> : null}
        </ProductAmountPicker>
        <SelectField<TransferValues>
          name="location_id_to"
          id="location_id_to"
          label="To location"
          required
          options={toOptions}
          emptyOption=""
        />
        <CheckboxField<TransferValues>
          name="use_specific_stock_entry"
          id="use_specific_stock_entry"
          label="Use a specific stock item"
          hint="The first item in this list would be picked by the default rule consume rule (Opened first, then first due first, then first in first out)"
        />
        <SelectField<TransferValues>
          name="specific_stock_entry"
          id="specific_stock_entry"
          label="Stock entry"
          required={useSpecific}
          disabled={!useSpecific}
          options={entryOptions}
          emptyOption=""
        />
        <div>
          <SubmitButton id="save-transfer-button">OK</SubmitButton>
        </div>
      </GrocyForm>
    </BookingPage>
  );
}
