// Owner WP: P5-14
"use client";

/**
 * Edit-mode sections of the recipe form: "Ingredients list", "Included recipes" (with the
 * included recipe dialog) and "Grocycode". The ingredient form is a page that returns here
 * (decision `p5-14-ingredient-form-as-page`); before leaving or opening the dialog the recipe
 * form is saved like legacy (`onBeforeChange`).
 */
import { EyeIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { z } from "zod";

import {
  DataTable,
  type DataTableColumn,
  type DataTableRowAction,
} from "@/components/grocy/data-table";
import {
  GrocyForm,
  NumberField,
  SubmitButton,
  showGenericError,
  useGrocyForm,
} from "@/components/grocy/form";
import { EditFooter, EditPage, EditSection } from "@/components/grocy/page-templates";
import { RecipePicker } from "@/components/grocy/pickers";
import { defaultMinAmount } from "@/components/grocy/product-amount-picker";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { __n, sprintf } from "@/i18n";
import { formatQuantityAmount } from "@/lib/format";

import { deleteObject, saveObject } from "../api";
import type { IngredientListRow, NestingListRow, RecipeFormData, RecipeRow } from "../types";

function SectionHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
      <CardTitle>
        <h2>{title}</h2>
      </CardTitle>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </CardHeader>
  );
}

const INGREDIENT_SORT = [{ id: "product", desc: false }] as const;
const NESTING_SORT = [{ id: "recipe", desc: false }] as const;

const nestingSchema = z.object({
  includes_recipe_id: z.number().nullable(),
  includes_servings: z.number().nullable(),
});
type NestingValues = z.infer<typeof nestingSchema>;

/** Legacy `#recipe-include-editform-modal`. */
function IncludedRecipeDialog({
  recipeId,
  recipes,
  nesting,
  minAmount,
  onClose,
}: {
  recipeId: number;
  recipes: RecipeFormData["recipes"];
  nesting: NestingListRow | null;
  minAmount: number;
  onClose: (saved: boolean) => void;
}) {
  const form = useGrocyForm<NestingValues>({
    schema: nestingSchema,
    defaultValues: {
      includes_recipe_id: nesting?.includes_recipe_id ?? null,
      includes_servings: nesting?.servings ?? 1,
    },
  });
  return (
    <EditPage
      mode="dialog"
      open
      onOpenChange={(open) => !open && onClose(false)}
      title={nesting ? "Edit included recipe" : "Add included recipe"}
    >
      <GrocyForm
        form={form}
        id="recipe-include-form"
        initialFocus="includes_recipe_id"
        guardUnsavedChanges={false}
        onSubmit={async (values) => {
          await saveObject("recipes_nestings", nesting?.id ?? null, {
            includes_recipe_id: values.includes_recipe_id,
            servings: values.includes_servings,
            recipe_id: recipeId,
          });
          form.reset(values);
          onClose(true);
        }}
      >
        <EditSection>
          <RecipePicker<NestingValues>
            name="includes_recipe_id"
            id="includes_recipe_id"
            recipes={recipes}
          />
          <NumberField<NestingValues>
            name="includes_servings"
            id="includes_servings"
            label="Servings"
            kind="amount"
            min={minAmount}
          />
        </EditSection>
        <EditFooter>
          <SubmitButton id="save-recipe-include-button">Save</SubmitButton>
        </EditFooter>
      </GrocyForm>
    </EditPage>
  );
}

export interface RecipeSubTablesProps {
  readonly data: RecipeFormData;
  readonly recipe: RecipeRow;
  /** Saves the recipe form (legacy PUT before ingredient/include changes); `false` = stay. */
  readonly onBeforeChange: () => Promise<boolean>;
}

export function RecipeSubTables({ data, recipe, onBeforeChange }: RecipeSubTablesProps) {
  const router = useRouter();
  const confirm = useConfirm();
  const opts = data.formatOptions;
  const minAmount = defaultMinAmount(opts.decimalPlacesAmounts);
  const [note, setNote] = useState<string | null>(null);
  const [include, setInclude] = useState<{ nesting: NestingListRow | null } | null>(null);

  async function goTo(href: string) {
    if (await onBeforeChange()) router.push(href);
  }

  async function openInclude(nesting: NestingListRow | null) {
    if (await onBeforeChange()) setInclude({ nesting });
  }

  async function remove(entity: "recipes_pos" | "recipes_nestings", id: number, question: string) {
    if (
      !(await confirm({
        title: question,
        destructive: true,
        confirmLabel: "Yes",
        cancelLabel: "No",
      }))
    ) {
      return;
    }
    try {
      await deleteObject(entity, id);
    } catch (error) {
      showGenericError("Error while deleting", error);
      return;
    }
    if (await onBeforeChange()) router.refresh();
  }

  const ingredientColumns = useMemo<DataTableColumn<IngredientListRow>[]>(
    () => [
      {
        id: "product",
        header: "Product",
        accessor: (r) => r.product_name,
        mobilePriority: 1,
      },
      {
        id: "amount",
        header: "Amount",
        accessor: (r) => r.amount,
        searchValue: (r) => r.variable_amount ?? `${r.amount} ${r.qu_name}`,
        cell: (r) =>
          r.variable_amount ? (
            <span>
              {r.variable_amount}
              <span className="block text-xs text-muted-foreground italic">Variable amount</span>
            </span>
          ) : (
            `${formatQuantityAmount(r.amount, opts)} ${__n(r.amount, r.qu_name, r.qu_name_plural ?? "")}`
          ),
        mobilePriority: 2,
      },
      {
        id: "note",
        header: "Note",
        sortable: false,
        accessor: (r) => r.note,
        cell: (r) => (
          <Button
            type="button"
            size="icon"
            variant="outline"
            aria-label="Show notes"
            title="Show notes"
            disabled={!r.note}
            onClick={() => setNote(r.note)}
          >
            <EyeIcon aria-hidden />
          </Button>
        ),
      },
      {
        id: "ingredient_group",
        header: "Ingredient group",
        accessor: (r) => r.ingredient_group,
        allowGrouping: true,
        defaultHidden: true,
      },
    ],
    [opts],
  );

  const nestingColumns = useMemo<DataTableColumn<NestingListRow>[]>(
    () => [
      { id: "recipe", header: "Recipe", accessor: (r) => r.recipe_name, mobilePriority: 1 },
      { id: "servings", header: "Servings", accessor: (r) => r.servings },
    ],
    [],
  );

  const ingredientActions = (row: IngredientListRow): DataTableRowAction[] => [
    {
      label: "Edit this item",
      icon: <PencilIcon />,
      inline: true,
      onSelect: () => void goTo(`/recipe/${recipe.id}/pos/${row.id}?product=${row.product_id}`),
    },
    {
      label: "Delete this item",
      icon: <Trash2Icon />,
      destructive: true,
      inline: true,
      onSelect: () =>
        void remove(
          "recipes_pos",
          row.id,
          sprintf('Are you sure you want to delete recipe ingredient "%s"?', row.product_name),
        ),
    },
  ];
  const nestingActions = (row: NestingListRow): DataTableRowAction[] => [
    {
      label: "Edit this item",
      icon: <PencilIcon />,
      inline: true,
      onSelect: () => void openInclude(row),
    },
    {
      label: "Delete this item",
      icon: <Trash2Icon />,
      destructive: true,
      inline: true,
      onSelect: () =>
        void remove(
          "recipes_nestings",
          row.id,
          sprintf('Are you sure you want to remove the included recipe "%s"?', row.recipe_name),
        ),
    },
  ];

  return (
    <>
      <Card data-section="ingredients">
        <SectionHeader title="Ingredients list">
          <Button
            type="button"
            size="sm"
            id="recipe-pos-add-button"
            onClick={() => void goTo(`/recipe/${recipe.id}/pos/new`)}
          >
            Add
          </Button>
        </SectionHeader>
        <CardContent>
          <DataTable
            tableId="recipes-pos-table"
            label="Ingredients list"
            data={data.ingredients}
            columns={ingredientColumns}
            defaultSort={INGREDIENT_SORT}
            defaultGroupBy="ingredient_group"
            rowActions={ingredientActions}
            getRowId={(r) => String(r.id)}
          />
        </CardContent>
      </Card>

      <Card data-section="included-recipes">
        <SectionHeader title="Included recipes">
          <Button
            type="button"
            size="sm"
            id="recipe-include-add-button"
            onClick={() => void openInclude(null)}
          >
            Add
          </Button>
        </SectionHeader>
        <CardContent>
          <DataTable
            tableId="recipes-includes-table"
            label="Included recipes"
            data={data.nestings}
            columns={nestingColumns}
            defaultSort={NESTING_SORT}
            rowActions={nestingActions}
            getRowId={(r) => String(r.id)}
          />
        </CardContent>
      </Card>

      <Card data-section="grocycode">
        <SectionHeader title="Grocycode" />
        <CardContent className="grid gap-2 text-sm">
          <p className="text-muted-foreground">
            Grocycode is a unique referer to this Recipe in your Grocy instance - print it onto a
            label and scan it like any other barcode
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/recipe/${recipe.id}/grocycode?size=60`}
            alt="Grocycode"
            loading="lazy"
            className="h-auto max-w-full self-start"
          />
          <div>
            <Button asChild size="sm" variant="outline">
              <a href={`/recipe/${recipe.id}/grocycode?download=true`}>Download</a>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={note !== null} onOpenChange={(open) => !open && setNote(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Note</DialogTitle>
            <DialogDescription className="whitespace-pre-wrap">{note}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" onClick={() => setNote(null)}>
              OK
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {include ? (
        <IncludedRecipeDialog
          recipeId={recipe.id}
          recipes={data.recipes}
          nesting={include.nesting}
          minAmount={minAmount}
          onClose={(saved) => {
            setInclude(null);
            if (saved) void onBeforeChange().then((ok) => ok && router.refresh());
          }}
        />
      ) : null}
    </>
  );
}
