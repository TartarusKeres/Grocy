"use client";
// Owner WP: P5-04
/**
 * QU conversion form (legacy `quantityunitconversionform`): Quantity unit from, Quantity unit to,
 * Factor, and the two "This means …" lines for the conversion and its inverse. The To unit must
 * differ from the From unit ("This cannot be equal to %s"). The server trigger creates the reverse
 * conversion.
 *
 * - `fixedFromQuId` (legacy `?qu-unit=`): From is preselected and disabled ("Default for QU …").
 * - `product` (legacy `?product=`): the conversion is an override for that product (`product_id`),
 *   From defaults to the product's stock unit ("Override for product …"). P5-06 opens
 *   {@link QuConversionEditDialog} from the product form.
 */
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { z } from "zod";

import {
  GrocyForm,
  NumberField,
  SelectField,
  SubmitButton,
  useGrocyForm,
} from "@/components/grocy/form";
import { useNumberSettings } from "@/components/grocy/number-input";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";
import { selectPluralForm, sprintf } from "@/i18n";
import { formatQuantityAmount, toNumberOrNull, DEFAULT_FORMAT_OPTIONS } from "@/lib/format";

import { saveObject } from "../api";
import type { ProductRef, QuConversionRow, QuantityUnitRow } from "../types";

interface Values {
  from_qu_id: number | null;
  to_qu_id: number | null;
  factor: number | null;
}

/** Legacy `DEFAULT_MIN_AMOUNT`: one unit of the last amount decimal place (1 when none). */
export function defaultMinAmount(decimals: number): number {
  return decimals <= 0 ? 1 : Number(`0.${"0".repeat(decimals - 1)}1`);
}

/** "This means 1 %1$s is the same as %2$s %3$s" for one direction of a conversion. */
export function conversionSentence(
  from: Pick<QuantityUnitRow, "name">,
  to: Pick<QuantityUnitRow, "name" | "name_plural">,
  factor: number,
  decimals: number,
): string {
  const amount = formatQuantityAmount(factor, {
    ...DEFAULT_FORMAT_OPTIONS,
    decimalPlacesAmounts: decimals,
  });
  return sprintf(
    "This means 1 %1$s is the same as %2$s %3$s",
    from.name,
    amount,
    selectPluralForm(factor, to.name, to.name_plural ?? ""),
  );
}

export interface QuConversionFormProps {
  /** `null` = create mode. */
  readonly conversion: QuConversionRow | null;
  /** Active quantity units, ordered by name. */
  readonly units: readonly QuantityUnitRow[];
  readonly fixedFromQuId?: number | null;
  readonly product?: ProductRef | null;
  readonly idPrefix?: string;
  readonly cancelHref?: string;
  readonly onSaved: (id: number) => void;
}

function QuConversionFormBody({
  conversion,
  units,
  fixedFromQuId = null,
  product = null,
  idPrefix,
  cancelHref,
  onSaved,
}: QuConversionFormProps) {
  const { decimals } = useNumberSettings("amount");
  const byId = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);
  const id = (name: string) => (idPrefix ? `${idPrefix}-${name}` : name);
  const schema = useMemo(
    () =>
      z
        .object({
          from_qu_id: z.number().nullable().optional(),
          to_qu_id: z.number().nullable(),
          factor: z.number().nullable(),
        })
        .superRefine((values, issues) => {
          const from = fixedFromQuId ?? values.from_qu_id ?? null;
          if (from === null) {
            issues.addIssue({
              code: "custom",
              path: ["from_qu_id"],
              message: "A quantity unit is required",
            });
          }
          if (values.to_qu_id === null) {
            issues.addIssue({
              code: "custom",
              path: ["to_qu_id"],
              message: "A quantity unit is required",
            });
          } else if (from !== null && values.to_qu_id === from) {
            issues.addIssue({
              code: "custom",
              path: ["to_qu_id"],
              message: sprintf("This cannot be equal to %s", byId.get(from)?.name ?? ""),
            });
          }
        }) as unknown as z.ZodType<Values, Values>,
    [byId, fixedFromQuId],
  );
  const initialFrom = conversion?.from_qu_id ?? product?.qu_id_stock ?? fixedFromQuId ?? null;
  const form = useGrocyForm<Values>({
    schema,
    defaultValues: {
      from_qu_id: initialFrom,
      to_qu_id: conversion?.to_qu_id ?? null,
      factor: conversion?.factor ?? 1,
    },
  });
  const [fromValue, toId, factorValue] = form.watch(["from_qu_id", "to_qu_id", "factor"]);
  const fromId = fixedFromQuId ?? fromValue;
  const from = fromId === null || fromId === undefined ? undefined : byId.get(fromId);
  const to = toId === null ? undefined : byId.get(toId);
  const factor = toNumberOrNull(factorValue);
  const options = useMemo(() => units.map((u) => ({ value: u.id, label: u.name })), [units]);

  return (
    <GrocyForm
      form={form}
      initialFocus={fixedFromQuId === null ? "from_qu_id" : "to_qu_id"}
      className="grid gap-4"
      data-testid="quconversion-form"
      onSubmit={async (values) => {
        const body: Record<string, unknown> = {
          from_qu_id: fixedFromQuId ?? values.from_qu_id,
          to_qu_id: values.to_qu_id,
          factor: values.factor,
        };
        if (product) body.product_id = product.id;
        const savedId = await saveObject("quantity_unit_conversions", conversion?.id ?? null, body);
        form.reset(values);
        onSaved(savedId);
      }}
    >
      <EditSection>
        <SelectField<Values>
          id={id("from_qu_id")}
          name="from_qu_id"
          label="Quantity unit from"
          required
          emptyOption=""
          options={options}
          disabled={fixedFromQuId !== null}
        />
        <SelectField<Values>
          id={id("to_qu_id")}
          name="to_qu_id"
          label="Quantity unit to"
          required
          emptyOption=""
          options={options}
        />
        <NumberField<Values>
          id={id("factor")}
          name="factor"
          label="Factor"
          kind="amount"
          min={defaultMinAmount(decimals)}
        />
        {from && to && factor !== null && factor > 0 ? (
          <div className="grid gap-1 text-sm text-info" aria-live="polite">
            <p data-testid="qu-conversion-info">{conversionSentence(from, to, factor, decimals)}</p>
            <p data-testid="qu-conversion-inverse-info">
              {conversionSentence(to, from, 1 / factor, decimals)}
            </p>
          </div>
        ) : null}
      </EditSection>
      <EditFooter cancelHref={cancelHref}>
        <SubmitButton>Save</SubmitButton>
      </EditFooter>
    </GrocyForm>
  );
}

function subtitle(
  fixedFromQuId: number | null | undefined,
  product: ProductRef | null | undefined,
  units: readonly QuantityUnitRow[],
): string | undefined {
  if (product) return `Override for product ${product.name}`;
  if (fixedFromQuId !== null && fixedFromQuId !== undefined) {
    const unit = units.find((u) => u.id === fixedFromQuId);
    return unit ? `Default for QU ${unit.name}` : undefined;
  }
  return undefined;
}

export type QuConversionEditPageProps = Omit<
  QuConversionFormProps,
  "onSaved" | "cancelHref" | "idPrefix"
>;

/**
 * The page `/quantityunitconversion/<id|new>`. After saving it returns to the quantity unit
 * (`qu-unit`), the product (`product`) or the quantity units list.
 */
export function QuConversionEditPage(props: QuConversionEditPageProps) {
  const router = useRouter();
  const back =
    props.fixedFromQuId !== null && props.fixedFromQuId !== undefined
      ? `/quantityunit/${props.fixedFromQuId}`
      : props.product
        ? `/product/${props.product.id}`
        : "/quantityunits";
  return (
    <EditPage
      title={props.conversion ? "Edit QU conversion" : "Create QU conversion"}
      description={subtitle(props.fixedFromQuId, props.product, props.units)}
      back={{ fallbackHref: back }}
    >
      <QuConversionFormBody {...props} cancelHref={back} onSaved={() => router.push(back)} />
    </EditPage>
  );
}

export interface QuConversionEditDialogProps extends Omit<
  QuConversionFormProps,
  "onSaved" | "cancelHref"
> {
  /** `true` after a save, `false` when cancelled. */
  readonly onClose: (saved: boolean) => void;
}

/** The form in a dialog (legacy `?embedded` iframe from the quantity unit and product forms). */
export function QuConversionEditDialog({ onClose, ...props }: QuConversionEditDialogProps) {
  return (
    <EditPage
      mode="dialog"
      open
      onOpenChange={(open) => !open && onClose(false)}
      title={props.conversion ? "Edit QU conversion" : "Create QU conversion"}
      description={subtitle(props.fixedFromQuId, props.product, props.units)}
    >
      <QuConversionFormBody
        idPrefix="quconversion-dialog"
        {...props}
        onSaved={() => onClose(true)}
      />
    </EditPage>
  );
}
