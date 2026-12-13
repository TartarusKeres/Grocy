"use client";
// Owner WP: P5-15
/**
 * One meal plan entry (legacy FullCalendar `eventRender` of `mealplan.js`): recipe, product or note
 * card with its actions. Done entries are struck through. Cards are draggable to another day or
 * section (new: legacy has no drag & drop).
 */
import {
  CheckIcon,
  CircleCheckIcon,
  CircleXIcon,
  PencilIcon,
  ShoppingCartIcon,
  TrashIcon,
  Undo2Icon,
  UtensilsIcon,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { basePath } from "@/client/api";
import { Button } from "@/components/ui/button";
import { __n, sprintf } from "@/i18n";
import {
  formatCurrency,
  formatEnergy,
  formatQuantityAmount,
  type FormatOptions,
} from "@/lib/format";
import { cn } from "@/lib/utils";

import type { MealPlanEntryView } from "../types";

/** MIME type of a dragged entry (its id as text). */
export const ENTRY_DRAG_TYPE = "application/x-grocy-meal-plan-entry";

export interface EntryCardFlags {
  readonly stock: boolean;
  readonly shoppingList: boolean;
  readonly priceTracking: boolean;
}

export interface EntryCardActions {
  edit(view: MealPlanEntryView): void;
  remove(view: MealPlanEntryView): void;
  setDone(view: MealPlanEntryView, done: boolean): void;
  displayRecipe(view: MealPlanEntryView): void;
  consumeRecipe(view: MealPlanEntryView): void;
  recipeMissingToShoppingList(view: MealPlanEntryView): void;
  consumeProduct(view: MealPlanEntryView): void;
}

function IconAction({
  label,
  onClick,
  href,
  disabled,
  tone = "outline",
  children,
}: {
  label: string;
  onClick?: () => void;
  href?: string;
  disabled?: boolean;
  tone?: "outline" | "destructive";
  children: ReactNode;
}) {
  const className = cn(tone === "destructive" && "text-destructive hover:text-destructive");
  if (href && !disabled) {
    return (
      <Button asChild variant="outline" size="icon-sm" className={className} title={label}>
        <Link href={href} aria-label={label}>
          {children}
        </Link>
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      className={className}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function Picture({ group, fileName }: { group: string; fileName: string | null }) {
  const [failed, setFailed] = useState(false);
  if (!fileName || failed) return null;
  const src = `${basePath}/api/files/${group}/${btoa(fileName)}?force_serve_as=picture&best_fit_width=400`;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- served by the files API, resized there
    <img
      src={src}
      alt=""
      loading="lazy"
      // An error before hydration fires no React event: check the loaded state on mount too.
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFailed(true);
      }}
      onError={() => setFailed(true)}
      className="mx-auto mb-1 aspect-square w-16 rounded-full object-cover print:hidden"
    />
  );
}

export interface EntryCardProps {
  readonly view: MealPlanEntryView;
  readonly flags: EntryCardFlags;
  readonly actions: EntryCardActions;
  readonly formatOptions: FormatOptions;
  readonly busy?: boolean;
}

export function EntryCard({ view, flags, actions, formatOptions, busy }: EntryCardProps) {
  const { entry, recipe, product } = view;
  const done = entry.done === 1;
  const titleClass = cn("font-medium break-words", done && "text-muted-foreground line-through");
  const doneButton = done ? (
    <IconAction label="Mark this item as undone" onClick={() => actions.setDone(view, false)}>
      <Undo2Icon />
    </IconAction>
  ) : (
    <IconAction label="Mark this item as done" onClick={() => actions.setDone(view, true)}>
      <CheckIcon />
    </IconAction>
  );
  const editDelete = (
    <>
      <IconAction label="Edit this item" onClick={() => actions.edit(view)}>
        <PencilIcon />
      </IconAction>
      <IconAction label="Delete this item" tone="destructive" onClick={() => actions.remove(view)}>
        <TrashIcon />
      </IconAction>
    </>
  );

  let body: ReactNode;
  let label: string;
  if (recipe) {
    label = recipe.name;
    const perServing =
      recipe.calories === null ? null : recipe.calories / (entry.recipe_servings || 1);
    body = (
      <>
        <Picture group="recipepictures" fileName={recipe.picture_file_name} />
        <button
          type="button"
          className={cn(titleClass, "cursor-pointer text-left hover:underline")}
          title="Display recipe"
          onClick={() => actions.displayRecipe(view)}
        >
          {recipe.name}
        </button>
        <p className="text-xs text-muted-foreground">
          {__n(entry.recipe_servings, "%s serving", "%s servings")}
        </p>
        {flags.stock ? (
          <p className="flex items-center gap-1 text-xs">
            {recipe.needFulfilled ? (
              <CircleCheckIcon className="size-3.5 text-success" aria-hidden />
            ) : (
              <CircleXIcon className="size-3.5 text-destructive" aria-hidden />
            )}
            {recipe.needFulfilled ? "Enough in stock" : "Not enough in stock"}
          </p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          {flags.priceTracking ? `${formatCurrency(recipe.costs ?? 0, formatOptions)} / ` : ""}
          {formatEnergy(perServing ?? 0, formatOptions)} per serving
        </p>
        <div className="mt-1 flex flex-wrap gap-1 print:hidden">
          {editDelete}
          {flags.stock && recipe.shadowRecipeId !== null ? (
            <IconAction
              label="Consume all ingredients needed by this recipe"
              disabled={busy}
              onClick={() => actions.consumeRecipe(view)}
            >
              <UtensilsIcon />
            </IconAction>
          ) : null}
          {flags.stock && flags.shoppingList ? (
            <IconAction
              label="Put missing products on shopping list"
              disabled={busy || recipe.needFulfilledWithShoppingList}
              onClick={() => actions.recipeMissingToShoppingList(view)}
            >
              <ShoppingCartIcon />
            </IconAction>
          ) : null}
          {doneButton}
        </div>
      </>
    );
  } else if (product) {
    label = product.name;
    const unit = __n(
      entry.product_amount,
      product.qu_stock.name,
      product.qu_stock.name_plural,
      true,
    );
    const amountText = `${formatQuantityAmount(entry.product_amount, formatOptions)} ${unit}`;
    const enough = product.stock_amount_aggregated >= entry.product_amount;
    body = (
      <>
        <Picture group="productpictures" fileName={product.picture_file_name} />
        <p className={titleClass}>{product.name}</p>
        <p className="text-xs text-muted-foreground">{amountText}</p>
        {flags.stock ? (
          <p className="flex items-center gap-1 text-xs">
            {enough ? (
              <CircleCheckIcon className="size-3.5 text-success" aria-hidden />
            ) : (
              <CircleXIcon className="size-3.5 text-destructive" aria-hidden />
            )}
            {enough ? "Enough in stock" : "Not enough in stock"}
          </p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          {flags.priceTracking
            ? `${formatCurrency((product.last_price ?? 0) * entry.product_amount, formatOptions)} / `
            : ""}
          {formatEnergy(product.calories ?? 0, formatOptions)}
        </p>
        <div className="mt-1 flex flex-wrap gap-1 print:hidden">
          {editDelete}
          {flags.stock ? (
            <IconAction
              label={sprintf("Consume %1$s of %2$s", amountText, product.name)}
              disabled={busy || !enough}
              onClick={() => actions.consumeProduct(view)}
            >
              <UtensilsIcon />
            </IconAction>
          ) : null}
          {flags.stock && flags.shoppingList ? (
            <IconAction
              label="Add to shopping list"
              disabled={enough}
              href={`/shoppinglistitem/new?updateexistingproduct&list=1&product=${product.id}&amount=${entry.product_amount}`}
            >
              <ShoppingCartIcon />
            </IconAction>
          ) : null}
          {doneButton}
        </div>
      </>
    );
  } else {
    label = entry.note ?? "";
    body = (
      <>
        <p className={cn(titleClass, "whitespace-pre-wrap")}>{entry.note}</p>
        <div className="mt-1 flex flex-wrap gap-1 print:hidden">
          {editDelete}
          {doneButton}
        </div>
      </>
    );
  }

  return (
    <article
      aria-label={label}
      data-testid="meal-plan-entry"
      data-entry-id={entry.id}
      data-done={done ? "true" : "false"}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData(ENTRY_DRAG_TYPE, String(entry.id));
        event.dataTransfer.effectAllowed = "move";
      }}
      className="grid cursor-grab gap-0.5 rounded-md border bg-card p-2 text-center text-sm shadow-xs active:cursor-grabbing [&>div]:justify-center"
    >
      {body}
    </article>
  );
}
