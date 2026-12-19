// Owner WP: P5-14
"use client";

/**
 * The ingredient form (`/recipe/{id}/pos/{posId}`, `new` = create): port of
 * `views/recipeposform.blade.php` and `public/viewjs/recipeposform.js`. A page instead of the
 * legacy iframe dialog: saving returns to the recipe form (decision
 * `p5-14-ingredient-form-as-page`).
 */
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useWatch } from "react-hook-form";
import { z } from "zod";

import {
  CheckboxField,
  GrocyForm,
  NumberField,
  SubmitButton,
  TextField,
  TextareaField,
  useGrocyForm,
} from "@/components/grocy/form";
import { useNumberSettings } from "@/components/grocy/number-input/use-number-settings";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";
import {
  ProductAmountPicker,
  buildQuOptions,
  defaultMinAmount,
} from "@/components/grocy/product-amount-picker";
import { ProductPicker, useProductPicker } from "@/components/grocy/product-picker";

import { saveObject } from "../api";
import type { IngredientFormData } from "../types";
import {
  ingredientRequestBody,
  initialIngredientValues,
  type IngredientFormValues,
} from "../values";

const schema = z
  .object({
    product_id: z.number().nullable(),
    display_amount: z.number().nullable(),
    qu_id: z.number().nullable(),
    amount: z.number().nullable(),
    price_factor: z.number().nullable(),
  })
  .passthrough() as unknown as z.ZodType<IngredientFormValues, IngredientFormValues>;

export function IngredientForm({ data }: { readonly data: IngredientFormData }) {
  const router = useRouter();
  const { recipe, ingredient, flags } = data;
  const { decimals } = useNumberSettings("amount");
  const picker = useProductPicker({ loadDetails: false });
  const productById = useMemo(() => new Map(data.products.map((p) => [p.id, p])), [data.products]);
  const recipeHref = `/recipe/${recipe.id}`;

  const defaults = useMemo(() => {
    const product = ingredient ? productById.get(ingredient.product_id) : undefined;
    const factor =
      product && product.qu_id_stock !== null && ingredient
        ? (buildQuOptions(data.conversions, product.id, product.qu_id_stock).find(
            (o) => o.id === ingredient.qu_id,
          )?.factor ?? 1)
        : 1;
    return initialIngredientValues(
      ingredient,
      product?.not_check_stock_fulfillment_for_recipes === 1,
      factor,
      decimals,
    );
  }, [ingredient, productById, data.conversions, decimals]);

  const form = useGrocyForm<IngredientFormValues>({ schema, defaultValues: defaults });
  const { control, setValue } = form;
  const [productId, setProductId] = useState<number | null>(defaults.product_id);
  const product = productId === null ? null : (productById.get(productId) ?? null);
  const stockQuId = product?.qu_id_stock ?? null;
  const anyQu = useWatch({ control, name: "only_check_single_unit_in_stock" }) === 1;

  // Unchecking "Only check if any amount is in stock" selects the stock unit again (legacy).
  const previousAnyQu = useRef(anyQu);
  useEffect(() => {
    if (previousAnyQu.current === anyQu) return;
    previousAnyQu.current = anyQu;
    if (!anyQu && stockQuId !== null) setValue("qu_id", stockQuId, { shouldDirty: true });
  }, [anyQu, stockQuId, setValue]);

  return (
    <EditPage
      title={ingredient ? "Edit recipe ingredient" : "Add recipe ingredient"}
      back={{ fallbackHref: recipeHref }}
      description={
        <>
          Recipe <strong>{recipe.name}</strong>
        </>
      }
    >
      <GrocyForm
        form={form}
        id="recipe-pos-form"
        initialFocus={ingredient ? "display_amount" : "product_id"}
        onSubmit={async (values) => {
          await saveObject(
            "recipes_pos",
            ingredient?.id ?? null,
            ingredientRequestBody(values, recipe.id, flags.priceTracking),
          );
          await picker.savePendingBarcode();
          form.reset(values);
          router.push(recipeHref);
        }}
      >
        <EditSection>
          <ProductPicker<IngredientFormValues>
            products={data.products}
            controller={picker}
            prefillById={ingredient?.product_id ?? null}
            nextInputSelector="#display_amount"
            onSelectionChange={(selection) => {
              const next = selection?.product_id ?? null;
              if (next === productId) return;
              setProductId(next);
              const p = next === null ? undefined : productById.get(next);
              if (!p) return;
              if (!form.getValues("only_check_single_unit_in_stock") && p.qu_id_stock !== null) {
                setValue("qu_id", p.qu_id_stock, { shouldDirty: true });
              }
              // Legacy: the amount is focused after a product was chosen.
              setTimeout(() => form.setFocus("display_amount", { shouldSelect: true }), 0);
              if (!ingredient) {
                // Decision p5-14-ingredient-fulfillment-default: the product's default applies.
                setValue(
                  "not_check_stock_fulfillment",
                  p.not_check_stock_fulfillment_for_recipes === 1 ? 1 : 0,
                  { shouldDirty: true },
                );
              }
            }}
          />
          {flags.stock ? (
            <CheckboxField<IngredientFormValues>
              name="only_check_single_unit_in_stock"
              label="Only check if any amount is in stock"
              hint="A different amount/unit can then be used below while for stock fulfillment checking it is sufficient when any amount of the product in stock"
              numeric
            />
          ) : null}
          <ProductAmountPicker<IngredientFormValues>
            productId={product?.id ?? null}
            destinationQuId={stockQuId}
            conversions={data.conversions}
            quantityUnits={data.quantityUnits}
            defaultQuId={stockQuId}
            allowAnyQu={anyQu}
          />
          <TextField<IngredientFormValues>
            name="variable_amount"
            label="Variable amount"
            hint="When this is not empty, it will be shown instead of the amount entered above while the amount there will still be used for stock fulfillment checking"
          />
          <CheckboxField<IngredientFormValues>
            name="round_up"
            label="Round up quantity amounts to the nearest whole number"
            numeric
          />
          {flags.stock ? (
            <CheckboxField<IngredientFormValues>
              name="not_check_stock_fulfillment"
              label="Disable stock fulfillment checking for this ingredient"
              numeric
            />
          ) : null}
          <TextField<IngredientFormValues>
            name="ingredient_group"
            label="Group"
            hint="This will be used as a headline to group ingredients together"
          />
          <TextareaField<IngredientFormValues> name="note" label="Note" />
          {flags.priceTracking ? (
            <NumberField<IngredientFormValues>
              name="price_factor"
              label="Price factor"
              kind="amount"
              min={defaultMinAmount(decimals)}
              hint="The resulting price of this ingredient will be multiplied by this factor"
              required
            />
          ) : null}
        </EditSection>
        <EditFooter cancelHref={recipeHref}>
          <SubmitButton id="save-recipe-pos-button">Save</SubmitButton>
        </EditFooter>
      </GrocyForm>
    </EditPage>
  );
}
