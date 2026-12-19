"use client";
// Owner WP: P5-16
// Legacy: views/choreform.blade.php, public/viewjs/choreform.js
/**
 * Create / edit a chore: name, active, description, the period type with its inputs (day of month,
 * weekdays, interval) and explanation, start date (locked once tracked), assignment type and the
 * assigned users, track date only, due date rollover and product consumption. Saving posts or puts
 * `objects/chores`, recalculates the next assignment and returns to `/chores`. Edit mode shows the
 * chore's Grocycode.
 */
import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";
import { useController } from "react-hook-form";
import { z } from "zod";

import { basePath } from "@/client/api";
import {
  CheckboxField,
  GrocyForm,
  NumberField,
  SelectField,
  SubmitButton,
  TextField,
  TextareaField,
  isChecked,
  useGrocyForm,
} from "@/components/grocy/form";
import { DateField } from "@/components/grocy/date-picker";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";
import { ProductPicker } from "@/components/grocy/product-picker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { formatDateTime } from "@/lib/format/date";

import { calculateNextAssignments, saveChore } from "../api";
import {
  ASSIGNMENT_TYPES,
  PERIOD_TYPES,
  WEEKDAYS,
  assignmentInfo,
  assignmentTypeLabel,
  normalisePeriod,
  periodInputs,
  periodTypeLabel,
  scheduleInfo,
  weekdaysOf,
} from "../logic";
import type { ChoreFormData, UserOption } from "../types";

interface Values {
  name: string;
  active: number;
  description: string;
  period_type: string;
  period_days: number | null;
  period_interval: number | null;
  weekdays: string[];
  start_date: string;
  assignment_type: string;
  assignees: number[];
  track_date_only: number;
  rollover: number;
  consume_product_on_execution: number;
  product_id: number | null;
  product_amount: number | null;
}

const ASSIGNEES_REQUIRED = "This assignment type requires that at least one is assigned";

function schemaFor(assignments: boolean) {
  return z
    .object({
      name: z.string().trim().min(1, "A name is required"),
      active: z.number(),
      description: z.string(),
      period_type: z.string().min(1, "A period type is required"),
      period_days: z.number().nullable(),
      period_interval: z.number().nullable(),
      weekdays: z.array(z.string()),
      start_date: z.string(),
      assignment_type: z.string(),
      assignees: z.array(z.number()),
      track_date_only: z.number(),
      rollover: z.number(),
      consume_product_on_execution: z.number(),
      product_id: z.number().nullable(),
      product_amount: z.number().nullable(),
    })
    .superRefine((values, issues) => {
      if (
        assignments &&
        values.assignment_type !== "no-assignment" &&
        values.assignees.length === 0
      ) {
        issues.addIssue({ code: "custom", path: ["assignees"], message: ASSIGNEES_REQUIRED });
      }
    }) as unknown as z.ZodType<Values, Values>;
}

/** The weekday checkboxes of weekly chores (stored comma-separated in `period_config`). */
function WeekdaysField() {
  const { field } = useController<Values, "weekdays">({ name: "weekdays" });
  const toggle = (day: string, on: boolean) =>
    field.onChange(on ? [...field.value, day] : field.value.filter((d) => d !== day));
  return (
    <fieldset className="grid gap-2">
      <legend className="sr-only">Weekdays</legend>
      {WEEKDAYS.map((day) => (
        <div key={day.value} className="flex items-center gap-2">
          <Checkbox
            id={day.value}
            checked={field.value.includes(day.value)}
            onCheckedChange={(checked) => toggle(day.value, checked === true)}
          />
          <Label htmlFor={day.value}>{day.label}</Label>
        </div>
      ))}
    </fieldset>
  );
}

/** Legacy "Assign to" multi-select (`assignment_config`), as a checkbox list. */
function AssigneesField({
  users,
  disabled,
}: {
  readonly users: readonly UserOption[];
  readonly disabled: boolean;
}) {
  const { field, fieldState } = useController<Values, "assignees">({ name: "assignees" });
  const error = fieldState.error?.message;
  const toggle = (id: number, on: boolean) =>
    field.onChange(on ? [...field.value, id] : field.value.filter((u) => u !== id));
  return (
    <fieldset
      className="grid gap-2"
      disabled={disabled}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? "assignment_config-error" : undefined}
    >
      <legend className="mb-1 text-sm font-medium">Assign to</legend>
      {users.map((user) => (
        <div key={user.id} className="flex items-center gap-2">
          <Checkbox
            id={`assignment_config-${user.id}`}
            disabled={disabled}
            checked={field.value.includes(user.id)}
            onCheckedChange={(checked) => toggle(user.id, checked === true)}
          />
          <Label htmlFor={`assignment_config-${user.id}`}>{user.display_name}</Label>
        </div>
      ))}
      {error ? (
        <p id="assignment_config-error" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

function Info({ id, children }: { readonly id: string; readonly children: string }) {
  return children ? (
    <p id={id} className="text-sm text-info" aria-live="polite">
      {children}
    </p>
  ) : null;
}

function defaults(data: ChoreFormData): Values {
  const c = data.chore;
  return {
    name: c?.name ?? "",
    active: c ? c.active : 1,
    description: c?.description ?? "",
    period_type: c?.period_type ?? PERIOD_TYPES[0],
    period_days: c ? c.period_days : 0,
    period_interval: c ? c.period_interval : 1,
    weekdays: weekdaysOf(c?.period_config),
    // Create mode starts at now in the browser's time zone (set after hydration).
    start_date: c?.start_date ?? "",
    assignment_type: c?.assignment_type ?? ASSIGNMENT_TYPES[0],
    assignees: (c?.assignment_config ?? "")
      .split(",")
      .map((s) => Number(s))
      .filter((n) => data.users.some((u) => u.id === n)),
    track_date_only: c?.track_date_only ?? 0,
    rollover: c?.rollover ?? 0,
    consume_product_on_execution: c?.consume_product_on_execution ?? 0,
    product_id: c?.product_id ?? null,
    product_amount: c?.product_amount ?? null,
  };
}

export function ChoreForm({ data }: { readonly data: ChoreFormData }) {
  const router = useRouter();
  const chore = data.chore;
  const schema = useMemo(() => schemaFor(data.assignments), [data.assignments]);
  const form = useGrocyForm<Values>({ schema, defaultValues: defaults(data) });
  const { watch, setValue, getValues } = form;

  useEffect(() => {
    if (getValues("start_date") === "") {
      setValue("start_date", formatDateTime(new Date()), { shouldDirty: false });
    }
  }, [getValues, setValue]);

  const periodType = watch("period_type");
  const interval = watch("period_interval");
  const assignmentType = watch("assignment_type");
  const consume = isChecked(watch("consume_product_on_execution"));
  const productId = watch("product_id");
  const inputs = periodInputs(periodType);
  const unit = data.products.find((p) => p.id === productId)?.qu_stock_name;
  const products = useMemo(
    () => data.products.map((p) => ({ id: p.id, name: p.name, barcodes: p.barcodes ?? undefined })),
    [data.products],
  );

  return (
    <EditPage title={chore ? "Edit chore" : "Create chore"} back={{ fallbackHref: "/chores" }}>
      <GrocyForm
        form={form}
        initialFocus="name"
        className="grid gap-4"
        data-testid="chore-form"
        onSubmit={async (values) => {
          const period = normalisePeriod(values);
          const body: Record<string, unknown> = {
            name: values.name,
            active: values.active,
            description: values.description,
            period_type: values.period_type,
            period_days: period.period_days,
            period_config: period.period_config,
            period_interval: period.period_interval,
            start_date: values.start_date,
            assignment_type: data.assignments ? values.assignment_type : "no-assignment",
            assignment_config:
              data.assignments && values.assignment_type !== "no-assignment"
                ? values.assignees.join(",")
                : "",
            track_date_only: values.track_date_only,
            rollover: values.rollover,
          };
          if (data.stock) {
            body.consume_product_on_execution = values.consume_product_on_execution;
            // Legacy: the disabled product inputs are not posted.
            if (isChecked(values.consume_product_on_execution)) {
              body.product_id = values.product_id ?? "";
              body.product_amount = values.product_amount ?? "";
            }
          }
          const id = await saveChore(chore?.id ?? null, body);
          await calculateNextAssignments(id);
          form.reset(values);
          router.push("/chores");
        }}
      >
        <EditSection>
          <TextField<Values> name="name" label="Name" required />
          <CheckboxField<Values> name="active" label="Active" numeric />
          <TextareaField<Values> name="description" label="Description" />
        </EditSection>
        <EditSection title="Schedule">
          <SelectField<Values>
            name="period_type"
            label="Period type"
            required
            options={PERIOD_TYPES.map((t) => ({ value: t, label: periodTypeLabel(t) }))}
          />
          {inputs.days ? (
            <NumberField<Values>
              name="period_days"
              label="Day of month"
              min={1}
              max={31}
              decimals={0}
            />
          ) : null}
          {inputs.weekdays ? <WeekdaysField /> : null}
          {inputs.interval ? (
            <NumberField<Values>
              name="period_interval"
              label="Period interval"
              min={1}
              decimals={0}
            />
          ) : null}
          <Info id="chore-schedule-info">{scheduleInfo(periodType, interval)}</Info>
          <DateField<Values>
            name="start_date"
            label="Start date"
            format="YYYY-MM-DD HH:mm:ss"
            invalidFeedback="A start date is required"
            hint="The start date cannot be changed when the chore was once tracked"
            disabled={data.tracked}
          />
        </EditSection>
        {data.assignments ? (
          <EditSection title="Assignment">
            <SelectField<Values>
              name="assignment_type"
              label="Assignment type"
              required
              options={ASSIGNMENT_TYPES.map((t) => ({ value: t, label: assignmentTypeLabel(t) }))}
            />
            <AssigneesField users={data.users} disabled={assignmentType === "no-assignment"} />
            <Info id="chore-assignment-type-info">{assignmentInfo(assignmentType)}</Info>
          </EditSection>
        ) : null}
        <EditSection>
          <CheckboxField<Values>
            name="track_date_only"
            label="Track date only"
            numeric
            hint="When enabled only the day of an execution is tracked, not the time"
          />
          <CheckboxField<Values>
            name="rollover"
            label="Due date rollover"
            numeric
            hint="When enabled the chore can never be overdue, the due date will shift forward each day when due"
          />
          {data.stock ? (
            <>
              <CheckboxField<Values>
                name="consume_product_on_execution"
                label="Consume product on chore execution"
                numeric
              />
              <ProductPicker<Values>
                products={products}
                required={false}
                disallowAllProductWorkflows
                prefillById={chore?.product_id ?? null}
                nextInputSelector="#product_amount"
                disabled={!consume}
              />
              <NumberField<Values>
                name="product_amount"
                label="Amount"
                kind="amount"
                required={false}
                unit={unit}
                disabled={!consume}
              />
            </>
          ) : null}
        </EditSection>
        <EditFooter cancelHref="/chores">
          <SubmitButton>Save</SubmitButton>
        </EditFooter>
      </GrocyForm>
      {chore ? <GrocycodePanel choreId={chore.id} /> : null}
    </EditPage>
  );
}

function GrocycodePanel({ choreId }: { readonly choreId: number }) {
  return (
    <EditSection title="Grocycode">
      <p className="text-sm text-muted-foreground">
        Grocycode is a unique referer to this Chore in your Grocy instance - print it onto a label
        and scan it like any other barcode
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element -- server-rendered barcode image */}
      <img
        src={`${basePath}/chore/${choreId}/grocycode?size=60`}
        alt={`Grocycode of chore ${choreId}`}
        loading="lazy"
        className="max-w-full"
      />
      <div>
        <Button asChild variant="outline" size="sm">
          <a href={`${basePath}/chore/${choreId}/grocycode?download=true`}>Download</a>
        </Button>
      </div>
    </EditSection>
  );
}
