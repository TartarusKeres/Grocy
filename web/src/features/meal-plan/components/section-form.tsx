"use client";
// Owner WP: P5-15
/**
 * Form of a meal plan section (legacy `mealplansectionform`): Name (required), Sort number
 * (optional, min 0, with the legacy hint), Time (`time_info`). Used as the page
 * `/mealplansection/<id|new>` and, from the list, as a dialog.
 */
import { useRouter } from "next/navigation";
import { z } from "zod";

import {
  GrocyForm,
  NumberField,
  SubmitButton,
  TextField,
  useGrocyForm,
} from "@/components/grocy/form";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";

import { saveObject } from "../api";
import type { MealPlanSectionRow } from "../types";

export const SECTIONS_PATH = "/mealplansections";
export const SORT_NUMBER_HINT = "Sections will be ordered by that number on the meal plan";

const schema = z.object({
  name: z.string().trim().min(1, "A name is required"),
  sort_number: z.number().nullable(),
  time_info: z.string(),
});
type Values = z.infer<typeof schema>;

interface FormBodyProps {
  readonly row: MealPlanSectionRow | null;
  readonly idPrefix?: string;
  readonly onSaved: (id: number) => void;
  readonly cancelHref?: string;
}

function SectionFormBody({ row, idPrefix, onSaved, cancelHref }: FormBodyProps) {
  const id = (name: string) => (idPrefix ? `${idPrefix}-${name}` : name);
  const form = useGrocyForm<Values>({
    schema,
    defaultValues: {
      name: row?.name ?? "",
      // Legacy prefills only a non-empty sort number (`!empty()`: 0 shows as empty).
      sort_number: row?.sort_number ? row.sort_number : null,
      time_info: row?.time_info ?? "",
    },
  });
  return (
    <GrocyForm
      form={form}
      initialFocus="name"
      className="grid gap-4"
      data-testid="mealplansection-form"
      onSubmit={async (values) => {
        const savedId = await saveObject("meal_plan_sections", row?.id ?? null, {
          name: values.name,
          sort_number: values.sort_number,
          time_info: values.time_info,
        });
        form.reset(values);
        onSaved(savedId);
      }}
    >
      <EditSection>
        <TextField<Values> id={id("name")} name="name" label="Name" required />
        <NumberField<Values>
          id={id("sort_number")}
          name="sort_number"
          label="Sort number"
          min={0}
          decimals={0}
          required={false}
          hint={SORT_NUMBER_HINT}
        />
        <TextField<Values> id={id("time_info")} name="time_info" label="Time" type="time" />
      </EditSection>
      <EditFooter cancelHref={cancelHref}>
        <SubmitButton>Save</SubmitButton>
      </EditFooter>
    </GrocyForm>
  );
}

function title(row: MealPlanSectionRow | null): string {
  return row ? "Edit meal plan section" : "Create meal plan section";
}

/** The edit page: after saving it returns to the list (legacy non-embedded behaviour). */
export function MealPlanSectionEditPage({ row }: { readonly row: MealPlanSectionRow | null }) {
  const router = useRouter();
  return (
    <EditPage title={title(row)} back={{ fallbackHref: SECTIONS_PATH }}>
      <SectionFormBody
        row={row}
        cancelHref={SECTIONS_PATH}
        onSaved={() => router.push(SECTIONS_PATH)}
      />
    </EditPage>
  );
}

/** The same form in a dialog (legacy `?embedded` dialog opened from the list). */
export function MealPlanSectionEditDialog({
  row,
  onClose,
}: {
  readonly row: MealPlanSectionRow | null;
  readonly onClose: (saved: boolean) => void;
}) {
  return (
    <EditPage
      mode="dialog"
      open
      onOpenChange={(open) => !open && onClose(false)}
      title={title(row)}
    >
      <SectionFormBody row={row} idPrefix="section-dialog" onSaved={() => onClose(true)} />
    </EditPage>
  );
}
