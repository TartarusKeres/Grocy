"use client";
// Owner WP: P5-13
/**
 * The selected recipe's card of the recipes overview (legacy `#selectedRecipeCard`): one tab per
 * recipe when it includes other recipes; per recipe the picture, name, the actions Consume all
 * ingredients / Put missing products on shopping list / Expand to fullscreen / Print, kcal per
 * serving, costs, desired servings (selected recipe only, saved on change) and the Ingredients /
 * Preparation tabs. Fullscreen (`#fullscreen`) and print show ingredients and preparation side by
 * side / one after the other.
 */
import {
  CircleAlertIcon,
  CircleCheckIcon,
  CircleHelpIcon,
  ExpandIcon,
  PrinterIcon,
  RepeatIcon,
  ShoppingCartIcon,
  ShrinkIcon,
  UtensilsIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { showGenericError } from "@/components/grocy/form";
import { NumberInput } from "@/components/grocy/number-input";
import { RichTextContent } from "@/components/grocy/rich-text";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { useFeatureFlag } from "@/components/providers/shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { sprintf } from "@/i18n";
import type { Formatter } from "@/lib/format";
import { cn } from "@/lib/utils";

import { addMissingToShoppingList, consumeRecipe, saveDesiredServings } from "../api";
import { missingIngredientText } from "../status";
import type {
  IngredientLine,
  MissingProduct,
  RecipeDetail,
  RecipesOverviewSettings,
} from "../types";

import { StatusIcon } from "./status-icon";

const COSTS_HINT =
  "Based on the prices of the default consume rule (Opened first, then first due first, then first in first out) for in stock ingredients and on the last price for missing ones";
const SUB_PRODUCT_HINT =
  "The parent product %1$s is currently not in stock, %2$s is the current next sub product based on the default consume rule (Opened first, then first due first, then first in first out)";

function subscribeHash(onChange: () => void): () => void {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export interface RecipePanelProps {
  /** The selected recipe first, then its included recipes. */
  readonly details: readonly RecipeDetail[];
  readonly missingProducts: readonly MissingProduct[];
  readonly settings: RecipesOverviewSettings;
  readonly formatter: Formatter;
  /** Hide "Expand to fullscreen" (the panel is already shown in a dialog). */
  readonly embedded?: boolean;
}

export function RecipePanel({
  details,
  missingProducts,
  settings,
  formatter,
  embedded = false,
}: RecipePanelProps) {
  const [chosen, setFullscreen] = useState<boolean | null>(null);
  // Legacy: the hash `#fullscreen` opens the card full screen.
  const hashFullscreen = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash === "#fullscreen",
    () => false,
  );
  const fullscreen = chosen ?? hashFullscreen;

  const toggleFullscreen = () => {
    const next = !fullscreen;
    setFullscreen(next);
    const url = new URL(window.location.href);
    url.hash = next ? "fullscreen" : "";
    window.history.replaceState(window.history.state, "", url);
  };

  const print = () => {
    if (fullscreen) toggleFullscreen();
    window.print();
  };

  const views = details.map((detail, index) => (
    <RecipeDetailView
      key={detail.id}
      detail={detail}
      isSelected={index === 0}
      missingProducts={missingProducts}
      settings={settings}
      formatter={formatter}
      fullscreen={fullscreen}
      embedded={embedded}
      onToggleFullscreen={toggleFullscreen}
      onPrint={print}
    />
  ));

  return (
    <Card
      data-testid="recipe-panel"
      className={cn(
        "gap-0 overflow-hidden py-0 print:border-0 print:shadow-none",
        fullscreen && "fixed inset-0 z-50 overflow-auto rounded-none",
      )}
    >
      {details.length > 1 ? (
        <Tabs defaultValue={String(details[0]?.id)}>
          <TabsList className="m-2 flex-wrap print:hidden" aria-label="Included recipes">
            {details.map((detail) => (
              <TabsTrigger key={detail.id} value={String(detail.id)}>
                {detail.name}
              </TabsTrigger>
            ))}
          </TabsList>
          {details.map((detail, index) => (
            <TabsContent key={detail.id} value={String(detail.id)}>
              {views[index]}
            </TabsContent>
          ))}
        </Tabs>
      ) : (
        views[0]
      )}
    </Card>
  );
}

interface RecipeDetailViewProps {
  readonly detail: RecipeDetail;
  readonly isSelected: boolean;
  readonly missingProducts: readonly MissingProduct[];
  readonly settings: RecipesOverviewSettings;
  readonly formatter: Formatter;
  readonly fullscreen: boolean;
  readonly embedded: boolean;
  readonly onToggleFullscreen: () => void;
  readonly onPrint: () => void;
}

function RecipeDetailView({
  detail,
  isSelected,
  missingProducts,
  settings,
  formatter,
  fullscreen,
  embedded,
  onToggleFullscreen,
  onPrint,
}: RecipeDetailViewProps) {
  const stockEnabled = useFeatureFlag("STOCK");
  const shoppingListEnabled = useFeatureFlag("SHOPPINGLIST");
  const priceTracking = useFeatureFlag("STOCK_PRICE_TRACKING");
  const hasIngredients = detail.ingredients.length > 0;
  const hasPreparation = !!detail.description;
  const showBoth = fullscreen;

  return (
    <div className="grid gap-4">
      {detail.picture_url ? (
        // Recipe pictures are user uploads served by the files API: no next/image optimisation.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={detail.picture_url} alt="" className="max-h-80 w-full object-cover" />
      ) : null}
      <CardContent className="grid gap-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-2xl font-semibold">{detail.name}</h2>
          <div className="flex flex-wrap items-center gap-1 print:hidden">
            {stockEnabled ? <ConsumeButton detail={detail} /> : null}
            {shoppingListEnabled ? (
              <ShoppingListButton detail={detail} missingProducts={missingProducts} />
            ) : null}
            {embedded ? null : (
              <IconAction
                label={fullscreen ? "Collapse fullscreen" : "Expand to fullscreen"}
                onClick={onToggleFullscreen}
              >
                {fullscreen ? <ShrinkIcon /> : <ExpandIcon />}
              </IconAction>
            )}
            <IconAction label="Print" onClick={onPrint}>
              <PrinterIcon />
            </IconAction>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {detail.calories !== null && detail.calories > 0 ? (
            <Stat
              label={formatter.options.energyUnit}
              hint="per serving"
              value={formatter.energy(detail.calories)}
            />
          ) : null}
          {priceTracking ? (
            <Stat
              label="Costs"
              hint={COSTS_HINT}
              value={
                <>
                  {formatter.currency(detail.costs ?? 0)}
                  {detail.prices_incomplete ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          className="ml-1 align-middle text-destructive"
                          aria-label="No price information is available for at least one ingredient"
                        >
                          <CircleAlertIcon className="size-4" aria-hidden="true" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent>
                        No price information is available for at least one ingredient
                      </TooltipContent>
                    </Tooltip>
                  ) : null}
                </>
              }
            />
          ) : null}
          {isSelected ? <DesiredServings detail={detail} formatter={formatter} /> : null}
        </div>

        <Tabs defaultValue={hasIngredients ? "ingredients" : "preparation"}>
          {showBoth ? null : (
            <TabsList className="print:hidden">
              {hasIngredients ? <TabsTrigger value="ingredients">Ingredients</TabsTrigger> : null}
              {hasPreparation ? <TabsTrigger value="preparation">Preparation</TabsTrigger> : null}
            </TabsList>
          )}
          <div className={cn(showBoth && "grid gap-6 md:grid-cols-[1fr_2fr]")}>
            {hasIngredients ? (
              <TabsContent
                value="ingredients"
                forceMount
                className={cn(!showBoth && "data-[state=inactive]:hidden print:block!")}
              >
                <h3 className={cn("mb-2 text-xl font-semibold", !showBoth && "hidden print:block")}>
                  Ingredients
                </h3>
                <IngredientList
                  ingredients={detail.ingredients}
                  settings={settings}
                  formatter={formatter}
                  stockEnabled={stockEnabled}
                  priceTracking={priceTracking}
                />
              </TabsContent>
            ) : null}
            <TabsContent
              value="preparation"
              forceMount
              className={cn(!showBoth && "data-[state=inactive]:hidden print:block!")}
            >
              {hasPreparation ? (
                <>
                  <h3
                    className={cn("mb-2 text-xl font-semibold", !showBoth && "hidden print:block")}
                  >
                    Preparation
                  </h3>
                  <RichTextContent html={detail.description} />
                </>
              ) : null}
            </TabsContent>
          </div>
        </Tabs>
      </CardContent>
    </div>
  );
}

function IconAction({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={label}
          disabled={disabled}
          onClick={onClick}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function Hint({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" className="text-muted-foreground print:hidden" aria-label={text}>
          <CircleHelpIcon className="size-3.5" aria-hidden="true" />
        </button>
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">{text}</TooltipContent>
    </Tooltip>
  );
}

function Stat({ label, hint, value }: { label: string; hint: string; value: ReactNode }) {
  return (
    <div className="grid content-start gap-1">
      <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
        {label}
        <Hint text={hint} />
      </span>
      <span className="text-xl font-semibold">{value}</span>
    </div>
  );
}

function ConsumeButton({ detail }: { detail: RecipeDetail }) {
  const confirm = useConfirm();
  const router = useRouter();
  const consume = async () => {
    const ok = await confirm({
      title: sprintf(
        'Are you sure you want to consume all ingredients needed by recipe "%s" (ingredients marked with "only check if any amount is in stock" will be ignored)?',
        detail.name,
      ),
      description:
        "(For ingredients that are only partially in stock, the in stock amount will be consumed.)",
      confirmLabel: "Yes",
      cancelLabel: "No",
    });
    if (!ok) return;
    try {
      await consumeRecipe(detail.id);
      toast.success(
        sprintf('Removed all in stock ingredients needed by recipe "%s" from stock', detail.name),
      );
      router.refresh();
    } catch (error) {
      showGenericError("A server error occured while processing your request", error);
    }
  };
  return (
    <IconAction
      label="Consume all ingredients needed by this recipe"
      onClick={() => void consume()}
    >
      <UtensilsIcon />
    </IconAction>
  );
}

function ShoppingListButton({
  detail,
  missingProducts,
}: {
  detail: RecipeDetail;
  missingProducts: readonly MissingProduct[];
}) {
  const confirm = useConfirm();
  const router = useRouter();
  // Unticked products are left out (legacy checkboxes in the confirm); a ref so the confirm's
  // content can change the set while the dialog is open.
  const excluded = useRef(new Set<number>());
  const add = async () => {
    excluded.current = new Set();
    const ok = await confirm({
      title: sprintf(
        'Are you sure you want to put all missing ingredients for recipe "%s" on the shopping list?',
        detail.name,
      ),
      description:
        missingProducts.length > 0 ? (
          <MissingProductsChecklist products={missingProducts} excluded={excluded.current} />
        ) : undefined,
      confirmLabel: "Yes",
      cancelLabel: "No",
    });
    if (!ok) return;
    try {
      await addMissingToShoppingList(detail.id, [...excluded.current]);
      router.refresh();
    } catch (error) {
      showGenericError("A server error occured while processing your request", error);
    }
  };
  return (
    <IconAction
      label="Put missing products on shopping list"
      disabled={detail.need_fulfilled_with_shopping_list}
      onClick={() => void add()}
    >
      <ShoppingCartIcon />
    </IconAction>
  );
}

function MissingProductsChecklist({
  products,
  excluded,
}: {
  products: readonly MissingProduct[];
  excluded: Set<number>;
}) {
  const [, rerender] = useState(0);
  return (
    <span className="mt-2 grid gap-2">
      <span>Uncheck ingredients to not put them on the shopping list:</span>
      {products.map((product, index) => {
        const id = `missing-product-${index}`;
        return (
          <span key={id} className="flex items-center gap-2">
            <Checkbox
              id={id}
              checked={!excluded.has(product.product_id)}
              onCheckedChange={(checked) => {
                if (checked === true) excluded.delete(product.product_id);
                else excluded.add(product.product_id);
                rerender((n) => n + 1);
              }}
            />
            <Label htmlFor={id}>{product.name}</Label>
          </span>
        );
      })}
    </span>
  );
}

function DesiredServings({ detail, formatter }: { detail: RecipeDetail; formatter: Formatter }) {
  const router = useRouter();
  const [value, setValue] = useState<number | null>(detail.desired_servings);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const min = 1 / 10 ** formatter.options.decimalPlacesAmounts;

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const change = (next: number | null) => {
    setValue(next);
    if (timer.current) clearTimeout(timer.current);
    if (next === null || Number.isNaN(next) || next < min) return;
    timer.current = setTimeout(() => {
      saveDesiredServings(detail.id, next)
        .then(() => router.refresh())
        .catch((error: unknown) => showGenericError("Error while saving", error));
    }, 500);
  };

  return (
    <div className="grid content-start gap-1 print:hidden">
      <Label htmlFor="servings-scale" className="text-sm font-normal text-muted-foreground">
        Desired servings
      </Label>
      <NumberInput id="servings-scale" kind="amount" min={min} value={value} onChange={change} />
    </div>
  );
}

function IngredientList({
  ingredients,
  settings,
  formatter,
  stockEnabled,
  priceTracking,
}: {
  ingredients: readonly IngredientLine[];
  settings: RecipesOverviewSettings;
  formatter: Formatter;
  stockEnabled: boolean;
  priceTracking: boolean;
}) {
  const [done, setDone] = useState<ReadonlySet<number>>(new Set());
  const toggle = (id: number) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const layout = useMemo(
    () => ingredientLayout(ingredients, settings.groupByProductGroup),
    [ingredients, settings.groupByProductGroup],
  );

  return (
    <ul className="grid gap-0 divide-y" aria-label="Ingredients">
      {layout.map(({ line, ingredientHeading, productHeading, productHeadingIndented, indent }) => {
        const headings: ReactNode[] = [];
        if (ingredientHeading !== null) {
          headings.push(
            <li key="ig" className="border-0 pt-3 pb-1 text-base font-bold">
              {ingredientHeading}
            </li>,
          );
        }
        if (productHeading !== null) {
          headings.push(
            <li
              key="pg"
              className={cn(
                "border-0 pt-2 pb-1 text-sm font-bold",
                productHeadingIndented && "ml-3",
              )}
            >
              {productHeading}
            </li>,
          );
        }
        const isDone = done.has(line.recipe_pos_id);
        return (
          <Fragment key={line.recipe_pos_id}>
            {headings}
            <li
              data-testid="recipe-ingredient"
              className={cn("py-2", indent, isDone && "text-muted-foreground line-through")}
            >
              <div className="flex flex-wrap items-start gap-x-2 gap-y-1">
                {settings.showIngredientCheckbox ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Mark this item as done"
                    aria-pressed={isDone}
                    className="print:hidden"
                    onClick={() => toggle(line.recipe_pos_id)}
                  >
                    <CircleCheckIcon className="text-primary" aria-hidden="true" />
                  </Button>
                ) : null}
                <div className="min-w-0 flex-1">
                  {line.product_active ? null : (
                    <div className="text-xs text-muted-foreground italic">Disabled</div>
                  )}
                  {/* Slot: the product card dialog (P4-07) opens from the product name. */}
                  <span className={dueScoreClass(line.due_score)}>
                    {line.variable_amount ?? (
                      <>
                        {formatter.quantityAmount(line.amount)} {line.unit_name}
                      </>
                    )}{" "}
                    {line.product_name}
                  </span>{" "}
                  {stockEnabled ? (
                    <span className="text-sm print:hidden">
                      <StatusIcon status={line.status} />{" "}
                      {line.status === "Xenoughinstock"
                        ? `Enough in stock (${formatter.quantityAmount(line.stock_amount)} ${line.stock_unit_name})`
                        : missingIngredientText(line.missing_amount, line.amount_on_shopping_list)}
                    </span>
                  ) : null}
                  {line.effective_product_name !== null ? (
                    <div className="text-sm text-muted-foreground print:hidden">
                      <RepeatIcon className="inline size-3.5" aria-hidden="true" />{" "}
                      <span
                        title={sprintf(
                          SUB_PRODUCT_HINT,
                          line.product_name,
                          line.effective_product_name,
                        )}
                      >
                        {line.effective_product_name}
                      </span>
                    </div>
                  ) : null}
                  {line.variable_amount !== null ? (
                    <div className="text-xs text-muted-foreground italic">Variable amount</div>
                  ) : null}
                  {line.note ? (
                    <div className="text-sm whitespace-pre-line text-muted-foreground">
                      {line.note}
                    </div>
                  ) : null}
                </div>
                <div className="flex gap-2 text-sm italic">
                  <span>{formatter.energy(line.calories ?? 0)}</span>
                  {priceTracking ? <span>{formatter.currency(line.costs ?? 0)}</span> : null}
                </div>
              </div>
            </li>
          </Fragment>
        );
      })}
    </ul>
  );
}

interface IngredientLayoutItem {
  readonly line: IngredientLine;
  readonly ingredientHeading: string | null;
  readonly productHeading: string | null;
  readonly productHeadingIndented: boolean;
  readonly indent: string;
}

/**
 * Legacy headings: an ingredient group heading when the group changes, then (setting) a product
 * group heading when it changes; the indent grows once a heading of that kind was shown.
 */
export function ingredientLayout(
  ingredients: readonly IngredientLine[],
  groupByProductGroup: boolean,
): IngredientLayoutItem[] {
  let lastIngredientGroup: string | null | undefined;
  let lastProductGroup: string | null | undefined;
  let hasIngredientGroups = false;
  let hasProductGroups = false;
  return ingredients.map((line) => {
    let ingredientHeading: string | null = null;
    let productHeading: string | null = null;
    if (line.ingredient_group !== lastIngredientGroup && line.ingredient_group) {
      hasIngredientGroups = true;
      ingredientHeading = line.ingredient_group;
    }
    if (groupByProductGroup && line.product_group !== lastProductGroup && line.product_group) {
      hasProductGroups = true;
      productHeading = line.product_group;
    }
    lastIngredientGroup = line.ingredient_group;
    lastProductGroup = line.product_group;
    const indent =
      hasIngredientGroups && hasProductGroups
        ? "ml-6"
        : hasIngredientGroups || hasProductGroups
          ? "ml-3"
          : "";
    return {
      line,
      ingredientHeading,
      productHeading,
      productHeadingIndented: hasIngredientGroups,
      indent,
    };
  });
}

/** Legacy `due_score` colours: 20 expired, 10 overdue, 1 due soon. */
function dueScoreClass(score: number): string | undefined {
  if (score === 20) return "text-destructive";
  if (score === 10) return "text-muted-foreground";
  if (score === 1) return "text-warning-text";
  return undefined;
}
