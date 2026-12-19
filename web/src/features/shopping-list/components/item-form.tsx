"use client";
// Owner WP: P5-12
/**
 * Shopping list item form (legacy `shoppinglistitemform`): Shopping list (multiple lists
 * feature), Product picker, Amount + Quantity unit (converted to the stock unit), Note, Save.
 * Either a product or a note is required. A note-only item stores the typed amount as is.
 *
 * - `?list=` preselects the list (create), `?amount=` prefills the amount, `?product=` /
 *   `?product-name=` prefill the picker (the picker reads them), `?updateexistingproduct` saves
 *   through `stock/shoppinglist/add-product` (adds to an existing line of the product).
 * - Page: after saving goes to `/shoppinglist?list=<id>`. Dialog (`ShoppingListItemDialog`, legacy
 *   `?embedded`): calls `onSaved(listId)`; with `announce` it also shows
 *   `Added %1$s of %2$s to the shopping list "%3$s"`.
 */
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import {
  GrocyForm,
  SelectField,
  SubmitButton,
  TextareaField,
  useGrocyForm,
} from "@/components/grocy/form";
import { useNumberSettings } from "@/components/grocy/number-input/use-number-settings";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";
import {
  buildQuOptions,
  ProductAmountPicker,
  toDisplayAmount,
} from "@/components/grocy/product-amount-picker";
import { ProductPicker, useProductPicker } from "@/components/grocy/product-picker";
import { useFeatureFlag } from "@/components/providers/shell";
import { selectPluralForm, sprintf } from "@/i18n";
import { formatQuantityAmount, DEFAULT_FORMAT_OPTIONS } from "@/lib/format";

import { addProductToList, saveObject } from "../api";
import type { ItemFormData } from "../types";

export const PRODUCT_OR_NOTE_REQUIRED = "A product or a note is required";

const schema = z
  .object({
    shopping_list_id: z.number().nullable(),
    product_id: z.number().nullable(),
    display_amount: z.number().nullable(),
    qu_id: z.number().nullable(),
    amount: z.number().nullable(),
    note: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.product_id === null && values.note.trim() === "") {
      ctx.addIssue({ code: "custom", path: ["note"], message: PRODUCT_OR_NOTE_REQUIRED });
    }
  });
type Values = z.infer<typeof schema>;

export interface ItemFormQuery {
  /** `?list=` (create mode). */
  readonly list?: number | null;
  /** `?amount=` prefill. */
  readonly amount?: number | null;
  /** `?updateexistingproduct`. */
  readonly updateExistingProduct?: boolean;
  /** Product preselected by the caller (dialog use from other pages). */
  readonly productId?: number | null;
}

interface BodyProps {
  readonly data: ItemFormData;
  readonly query: ItemFormQuery;
  readonly idPrefix?: string;
  readonly cancelHref?: string;
  readonly announce?: boolean;
  readonly onSaved: (listId: number) => void;
}

function ItemFormBody({ data, query, idPrefix, cancelHref, announce, onSaved }: BodyProps) {
  const { item } = data;
  const multipleLists = useFeatureFlag("SHOPPINGLIST_MULTIPLE_LISTS");
  const { decimals } = useNumberSettings("amount");
  const picker = useProductPicker({ loadDetails: false });
  const id = (name: string) => (idPrefix ? `${idPrefix}-${name}` : name);

  const productById = useMemo(() => new Map(data.products.map((p) => [p.id, p])), [data.products]);
  const initialProduct = item?.product_id ?? query.productId ?? null;

  const initialDisplay = useMemo(() => {
    if (!item) return query.amount ?? 1;
    const product = item.product_id === null ? null : productById.get(item.product_id);
    if (!product || product.qu_id_stock === null) return item.amount;
    const option = buildQuOptions(data.conversions, product.id, product.qu_id_stock).find(
      (o) => o.id === item.qu_id,
    );
    return toDisplayAmount(item.amount, option?.factor ?? 1, decimals);
  }, [item, query.amount, productById, data.conversions, decimals]);

  const [productId, setProductId] = useState<number | null>(initialProduct);
  const [defaultQuId, setDefaultQuId] = useState<number | null>(item?.qu_id ?? null);
  const product = productId === null ? null : (productById.get(productId) ?? null);

  const form = useGrocyForm<Values>({
    schema,
    defaultValues: {
      shopping_list_id: item?.shopping_list_id ?? query.list ?? data.lists[0]?.id ?? 1,
      product_id: initialProduct,
      display_amount: initialDisplay,
      qu_id: item?.qu_id ?? null,
      amount: item?.amount ?? null,
      note: item?.note ?? "",
    },
  });

  const listName = (listId: number) => data.lists.find((l) => l.id === listId)?.name ?? "";
  const unitName = (quId: number | null, amount: number) => {
    const unit = data.quantityUnits.find((u) => u.id === quId);
    return unit ? selectPluralForm(amount, unit.name, unit.name_plural || unit.name) : "";
  };

  return (
    <GrocyForm
      form={form}
      initialFocus={initialProduct !== null ? "display_amount" : "product_id"}
      className="grid gap-4"
      data-testid="shopping-list-item-form"
      onSubmit={async (values) => {
        const listId = multipleLists ? (values.shopping_list_id ?? 1) : 1;
        const amount =
          values.product_id === null ? (values.display_amount ?? 0) : (values.amount ?? 0);
        const quId = values.product_id === null ? null : values.qu_id;
        if (query.updateExistingProduct && values.product_id !== null) {
          await addProductToList({
            product_id: values.product_id,
            list_id: listId,
            product_amount: amount,
            qu_id: quId,
            note: values.note,
          });
        } else {
          await saveObject("shopping_list", item?.id ?? null, {
            shopping_list_id: listId,
            product_id: values.product_id,
            amount,
            qu_id: quId,
            note: values.note,
          });
        }
        await picker.savePendingBarcode();
        form.reset(values);
        if (announce && values.product_id !== null) {
          const shown = values.display_amount ?? 0;
          toast.success(
            sprintf(
              'Added %1$s of %2$s to the shopping list "%3$s"',
              `${formatQuantityAmount(shown, { ...DEFAULT_FORMAT_OPTIONS, decimalPlacesAmounts: decimals })} ${unitName(quId, shown)}`,
              productById.get(values.product_id)?.name ?? "",
              listName(listId),
            ),
          );
        }
        onSaved(listId);
      }}
    >
      <EditSection>
        {multipleLists ? (
          <SelectField<Values>
            id={id("shopping_list_id")}
            name="shopping_list_id"
            label="Shopping list"
            options={data.lists.map((l) => ({ value: l.id, label: l.name }))}
          />
        ) : null}
        <ProductPicker<Values>
          id={idPrefix ? id("product_id") : undefined}
          products={data.products}
          controller={picker}
          required={false}
          validationMessage={PRODUCT_OR_NOTE_REQUIRED}
          prefillById={initialProduct}
          nextInputSelector={`#${id("display_amount")}`}
          onSelectionChange={(selection) => {
            const next = selection?.product_id ?? null;
            if (next === productId) return;
            setProductId(next);
            const p = next === null ? null : productById.get(next);
            if (p) {
              setDefaultQuId(p.qu_id_purchase);
              form.setValue("qu_id", p.qu_id_purchase);
              if (form.getValues("display_amount") === null) form.setValue("display_amount", 1);
            }
          }}
        />
        <ProductAmountPicker<Values>
          productId={product?.id ?? null}
          destinationQuId={product?.qu_id_stock ?? null}
          conversions={data.conversions}
          quantityUnits={data.quantityUnits}
          defaultQuId={defaultQuId}
          allowZero
          required={false}
        />
        <TextareaField<Values> id={id("note")} name="note" label="Note" />
      </EditSection>
      <EditFooter cancelHref={cancelHref}>
        <SubmitButton>Save</SubmitButton>
      </EditFooter>
    </GrocyForm>
  );
}

const title = (data: ItemFormData) =>
  data.item ? "Edit shopping list item" : "Create shopping list item";

export function ShoppingListItemEditPage({
  data,
  query,
}: {
  readonly data: ItemFormData;
  readonly query: ItemFormQuery;
}) {
  const router = useRouter();
  const listId = data.item?.shopping_list_id ?? query.list ?? 1;
  const listHref = `/shoppinglist?list=${listId}`;
  return (
    <EditPage title={title(data)} back={{ fallbackHref: listHref }}>
      <ItemFormBody
        data={data}
        query={query}
        cancelHref={listHref}
        onSaved={(id) => router.push(`/shoppinglist?list=${id}`)}
      />
    </EditPage>
  );
}

export function ShoppingListItemDialog({
  data,
  query,
  announce,
  onClose,
}: {
  readonly data: ItemFormData;
  readonly query: ItemFormQuery;
  readonly announce?: boolean;
  /** The list id saved to, or `null` when cancelled. */
  readonly onClose: (listId: number | null) => void;
}) {
  return (
    <EditPage
      mode="dialog"
      open
      onOpenChange={(open) => !open && onClose(null)}
      title={title(data)}
    >
      <ItemFormBody
        data={data}
        query={query}
        idPrefix="shopping-list-item-dialog"
        announce={announce}
        onSaved={onClose}
      />
    </EditPage>
  );
}
