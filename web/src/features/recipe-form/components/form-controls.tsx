// Owner WP: P5-14
"use client";

/** The rich text "Preparation" field (legacy `textarea.wysiwyg-editor`) bound to the form. */
import type { ReactNode } from "react";
import { useController, type FieldPath, type FieldValues } from "react-hook-form";

import { RichTextEditor } from "@/components/grocy/rich-text";
import { Field, FieldLabel } from "@/components/ui/field";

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
