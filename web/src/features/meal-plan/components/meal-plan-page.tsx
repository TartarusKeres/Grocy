"use client";
// Owner WP: P5-15
/**
 * The meal plan (legacy `mealplan` view + `mealplan.js`): a week (or day) grid, one row per meal
 * plan section with entries in the loaded range, one column per day. Replaces FullCalendar with a
 * plain CSS grid. Every write refreshes the server data (legacy reloads the page).
 *
 * - Header: Print, Configure sections; range title, week costs with "Put missing products on
 *   shopping list" / "Consume all ingredients needed by this weeks recipes or products"; Week / Day,
 *   previous, Today, next (written to the URL as `start` and `days=0`).
 * - Day header: Add recipe, menu Add note / Add product / Copy this day, "<costs> / <kcal> per day".
 * - Below 768 px the day view is used (legacy switches FullCalendar to agendaDay).
 * - Entries can be dragged to another day or section (new).
 */
import {
  CalendarCogIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
  PrinterIcon,
  ShoppingCartIcon,
  UtensilsIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type DragEvent } from "react";
import { toast } from "sonner";

import { showGenericError } from "@/components/grocy/form";
import { PageHeader, showBookingToast } from "@/components/grocy/page-templates";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { useFeatureFlag } from "@/components/providers/shell";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useIsMobile } from "@/components/ui/use-mobile";
import { __n, sprintf } from "@/i18n";
import { formatCurrency, formatEnergy, formatQuantityAmount } from "@/lib/format";
import { cn } from "@/lib/utils";

import {
  addMissingToShoppingList,
  consumeProduct,
  consumeRecipe,
  deleteObject,
  saveObject,
  setDesiredServings,
  setEntryDone,
  undoTransaction,
} from "../api";
import type { MealPlanPageProps } from "../server/meal-plan";
import type { MealPlanSummary } from "../types";
import { addDays, dayHeader, mealPlanHref, rangeTitle, visibleDays } from "../week";

import {
  CopyDayDialog,
  NoteEntryDialog,
  ProductEntryDialog,
  RecipeEntryDialog,
  type EntryTarget,
} from "./entry-dialogs";
import { ENTRY_DRAG_TYPE, EntryCard, type EntryCardActions } from "./entry-card";

const SAVE_ERROR = "Error while saving, probably this item already exists";
const SERVER_ERROR = "A server error occured while processing your request";
export const MISSING_CONFIRM =
  'Are you sure you want to put all missing ingredients for recipe "%s" on the shopping list?';
export const CONSUME_CONFIRM =
  'Are you sure you want to consume all ingredients needed by recipe "%s" (ingredients marked with "only check if any amount is in stock" will be ignored)?';
/** Ids of the day and section headers; each cell is described by both (FIX-008 A2). */
const dayHeaderId = (day: string) => `mealplan-day-${day}`;
const sectionHeaderId = (sectionId: number) => `mealplan-section-${sectionId}`;

const CONSUME_CONFIRM_DETAIL =
  "(For ingredients that are only partially in stock, the in stock amount will be consumed.)";

type DialogState =
  | { readonly kind: "recipe" | "note" | "product"; readonly target: EntryTarget }
  | { readonly kind: "copy"; readonly day: string }
  | null;

export function MealPlanPage(props: MealPlanPageProps) {
  const {
    start,
    today,
    firstDayOfWeek,
    rowSections,
    sections,
    entries,
    daySummaries,
    weekSummary,
    recipes,
    products,
    formatOptions,
  } = props;
  const router = useRouter();
  const confirm = useConfirm();
  const isMobile = useIsMobile();
  const flags = {
    stock: useFeatureFlag("STOCK"),
    shoppingList: useFeatureFlag("SHOPPINGLIST"),
    priceTracking: useFeatureFlag("STOCK_PRICE_TRACKING"),
  };
  const dayView = props.dayView || isMobile;
  const days = useMemo(
    () => visibleDays(start, firstDayOfWeek, dayView),
    [start, firstDayOfWeek, dayView],
  );
  const [dialog, setDialog] = useState<DialogState>(null);
  const [busy, setBusy] = useState(false);
  const [dropTarget, setDropTarget] = useState<string | null>(null);

  const refresh = () => router.refresh();

  /** Runs a write; on failure shows the legacy error toast. */
  const run = async (action: () => Promise<unknown>, errorTitle = SAVE_ERROR) => {
    setBusy(true);
    try {
      await action();
      return true;
    } catch (error) {
      showGenericError(errorTitle, error);
      return false;
    } finally {
      setBusy(false);
      refresh();
    }
  };

  const actions: EntryCardActions = {
    edit: (view) =>
      setDialog({ kind: view.entry.type, target: { mode: "edit", entry: view.entry } }),
    // Legacy deletes without a confirmation.
    remove: (view) => void run(() => deleteObject("meal_plan", view.entry.id)),
    setDone: (view, done) => void run(() => setEntryDone(view.entry.id, done)),
    displayRecipe: (view) => {
      const recipe = view.recipe;
      if (!recipe) return;
      void (async () => {
        try {
          await setDesiredServings(recipe.id, view.entry.recipe_servings);
        } catch (error) {
          showGenericError(SAVE_ERROR, error);
          return;
        }
        router.push(`/recipes?recipe=${recipe.id}`);
      })();
    },
    consumeRecipe: (view) => {
      const recipe = view.recipe;
      if (!recipe || recipe.shadowRecipeId === null) return;
      const shadowId = recipe.shadowRecipeId;
      void (async () => {
        const ok = await confirm({
          title: sprintf(CONSUME_CONFIRM, recipe.name),
          description: CONSUME_CONFIRM_DETAIL,
        });
        if (!ok) return;
        const done = await run(async () => {
          await consumeRecipe(shadowId);
          await setEntryDone(view.entry.id, true);
        }, SERVER_ERROR);
        if (done) {
          toast.success(
            sprintf(
              'Removed all in stock ingredients needed by recipe "%s" from stock',
              recipe.name,
            ),
          );
        }
      })();
    },
    recipeMissingToShoppingList: (view) => {
      const recipe = view.recipe;
      if (!recipe) return;
      void (async () => {
        const ok = await confirm({ title: sprintf(MISSING_CONFIRM, recipe.name) });
        if (!ok) return;
        await run(async () => {
          // Legacy sets desired_servings so recipes_resolved resolves for the planned servings.
          await setDesiredServings(recipe.id, view.entry.recipe_servings);
          await addMissingToShoppingList(recipe.id);
        });
      })();
    },
    consumeProduct: (view) => {
      const product = view.product;
      if (!product) return;
      const amount = view.entry.product_amount;
      let transactionId: string | null = null;
      void (async () => {
        const done = await run(async () => {
          transactionId = await consumeProduct(product.id, amount);
          await setEntryDone(view.entry.id, true);
        });
        if (!done) return;
        const unit = __n(amount, product.qu_stock.name, product.qu_stock.name_plural, true);
        const id = transactionId;
        showBookingToast({
          message: sprintf(
            "Removed %1$s of %2$s from stock",
            `${formatQuantityAmount(amount, formatOptions)} ${unit}`,
            product.name,
          ),
          onUndo: id ? () => undoTransaction(id) : undefined,
          undoneMessage: "Transaction successfully undone",
          afterUndo: refresh,
        });
      })();
    },
  };

  const weekMissing = (summary: MealPlanSummary) =>
    void (async () => {
      const ok = await confirm({ title: sprintf(MISSING_CONFIRM, summary.name) });
      if (ok) await run(() => addMissingToShoppingList(summary.recipeId));
    })();

  const weekConsume = (summary: MealPlanSummary) =>
    void (async () => {
      const ok = await confirm({
        title: sprintf(CONSUME_CONFIRM, summary.name),
        description: CONSUME_CONFIRM_DETAIL,
      });
      if (!ok) return;
      const done = await run(() => consumeRecipe(summary.recipeId), SERVER_ERROR);
      if (done) {
        toast.success(
          sprintf(
            'Removed all in stock ingredients needed by recipe "%s" from stock',
            summary.name,
          ),
        );
      }
    })();

  const closeDialog = (saved: boolean) => {
    setDialog(null);
    if (saved) refresh();
  };

  const onDrop = (event: DragEvent, day: string, sectionId: number) => {
    event.preventDefault();
    setDropTarget(null);
    const id = Number(event.dataTransfer.getData(ENTRY_DRAG_TYPE));
    const view = entries.find((e) => e.entry.id === id);
    if (!view || (view.entry.day === day && view.entry.section_id === sectionId)) return;
    void run(() => saveObject("meal_plan", id, { day, section_id: sectionId }));
  };

  const step = dayView ? 1 : 7;
  const navHref = (offset: number) => mealPlanHref(addDays(days[0]!, offset), props.dayView);

  return (
    <div className="grid gap-4" data-testid="meal-plan">
      <PageHeader
        title="Meal plan"
        actions={
          <>
            <Button type="button" variant="outline" size="lg" onClick={() => window.print()}>
              <PrinterIcon />
              Print
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/mealplansections">
                <CalendarCogIcon />
                Configure sections
              </Link>
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-medium" data-testid="meal-plan-range">
          {rangeTitle(days)}
        </h2>
        {weekSummary ? (
          <div className="flex items-center gap-1 text-sm" data-testid="meal-plan-week">
            {flags.priceTracking ? (
              <span>
                Week costs: <strong>{formatCurrency(weekSummary.costs ?? 0, formatOptions)}</strong>
              </span>
            ) : null}
            {flags.stock && flags.shoppingList ? (
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Put missing products on shopping list"
                title="Put missing products on shopping list"
                className="print:hidden"
                disabled={busy || weekSummary.needFulfilledWithShoppingList}
                onClick={() => weekMissing(weekSummary)}
              >
                <ShoppingCartIcon />
              </Button>
            ) : null}
            {flags.stock ? (
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Consume all ingredients needed by this weeks recipes or products"
                title="Consume all ingredients needed by this weeks recipes or products"
                className="print:hidden"
                disabled={busy}
                onClick={() => weekConsume(weekSummary)}
              >
                <UtensilsIcon />
              </Button>
            ) : null}
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {isMobile ? null : (
            <ToggleGroup
              type="single"
              variant="outline"
              value={props.dayView ? "day" : "week"}
              onValueChange={(value) => {
                if (value) router.push(mealPlanHref(start, value === "day"));
              }}
              aria-label="View"
            >
              <ToggleGroupItem value="week">Week</ToggleGroupItem>
              <ToggleGroupItem value="day">Day</ToggleGroupItem>
            </ToggleGroup>
          )}
          <Button asChild variant="outline" size="icon">
            <Link href={navHref(-step)} aria-label="Previous" title="Previous">
              <ChevronLeftIcon />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={mealPlanHref(today, props.dayView)}>Today</Link>
          </Button>
          <Button asChild variant="outline" size="icon">
            <Link href={navHref(step)} aria-label="Next" title="Next">
              <ChevronRightIcon />
            </Link>
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div
          role="grid"
          aria-label="Meal plan"
          className="grid min-w-full gap-px rounded-md border bg-border"
          style={{
            gridTemplateColumns: `minmax(5rem, auto) repeat(${days.length}, minmax(${dayView ? "12rem" : "9rem"}, 1fr))`,
          }}
        >
          <div role="row" className="contents">
            <div role="columnheader" className="bg-muted">
              <span className="sr-only">Section</span>
            </div>
            {days.map((day) => {
              const summary = daySummaries[day];
              return (
                <div
                  key={day}
                  role="columnheader"
                  data-date={day}
                  className={cn(
                    "grid content-start gap-1 bg-muted p-2 text-center text-sm",
                    day === today && "bg-primary/10",
                  )}
                >
                  <span id={dayHeaderId(day)} className="font-medium">
                    {dayHeader(day)}
                  </span>
                  <div className="flex justify-center print:hidden">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      className="rounded-r-none"
                      aria-label={`Add recipe on ${day}`}
                      title="Add recipe"
                      onClick={() => setDialog({ kind: "recipe", target: { mode: "add", day } })}
                    >
                      <PlusIcon />
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-sm"
                          className="-ml-px rounded-l-none"
                          aria-label={`More actions for ${day}`}
                        >
                          <ChevronDownIcon />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="start">
                        <DropdownMenuItem
                          onSelect={() => setDialog({ kind: "note", target: { mode: "add", day } })}
                        >
                          Add note
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onSelect={() =>
                            setDialog({ kind: "product", target: { mode: "add", day } })
                          }
                        >
                          Add product
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={() => setDialog({ kind: "copy", day })}>
                          Copy this day
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  {summary ? (
                    <span
                      className={cn(
                        "border-t pt-1 text-xs",
                        day === today ? "text-foreground/80" : "text-muted-foreground",
                      )}
                    >
                      {flags.priceTracking
                        ? `${formatCurrency(summary.costs ?? 0, formatOptions)} / `
                        : ""}
                      {formatEnergy(summary.calories ?? 0, formatOptions)} per day
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>
          {rowSections.map((section) => (
            <div role="row" key={section.id} className="contents" data-section-id={section.id}>
              <div
                role="rowheader"
                className="grid content-center bg-muted p-2 text-center text-sm font-medium"
              >
                <span id={sectionHeaderId(section.id)}>{section.name}</span>
                {section.time_info ? (
                  <span className="text-xs font-normal text-muted-foreground">
                    {section.time_info}
                  </span>
                ) : null}
              </div>
              {days.map((day) => {
                const cellKey = `${day}|${section.id}`;
                const cellEntries = entries.filter(
                  (e) => e.entry.day.slice(0, 10) === day && e.entry.section_id === section.id,
                );
                return (
                  <div
                    key={day}
                    role="gridcell"
                    aria-describedby={`${sectionHeaderId(section.id)} ${dayHeaderId(day)}`}
                    data-date={day}
                    className={cn(
                      "grid min-h-16 content-start gap-2 bg-background p-1.5",
                      dropTarget === cellKey && "bg-accent",
                    )}
                    onDragOver={(event) => {
                      if (!event.dataTransfer.types.includes(ENTRY_DRAG_TYPE)) return;
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "move";
                      if (dropTarget !== cellKey) setDropTarget(cellKey);
                    }}
                    onDragLeave={() => setDropTarget((t) => (t === cellKey ? null : t))}
                    onDrop={(event) => onDrop(event, day, section.id)}
                  >
                    {cellEntries.map((view) => (
                      <EntryCard
                        key={view.entry.id}
                        view={view}
                        flags={flags}
                        actions={actions}
                        formatOptions={formatOptions}
                        busy={busy}
                      />
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {dialog?.kind === "recipe" ? (
        <RecipeEntryDialog
          target={dialog.target}
          sections={sections}
          recipes={recipes}
          onClose={closeDialog}
        />
      ) : null}
      {dialog?.kind === "note" ? (
        <NoteEntryDialog target={dialog.target} sections={sections} onClose={closeDialog} />
      ) : null}
      {dialog?.kind === "product" ? (
        <ProductEntryDialog
          target={dialog.target}
          sections={sections}
          products={products}
          onClose={closeDialog}
        />
      ) : null}
      {dialog?.kind === "copy" ? <CopyDayDialog day={dialog.day} onClose={closeDialog} /> : null}
    </div>
  );
}
