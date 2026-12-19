// Owner WP: P5-06
"use client";

/**
 * The product form (`/product/{id}`, `/product/new`): port of `views/productform.blade.php` and
 * `public/viewjs/productform.js`. ADR-011 / scope: no userfields, no label printer fields and no
 * external barcode lookup (release B4). The picture section is P2-18's.
 */
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useWatch } from "react-hook-form";
import { z } from "zod";

import { api } from "@/client/api";
import {
  CheckboxField,
  GrocyForm,
  NumberField,
  SelectField,
  SubmitButton,
  TextField,
  useGrocyForm,
} from "@/components/grocy/form";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";
import {
  EntityPickerField,
  ShoppingLocationPicker,
  namedOptions,
} from "@/components/grocy/pickers";
import { defaultMinAmount } from "@/components/grocy/product-amount-picker";
import { Button } from "@/components/ui/button";
import type { paths } from "@/generated/openapi";
import Link from "next/link";

import type { ProductFormData, ProductFormQuery } from "../types";
import {
  initialValues,
  redirectAfterSave,
  saveAction,
  toRequestBody,
  unitsAfterStockChange,
  type ProductFormValues,
} from "../values";
import {
  NO_PICTURE_CHANGE,
  deleteProductPicture,
  planPictureSave,
  uploadProductPicture,
  type PictureState,
} from "../picture";
import { RadioChoiceField, RichTextField } from "./form-controls";
import { ProductPicture } from "./product-picture";
import { ProductSubTables } from "./product-sub-tables";

type ObjectBody = paths["/objects/{entity}"]["post"]["requestBody"]["content"]["application/json"];

const QU_REQUIRED = "A quantity unit is required";
const NEVER_OVERDUE = "-1 means that this product will be never overdue";

const optionalNumber = z.number().nullable().optional();

function buildSchema(requireLocation: boolean) {
  const qu = z.number({ error: QU_REQUIRED }).nullable().optional();
  return z
    .object({
      name: z.string().min(1, "A name is required"),
      location_id: optionalNumber,
      qu_id_stock: qu,
      qu_id_purchase: qu,
      qu_id_consume: qu,
      qu_id_price: qu,
    })
    .passthrough()
    .superRefine((v, issues) => {
      if (requireLocation && (v.location_id === null || v.location_id === undefined)) {
        issues.addIssue({
          code: "custom",
          path: ["location_id"],
          message: "A location is required",
        });
      }
      for (const field of [
        "qu_id_stock",
        "qu_id_purchase",
        "qu_id_consume",
        "qu_id_price",
      ] as const) {
        if (v[field] === null || v[field] === undefined) {
          issues.addIssue({ code: "custom", path: [field], message: QU_REQUIRED });
        }
      }
    }) as unknown as z.ZodType<ProductFormValues, ProductFormValues>;
}

export interface ProductFormProps {
  readonly data: ProductFormData;
  readonly query: ProductFormQuery;
}

export function ProductForm({ data, query }: ProductFormProps) {
  const router = useRouter();
  const { product, flags } = data;
  const isEdit = product !== null;
  const defaults = useMemo(
    () => initialValues(product, data.presets, flags, query),
    [product, data.presets, flags, query],
  );
  const schema = useMemo(() => buildSchema(flags.locationTracking), [flags.locationTracking]);
  const form = useGrocyForm<ProductFormValues>({ schema, defaultValues: defaults });
  const { control, setValue, getValues } = form;
  const [picture, setPicture] = useState<PictureState>(NO_PICTURE_CHANGE);

  // Changing the stock unit moves the other units along (legacy `#qu_id_stock` change).
  const quIdStock = useWatch({ control, name: "qu_id_stock" });
  const previousStock = useRef(defaults.qu_id_stock);
  useEffect(() => {
    if (quIdStock === previousStock.current) return;
    const changes = unitsAfterStockChange(getValues(), previousStock.current, quIdStock);
    for (const [field, value] of Object.entries(changes)) {
      setValue(field as keyof typeof changes, value, { shouldDirty: true, shouldValidate: true });
    }
    previousStock.current = quIdStock;
  }, [quIdStock, getValues, setValue]);

  const parentId = useWatch({ control, name: "parent_product_id" });
  const tareEnabled = useWatch({ control, name: "enable_tare_weight_handling" }) === 1;
  const parentDisabled = data.isParentOfOthers;
  const minStockDisabled = useMemo(
    () =>
      parentId !== null &&
      data.parentProducts.find((p) => p.id === parentId)
        ?.cumulate_min_stock_amount_of_sub_products === 1,
    [parentId, data.parentProducts],
  );

  const units = data.selectableQuantityUnits;
  const unitOptions = useMemo(() => units.map((u) => ({ value: u.id, label: u.name })), [units]);
  const stockUnitName = units.find((u) => u.id === quIdStock)?.name ?? "";
  const locationOptions = useMemo(
    () => data.locations.map((l) => ({ value: l.id, label: l.name })),
    [data.locations],
  );
  const groupOptions = useMemo(
    () => data.productGroups.map((g) => ({ value: g.id, label: g.name })),
    [data.productGroups],
  );
  const parentOptions = useMemo(() => namedOptions(data.parentProducts), [data.parentProducts]);
  const amountDecimals = data.formatOptions.decimalPlacesAmounts;
  const minAmount = defaultMinAmount(amountDecimals);

  const hideReturn = query.flow !== null || query.returnto !== null;

  async function onSubmit(values: ProductFormValues, { action }: { action: string }) {
    const body: Record<string, unknown> = toRequestBody(values, {
      flags,
      parentDisabled,
      minStockDisabled,
    });
    const pictures = planPictureSave(picture, product?.picture_file_name ?? null, isEdit);
    if (pictures.pictureFileName !== undefined) body.picture_file_name = pictures.pictureFileName;
    if (pictures.deleteFileName) await deleteProductPicture(fetch, pictures.deleteFileName);
    let id: number;
    if (product) {
      await api.PUT("/objects/{entity}/{objectId}", {
        params: { path: { entity: "products", objectId: product.id } },
        body: body as unknown as ObjectBody,
      });
      id = product.id;
    } else {
      const { data: created } = await api.POST("/objects/{entity}", {
        params: { path: { entity: "products" } },
        body: body as unknown as ObjectBody,
      });
      id = Number((created as { created_object_id?: unknown } | undefined)?.created_object_id);
    }
    if (pictures.upload && pictures.pictureFileName) {
      await uploadProductPicture(fetch, pictures.pictureFileName, pictures.upload);
    }
    setPicture(NO_PICTURE_CHANGE);
    form.reset(values);
    const target = redirectAfterSave(saveAction(action, isEdit), id, values.name, query);
    if (target === "close") {
      window.close();
    } else if (target === `/product/${product?.id ?? ""}`) {
      router.refresh();
    } else {
      router.push(target);
    }
  }

  const headerActions = product ? (
    <>
      <Button asChild variant="outline">
        <Link href={`/stockentries?product=${product.id}`}>Stock entries</Link>
      </Button>
      <Button asChild variant="outline">
        <Link href={`/stockjournal?product=${product.id}`}>Stock journal</Link>
      </Button>
    </>
  ) : undefined;

  return (
    <EditPage
      title={isEdit ? "Edit product" : "Create product"}
      actions={headerActions}
      back={{ fallbackHref: "/products" }}
    >
      <GrocyForm form={form} onSubmit={onSubmit} initialFocus="name" id="product-form">
        <EditSection>
          <TextField<ProductFormValues> name="name" label="Name" required />
          <CheckboxField<ProductFormValues> name="active" label="Active" numeric />
          <EntityPickerField<ProductFormValues>
            name="parent_product_id"
            id="product_id"
            label="Parent product"
            options={parentOptions}
            disabled={parentDisabled}
            hint={
              parentDisabled
                ? "Not possible because this product is already used as a parent product in another product"
                : undefined
            }
          />
          <RichTextField<ProductFormValues>
            name="description"
            label="Description"
            id="description"
          />
        </EditSection>

        <EditSection>
          {flags.locationTracking ? (
            <>
              <SelectField<ProductFormValues>
                name="location_id"
                label="Default location"
                options={locationOptions}
                emptyOption=""
                required
              />
              <SelectField<ProductFormValues>
                name="default_consume_location_id"
                label="Default consume location"
                hint="Stock entries at this location will be consumed first"
                options={locationOptions}
                emptyOption=""
              />
              {flags.openedTracking ? (
                <CheckboxField<ProductFormValues>
                  name="move_on_open"
                  label="Move on open"
                  hint="When enabled, on marking this product as opened, the corresponding amount will be moved to the default consume location"
                  numeric
                />
              ) : null}
            </>
          ) : null}
          {flags.priceTracking ? (
            <ShoppingLocationPicker<ProductFormValues>
              label="Default store"
              shoppingLocations={data.shoppingLocations}
            />
          ) : null}
          <SelectField<ProductFormValues>
            name="product_group_id"
            label="Product group"
            options={groupOptions}
            emptyOption=""
          />
        </EditSection>

        <EditSection>
          <NumberField<ProductFormValues>
            name="min_stock_amount"
            label="Minimum stock amount"
            kind="amount"
            min={0}
            disabled={minStockDisabled}
            required={!minStockDisabled}
          />
          <CheckboxField<ProductFormValues>
            name="cumulate_min_stock_amount_of_sub_products"
            label="Accumulate sub products min. stock amount"
            hint="If enabled, the min. stock amount of sub products will be accumulated into this product, means the sub product will never be missing, only this product"
            numeric
          />
          {flags.openedTracking ? (
            <CheckboxField<ProductFormValues>
              name="treat_opened_as_out_of_stock"
              label="Treat opened as out of stock"
              hint="When enabled, opened items will be counted as missing for calculating if this product is below its minimum stock amount"
              numeric
            />
          ) : null}
        </EditSection>

        {flags.bestBeforeTracking || flags.freezing ? (
          <EditSection>
            {flags.bestBeforeTracking ? (
              <>
                <RadioChoiceField<ProductFormValues>
                  name="due_type"
                  legend="Due date type"
                  hint="Based on the selected type, the highlighting on the stock overview page will be different"
                  choices={[
                    {
                      value: 1,
                      id: "due-type-bestbefore",
                      label: "Best before date",
                      hint: "Means that the product is maybe still safe to be consumed after its due date is reached",
                    },
                    {
                      value: 2,
                      id: "due-type-expiration",
                      label: "Expiration date",
                      hint: "Means that the product is not safe to be consumed after its due date is reached",
                    },
                  ]}
                />
                <NumberField<ProductFormValues>
                  name="default_best_before_days"
                  label="Default due days"
                  min={-1}
                  decimals={0}
                  hint={`For purchases this amount of days will be added to today for the due date suggestion (${NEVER_OVERDUE})`}
                />
                {flags.openedTracking ? (
                  <NumberField<ProductFormValues>
                    name="default_best_before_days_after_open"
                    label="Default due days after opened"
                    min={0}
                    decimals={0}
                    hint="When this product was marked as opened, the due date will be replaced by today + this amount of days, but only if the resulting date is not after the original due date (a value of 0 disables this)"
                  />
                ) : null}
              </>
            ) : null}
            {flags.freezing ? (
              <>
                <NumberField<ProductFormValues>
                  name="default_best_before_days_after_freezing"
                  label="Default due days after freezing"
                  min={-1}
                  decimals={0}
                  hint={`On moving this product to a freezer location (so when freezing it), the due date will be replaced by today + this amount of days (${NEVER_OVERDUE})`}
                />
                <NumberField<ProductFormValues>
                  name="default_best_before_days_after_thawing"
                  label="Default due days after thawing"
                  min={0}
                  decimals={0}
                  hint="On moving this product from a freezer location (so when thawing it), the due date will be replaced by today + this amount of days"
                />
                <CheckboxField<ProductFormValues>
                  name="should_not_be_frozen"
                  label="Should not be frozen"
                  hint="When enabled, on moving this product to a freezer location (so when freezing it), a warning will be shown"
                  numeric
                />
              </>
            ) : null}
          </EditSection>
        ) : null}

        <EditSection>
          <SelectField<ProductFormValues>
            name="qu_id_stock"
            label="Quantity unit stock"
            hint="After this product was once in stock and when the desired quantity unit cannot be selected here, first create a corresponding unit conversion"
            options={unitOptions}
            emptyOption=""
            required
          />
          <SelectField<ProductFormValues>
            name="qu_id_purchase"
            label="Default quantity unit purchase"
            hint="This is the default quantity unit used on purchase and when adding this product to the shopping list"
            options={unitOptions}
            emptyOption=""
            required
          />
          <SelectField<ProductFormValues>
            name="qu_id_consume"
            label="Default quantity unit consume"
            hint="This is the default quantity unit used when consuming this product"
            options={unitOptions}
            emptyOption=""
            required
          />
          <SelectField<ProductFormValues>
            name="qu_id_price"
            label="Quantity unit for prices"
            hint="When displaying prices for this product, they will be related to this quantity unit"
            options={unitOptions}
            emptyOption=""
            required
          />
        </EditSection>

        <EditSection>
          <CheckboxField<ProductFormValues>
            name="enable_tare_weight_handling"
            label="Enable tare weight handling"
            hint="This is useful e.g. for flour in jars - on purchase/consume/inventory you always weigh the whole jar, the amount to be posted is then automatically calculated based on what is in stock and the tare weight defined below"
            numeric
          />
          <NumberField<ProductFormValues>
            name="tare_weight"
            label="Tare weight"
            kind="amount"
            min={0}
            unit={stockUnitName || undefined}
            disabled={!tareEnabled}
            required={tareEnabled}
          />
          {flags.recipes ? (
            <CheckboxField<ProductFormValues>
              name="not_check_stock_fulfillment_for_recipes"
              label="Disable stock fulfillment checking for this ingredient"
              hint="This will be used as the default setting when adding this product as a recipe ingredient"
              numeric
            />
          ) : null}
          <NumberField<ProductFormValues>
            name="calories"
            label="Energy"
            kind="amount"
            min={0}
            required={false}
            unit={`${data.formatOptions.energyUnit}${stockUnitName ? ` / ${stockUnitName}` : ""}`}
            hint="Per stock quantity unit"
          />
          <NumberField<ProductFormValues>
            name="quick_consume_amount"
            label="Quick consume amount"
            kind="amount"
            min={minAmount}
            unit={stockUnitName || undefined}
            hint='This amount is used for the "quick consume button" on the stock overview page (related to quantity unit stock)'
          />
          <NumberField<ProductFormValues>
            name="quick_open_amount"
            label="Quick open amount"
            kind="amount"
            min={minAmount}
            unit={stockUnitName || undefined}
            hint='This amount is used for the "quick open button" on the stock overview page (related to quantity unit stock)'
          />
          {flags.priceTracking ? (
            <RadioChoiceField<ProductFormValues>
              name="default_purchase_price_type"
              legend="Default purchase price type"
              hint="This will be used as the default price type selection on purchase"
              choices={[
                { value: 1, id: "default-purchase-price-type-unspecified", label: "Unspecified" },
                { value: 2, id: "default-purchase-price-type-unit-price", label: "Unit price" },
                { value: 3, id: "default-purchase-price-type-total-price", label: "Total price" },
              ]}
            />
          ) : null}
          {flags.openedTracking ? (
            <CheckboxField<ProductFormValues> name="disable_open" label="Can't be opened" numeric />
          ) : null}
          <CheckboxField<ProductFormValues>
            name="hide_on_stock_overview"
            label="Never show on stock overview"
            hint="The stock overview page lists all products which are currently in stock or below their min. stock amount - enable this to hide this product there always"
            numeric
          />
          <CheckboxField<ProductFormValues>
            name="no_own_stock"
            label="Disable own stock"
            hint="When enabled, this product can't have own stock, means it will not be selectable on purchase (useful for parent products which are just used as a summary/total view of the child products)"
            numeric
          />
        </EditSection>

        {isEdit ? null : (
          <p id="save-hint" className="text-sm text-muted-foreground" hidden={hideReturn}>
            Save &amp; continue to add quantity unit conversions &amp; barcodes
          </p>
        )}
        <EditFooter cancelHref="/products">
          <SubmitButton action="continue" id="save-product-button">
            Save &amp; continue
          </SubmitButton>
          {hideReturn ? null : (
            <SubmitButton action="return" variant="secondary">
              Save &amp; return to products
            </SubmitButton>
          )}
        </EditFooter>
      </GrocyForm>

      {product ? <ProductSubTables data={data} product={product} /> : null}
      <ProductPicture
        currentFileName={product?.picture_file_name ?? null}
        isEdit={isEdit}
        value={picture}
        onChange={setPicture}
      />
    </EditPage>
  );
}
