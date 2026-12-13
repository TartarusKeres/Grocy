"use client";
// Owner WP: P4-11
/** Gallery entries for the shared components (P4-01 … P4-10 and the shadcn primitives in use). */
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { BarChart, DoughnutChart } from "@/components/grocy/charts";
import { DataTableGalleryExample } from "@/components/grocy/data-table";
import { DatePicker } from "@/components/grocy/date-picker";
import {
  CheckboxField,
  ColorField,
  GrocyForm,
  NumberField,
  SelectField,
  SubmitButton,
  SwitchField,
  TextField,
  TextareaField,
  showGenericError,
  useGrocyForm,
} from "@/components/grocy/form";
import { NumberInput } from "@/components/grocy/number-input";
import {
  EmptyState,
  STATUS_DOT_CLASS,
  STATUS_ROW_CLASS,
  type StatusTone,
} from "@/components/grocy/page-templates";
import { RichTextContent, RichTextEditor } from "@/components/grocy/rich-text";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { GallerySection } from "./gallery-section";

const formSchema = z.object({
  name: z.string().trim().min(1, "A name is required"),
  description: z.string(),
  amount: z.number().nullable(),
  location_id: z.number().nullable(),
  active: z.number(),
  cumulate: z.boolean(),
  color: z.string(),
});
type FormValues = z.infer<typeof formSchema>;

function FormKitExample() {
  const form = useGrocyForm<FormValues>({
    schema: formSchema,
    defaultValues: {
      name: "",
      description: "",
      amount: 1,
      location_id: null,
      active: 1,
      cumulate: false,
      color: "",
    },
  });
  return (
    <GrocyForm
      form={form}
      initialFocus="name"
      guardUnsavedChanges={false}
      className="grid max-w-[720px] gap-4"
      onSubmit={async (_values, { action }) => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        if (action === "fail") throw new Error("UNIQUE constraint failed: products.name");
        toast.success("Saved (gallery only)");
      }}
    >
      <TextField<FormValues> id="kit-name" name="name" label="Name" required />
      <TextareaField<FormValues> id="kit-description" name="description" label="Description" />
      <NumberField<FormValues>
        id="kit-amount"
        name="amount"
        label="Amount"
        kind="amount"
        unit="Pack"
        notEqual={0}
      />
      <SelectField<FormValues>
        id="kit-location_id"
        name="location_id"
        label="Default location"
        emptyOption=" "
        options={[
          { value: 1, label: "Fridge" },
          { value: 2, label: "Pantry" },
        ]}
      />
      <CheckboxField<FormValues> id="kit-active" name="active" label="Active" numeric />
      <SwitchField<FormValues> id="kit-cumulate" name="cumulate" label="Cumulate amounts" />
      <ColorField<FormValues> id="kit-color" name="color" label="Color" />
      <div className="flex flex-wrap gap-2">
        <SubmitButton>Save</SubmitButton>
        <SubmitButton action="fail" variant="outline">
          Save (simulate error)
        </SubmitButton>
      </div>
    </GrocyForm>
  );
}

function NumberAndDateExample() {
  const [amount, setAmount] = useState<number | null>(2.5);
  const [price, setPrice] = useState<number | null>(3.99);
  const [date, setDate] = useState("2026-12-24");
  const [dateTime, setDateTime] = useState("");
  return (
    <div className="grid max-w-[720px] gap-4 sm:grid-cols-2">
      <div className="grid gap-1.5">
        <Label htmlFor="gallery-number-amount">NumberInput (amount)</Label>
        <NumberInput
          id="gallery-number-amount"
          kind="amount"
          unit="kg"
          value={amount}
          onChange={setAmount}
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="gallery-number-price">NumberInput (price)</Label>
        <NumberInput id="gallery-number-price" kind="price" value={price} onChange={setPrice} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="gallery-date">DatePicker (date, shorthands like +1m)</Label>
        <DatePicker id="gallery-date" value={date} onChange={setDate} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="gallery-datetime">DatePicker (date and time)</Label>
        <DatePicker
          id="gallery-datetime"
          format="YYYY-MM-DD HH:mm:ss"
          value={dateTime}
          onChange={setDateTime}
        />
      </div>
    </div>
  );
}

function RichTextExample() {
  const [html, setHtml] = useState(
    "<p>Mix <strong>flour</strong>, eggs and milk.</p><ul><li>Rest 10 minutes</li></ul>",
  );
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="grid gap-1.5">
        <Label htmlFor="gallery-rich-text">RichTextEditor</Label>
        <RichTextEditor id="gallery-rich-text" value={html} onChange={setHtml} minHeight={160} />
      </div>
      <div className="grid gap-1.5">
        <p className="text-sm font-medium">RichTextContent</p>
        <RichTextContent html={html} />
      </div>
    </div>
  );
}

function ChartsExample() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <BarChart
        label="Purchases per month"
        labels={["Sep", "Oct", "Nov", "Dec"]}
        series={[{ label: "Purchases", values: [12, 19, 7, 15] }]}
        height={240}
      />
      <DoughnutChart
        label="Spendings by product group"
        slices={[
          { label: "Dairy", value: 32.5 },
          { label: "Bakery", value: 12 },
          { label: "Staples", value: 21.3 },
        ]}
        center={{ value: "65.80", caption: "Total" }}
        height={240}
      />
    </div>
  );
}

const TONES: { tone: StatusTone; label: string }[] = [
  { tone: "destructive", label: "Overdue / expired / error" },
  { tone: "warning", label: "Due soon" },
  { tone: "info", label: "Below min. stock amount / info" },
  { tone: "success", label: "OK / done" },
  { tone: "muted", label: "Disabled / undone" },
];

function FeedbackExample() {
  const confirm = useConfirm();
  const [answer, setAnswer] = useState<string | null>(null);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <Button>Primary (default)</Button>
        <Button variant="outline">Secondary (outline)</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">Destructive</Button>
        <Button variant="link">Link</Button>
        <Badge>Badge</Badge>
        <Badge variant="outline">due soon</Badge>
      </div>
      <ul className="grid gap-1 text-sm" aria-label="Status tones">
        {TONES.map(({ tone, label }) => (
          <li
            key={tone}
            className={cn("flex items-center gap-2 rounded-md px-3 py-2", STATUS_ROW_CLASS[tone])}
          >
            <span
              aria-hidden="true"
              className={cn("size-2.5 rounded-full", STATUS_DOT_CLASS[tone])}
            />
            <code className="text-xs">{tone}</code> {label}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => toast.success("Booking successfully undone")}>
          Success toast
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            showGenericError(
              "Error while saving, probably this item already exists",
              new Error("UNIQUE constraint failed"),
            )
          }
        >
          Error toast
        </Button>
        <Button
          variant="outline"
          onClick={async () => {
            const ok = await confirm({
              title: 'Are you sure you want to delete product "Milk"?',
              destructive: true,
            });
            setAnswer(ok ? "Yes" : "No");
          }}
        >
          Confirm dialog
        </Button>
        {answer ? <span className="text-sm text-muted-foreground">Answer: {answer}</span> : null}
      </div>
      <div className="grid gap-2" aria-label="Loading skeleton">
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-8 w-2/3" />
      </div>
      <EmptyState
        title="No data available"
        description="EmptyState with an optional call to action"
      />
    </div>
  );
}

export function ComponentExamples() {
  return (
    <div className="grid gap-10">
      <GallerySection
        id="data-table"
        title="DataTable"
        description="P4-01: search, sorting, grouping, table options, row actions, 2 000-row virtualization."
      >
        <DataTableGalleryExample />
      </GallerySection>
      <GallerySection
        id="form-kit"
        title="Form kit"
        description="P4-02: GrocyForm and fields; the second button simulates a failing save."
      >
        <FormKitExample />
      </GallerySection>
      <GallerySection
        id="date-picker"
        title="NumberInput and DatePicker"
        description="P4-02 / P4-03."
      >
        <NumberAndDateExample />
      </GallerySection>
      <GallerySection
        id="rich-text"
        title="Rich text"
        description="Editor and sanitised rendering."
      >
        <RichTextExample />
      </GallerySection>
      <GallerySection id="charts" title="Charts">
        <ChartsExample />
      </GallerySection>
      <GallerySection
        id="feedback"
        title="Buttons, status and feedback"
        description="Button variants, status tones, toasts, confirm service, skeleton, empty state."
      >
        <FeedbackExample />
      </GallerySection>
    </div>
  );
}
