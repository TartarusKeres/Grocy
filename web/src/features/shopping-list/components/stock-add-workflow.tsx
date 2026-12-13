"use client";
// Owner WP: P5-12
/**
 * The shopping list → stock workflow (legacy `#shopping-list-stock-add-workflow-modal`): a dialog
 * that shows the purchase step of one item ("Add this item to stock") or steps through every
 * product item ("Add all list items to stock", "Adding shopping list item %1$s of %2$s", Skip).
 *
 * `PurchaseStep` is the named slot for the embedded purchase form of P5-08: legacy loads
 * `/purchase?embedded&flow=shoppinglistitemtostock&…` in an iframe and, after the booking, deletes
 * the list item (`AfterItemAdded`) and moves on (`Ready`). Until P5-08 offers an embeddable form,
 * the step links to the purchase page with the same flow parameters (`purchaseUrl`).
 */
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { sprintf } from "@/i18n";

import type { ShoppingListItemView } from "../types";
import { purchaseUrl } from "../view-model";

export interface PurchaseStepProps {
  readonly item: ShoppingListItemView;
  /** Amount with its unit, as shown in the list. */
  readonly amountText: string;
  /** Call after the item was booked (the workflow deletes the list item and moves on). */
  readonly onBooked: () => void;
}

/** Slot for P5-08's embedded purchase form; until then a link to the purchase page. */
export function PurchaseStep({ item, amountText }: PurchaseStepProps) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const returnTo = search ? `${pathname}?${search}` : pathname;
  return (
    <div className="grid gap-3" data-testid="shopping-list-purchase-step">
      <p>
        <span className="font-medium">{item.product_name}</span>{" "}
        <span className="text-muted-foreground">{amountText}</span>
      </p>
      <Button asChild>
        <Link href={purchaseUrl(item, returnTo)}>Purchase</Link>
      </Button>
    </div>
  );
}

export interface StockAddWorkflowProps {
  /** The items to step through: one ("Add this item to stock") or all product items. */
  readonly items: readonly ShoppingListItemView[];
  /** Whether this is the "Add all list items to stock" run (shows the counter and Skip). */
  readonly all: boolean;
  readonly index: number;
  readonly amountText: (item: ShoppingListItemView) => string;
  readonly onIndexChange: (index: number) => void;
  readonly onBooked: (item: ShoppingListItemView) => void;
  readonly onClose: () => void;
}

export function StockAddWorkflow({
  items,
  all,
  index,
  amountText,
  onIndexChange,
  onBooked,
  onClose,
}: StockAddWorkflowProps) {
  const item = items[index];
  if (!item) return null;
  const next = () => (index + 1 < items.length ? onIndexChange(index + 1) : onClose());
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogTitle>Add this item to stock</DialogTitle>
        {all ? (
          <DialogDescription>
            {sprintf("Adding shopping list item %1$s of %2$s", index + 1, items.length)}
          </DialogDescription>
        ) : (
          <DialogDescription className="sr-only">{item.product_name}</DialogDescription>
        )}
        <PurchaseStep
          item={item}
          amountText={amountText(item)}
          onBooked={() => {
            onBooked(item);
            if (all) next();
            else onClose();
          }}
        />
        {all ? (
          <DialogFooter>
            <Button type="button" onClick={next}>
              Skip
            </Button>
          </DialogFooter>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
