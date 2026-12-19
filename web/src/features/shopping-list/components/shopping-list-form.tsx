"use client";
// Owner WP: P5-12
/**
 * Form of a shopping list (legacy `shoppinglistform`): Name (required), Save. Legacy only ever
 * opens it as a dialog from the list actions menu and then reloads `/shoppinglist?list=<id>`; the
 * page `/shoppinglist/<id|new>` does the same after saving.
 */
import { useRouter } from "next/navigation";
import { z } from "zod";

import { GrocyForm, SubmitButton, TextField, useGrocyForm } from "@/components/grocy/form";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";

import { saveObject } from "../api";

const schema = z.object({ name: z.string().trim().min(1, "A name is required") });
type Values = z.infer<typeof schema>;

interface ListRef {
  readonly id: number;
  readonly name: string;
}

function ShoppingListFormBody({
  list,
  idPrefix,
  onSaved,
  cancelHref,
}: {
  readonly list: ListRef | null;
  readonly idPrefix?: string;
  readonly onSaved: (id: number) => void;
  readonly cancelHref?: string;
}) {
  const form = useGrocyForm<Values>({ schema, defaultValues: { name: list?.name ?? "" } });
  return (
    <GrocyForm
      form={form}
      initialFocus="name"
      className="grid gap-4"
      data-testid="shopping-list-form"
      onSubmit={async (values) => {
        const id = await saveObject("shopping_lists", list?.id ?? null, { name: values.name });
        form.reset(values);
        onSaved(id);
      }}
    >
      <EditSection>
        <TextField<Values>
          id={idPrefix ? `${idPrefix}-name` : "name"}
          name="name"
          label="Name"
          required
        />
      </EditSection>
      <EditFooter cancelHref={cancelHref}>
        <SubmitButton>Save</SubmitButton>
      </EditFooter>
    </GrocyForm>
  );
}

const title = (list: ListRef | null) => (list ? "Edit shopping list" : "Create shopping list");

export function ShoppingListEditPage({ list }: { readonly list: ListRef | null }) {
  const router = useRouter();
  const listHref = `/shoppinglist${list ? `?list=${list.id}` : ""}`;
  return (
    <EditPage title={title(list)} back={{ fallbackHref: listHref }}>
      <ShoppingListFormBody
        list={list}
        cancelHref={listHref}
        onSaved={(id) => router.push(`/shoppinglist?list=${id}`)}
      />
    </EditPage>
  );
}

export function ShoppingListEditDialog({
  list,
  onClose,
}: {
  readonly list: ListRef | null;
  /** The saved list id, or `null` when cancelled. */
  readonly onClose: (savedId: number | null) => void;
}) {
  return (
    <EditPage
      mode="dialog"
      open
      onOpenChange={(open) => !open && onClose(null)}
      title={title(list)}
    >
      <ShoppingListFormBody list={list} idPrefix="shopping-list-dialog" onSaved={onClose} />
    </EditPage>
  );
}
