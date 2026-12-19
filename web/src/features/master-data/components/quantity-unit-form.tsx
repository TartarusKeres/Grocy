"use client";
// Owner WP: P5-04
/**
 * Quantity unit form (legacy `quantityunitform`): Name in singular form (required), Name in plural
 * form, Active, Description; "Save & continue" (stays on / opens the edit page) and "Save & return
 * to quantity units". In edit mode a "Default conversions" section lists the unit's default
 * conversions (`product_id IS NULL`) with Add / Edit (dialog) and Delete.
 *
 * ADR-011 (English only): the plural forms textarea and "Test plural forms" button only existed for
 * languages with more than 2 plural forms, so they are not shown.
 */
import { PencilIcon, PlusIcon, TrashIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { z } from "zod";

import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/grocy/data-table";
import {
  CheckboxField,
  GrocyForm,
  SubmitButton,
  TextField,
  TextareaField,
  showGenericError,
  useGrocyForm,
} from "@/components/grocy/form";
import { useNumberSettings } from "@/components/grocy/number-input";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { Button } from "@/components/ui/button";
import { sprintf } from "@/i18n";
import { DEFAULT_FORMAT_OPTIONS, formatQuantityAmount } from "@/lib/format";

import { deleteObject, saveObject } from "../api";
import type { QuConversionRow, QuantityUnitRow } from "../types";

import { QuConversionEditDialog } from "./qu-conversion-form";

const schema = z.object({
  name: z.string().trim().min(1, "A name is required"),
  name_plural: z.string(),
  active: z.number(),
  description: z.string(),
});
type Values = z.infer<typeof schema>;

export interface QuantityUnitEditPageProps {
  /** `null` = create mode. */
  readonly unit: QuantityUnitRow | null;
  /** Default conversions from this unit (edit mode). */
  readonly conversions: readonly QuConversionRow[];
  /** All quantity units (names of the conversion targets). */
  readonly allUnits: readonly QuantityUnitRow[];
  /** Active quantity units (choices of the conversion form). */
  readonly activeUnits: readonly QuantityUnitRow[];
}

const CONVERSION_SORT: readonly DataTableSort[] = [];

export function QuantityUnitEditPage({
  unit,
  conversions,
  allUnits,
  activeUnits,
}: QuantityUnitEditPageProps) {
  const router = useRouter();
  const confirm = useConfirm();
  const { decimals } = useNumberSettings("amount");
  const [editing, setEditing] = useState<QuConversionRow | "new" | null>(null);
  const form = useGrocyForm<Values>({
    schema,
    defaultValues: {
      name: unit?.name ?? "",
      name_plural: unit?.name_plural ?? "",
      active: unit ? unit.active : 1,
      description: unit?.description ?? "",
    },
  });
  const name = form.watch("name");
  const nameValid = name.trim() !== "";

  const unitNames = useMemo(() => new Map(allUnits.map((u) => [u.id, u.name])), [allUnits]);
  const columns = useMemo<DataTableColumn<QuConversionRow>[]>(
    () => [
      {
        id: "factor",
        header: "Factor",
        accessor: (row) => row.factor,
        cell: (row) =>
          formatQuantityAmount(row.factor, {
            ...DEFAULT_FORMAT_OPTIONS,
            decimalPlacesAmounts: decimals,
          }),
        mobilePriority: 1,
      },
      {
        id: "unit",
        header: "Unit",
        accessor: (row) => unitNames.get(row.to_qu_id) ?? "",
        mobilePriority: 2,
      },
    ],
    [decimals, unitNames],
  );
  const data = useMemo(() => [...conversions], [conversions]);

  const removeConversion = async (row: QuConversionRow) => {
    const ok = await confirm({
      title: "Are you sure you want to remove this conversion?",
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteObject("quantity_unit_conversions", row.id);
      router.refresh();
    } catch (error) {
      showGenericError("Error while deleting", error);
    }
  };

  return (
    <EditPage
      title={unit ? "Edit quantity unit" : "Create quantity unit"}
      back={{ fallbackHref: "/quantityunits" }}
    >
      <GrocyForm
        form={form}
        initialFocus="name"
        className="grid gap-4"
        data-testid="quantityunit-form"
        onSubmit={async (values, { action }) => {
          const savedId = await saveObject("quantity_units", unit?.id ?? null, {
            name: values.name,
            name_plural: values.name_plural,
            active: values.active,
            description: values.description,
          });
          form.reset(values);
          if (action === "return") router.push("/quantityunits");
          else if (!unit) router.push(`/quantityunit/${savedId}`);
          else router.refresh();
        }}
      >
        <EditSection>
          <TextField<Values> name="name" label="Name in singular form" required />
          <TextField<Values> name="name_plural" label="Name in plural form" />
          <CheckboxField<Values> name="active" label="Active" numeric />
          <TextareaField<Values> name="description" label="Description" />
          {unit ? null : (
            <p className="text-sm text-muted-foreground">Save & continue to add conversions</p>
          )}
        </EditSection>
        <EditFooter cancelHref="/quantityunits">
          <SubmitButton action="continue">Save & continue</SubmitButton>
          <SubmitButton action="return" variant="secondary">
            Save & return to quantity units
          </SubmitButton>
        </EditFooter>
      </GrocyForm>

      {unit ? (
        <EditSection title="Default conversions">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm" data-testid="qu-conversion-headline">
              {sprintf("1 %s is the same as...", name)}
            </p>
            <Button type="button" size="sm" disabled={!nameValid} onClick={() => setEditing("new")}>
              <PlusIcon aria-hidden="true" />
              Add
            </Button>
          </div>
          <DataTable
            tableId="qu-conversions-table"
            label="Default conversions"
            data={data}
            columns={columns}
            getRowId={(row) => String(row.id)}
            defaultSort={CONVERSION_SORT}
            maxHeight={null}
            rowLabel={(row) => unitNames.get(row.to_qu_id) ?? String(row.id)}
            rowActions={(row) => [
              {
                label: "Edit this item",
                icon: <PencilIcon />,
                inline: true,
                onSelect: () => setEditing(row),
              },
              {
                label: "Delete this item",
                icon: <TrashIcon />,
                destructive: true,
                inline: true,
                onSelect: () => void removeConversion(row),
              },
            ]}
          />
        </EditSection>
      ) : null}

      {unit && editing !== null ? (
        <QuConversionEditDialog
          key={editing === "new" ? "new" : editing.id}
          conversion={editing === "new" ? null : editing}
          units={activeUnits}
          fixedFromQuId={unit.id}
          onClose={(saved) => {
            setEditing(null);
            if (saved) router.refresh();
          }}
        />
      ) : null}
    </EditPage>
  );
}
