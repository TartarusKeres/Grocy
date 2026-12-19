"use client";
// Owner WP: P5-13
/**
 * The recipes overview (legacy `recipes` view): title with Add, Search / Status / Clear filter, the
 * List and Gallery tabs (last one used kept in `localStorage`), and the selected recipe's panel
 * side by side (`recipes_show_list_side_by_side`, default) or in a dialog.
 *
 * - Selecting a recipe navigates to `?recipe=<id>` (the server loads its panel), keeping the
 *   `search`, `status` and `tab` parameters; search and status are written back to the URL.
 * - Row menu: Add to meal plan, Delete this item, Copy (opens the copy), Download Recipe Grocycode.
 */
import {
  CalendarPlusIcon,
  CopyIcon,
  DownloadIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/grocy/data-table";
import { accentNeutralise } from "@/components/grocy/data-table";
import { showGenericError } from "@/components/grocy/form";
import {
  DetailPage,
  EmptyState,
  FilterBar,
  PageActionButton,
  SearchFilter,
  SelectFilter,
  type PageAction,
} from "@/components/grocy/page-templates";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { useFeatureFlag } from "@/components/providers/shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useIsBelow } from "@/components/ui/use-mobile";
import { sprintf } from "@/i18n";
import { createFormatter } from "@/lib/format";
import { cn } from "@/lib/utils";

import { copyRecipe, deleteRecipe } from "../api";
import {
  isRecipeStatus,
  recipeStatusText,
  STATUS_FILTER_OPTIONS,
  statusGroupLabel,
} from "../status";
import type { RecipeListRow, RecipeStatus, RecipesOverviewData } from "../types";

import { AddToMealPlanDialog } from "./add-to-meal-plan-dialog";
import { RecipePanel } from "./recipe-panel";
import { StatusIcon } from "./status-icon";

const LAST_TAB_KEY = "recipes_last_tab_id";
const DEFAULT_SORT: readonly DataTableSort[] = [{ id: "name", desc: false }];
const ADD_ACTION: PageAction = { label: "Add", icon: <PlusIcon />, href: "/recipe/new" };

type ViewTab = "list" | "gallery";

function subscribeNothing(): () => void {
  return () => undefined;
}

export interface RecipesOverviewProps {
  readonly data: RecipesOverviewData;
  /** The URL parameters the page was rendered with. */
  readonly params: {
    readonly recipe: string | null;
    readonly search: string;
    readonly status: string;
    readonly tab: string | null;
  };
}

/** `/recipes` with the given parameters (empty ones left out). */
function overviewHref(params: Record<string, string | null | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
  const text = query.toString();
  return text ? `/recipes?${text}` : "/recipes";
}

function StatusText({ row }: { row: RecipeListRow }) {
  return (
    <span className="inline-flex items-center gap-1">
      <StatusIcon status={row.status} />
      {recipeStatusText(row.status, row.missing_products_count)}
    </span>
  );
}

export function RecipesOverview({ data, params }: RecipesOverviewProps) {
  const router = useRouter();
  const confirm = useConfirm();
  const stockEnabled = useFeatureFlag("STOCK");
  const mealPlanEnabled = useFeatureFlag("RECIPES_MEALPLAN");
  const isNarrow = useIsBelow(1024);
  const formatter = useMemo(() => createFormatter(data.formatOptions), [data.formatOptions]);

  const [search, setSearch] = useState(params.search);
  const [status, setStatus] = useState<RecipeStatus | "">(
    isRecipeStatus(params.status) ? params.status : "",
  );
  const [chosenTab, setTab] = useState<ViewTab | null>(null);
  // Legacy: `?tab=gallery`, else the last tab used (localStorage), else List.
  const storedTab = useSyncExternalStore(
    subscribeNothing,
    () => window.localStorage.getItem(LAST_TAB_KEY),
    () => null,
  );
  const tab: ViewTab =
    chosenTab ?? (params.tab === "gallery" || storedTab === "gallery-tab" ? "gallery" : "list");
  const [mealPlanRecipe, setMealPlanRecipe] = useState<number | null>(null);

  // Search and status are written back to the URL (legacy UpdateUriParam / RemoveUriParam).
  useEffect(() => {
    const url = new URL(window.location.href);
    if (search) url.searchParams.set("search", search);
    else url.searchParams.delete("search");
    if (status) url.searchParams.set("status", status);
    else url.searchParams.delete("status");
    if (url.href !== window.location.href) {
      window.history.replaceState(window.history.state, "", url);
    }
  }, [search, status]);

  const changeTab = (value: string) => {
    const next: ViewTab = value === "gallery" ? "gallery" : "list";
    setTab(next);
    window.localStorage.setItem(LAST_TAB_KEY, `${next}-tab`);
  };

  const hrefFor = (recipeId: number | null) =>
    overviewHref({
      recipe: recipeId === null ? null : String(recipeId),
      search,
      status,
      tab: tab === "gallery" ? "gallery" : null,
    });

  const rows = useMemo(
    () => (status ? data.recipes.filter((row) => row.status === status) : [...data.recipes]),
    [data.recipes, status],
  );

  const galleryRows = useMemo(() => {
    const needle = accentNeutralise(search.trim().toLowerCase());
    if (!needle) return rows;
    return rows.filter((row) =>
      accentNeutralise(`${row.name} ${row.product_names}`.toLowerCase()).includes(needle),
    );
  }, [rows, search]);

  const columns = useMemo<DataTableColumn<RecipeListRow>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        accessor: (row) => row.name,
        searchValue: (row) => `${row.name} ${row.product_names}`,
        cell: (row) => (
          <Link
            href={hrefFor(row.id)}
            scroll={false}
            aria-current={row.id === data.selectedId ? "true" : undefined}
            className="font-medium hover:underline"
          >
            {row.name}
          </Link>
        ),
        mobilePriority: 1,
      },
      {
        id: "desired_servings",
        header: "Desired servings",
        accessor: (row) => row.desired_servings,
        defaultHidden: true,
        allowGrouping: true,
        align: "end",
      },
      {
        id: "due_score",
        header: "Due score",
        accessor: (row) => row.due_score,
        allowGrouping: true,
        align: "end",
        mobilePriority: 3,
      },
      {
        id: "fulfillment",
        header: "Requirements fulfilled",
        accessor: (row) => recipeStatusText(row.status, row.missing_products_count),
        sortValue: (row) => row.missing_products_count,
        groupValue: (row) => statusGroupLabel(row.status),
        cell: (row) => <StatusText row={row} />,
        disabled: !stockEnabled,
        mobilePriority: 2,
      },
    ],
    // hrefFor depends on the filters and tab.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data.selectedId, stockEnabled, search, status, tab],
  );

  const remove = async (row: RecipeListRow) => {
    const ok = await confirm({
      title: sprintf('Are you sure you want to delete recipe "%s"?', row.name),
      confirmLabel: "Yes",
      cancelLabel: "No",
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteRecipe(row.id);
      router.push("/recipes");
      router.refresh();
    } catch (error) {
      showGenericError("Error while deleting", error);
    }
  };

  const copy = async (row: RecipeListRow) => {
    try {
      const id = await copyRecipe(row.id);
      router.push(`/recipes?recipe=${id}`);
    } catch (error) {
      showGenericError("Error while saving, probably this item already exists", error);
    }
  };

  const panel =
    data.details.length > 0 ? (
      <RecipePanel
        key={data.selectedId}
        details={data.details}
        missingProducts={data.missingProducts}
        settings={data.settings}
        formatter={formatter}
        embedded={!data.settings.showListSideBySide}
      />
    ) : null;

  const explicitSelection = params.recipe !== null;
  const sideBySide = data.settings.showListSideBySide;
  // Below lg only one of list and detail shows: the detail only once a recipe was chosen.
  const detail = sideBySide && (explicitSelection || !isNarrow) ? panel : null;

  const list = (
    <Tabs value={tab} onValueChange={changeTab}>
      <TabsList>
        <TabsTrigger value="list">List</TabsTrigger>
        <TabsTrigger value="gallery">Gallery</TabsTrigger>
      </TabsList>
      <TabsContent value="list">
        <DataTable
          tableId="recipes-table"
          label="Recipes"
          data={rows}
          columns={columns}
          getRowId={(row) => String(row.id)}
          search={search}
          defaultSort={DEFAULT_SORT}
          rowLabel={(row) => row.name}
          rowClassName={(row) => (row.id === data.selectedId ? "bg-primary/10" : undefined)}
          emptyState={<EmptyState title="No recipes yet" action={ADD_ACTION} />}
          rowActions={(row) => [
            {
              label: "Edit this item",
              icon: <PencilIcon />,
              inline: true,
              href: `/recipe/${row.id}`,
            },
            ...(mealPlanEnabled
              ? [
                  {
                    label: "Add to meal plan",
                    icon: <CalendarPlusIcon />,
                    onSelect: () => setMealPlanRecipe(row.id),
                  },
                ]
              : []),
            {
              label: "Delete this item",
              icon: <TrashIcon />,
              destructive: true,
              onSelect: () => void remove(row),
            },
            { label: "Copy", icon: <CopyIcon />, onSelect: () => void copy(row) },
            {
              label: "Download Recipe Grocycode",
              icon: <DownloadIcon />,
              href: `/recipe/${row.id}/grocycode?download=true`,
            },
          ]}
        />
      </TabsContent>
      <TabsContent value="gallery">
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-label="Recipes gallery">
          {galleryRows.map((row) => (
            <li key={row.id}>
              <Card
                className={cn(
                  "gap-0 overflow-hidden py-0",
                  row.id === data.selectedId && "border-primary",
                )}
              >
                {row.picture_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={row.picture_url} alt="" loading="lazy" className="w-full" />
                ) : null}
                <CardContent className="grid gap-2 py-4 text-center">
                  <Link
                    href={overviewHref({ recipe: String(row.id), tab: "gallery", search, status })}
                    scroll={false}
                    className="text-lg font-semibold hover:underline"
                  >
                    {row.name}
                  </Link>
                  <span className="text-sm">
                    <StatusText row={row} />
                  </span>
                  <span className="flex justify-center gap-1">
                    <Button asChild variant="outline" size="icon-sm">
                      <Link href={`/recipe/${row.id}`} aria-label="Edit this item">
                        <PencilIcon />
                      </Link>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      aria-label="Delete this item"
                      className="text-destructive"
                      onClick={() => void remove(row)}
                    >
                      <TrashIcon />
                    </Button>
                    {mealPlanEnabled ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        aria-label="Add to meal plan"
                        className="ml-3"
                        onClick={() => setMealPlanRecipe(row.id)}
                      >
                        <CalendarPlusIcon />
                      </Button>
                    ) : null}
                  </span>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </TabsContent>
    </Tabs>
  );

  return (
    <>
      <DetailPage
        title="Recipes"
        actions={<PageActionButton action={ADD_ACTION} />}
        filters={
          <FilterBar
            onClear={
              search || status
                ? () => {
                    setSearch("");
                    setStatus("");
                  }
                : undefined
            }
          >
            <SearchFilter value={search} onChange={setSearch} />
            <SelectFilter
              label="Status"
              value={status}
              onChange={(value) => setStatus(isRecipeStatus(value) ? value : "")}
              options={STATUS_FILTER_OPTIONS}
            />
          </FilterBar>
        }
        list={list}
        detail={detail}
        emptyDetail={data.recipes.length === 0 ? "No recipes yet" : null}
        onBack={() => router.replace(hrefFor(null), { scroll: false })}
      />
      {!sideBySide && explicitSelection && panel ? (
        <Dialog
          open
          // ADD-002: closing replaces, so Back does not reopen the recipe.
          onOpenChange={(open) => !open && router.replace(hrefFor(null), { scroll: false })}
        >
          <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-5xl">
            <DialogTitle className="sr-only">{data.details[0]?.name}</DialogTitle>
            {panel}
          </DialogContent>
        </Dialog>
      ) : null}
      {mealPlanRecipe !== null ? (
        <AddToMealPlanDialog
          recipeId={mealPlanRecipe}
          recipes={data.recipes}
          sections={data.mealPlanSections}
          onClose={() => setMealPlanRecipe(null)}
        />
      ) : null}
    </>
  );
}
