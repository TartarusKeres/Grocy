"use client";
// Owner WP: P5-04
/**
 * Form of a location, store or product group (legacy `locationform`, `shoppinglocationform`,
 * `productgroupform`): Name (required), Active (ticked by default when creating), Description,
 * and for locations Is freezer. Enter in a text input saves; Enter in the textarea is a newline.
 *
 * Used as the page `/<entity>/<id|new>` and, from the list, as a dialog (`mode="dialog"`).
 */
import { useRouter } from "next/navigation";
import { z } from "zod";

import {
  CheckboxField,
  GrocyForm,
  SubmitButton,
  TextField,
  TextareaField,
  useGrocyForm,
} from "@/components/grocy/form";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";

import { saveObject } from "../api";
import { IS_FREEZER_HINT, SIMPLE_ENTITIES, type SimpleEntityKind } from "../entities";
import type { SimpleEntityRow } from "../types";

const schema = z.object({
  name: z.string().trim().min(1, "A name is required"),
  active: z.number(),
  description: z.string(),
  is_freezer: z.number(),
});
type Values = z.infer<typeof schema>;

interface FormBodyProps {
  readonly kind: SimpleEntityKind;
  readonly row: SimpleEntityRow | null;
  /** Prefix of the field ids (a dialog form sits on top of another page). */
  readonly idPrefix?: string;
  readonly onSaved: (id: number) => void;
  readonly cancelHref?: string;
}

function SimpleEntityFormBody({ kind, row, idPrefix, onSaved, cancelHref }: FormBodyProps) {
  const config = SIMPLE_ENTITIES[kind];
  const id = (name: string) => (idPrefix ? `${idPrefix}-${name}` : name);
  const form = useGrocyForm<Values>({
    schema,
    defaultValues: {
      name: row?.name ?? "",
      active: row ? row.active : 1,
      description: row?.description ?? "",
      is_freezer: row?.is_freezer ?? 0,
    },
  });
  return (
    <GrocyForm
      form={form}
      initialFocus="name"
      className="grid gap-4"
      data-testid={`${kind}-form`}
      onSubmit={async (values) => {
        const body: Record<string, unknown> = {
          name: values.name,
          active: values.active,
          description: values.description,
        };
        if (kind === "location") body.is_freezer = values.is_freezer;
        const savedId = await saveObject(config.entity, row?.id ?? null, body);
        form.reset(values);
        onSaved(savedId);
      }}
    >
      <EditSection>
        <TextField<Values> id={id("name")} name="name" label="Name" required />
        <CheckboxField<Values> id={id("active")} name="active" label="Active" numeric />
        <TextareaField<Values> id={id("description")} name="description" label="Description" />
        {kind === "location" ? (
          <CheckboxField<Values>
            id={id("is_freezer")}
            name="is_freezer"
            label="Is freezer"
            numeric
            hint={IS_FREEZER_HINT}
          />
        ) : null}
      </EditSection>
      <EditFooter cancelHref={cancelHref}>
        <SubmitButton>Save</SubmitButton>
      </EditFooter>
    </GrocyForm>
  );
}

export interface SimpleEntityEditPageProps {
  readonly kind: SimpleEntityKind;
  /** `null` = create mode. */
  readonly row: SimpleEntityRow | null;
}

/** The edit page: after saving it returns to the list (legacy non-embedded behaviour). */
export function SimpleEntityEditPage({ kind, row }: SimpleEntityEditPageProps) {
  const router = useRouter();
  const config = SIMPLE_ENTITIES[kind];
  return (
    <EditPage
      title={row ? config.editTitle : config.createTitle}
      back={{ fallbackHref: config.listPath }}
    >
      <SimpleEntityFormBody
        kind={kind}
        row={row}
        cancelHref={config.listPath}
        onSaved={() => router.push(config.listPath)}
      />
    </EditPage>
  );
}

export interface SimpleEntityEditDialogProps {
  readonly kind: SimpleEntityKind;
  readonly row: SimpleEntityRow | null;
  /** Called with `true` after a save, `false` when cancelled. */
  readonly onClose: (saved: boolean) => void;
}

/** The same form in a dialog (legacy `?embedded` iframe dialog opened from the list). */
export function SimpleEntityEditDialog({ kind, row, onClose }: SimpleEntityEditDialogProps) {
  const config = SIMPLE_ENTITIES[kind];
  return (
    <EditPage
      mode="dialog"
      open
      onOpenChange={(open) => !open && onClose(false)}
      title={row ? config.editTitle : config.createTitle}
    >
      <SimpleEntityFormBody
        kind={kind}
        row={row}
        idPrefix={`${kind}-dialog`}
        onSaved={() => onClose(true)}
      />
    </EditPage>
  );
}
