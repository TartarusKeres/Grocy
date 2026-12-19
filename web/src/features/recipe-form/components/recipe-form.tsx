// Owner WP: P5-14
"use client";

/**
 * The recipe form (`/recipe/{id}`, `/recipe/new`): port of `views/recipeform.blade.php` and
 * `public/viewjs/recipeform.js`. ADR-011: no userfields, no "Print on label printer".
 * Edit mode adds the ingredients list, included recipes, picture and Grocycode sections.
 */
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { z } from "zod";

import {
  CheckboxField,
  GrocyForm,
  NumberField,
  SubmitButton,
  TextField,
  showGenericError,
  useGrocyForm,
} from "@/components/grocy/form";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";
import { defaultMinAmount } from "@/components/grocy/product-amount-picker";
import { ProductPicker, useProductPicker } from "@/components/grocy/product-picker";

import { saveObject } from "../api";
import {
  NO_PICTURE_CHANGE,
  deleteRecipePicture,
  planPictureSave,
  uploadRecipePicture,
  type PictureState,
} from "../picture";
import type { RecipeFormData } from "../types";
import {
  initialRecipeValues,
  recipeRequestBody,
  recipeSaveTarget,
  type RecipeFormValues,
} from "../values";
import { RichTextField } from "./form-controls";
import { RecipePicture } from "./recipe-picture";
import { RecipeSubTables } from "./recipe-sub-tables";

const schema = z
  .object({
    name: z.string().min(1, "A name is required"),
    base_servings: z.number().nullable(),
  })
  .passthrough() as unknown as z.ZodType<RecipeFormValues, RecipeFormValues>;

export function RecipeForm({ data }: { readonly data: RecipeFormData }) {
  const router = useRouter();
  const { recipe } = data;
  const isEdit = recipe !== null;
  const defaults = useMemo(() => initialRecipeValues(recipe), [recipe]);
  const form = useGrocyForm<RecipeFormValues>({ schema, defaultValues: defaults });
  const picker = useProductPicker({ loadDetails: false });
  const [picture, setPicture] = useState<PictureState>(NO_PICTURE_CHANGE);
  const minAmount = defaultMinAmount(data.formatOptions.decimalPlacesAmounts);

  async function onSubmit(values: RecipeFormValues, { action }: { action: string }) {
    const body = recipeRequestBody(values);
    const pictures = planPictureSave(picture, recipe?.picture_file_name ?? null, isEdit);
    if (pictures.pictureFileName !== undefined) body.picture_file_name = pictures.pictureFileName;
    if (pictures.deleteFileName) await deleteRecipePicture(fetch, pictures.deleteFileName);
    const id = await saveObject("recipes", recipe?.id ?? null, body);
    if (pictures.upload && pictures.pictureFileName) {
      await uploadRecipePicture(fetch, pictures.pictureFileName, pictures.upload);
    }
    setPicture(NO_PICTURE_CHANGE);
    form.reset(values);
    const target = recipeSaveTarget(action, id);
    if (recipe && target === `/recipe/${recipe.id}`) router.refresh();
    else router.push(target);
  }

  /** Legacy: ingredient/include changes first PUT the recipe form (without the picture). */
  const saveBeforeChange = useCallback(async (): Promise<boolean> => {
    if (!recipe || !form.formState.isDirty) return true;
    if (!(await form.trigger())) return false;
    const values = form.getValues();
    try {
      await saveObject("recipes", recipe.id, recipeRequestBody(values));
    } catch (error) {
      showGenericError("Error while saving, probably this item already exists", error);
      return false;
    }
    form.reset(values);
    return true;
  }, [recipe, form]);

  return (
    <EditPage title={isEdit ? "Edit recipe" : "Create recipe"} back={{ fallbackHref: "/recipes" }}>
      <GrocyForm form={form} onSubmit={onSubmit} initialFocus="name" id="recipe-form">
        <EditSection>
          <TextField<RecipeFormValues> name="name" label="Name" required />
          <NumberField<RecipeFormValues>
            name="base_servings"
            label="Servings"
            kind="amount"
            min={minAmount}
            hint="The ingredients listed here result in this amount of servings"
          />
          <CheckboxField<RecipeFormValues>
            name="not_check_shoppinglist"
            label="Do not check against the shopping list when adding missing items to it"
            hint='By default the amount to be added to the shopping list is "needed amount - stock amount - shopping list amount" - when this is enabled, it is only checked against the stock amount, not against what is already on the shopping list'
            numeric
          />
          <ProductPicker<RecipeFormValues>
            products={data.products}
            controller={picker}
            label="Produces product"
            required={false}
            prefillById={recipe?.product_id ?? null}
            disallowAllProductWorkflows
            hint="When a product is selected, one unit (per serving in stock quantity unit) will be added to stock on consuming this recipe"
          />
          <RichTextField<RecipeFormValues>
            name="description"
            label="Preparation"
            id="description"
          />
        </EditSection>
        {isEdit ? null : (
          <p className="text-sm text-muted-foreground">
            Save &amp; continue to add ingredients and included recipes
          </p>
        )}
        <EditFooter cancelHref="/recipes">
          <SubmitButton action="continue" id="save-recipe-button">
            Save &amp; continue
          </SubmitButton>
          <SubmitButton action="return" variant="secondary">
            Save &amp; return to recipes
          </SubmitButton>
        </EditFooter>
      </GrocyForm>

      {recipe ? (
        <>
          <RecipeSubTables data={data} recipe={recipe} onBeforeChange={saveBeforeChange} />
          <RecipePicture
            currentFileName={recipe.picture_file_name}
            value={picture}
            onChange={setPicture}
          />
        </>
      ) : null}
    </EditPage>
  );
}
