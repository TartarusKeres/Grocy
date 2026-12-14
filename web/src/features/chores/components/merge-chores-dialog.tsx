"use client";
// Owner WP: P5-16
/**
 * Legacy `#merge-chores-modal`: "Chore to keep" (preselected to the row's chore) and "Chore to
 * remove", both required; OK posts `chores/{keep}/merge/{remove}`.
 */
import { useMemo } from "react";
import { z } from "zod";

import { GrocyForm, SelectField, SubmitButton, useGrocyForm } from "@/components/grocy/form";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";

import { mergeChores } from "../api";
import type { NamedOption } from "../types";

interface Values {
  keep: number | null;
  remove: number | null;
}

const schema = z
  .object({ keep: z.number().nullable(), remove: z.number().nullable() })
  .superRefine((values, issues) => {
    if (values.keep === null) {
      issues.addIssue({ code: "custom", path: ["keep"], message: "A chore is required" });
    }
    if (values.remove === null) {
      issues.addIssue({ code: "custom", path: ["remove"], message: "A chore is required" });
    }
  }) as unknown as z.ZodType<Values, Values>;

export interface MergeChoresDialogProps {
  readonly chores: readonly NamedOption[];
  readonly keepId: number;
  /** `true` after a merge, `false` when cancelled. */
  readonly onClose: (merged: boolean) => void;
}

export function MergeChoresDialog({ chores, keepId, onClose }: MergeChoresDialogProps) {
  const form = useGrocyForm<Values>({ schema, defaultValues: { keep: keepId, remove: null } });
  const options = useMemo(() => chores.map((c) => ({ value: c.id, label: c.name })), [chores]);
  return (
    <EditPage
      mode="dialog"
      open
      onOpenChange={(open) => !open && onClose(false)}
      title="Merge chores"
    >
      <GrocyForm
        form={form}
        guardUnsavedChanges={false}
        initialFocus="remove"
        errorMessage="Error while merging"
        className="grid gap-4"
        data-testid="merge-chores-form"
        onSubmit={async (values) => {
          await mergeChores(values.keep!, values.remove!);
          form.reset(values);
          onClose(true);
        }}
      >
        <EditSection>
          <SelectField<Values>
            id="merge-chores-keep"
            name="keep"
            label="Chore to keep"
            hint="After merging, this chore will be kept"
            required
            emptyOption=""
            options={options}
          />
          <SelectField<Values>
            id="merge-chores-remove"
            name="remove"
            label="Chore to remove"
            hint="After merging, all occurences of this chore will be replaced by the kept chore (means this chore will not exist anymore)"
            required
            emptyOption=""
            options={options}
          />
        </EditSection>
        <EditFooter>
          <SubmitButton>OK</SubmitButton>
        </EditFooter>
      </GrocyForm>
    </EditPage>
  );
}
