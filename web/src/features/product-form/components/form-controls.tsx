// Owner WP: P5-06
"use client";

/** Two controls the form kit does not have yet: a radio group and the rich text description. */
import type { ReactNode } from "react";
import { useController, type FieldPath, type FieldValues } from "react-hook-form";

import { RichTextEditor } from "@/components/grocy/rich-text";
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export interface RadioChoice {
  readonly value: number;
  readonly id: string;
  readonly label: ReactNode;
  readonly hint?: ReactNode;
}

/** Legacy `custom-radio` group with a legend (due date type, default purchase price type). */
export function RadioChoiceField<T extends FieldValues>({
  name,
  legend,
  hint,
  choices,
}: {
  name: FieldPath<T>;
  legend: ReactNode;
  hint?: ReactNode;
  choices: readonly RadioChoice[];
}) {
  const { field } = useController<T, FieldPath<T>>({ name });
  return (
    <FieldSet>
      <FieldLegend variant="label">{legend}</FieldLegend>
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
      <RadioGroup
        name={field.name}
        value={String(field.value)}
        onValueChange={(v) => field.onChange(Number(v))}
        onBlur={field.onBlur}
      >
        {choices.map((c) => (
          <div key={c.id} className="flex items-start gap-2">
            <RadioGroupItem
              id={c.id}
              value={String(c.value)}
              aria-describedby={c.hint ? `${c.id}-hint` : undefined}
            />
            <div className="grid gap-0.5">
              <Label htmlFor={c.id} className="font-normal">
                {c.label}
              </Label>
              {c.hint ? (
                <p id={`${c.id}-hint`} className="text-xs text-muted-foreground">
                  {c.hint}
                </p>
              ) : null}
            </div>
          </div>
        ))}
      </RadioGroup>
    </FieldSet>
  );
}

/** Legacy `textarea.wysiwyg-editor` bound to the form. */
export function RichTextField<T extends FieldValues>({
  name,
  label,
  id,
}: {
  name: FieldPath<T>;
  label: ReactNode;
  id: string;
}) {
  const { field } = useController<T, FieldPath<T>>({ name });
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <RichTextEditor
        id={id}
        value={field.value as string | null}
        onChange={field.onChange}
        onBlur={field.onBlur}
        disabled={field.disabled}
        minHeight={200}
      />
    </Field>
  );
}
