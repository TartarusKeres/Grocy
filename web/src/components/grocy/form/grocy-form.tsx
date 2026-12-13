// Owner WP: P4-02
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  FormProvider,
  get,
  set,
  useForm,
  type FieldErrors,
  type FieldValues,
  type Path,
  type Resolver,
  type UseFormProps,
  type UseFormReturn,
} from "react-hook-form";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { SAVE_ERROR_MESSAGE, showGenericError } from "./errors";
import { useUnsavedChangesGuard } from "./unsaved-changes";

/** Field-level check registered by a field component (returns the error message or null). */
export type FieldValidator = (value: unknown) => string | null;

export type GrocyFormApi<T extends FieldValues> = UseFormReturn<T> & {
  /** Field-level validators run after the schema (used by `NumberField`). */
  readonly fieldValidators: Map<string, FieldValidator>;
};

export interface UseGrocyFormOptions<T extends FieldValues> extends Omit<
  UseFormProps<T>,
  "resolver"
> {
  /** Zod schema for the values (input = output: no transforms). */
  schema?: z.ZodType<T, T>;
}

/**
 * `useForm` with the Grocy defaults: zod validation, errors shown once a field was touched and
 * re-checked on every change (legacy validates on keyup), plus field-level validators.
 */
export function useGrocyForm<T extends FieldValues>({
  schema,
  ...options
}: UseGrocyFormOptions<T>): GrocyFormApi<T> {
  const [validators] = useState(() => new Map<string, FieldValidator>());
  const schemaRef = useRef(schema);
  useLayoutEffect(() => {
    schemaRef.current = schema;
  }, [schema]);

  const resolver = useCallback<Resolver<T>>(
    async (values, context, opts) => {
      const base = schemaRef.current
        ? await (zodResolver(schemaRef.current) as unknown as Resolver<T>)(values, context, opts)
        : { values, errors: {} };
      const errors = { ...base.errors } as FieldErrors<T>;
      const names = opts.names ?? [...validators.keys()];
      for (const name of names) {
        const validate = validators.get(name);
        if (!validate || get(errors, name)) continue;
        const message = validate(get(values, name));
        if (message) set(errors, name, { type: "validate", message });
      }
      return Object.keys(errors).length > 0 ? { values: {}, errors } : base;
    },
    [validators],
  );

  const form = useForm<T>({ mode: "onTouched", reValidateMode: "onChange", ...options, resolver });
  return useMemo(() => Object.assign(form, { fieldValidators: validators }), [form, validators]);
}

interface GrocyFormContextValue {
  readonly busy: boolean;
  /** Registers a field-level validator; returns the unregister function. */
  registerValidator(name: string, validate: FieldValidator): () => void;
  /** Remembers which submit button was pressed. */
  setAction(action: string): void;
}

const GrocyFormContext = createContext<GrocyFormContextValue | null>(null);

export function useGrocyFormContext(): GrocyFormContextValue {
  const ctx = useContext(GrocyFormContext);
  if (!ctx) throw new Error("Grocy form fields must be used inside <GrocyForm>");
  return ctx;
}

export interface SubmitHelpers {
  /** The `action` of the submit button used (`"save"` by default, Enter uses the first button). */
  readonly action: string;
}

export interface GrocyFormProps<T extends FieldValues> extends Omit<
  ComponentProps<"form">,
  "onSubmit" | "children"
> {
  form: GrocyFormApi<T>;
  /** Saves the values. A thrown error shows the error toast and keeps the form editable. */
  onSubmit: (values: T, helpers: SubmitHelpers) => unknown;
  /** Toast text when `onSubmit` throws. Default: the legacy save error. */
  errorMessage?: string;
  /** Warn before leaving with unsaved changes. Default true. */
  guardUnsavedChanges?: boolean;
  /** Field focused on mount and again after each successful save ("add another" flows). */
  initialFocus?: Path<T>;
  children: ReactNode;
}

/**
 * Form wrapper. Ports `ValidateForm` (zod + field validators, first invalid field focused),
 * `BeginUiBusy`/`EndUiBusy` (every control disabled while saving) and `ShowGenericError`.
 */
export function GrocyForm<T extends FieldValues>({
  form,
  onSubmit,
  errorMessage = SAVE_ERROR_MESSAGE,
  guardUnsavedChanges = true,
  initialFocus,
  className,
  children,
  ...rest
}: GrocyFormProps<T>) {
  const actionRef = useRef("save");
  const { isDirty, isSubmitting, isSubmitSuccessful } = form.formState;
  useUnsavedChangesGuard(guardUnsavedChanges && isDirty && !isSubmitting && !isSubmitSuccessful);

  const focusInitial = useCallback(() => {
    if (initialFocus) form.setFocus(initialFocus, { shouldSelect: true });
  }, [form, initialFocus]);

  useEffect(() => {
    const id = setTimeout(focusInitial, 0);
    return () => clearTimeout(id);
  }, [focusInitial]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    const action = actionRef.current;
    actionRef.current = "save";
    let saved = false;
    try {
      await form.handleSubmit(async (values) => {
        await onSubmit(values, { action });
        saved = true;
      })(event);
    } catch (error) {
      showGenericError(errorMessage, error);
    }
    if (saved) setTimeout(focusInitial, 0);
  };

  const fieldValidators = form.fieldValidators;
  const ctx = useMemo<GrocyFormContextValue>(
    () => ({
      busy: isSubmitting,
      registerValidator(name, validate) {
        fieldValidators.set(name, validate);
        return () => {
          if (fieldValidators.get(name) === validate) fieldValidators.delete(name);
        };
      },
      setAction(action) {
        actionRef.current = action;
      },
    }),
    [isSubmitting, fieldValidators],
  );

  return (
    <FormProvider {...form}>
      <GrocyFormContext.Provider value={ctx}>
        <form
          noValidate
          aria-busy={isSubmitting || undefined}
          className={cn(isSubmitting && "cursor-progress", className)}
          {...rest}
          onSubmit={(event) => void handleSubmit(event)}
        >
          <fieldset disabled={isSubmitting} className="contents">
            {children}
          </fieldset>
        </form>
      </GrocyFormContext.Provider>
    </FormProvider>
  );
}

export interface SubmitButtonProps extends Omit<ComponentProps<typeof Button>, "type"> {
  /** Passed to `onSubmit` as `helpers.action`, for example `"return"`, `"continue"`, `"add-another"`. */
  action?: string;
}

/** A submit button that tells `onSubmit` which save pattern was chosen. */
export function SubmitButton({ action = "save", onClick, ...props }: SubmitButtonProps) {
  const { busy, setAction } = useGrocyFormContext();
  return (
    <Button
      {...props}
      type="submit"
      data-action={action}
      aria-disabled={busy || undefined}
      onClick={(event) => {
        setAction(action);
        onClick?.(event);
      }}
    />
  );
}
