"use client";
// Owner WP: P5-15
/**
 * The meal plan entry dialogs (legacy `#add-recipe-modal`, `#add-note-modal`, `#add-product-modal`
 * and `#copy-day-modal`). Titles "Add meal plan entry" / "Edit meal plan entry" with the entry type
 * beside them. Enter in an input saves (GrocyForm submit). Every save reloads the plan.
 */
import { useEffect, useMemo, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { z } from "zod";

import { DateField } from "@/components/grocy/date-picker";
import {
  GrocyForm,
  NumberField,
  SelectField,
  SubmitButton,
  TextareaField,
  useGrocyForm,
} from "@/components/grocy/form";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";
import { RecipePicker } from "@/components/grocy/pickers";
import {
  ProductAmountPicker,
  useProductConversions,
  useQuantityUnits,
} from "@/components/grocy/product-amount-picker";
import { ProductPicker } from "@/components/grocy/product-picker";
import { sprintf } from "@/i18n";

import { copyDay, saveObject } from "../api";
import { DEFAULT_SECTION_ID } from "../sections";
import type {
  MealPlanEntryRow,
  MealPlanProductOption,
  MealPlanRecipeOption,
  MealPlanSectionRow,
} from "../types";

export const ADD_ENTRY_TITLE = "Add meal plan entry";
export const EDIT_ENTRY_TITLE = "Edit meal plan entry";
const SAVE_ERROR = "Error while saving, probably this item already exists";

/** What a dialog edits: a new entry on `day`, or an existing entry. */
export type EntryTarget =
  | { readonly mode: "add"; readonly day: string }
  | { readonly mode: "edit"; readonly entry: MealPlanEntryRow };

function DialogTitleText({ target, kind }: { target: EntryTarget; kind: string }) {
  return (
    <span className="flex w-full items-baseline justify-between gap-4 pr-8">
      <span>{target.mode === "add" ? ADD_ENTRY_TITLE : EDIT_ENTRY_TITLE}</span>
      <span className="text-sm font-normal text-muted-foreground">{kind}</span>
    </span>
  );
}

function sectionOptions(sections: readonly MealPlanSectionRow[]) {
  return sections.map((s) => ({ value: s.id, label: s.name || " " }));
}

function initial(target: EntryTarget) {
  return target.mode === "add"
    ? { day: target.day, section_id: DEFAULT_SECTION_ID, entry: null }
    : { day: target.entry.day, section_id: target.entry.section_id, entry: target.entry };
}

interface DialogProps {
  readonly target: EntryTarget;
  readonly sections: readonly MealPlanSectionRow[];
  /** `true` after a save. */
  readonly onClose: (saved: boolean) => void;
}

// --- recipe -------------------------------------------------------------------------------

const recipeSchema = z.object({
  day: z.string(),
  recipe_id: z.number().nullable(),
  recipe_servings: z.number().nullable(),
  section_id: z.number(),
});
type RecipeValues = z.infer<typeof recipeSchema>;

/** Choosing a recipe sets Servings to its base servings (legacy RecipePicker change handler). */
function ServingsFromRecipe({ recipes }: { recipes: readonly MealPlanRecipeOption[] }) {
  const { setValue, getFieldState } = useFormContext<RecipeValues>();
  const recipeId = useWatch<RecipeValues, "recipe_id">({ name: "recipe_id" });
  useEffect(() => {
    if (recipeId === null || !getFieldState("recipe_id").isDirty) return;
    const recipe = recipes.find((r) => r.id === recipeId);
    if (recipe) setValue("recipe_servings", recipe.base_servings, { shouldDirty: true });
  }, [recipeId, recipes, setValue, getFieldState]);
  return null;
}

export function RecipeEntryDialog({
  target,
  sections,
  recipes,
  onClose,
}: DialogProps & { readonly recipes: readonly MealPlanRecipeOption[] }) {
  const init = initial(target);
  const form = useGrocyForm<RecipeValues>({
    schema: recipeSchema,
    defaultValues: {
      day: init.day,
      recipe_id: init.entry?.recipe_id ?? null,
      recipe_servings: init.entry?.recipe_servings ?? 1,
      section_id: init.section_id,
    },
  });
  return (
    <EditPage
      mode="dialog"
      open
      onOpenChange={(open) => !open && onClose(false)}
      title={<DialogTitleText target={target} kind="Recipe" />}
    >
      <GrocyForm
        form={form}
        initialFocus="recipe_id"
        className="grid gap-4"
        aria-label="Recipe entry"
        errorMessage={SAVE_ERROR}
        onSubmit={async (values) => {
          await saveObject("meal_plan", init.entry?.id ?? null, {
            type: "recipe",
            day: values.day,
            recipe_id: values.recipe_id,
            recipe_servings: values.recipe_servings,
            section_id: values.section_id,
          });
          onClose(true);
        }}
      >
        <EditSection>
          <DateField<RecipeValues>
            id="day"
            name="day"
            label="Day"
            invalidFeedback="A date is required"
          />
          <RecipePicker<RecipeValues> recipes={recipes} id="recipe_id" />
          <ServingsFromRecipe recipes={recipes} />
          <NumberField<RecipeValues>
            id="recipe_servings"
            name="recipe_servings"
            label="Servings"
            kind="amount"
            min={0.0001}
          />
          <SelectField<RecipeValues>
            id="section_id_recipe"
            name="section_id"
            label="Section"
            options={sectionOptions(sections)}
          />
        </EditSection>
        <EditFooter>
          <SubmitButton>Save</SubmitButton>
        </EditFooter>
      </GrocyForm>
    </EditPage>
  );
}

// --- note ---------------------------------------------------------------------------------

const noteSchema = z.object({ day: z.string(), note: z.string(), section_id: z.number() });
type NoteValues = z.infer<typeof noteSchema>;

export function NoteEntryDialog({ target, sections, onClose }: DialogProps) {
  const init = initial(target);
  const form = useGrocyForm<NoteValues>({
    schema: noteSchema,
    defaultValues: { day: init.day, note: init.entry?.note ?? "", section_id: init.section_id },
  });
  return (
    <EditPage
      mode="dialog"
      open
      onOpenChange={(open) => !open && onClose(false)}
      title={<DialogTitleText target={target} kind="Note" />}
    >
      <GrocyForm
        form={form}
        initialFocus="note"
        className="grid gap-4"
        aria-label="Note entry"
        errorMessage={SAVE_ERROR}
        onSubmit={async (values) => {
          await saveObject("meal_plan", init.entry?.id ?? null, {
            type: "note",
            day: values.day,
            note: values.note,
            section_id: values.section_id,
          });
          onClose(true);
        }}
      >
        <EditSection>
          <DateField<NoteValues>
            id="day"
            name="day"
            label="Day"
            invalidFeedback="A date is required"
          />
          <TextareaField<NoteValues> id="note" name="note" label="Note" />
          <SelectField<NoteValues>
            id="section_id_note"
            name="section_id"
            label="Section"
            options={sectionOptions(sections)}
          />
        </EditSection>
        <EditFooter>
          <SubmitButton>Save</SubmitButton>
        </EditFooter>
      </GrocyForm>
    </EditPage>
  );
}

// --- product ------------------------------------------------------------------------------

const productSchema = z.object({
  day: z.string(),
  product_id: z.number().nullable(),
  display_amount: z.number().nullable(),
  qu_id: z.number().nullable(),
  amount: z.number().nullable(),
  section_id: z.number(),
});
type ProductValues = z.infer<typeof productSchema>;

function ProductAmount({ products }: { products: readonly MealPlanProductOption[] }) {
  const productId = useWatch<ProductValues, "product_id">({ name: "product_id" });
  const product = useMemo(
    () => (productId === null ? null : (products.find((p) => p.id === productId) ?? null)),
    [productId, products],
  );
  const conversions = useProductConversions(product?.id ?? null);
  const units = useQuantityUnits();
  return (
    <ProductAmountPicker<ProductValues>
      productId={product?.id ?? null}
      destinationQuId={product?.qu_id_stock ?? null}
      defaultQuId={product?.qu_id_stock ?? null}
      conversions={conversions.data ?? []}
      quantityUnits={units.data ?? []}
    />
  );
}

export function ProductEntryDialog({
  target,
  sections,
  products,
  onClose,
}: DialogProps & { readonly products: readonly MealPlanProductOption[] }) {
  const init = initial(target);
  const entry = init.entry;
  const form = useGrocyForm<ProductValues>({
    schema: productSchema,
    defaultValues: {
      day: init.day,
      product_id: entry?.product_id ?? null,
      // Legacy edit: the stored amount in the product's stock unit.
      display_amount: entry ? entry.product_amount : 1,
      qu_id: null,
      amount: entry ? entry.product_amount : 1,
      section_id: init.section_id,
    },
  });
  return (
    <EditPage
      mode="dialog"
      open
      onOpenChange={(open) => !open && onClose(false)}
      title={<DialogTitleText target={target} kind="Product" />}
    >
      <GrocyForm
        form={form}
        initialFocus="product_id"
        className="grid gap-4"
        aria-label="Product entry"
        errorMessage={SAVE_ERROR}
        onSubmit={async (values) => {
          await saveObject("meal_plan", entry?.id ?? null, {
            type: "product",
            day: values.day,
            product_id: values.product_id,
            // Legacy stores the amount converted to the stock unit, with the chosen unit's id.
            product_amount: values.amount,
            product_qu_id: values.qu_id,
            section_id: values.section_id,
          });
          onClose(true);
        }}
      >
        <EditSection>
          <DateField<ProductValues>
            id="day"
            name="day"
            label="Day"
            invalidFeedback="A date is required"
          />
          <ProductPicker<ProductValues>
            products={products}
            id="product_id"
            disallowAddProductWorkflows
            nextInputSelector="#display_amount"
          />
          <ProductAmount products={products} />
          <SelectField<ProductValues>
            id="section_id_product"
            name="section_id"
            label="Section"
            options={sectionOptions(sections)}
          />
        </EditSection>
        <EditFooter>
          <SubmitButton>Save</SubmitButton>
        </EditFooter>
      </GrocyForm>
    </EditPage>
  );
}

// --- copy day -----------------------------------------------------------------------------

const copySchema = z.object({ day_to: z.string() });
type CopyValues = z.infer<typeof copySchema>;

export const COPY_DAY_TITLE = "Copy all meal plan entries of %s";

export function CopyDayDialog({
  day,
  onClose,
}: {
  readonly day: string;
  readonly onClose: (saved: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  const form = useGrocyForm<CopyValues>({ schema: copySchema, defaultValues: { day_to: "" } });
  return (
    <EditPage
      mode="dialog"
      open
      onOpenChange={(open) => !open && !busy && onClose(false)}
      title={sprintf(COPY_DAY_TITLE, day)}
    >
      <GrocyForm
        form={form}
        initialFocus="day_to"
        className="grid gap-4"
        aria-label="Copy day"
        errorMessage={SAVE_ERROR}
        onSubmit={async (values) => {
          setBusy(true);
          try {
            await copyDay(day, values.day_to);
          } finally {
            setBusy(false);
          }
          onClose(true);
        }}
      >
        <EditSection>
          <DateField<CopyValues>
            id="day_to"
            name="day_to"
            label="Day"
            invalidFeedback="A date is required"
          />
        </EditSection>
        <EditFooter>
          <SubmitButton>Copy</SubmitButton>
        </EditFooter>
      </GrocyForm>
    </EditPage>
  );
}
