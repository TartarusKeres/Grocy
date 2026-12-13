"use client";
// Owner WP: P4-11
/**
 * BookingPage: purchase, consume, transfer, inventory, chore tracking. A single-column form whose
 * first field is the picker and holds focus (`GrocyForm initialFocus="product_id"`), plus a side
 * card (product / chore card) beside it on ≥ lg and collapsible below the form on smaller screens.
 * After a successful booking: `showBookingToast` (success toast with Undo), reset the form in
 * `onSubmit`; GrocyForm returns focus to `initialFocus`, i.e. the picker.
 *
 * ```tsx
 * <BookingPage title="Purchase" sideCard={product ? <ProductCard … /> : null} sideCardTitle="Product overview">
 *   <GrocyForm form={form} initialFocus="product_id" onSubmit={async (values) => {
 *     const booking = await purchase(values);
 *     showBookingToast({ message: `Added ${amount} of ${name} to stock`, onUndo: () => undo(booking.id) });
 *     form.reset(defaults);
 *   }}>…<SubmitButton>OK</SubmitButton></GrocyForm>
 * </BookingPage>
 * ```
 */
import { ChevronDownIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { SAVE_ERROR_MESSAGE, errorDetails } from "@/components/grocy/form";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

import { PageHeader } from "./page-header";

export interface BookingPageProps {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly actions?: ReactNode;
  /** The form. Its first field must be the picker. */
  readonly children: ReactNode;
  /** Product / chore card; `null` until something is picked. */
  readonly sideCard?: ReactNode;
  /** Label of the mobile disclosure for the side card. Default "Details". */
  readonly sideCardTitle?: string;
  readonly className?: string;
}

export function BookingPage({
  title,
  description,
  actions,
  children,
  sideCard,
  sideCardTitle = "Details",
  className,
}: BookingPageProps) {
  const [open, setOpen] = useState(false);
  return (
    <div data-template="booking-page" className={cn("grid min-w-0 gap-4", className)}>
      <PageHeader title={title} description={description} actions={actions} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,720px)_minmax(18rem,1fr)] lg:items-start">
        <div className="min-w-0">{children}</div>
        {sideCard ? (
          <>
            <aside aria-label={sideCardTitle} className="hidden lg:sticky lg:top-4 lg:block">
              {sideCard}
            </aside>
            <Collapsible open={open} onOpenChange={setOpen} className="lg:hidden">
              <CollapsibleTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full justify-between"
                >
                  {sideCardTitle}
                  <ChevronDownIcon
                    aria-hidden="true"
                    className={cn("transition-transform", open && "rotate-180")}
                  />
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="pt-3">{sideCard}</CollapsibleContent>
            </Collapsible>
          </>
        ) : null}
      </div>
    </div>
  );
}

export interface BookingToastOptions {
  /** Legacy success text, e.g. "Added 2 Packs of Milk to stock". */
  readonly message: ReactNode;
  /** Undo call (`POST …/undo`); omit when the API has none. */
  readonly onUndo?: () => Promise<unknown>;
  /** Toast after a successful undo. Default: legacy "Booking successfully undone". */
  readonly undoneMessage?: string;
  /** Called after the undo finished (e.g. refetch, re-focus the picker). */
  readonly afterUndo?: () => void;
}

/** Success toast with the legacy "Undo" action (bookings, chore executions). */
export function showBookingToast({
  message,
  onUndo,
  undoneMessage = "Booking successfully undone",
  afterUndo,
}: BookingToastOptions): void {
  toast.success(message, {
    action: onUndo
      ? {
          label: "Undo",
          onClick: () => {
            void onUndo().then(
              () => {
                toast.success(undoneMessage);
                afterUndo?.();
              },
              // Legacy shows the API error_message as the error toast.
              (error: unknown) => toast.error(errorDetails(error) ?? SAVE_ERROR_MESSAGE),
            );
          },
        }
      : undefined,
  });
}
