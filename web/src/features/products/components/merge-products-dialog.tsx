"use client";
// Owner WP: P5-05
/**
 * Legacy `#merge-products-modal`: "Product to keep" (preselected to the row's product) and
 * "Product to remove" (empty), both required and listing the products of the list; OK posts
 * `stock/products/{keep}/merge/{remove}`.
 */
import { useMemo } from "react";
import { z } from "zod";

import { GrocyForm, SelectField, SubmitButton, useGrocyForm } from "@/components/grocy/form";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";

import { mergeProducts } from "../api";
import type { NamedRef } from "../types";

interface Values {
  keep: number | null;
  remove: number | null;
}

const schema = z
  .object({ keep: z.number().nullable(), remove: z.number().nullable() })
  .superRefine((values, issues) => {
    if (values.keep === null) {
      issues.addIssue({ code: "custom", path: ["keep"], message: "A product is required" });
    }
    if (values.remove === null) {
      issues.addIssue({ code: "custom", path: ["remove"], message: "A product is required" });
    }
  }) as unknown as z.ZodType<Values, Values>;

export interface MergeProductsDialogProps {
  readonly products: readonly NamedRef[];
  readonly keepId: number;
  /** `true` after a merge, `false` when cancelled. */
  readonly onClose: (merged: boolean) => void;
}

export function MergeProductsDialog({ products, keepId, onClose }: MergeProductsDialogProps) {
  const form = useGrocyForm<Values>({ schema, defaultValues: { keep: keepId, remove: null } });
  const options = useMemo(() => products.map((p) => ({ value: p.id, label: p.name })), [products]);
  return (
    <EditPage
      mode="dialog"
      open
      onOpenChange={(open) => !open && onClose(false)}
      title="Merge products"
    >
      <GrocyForm
        form={form}
        guardUnsavedChanges={false}
        initialFocus="remove"
        errorMessage="Error while merging"
        className="grid gap-4"
        data-testid="merge-products-form"
        onSubmit={async (values) => {
          await mergeProducts(values.keep!, values.remove!);
          form.reset(values);
          onClose(true);
        }}
      >
        <EditSection>
          <SelectField<Values>
            id="merge-products-keep"
            name="keep"
            label="Product to keep"
            hint="After merging, this product will be kept"
            required
            emptyOption=""
            options={options}
          />
          <SelectField<Values>
            id="merge-products-remove"
            name="remove"
            label="Product to remove"
            hint="After merging, all occurences of this product will be replaced by the kept product (means this product will not exist anymore)"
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
