"use client";
// Owner WP: P5-04
/**
 * "Quantity unit plural form testing" (legacy `quantityunitpluraltesting`): pick a unit and type an
 * amount; the result is `__n(amount, name, name_plural)`. Nothing shows until both are set.
 * ADR-011: English only, so the quantity unit form never links here; the route is kept for parity.
 */
import { useMemo } from "react";

import { GrocyForm, NumberField, SelectField, useGrocyForm } from "@/components/grocy/form";
import { EditPage, EditSection } from "@/components/grocy/page-templates";
import { selectPluralForm } from "@/i18n";

import type { QuantityUnitRow } from "../types";

interface Values {
  qu_id: number | null;
  amount: number | null;
}

export interface QuPluralTestingProps {
  readonly units: readonly QuantityUnitRow[];
  /** Legacy `?qu=`: preselected unit. */
  readonly initialQuId: number | null;
}

/** The legacy result text, or `""` while unit or amount is missing. */
export function pluralTestResult(
  unit: Pick<QuantityUnitRow, "name" | "name_plural"> | undefined,
  amount: number | null,
): string {
  if (!unit || amount === null) return "";
  return selectPluralForm(amount, unit.name, unit.name_plural ?? "");
}

export function QuPluralTesting({ units, initialQuId }: QuPluralTestingProps) {
  const form = useGrocyForm<Values>({ defaultValues: { qu_id: initialQuId, amount: null } });
  const [quId, amount] = form.watch(["qu_id", "amount"]);
  const options = useMemo(() => units.map((u) => ({ value: u.id, label: u.name })), [units]);
  const unit = units.find((u) => u.id === quId);
  return (
    <EditPage title="Quantity unit plural form testing">
      <GrocyForm form={form} initialFocus="amount" guardUnsavedChanges={false} onSubmit={() => {}}>
        <EditSection>
          <SelectField<Values>
            name="qu_id"
            label="Quantity unit"
            emptyOption=""
            options={options}
          />
          <NumberField<Values> name="amount" label="Amount" kind="amount" required={false} />
          <p className="text-lg" aria-live="polite">
            <strong>Result:</strong>{" "}
            <span data-testid="plural-result">{pluralTestResult(unit, amount)}</span>
          </p>
        </EditSection>
      </GrocyForm>
    </EditPage>
  );
}
