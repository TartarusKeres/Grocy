"use client";
// Owner WP: P5-16
/**
 * The chore combobox of the tracking page (legacy `#chore_id` combobox, barcode scanner target
 * `@chorepicker`). A chore grocycode `grcy:c:<id>` typed or scanned selects that chore on blur; any
 * other grocycode clears the input, like legacy.
 */
import { ScanBarcode } from "lucide-react";
import { useMemo, type KeyboardEvent } from "react";
import type { FieldPath, FieldValues } from "react-hook-form";

import { EntityPickerField, namedOptions } from "@/components/grocy/pickers";
import { GROCYCODE_TYPE, grocycodeIdForType, isGrocycode } from "@/lib/grocycode";

import type { NamedOption } from "../types";

export interface ChorePickerProps<T extends FieldValues> {
  readonly chores: readonly NamedOption[];
  readonly name?: FieldPath<T>;
  readonly disabled?: boolean;
  readonly onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}

/** Resolves a typed grocycode to a chore id (`undefined`: not a grocycode, `null`: not a chore). */
export function choreIdForGrocycode(text: string): number | null | undefined {
  if (!text.startsWith("grcy")) return undefined;
  if (!isGrocycode(text)) return null;
  const id = grocycodeIdForType(text, GROCYCODE_TYPE.CHORE);
  return id === null || id === "" ? null : Number(id);
}

export function ChorePicker<T extends FieldValues>({
  chores,
  name = "chore_id" as FieldPath<T>,
  disabled,
  onKeyDown,
}: ChorePickerProps<T>) {
  const options = useMemo(() => namedOptions(chores), [chores]);
  return (
    <EntityPickerField<T>
      name={name}
      label="Chore"
      required
      disabled={disabled}
      options={options}
      invalidFeedback="You have to select a chore"
      resolveText={choreIdForGrocycode}
      onKeyDown={onKeyDown}
      labelAdornment={<ScanBarcode className="size-4 text-muted-foreground" aria-hidden />}
    />
  );
}
