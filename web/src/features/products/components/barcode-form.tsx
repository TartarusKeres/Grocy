"use client";
// Owner WP: P5-05
/**
 * Product barcode form (legacy `productbarcodeform` view and JS, ADR-011: no userfields):
 * Barcode (required, camera scan button), Amount (required like the legacy numberpicker) +
 * Quantity unit (optional; the product's units, default the purchase unit), Store (price tracking only, else `shopping_location_id` 1),
 * Note, Save.
 *
 * Legacy saves the typed amount as is (`amount = display_amount`, in the selected unit), not
 * converted. Opened as a page (decision `p5-06-subforms-as-pages`): after saving it returns to
 * `returnTo`.
 */
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { z } from "zod";

import { CameraScanButton } from "@/components/grocy/barcode-scanner";
import {
  GrocyForm,
  SelectField,
  SubmitButton,
  TextField,
  useGrocyForm,
} from "@/components/grocy/form";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";
import { ProductAmountPicker } from "@/components/grocy/product-amount-picker";

import { saveBarcode } from "../api";
import type { BarcodeFormData } from "../types";

interface Values {
  barcode: string;
  display_amount: number | null;
  qu_id: number | null;
  amount: number | null;
  shopping_location_id: number | null;
  note: string;
}

const schema = z.object({
  barcode: z.string().trim().min(1, "A barcode is required"),
  display_amount: z.number().nullable(),
  qu_id: z.number().nullable(),
  amount: z.number().nullable(),
  shopping_location_id: z.number().nullable(),
  note: z.string(),
}) as unknown as z.ZodType<Values, Values>;

/** The request body of legacy `productbarcodeform.js` (`amount` = the typed amount). */
export function barcodeBody(
  values: Values,
  productId: number | null,
  priceTracking: boolean,
): Record<string, unknown> {
  return {
    product_id: productId,
    barcode: values.barcode,
    amount: values.display_amount,
    qu_id: values.qu_id,
    shopping_location_id: priceTracking ? values.shopping_location_id : 1,
    note: values.note,
  };
}

export interface BarcodeEditPageProps {
  readonly data: BarcodeFormData;
  /** Where Save and Cancel go: `?returnto=`, else the product's form, else the products list. */
  readonly returnTo: string;
}

export function BarcodeEditPage({ data, returnTo }: BarcodeEditPageProps) {
  const router = useRouter();
  const { barcode, product } = data;
  const form = useGrocyForm<Values>({
    schema,
    defaultValues: {
      barcode: barcode?.barcode ?? "",
      display_amount: barcode?.amount ?? null,
      qu_id: barcode?.qu_id ?? null,
      amount: barcode?.amount ?? null,
      shopping_location_id: barcode?.shopping_location_id ?? null,
      note: barcode?.note ?? "",
    },
  });
  const stores = useMemo(
    () => data.shoppingLocations.map((s) => ({ value: s.id, label: s.name })),
    [data.shoppingLocations],
  );

  return (
    <EditPage
      title={barcode ? "Edit Barcode" : "Create Barcode"}
      back={{ fallbackHref: returnTo }}
      description={
        <>
          Barcode for product <strong>{product?.name ?? ""}</strong>
        </>
      }
    >
      <GrocyForm
        form={form}
        initialFocus="barcode"
        errorMessage="Error while saving, probably this item already exists"
        className="grid gap-4"
        data-testid="barcode-form"
        onSubmit={async (values) => {
          await saveBarcode(
            barcode?.id ?? null,
            barcodeBody(values, product?.id ?? barcode?.product_id ?? null, data.priceTracking),
          );
          form.reset(values);
          router.push(returnTo);
          router.refresh();
        }}
      >
        <EditSection>
          <div className="flex items-end gap-2">
            <TextField<Values>
              name="barcode"
              label="Barcode"
              required
              className="grow"
              autoComplete="off"
            />
            <CameraScanButton
              target="barcode"
              disabled={false}
              onScan={(code) => form.setValue("barcode", code, { shouldDirty: true })}
            />
          </div>
          <ProductAmountPicker<Values>
            productId={product?.id ?? null}
            destinationQuId={product?.qu_id_purchase ?? null}
            defaultQuId={barcode?.qu_id ?? product?.qu_id_purchase ?? null}
            conversions={data.conversions}
            quantityUnits={data.quantityUnits}
            required={false}
          />
          {data.priceTracking ? (
            <SelectField<Values>
              name="shopping_location_id"
              label="Store"
              emptyOption=""
              options={stores}
            />
          ) : null}
          <TextField<Values> name="note" label="Note" autoComplete="off" />
        </EditSection>
        <EditFooter cancelHref={returnTo}>
          <SubmitButton>Save</SubmitButton>
        </EditFooter>
      </GrocyForm>
    </EditPage>
  );
}
