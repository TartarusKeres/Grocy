"use client";
// Owner WP: P5-07
// Legacy: views/stockentryform.blade.php, public/viewjs/stockentryform.js
import { useRouter } from "next/navigation";
import { z } from "zod";

import { DateField } from "@/components/grocy/date-picker";
import {
  CheckboxField,
  GrocyForm,
  NumberField,
  SubmitButton,
  TextField,
  useGrocyForm,
} from "@/components/grocy/form";
import {
  EditFooter,
  EditPage,
  EditSection,
  showBookingToast,
} from "@/components/grocy/page-templates";
import { LocationPicker, ShoppingLocationPicker } from "@/components/grocy/pickers";
import { useFeatureFlag } from "@/components/providers/shell";
import { useUserSetting } from "@/components/providers/user-settings";

import { saveStockEntry, undoTransaction } from "../api";
import type { StockEntryFormData } from "../types";

const schema = z.object({
  amount: z.number().nullable(),
  purchased_date: z.string(),
  best_before_date: z.string(),
  price: z.number().nullable(),
  shopping_location_id: z.number().nullable(),
  location_id: z.number().nullable(),
  note: z.string(),
  open: z.boolean(),
});
type Values = z.infer<typeof schema>;

/** Legacy `$DEFAULT_MIN_AMOUNT`. */
const MIN_AMOUNT = 0.0001;

/**
 * "Edit stock entry". Legacy opens it only as a dialog from the stock entries page; here it is a
 * page that returns to where it came from after saving (decision `p5-07-stock-overview-pages`).
 */
export function StockEntryEditPage({ data }: { readonly data: StockEntryFormData }) {
  const router = useRouter();
  const dueDateTracking = useFeatureFlag("STOCK_BEST_BEFORE_DATE_TRACKING");
  const priceTracking = useFeatureFlag("STOCK_PRICE_TRACKING");
  const locationTracking = useFeatureFlag("STOCK_LOCATION_TRACKING");
  const openedTracking = useFeatureFlag("STOCK_PRODUCT_OPENED_TRACKING");
  const [priceDecimals] = useUserSetting("stock_decimal_places_prices_input");
  const { entry } = data;

  const form = useGrocyForm<Values>({
    schema,
    defaultValues: {
      amount: entry.amount,
      purchased_date: entry.purchased_date,
      best_before_date: entry.best_before_date,
      price: entry.price,
      shopping_location_id: entry.shopping_location_id,
      location_id: entry.location_id,
      note: entry.note,
      open: entry.open,
    },
  });

  // A fresh navigation (not history back) so the list shows the saved values.
  const back = () => router.push(data.returnTo);

  return (
    <EditPage title="Edit stock entry" back={{ fallbackHref: data.returnTo }}>
      <GrocyForm
        form={form}
        initialFocus="amount"
        className="grid gap-4"
        data-testid="stockentry-form"
        onSubmit={async (values) => {
          const places = Number(priceDecimals ?? 2);
          const booking = await saveStockEntry(entry.id, {
            amount: values.amount ?? 0,
            best_before_date: values.best_before_date,
            purchased_date: values.purchased_date,
            price:
              values.price === null
                ? null
                : values.price.toFixed(Number.isFinite(places) ? places : 2),
            open: values.open,
            ...(priceTracking ? { shopping_location_id: values.shopping_location_id } : {}),
            location_id: locationTracking ? values.location_id : 1,
            note: values.note,
          });
          form.reset(values);
          showBookingToast({
            message: "Stock entry successfully updated",
            onUndo: () => undoTransaction(String(booking.transaction_id)),
            afterUndo: () => router.refresh(),
          });
          back();
        }}
      >
        <EditSection>
          <NumberField<Values>
            name="amount"
            label="Amount"
            kind="amount"
            min={MIN_AMOUNT}
            unit={data.quStockName}
          />
          <DateField<Values>
            name="purchased_date"
            label="Purchased date"
            invalidFeedback="A purchased date is required"
          />
          {dueDateTracking ? (
            <DateField<Values>
              name="best_before_date"
              label="Due date"
              invalidFeedback="A due date is required"
              shortcut={{ value: "2999-12-31", label: "Never overdue" }}
              earlierThan={{
                limit: data.today,
                text: "The given date is earlier than today, are you sure?",
              }}
            />
          ) : null}
          {priceTracking ? (
            <>
              <NumberField<Values>
                name="price"
                label="Price"
                kind="price"
                hint="Per stock quantity unit"
                required={false}
              />
              <ShoppingLocationPicker<Values>
                shoppingLocations={data.shoppingLocations}
                label="Store"
              />
            </>
          ) : null}
          {locationTracking ? <LocationPicker<Values> locations={data.locations} /> : null}
          <TextField<Values> name="note" label="Note" required={false} />
          {openedTracking ? <CheckboxField<Values> name="open" label="Opened" /> : null}
        </EditSection>
        <EditFooter onCancel={back}>
          <SubmitButton>OK</SubmitButton>
        </EditFooter>
      </GrocyForm>
    </EditPage>
  );
}
