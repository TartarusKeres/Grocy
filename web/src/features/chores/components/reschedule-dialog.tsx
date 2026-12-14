"use client";
// Owner WP: P5-16
/**
 * Legacy `#reschedule-chore-modal` of the chores overview: Next estimated tracking (date or
 * date-time, by the chore's "Track date only") and Assigned to. OK saves `rescheduled_date` and
 * `rescheduled_next_execution_assigned_to_user_id` (`PUT objects/chores/{id}`), Reset clears both;
 * both then recalculate the next assignment and reload.
 */
import { useState } from "react";
import { z } from "zod";

import { DateField } from "@/components/grocy/date-picker";
import { GrocyForm, SubmitButton, showGenericError, useGrocyForm } from "@/components/grocy/form";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";
import { UserPicker } from "@/components/grocy/pickers";
import { Button } from "@/components/ui/button";

import { calculateNextAssignments, saveChore } from "../api";
import type { ChoresOverviewRow, UserOption } from "../types";

interface Values {
  reschedule_time: string;
  user_id: number | null;
}

const schema = z.object({
  reschedule_time: z.string(),
  user_id: z.number().nullable(),
}) as unknown as z.ZodType<Values, Values>;

export interface RescheduleDialogProps {
  readonly row: ChoresOverviewRow;
  readonly users: readonly UserOption[];
  /** The browser's local time, `YYYY-MM-DD HH:mm:ss`. */
  readonly now: string;
  /** `true` after a save or reset, `false` when cancelled. */
  readonly onClose: (saved: boolean) => void;
}

export function RescheduleDialog({ row, users, now, onClose }: RescheduleDialogProps) {
  const prefill = row.rescheduled_date ?? row.next_estimated_execution_time ?? now;
  const format = row.track_date_only ? "YYYY-MM-DD" : "YYYY-MM-DD HH:mm:ss";
  const form = useGrocyForm<Values>({
    schema,
    defaultValues: {
      reschedule_time: row.track_date_only ? prefill.slice(0, 10) : prefill,
      user_id: row.assigned_user_id,
    },
  });
  const [resetting, setResetting] = useState(false);

  const save = async (body: Record<string, unknown>) => {
    await saveChore(row.chore_id, body);
    await calculateNextAssignments(row.chore_id);
    onClose(true);
  };

  const reset = async () => {
    setResetting(true);
    try {
      await save({ rescheduled_date: null, rescheduled_next_execution_assigned_to_user_id: null });
    } catch (error) {
      showGenericError("Error while saving, probably this item already exists", error);
    } finally {
      setResetting(false);
    }
  };

  return (
    <EditPage
      mode="dialog"
      open
      onOpenChange={(open) => !open && onClose(false)}
      title="Reschedule next execution"
    >
      <p className="text-muted-foreground" data-testid="reschedule-chore-name">
        {row.chore_name}
      </p>
      <GrocyForm
        form={form}
        guardUnsavedChanges={false}
        initialFocus="reschedule_time"
        className="grid gap-4"
        data-testid="reschedule-chore-form"
        onSubmit={async (values) => {
          await save({
            rescheduled_date: values.reschedule_time,
            rescheduled_next_execution_assigned_to_user_id: values.user_id ?? "",
          });
          form.reset(values);
        }}
      >
        <EditSection>
          <DateField<Values>
            id="reschedule_time"
            name="reschedule_time"
            label="Next estimated tracking"
            format={format}
            invalidFeedback="This can only be in the future"
          />
          <UserPicker<Values> id="reschedule-user" users={users} label="Assigned to" />
        </EditSection>
        <EditFooter>
          <SubmitButton>OK</SubmitButton>
          <Button type="button" variant="outline" disabled={resetting} onClick={() => void reset()}>
            Reset
          </Button>
        </EditFooter>
      </GrocyForm>
    </EditPage>
  );
}
