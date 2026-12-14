"use client";
// Owner WP: P5-16
// Legacy: views/choretracking.blade.php, public/viewjs/choretracking.js
/**
 * Chore tracking: Chore (combobox, grocycode, camera scan), Tracked time (date-time, date only for
 * date-only chores, starts at now), Done by (current user), OK and Skip (disabled for manually
 * scheduled chores), the chore card beside the form. After saving: toast with Undo, the card
 * refreshes and the form clears for the next chore.
 */
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";

import { CameraScanButton } from "@/components/grocy/barcode-scanner";
import { ChoreCard, choreDetailsQueryKey } from "@/components/grocy/cards/chore-card";
import { DateField } from "@/components/grocy/date-picker";
import { GrocyForm, SubmitButton, useGrocyForm } from "@/components/grocy/form";
import { BookingPage, showBookingToast } from "@/components/grocy/page-templates";
import { UserPicker } from "@/components/grocy/pickers";
import { sprintf } from "@/i18n";
import { formatDate, formatDateTime } from "@/lib/format/date";

import { trackChore, undoChoreExecution } from "../api";
import type { ChoreTrackingData } from "../types";

import { ChorePicker, choreIdForGrocycode } from "./chore-picker";

interface Values {
  chore_id: number | null;
  tracked_time: string;
  user_id: number | null;
}

const schema = z.object({
  chore_id: z.number().nullable(),
  tracked_time: z.string(),
  user_id: z.number().nullable(),
}) as unknown as z.ZodType<Values, Values>;

export function ChoreTracking({ data }: { readonly data: ChoreTrackingData }) {
  const queryClient = useQueryClient();
  const form = useGrocyForm<Values>({
    schema,
    defaultValues: { chore_id: null, tracked_time: "", user_id: data.currentUserId },
  });
  const { setValue, watch } = form;
  const choreId = watch("chore_id");
  const chore = useMemo(
    () => data.chores.find((c) => c.id === choreId) ?? null,
    [data.chores, choreId],
  );
  const dateOnly = chore?.track_date_only ?? false;
  // The card keeps showing the last tracked chore after the form clears (legacy).
  const [lastTracked, setLastTracked] = useState<number | null>(null);
  const cardChoreId = choreId ?? lastTracked;

  // Legacy: selecting a chore resets the tracked time to now (date only for date-only chores).
  useEffect(() => {
    const now = new Date();
    setValue("tracked_time", dateOnly ? formatDate(now) : formatDateTime(now), {
      shouldDirty: false,
    });
  }, [choreId, dateOnly, setValue]);

  const refreshCard = (id: number) =>
    void queryClient.invalidateQueries({ queryKey: choreDetailsQueryKey(id) });

  return (
    <BookingPage
      title="Chore tracking"
      sideCard={<ChoreCard choreId={cardChoreId} />}
      sideCardTitle="Chore overview"
    >
      <GrocyForm
        form={form}
        initialFocus="chore_id"
        guardUnsavedChanges={false}
        className="grid gap-4"
        data-testid="choretracking-form"
        onSubmit={async (values, { action }) => {
          if (values.chore_id === null) return;
          const id = values.chore_id;
          const name = data.chores.find((c) => c.id === id)?.name ?? "";
          const executionId = await trackChore(id, {
            tracked_time: values.tracked_time,
            done_by: values.user_id ?? data.currentUserId ?? undefined,
            skipped: action === "skip",
          });
          showBookingToast({
            message: sprintf("Tracked execution of chore %1$s on %2$s", name, values.tracked_time),
            onUndo: () => undoChoreExecution(executionId),
            undoneMessage: "Chore execution successfully undone",
            afterUndo: () => refreshCard(id),
          });
          refreshCard(id);
          setLastTracked(id);
          form.reset({ chore_id: null, tracked_time: "", user_id: values.user_id });
        }}
      >
        <div className="flex items-end gap-2">
          <div className="grow">
            <ChorePicker<Values> chores={data.chores} />
          </div>
          <CameraScanButton
            target="chore_id"
            disabled={false}
            onScan={(code) => {
              const id = choreIdForGrocycode(code);
              const known = data.chores.some((c) => c.id === id);
              setValue("chore_id", known ? (id as number) : null, { shouldDirty: true });
            }}
          />
        </div>
        <DateField<Values>
          name="tracked_time"
          label="Tracked time"
          format={dateOnly ? "YYYY-MM-DD" : "YYYY-MM-DD HH:mm:ss"}
          invalidFeedback="A date is required"
        />
        {data.assignments ? <UserPicker<Values> users={data.users} label="Done by" /> : null}
        <div className="flex gap-2">
          <SubmitButton action="ok">OK</SubmitButton>
          <SubmitButton
            action="skip"
            variant="secondary"
            disabled={chore?.period_type === "manually"}
          >
            Skip
          </SubmitButton>
        </div>
      </GrocyForm>
    </BookingPage>
  );
}
