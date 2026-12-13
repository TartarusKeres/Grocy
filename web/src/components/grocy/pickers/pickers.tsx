// Owner WP: P4-05
"use client";

import { ScanBarcode } from "lucide-react";
import { useCallback, useMemo, type KeyboardEvent, type ReactNode } from "react";
import type { FieldPath, FieldValues } from "react-hook-form";

import { GROCYCODE_TYPE, grocycodeIdForType, isGrocycode } from "@/lib/grocycode";

import { EntityPickerField, type PickerPrefill } from "./entity-picker-field";
import { namedOptions, userOptions } from "./match";

interface NamedRow {
  id: number;
  name?: string | null;
}

interface UserRow {
  id: number;
  username?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  display_name?: string | null;
}

interface CommonPickerProps<T extends FieldValues> extends PickerPrefill {
  /** Form field; defaults to the legacy input name (`location_id`, …). */
  name?: FieldPath<T>;
  id?: string;
  hint?: ReactNode;
  disabled?: boolean;
  className?: string;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
}

// --- location ------------------------------------------------------------------------------

export interface LocationPickerProps<T extends FieldValues> extends CommonPickerProps<T> {
  locations: readonly NamedRow[];
  label?: ReactNode;
  /** Legacy `isRequired`, default true. */
  required?: boolean;
}

/** Port of `components/locationpicker` (field `location_id`, required by default). */
export function LocationPicker<T extends FieldValues>({
  locations,
  name = "location_id" as FieldPath<T>,
  label = "Location",
  required = true,
  ...rest
}: LocationPickerProps<T>) {
  const options = useMemo(() => namedOptions(locations), [locations]);
  return (
    <EntityPickerField<T>
      {...rest}
      name={name}
      label={label}
      required={required}
      options={options}
      invalidFeedback="You have to select a location"
    />
  );
}

// --- shopping location (store) -------------------------------------------------------------

export interface ShoppingLocationPickerProps<T extends FieldValues> extends CommonPickerProps<T> {
  shoppingLocations: readonly NamedRow[];
  /** Legacy passes the label in (usually "Store" or "Default store"). */
  label?: ReactNode;
  /** Legacy `isRequired`, default false. */
  required?: boolean;
}

/** Port of `components/shoppinglocationpicker` (field `shopping_location_id`, optional by default). */
export function ShoppingLocationPicker<T extends FieldValues>({
  shoppingLocations,
  name = "shopping_location_id" as FieldPath<T>,
  label = "Store",
  required = false,
  ...rest
}: ShoppingLocationPickerProps<T>) {
  const options = useMemo(() => namedOptions(shoppingLocations), [shoppingLocations]);
  return (
    <EntityPickerField<T>
      {...rest}
      name={name}
      label={label}
      required={required}
      options={options}
      invalidFeedback="You have to select a store"
    />
  );
}

// --- recipe --------------------------------------------------------------------------------

export interface RecipePickerProps<T extends FieldValues> extends CommonPickerProps<T> {
  recipes: readonly NamedRow[];
  label?: ReactNode;
  /** Legacy `isRequired`, default true. */
  required?: boolean;
}

/**
 * Port of `components/recipepicker` (field `recipe_id`, required by default). A recipe grocycode
 * (`grcy:r:<id>`) typed or scanned into the input selects that recipe on blur; any other grocycode
 * clears the input, like legacy.
 */
export function RecipePicker<T extends FieldValues>({
  recipes,
  name = "recipe_id" as FieldPath<T>,
  label = "Recipe",
  required = true,
  ...rest
}: RecipePickerProps<T>) {
  const options = useMemo(() => namedOptions(recipes), [recipes]);
  const resolveText = useCallback((text: string): number | null | undefined => {
    if (!text.startsWith("grcy")) return undefined;
    if (!isGrocycode(text)) return null;
    const id = grocycodeIdForType(text, GROCYCODE_TYPE.RECIPE);
    return id === null || id === "" ? null : Number(id);
  }, []);
  return (
    <EntityPickerField<T>
      {...rest}
      name={name}
      label={label}
      required={required}
      options={options}
      invalidFeedback="You have to select a recipe"
      resolveText={resolveText}
      labelAdornment={<ScanBarcode className="size-4 text-muted-foreground" aria-hidden />}
    />
  );
}

// --- user ----------------------------------------------------------------------------------

export interface UserPickerProps<T extends FieldValues> extends Omit<
  CommonPickerProps<T>,
  "prefillByName"
> {
  users: readonly UserRow[];
  /** Legacy passes the label in. */
  label: ReactNode;
  /** Legacy user picker is never required; set it for forms that need a user. */
  required?: boolean;
  /** Legacy `prefillByUsername`: matches the username first, then the display name. */
  prefillByUsername?: string | null;
}

/**
 * Port of `components/userpicker` (field `user_id`). Options show the user display name and are
 * also searchable by username.
 */
export function UserPicker<T extends FieldValues>({
  users,
  name = "user_id" as FieldPath<T>,
  required = false,
  prefillByUsername,
  ...rest
}: UserPickerProps<T>) {
  const options = useMemo(() => userOptions(users), [users]);
  return (
    <EntityPickerField<T>
      {...rest}
      name={name}
      required={required}
      options={options}
      prefillByName={prefillByUsername}
      prefillBySearchText
    />
  );
}
