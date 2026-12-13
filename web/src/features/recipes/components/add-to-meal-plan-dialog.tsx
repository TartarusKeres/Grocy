"use client";
// Owner WP: P5-13
/**
 * "Add meal plan entry" dialog of the recipes overview (legacy `#add-to-mealplan-modal`): Day
 * (required, today by default), Recipe, Servings (1) and Section. Saves `POST objects/meal_plan`
 * with `type = recipe` and shows "Successfully added the recipe to the meal plan".
 */
import { toast } from "sonner";
import { z } from "zod";

import { DateField } from "@/components/grocy/date-picker";
import {
  GrocyForm,
  NumberField,
  SelectField,
  SubmitButton,
  useGrocyForm,
} from "@/components/grocy/form";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";
import { RecipePicker } from "@/components/grocy/pickers";
import { formatDate } from "@/lib/format";

import { addMealPlanEntry } from "../api";
import type { MealPlanSection, RecipeListRow } from "../types";

const schema = z.object({
  day: z.string().min(1, "A date is required"),
  recipe_id: z
    .number({ error: "You have to select a recipe" })
    .nullable()
    .refine((v): boolean => v !== null, "You have to select a recipe"),
  recipe_servings: z.number().nullable(),
  section_id: z.union([z.number(), z.string()]).nullable(),
});
type Values = z.infer<typeof schema>;

export interface AddToMealPlanDialogProps {
  readonly recipeId: number;
  readonly recipes: readonly RecipeListRow[];
  readonly sections: readonly MealPlanSection[];
  readonly onClose: () => void;
}

export function AddToMealPlanDialog({
  recipeId,
  recipes,
  sections,
  onClose,
}: AddToMealPlanDialogProps) {
  const form = useGrocyForm<Values>({
    schema,
    defaultValues: {
      day: formatDate(new Date()),
      recipe_id: recipeId,
      recipe_servings: 1,
      section_id: sections[0]?.id ?? null,
    },
  });
  return (
    <EditPage
      mode="dialog"
      open
      onOpenChange={(open) => !open && onClose()}
      title="Add meal plan entry"
      description="Recipe"
    >
      <GrocyForm
        form={form}
        initialFocus="recipe_servings"
        className="grid gap-4"
        data-testid="add-to-mealplan-form"
        errorMessage="Error while saving, probably this item already exists"
        onSubmit={async (values) => {
          await addMealPlanEntry({
            day: values.day,
            recipe_id: Number(values.recipe_id),
            recipe_servings: Number(values.recipe_servings ?? 1),
            section_id: Number(values.section_id),
          });
          toast.success("Successfully added the recipe to the meal plan");
          form.reset(values);
          onClose();
        }}
      >
        <EditSection>
          <DateField<Values>
            id="mealplan-day"
            name="day"
            label="Day"
            format="YYYY-MM-DD"
            invalidFeedback="A date is required"
          />
          <RecipePicker<Values> id="mealplan-recipe_id" recipes={recipes} />
          <NumberField<Values>
            id="recipe_servings"
            name="recipe_servings"
            label="Servings"
            kind="amount"
            min={0}
            notEqual={0}
          />
          <SelectField<Values>
            id="section_id"
            name="section_id"
            label="Section"
            required
            options={sections.map((s) => ({ value: s.id, label: s.name }))}
          />
        </EditSection>
        <EditFooter>
          <SubmitButton>Save</SubmitButton>
        </EditFooter>
      </GrocyForm>
    </EditPage>
  );
}
