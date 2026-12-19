"use client";
// Owner WP: P5-15
/**
 * List of meal plan sections (legacy `mealplansections`): Add, Search / Clear filter, table Name,
 * Sort number, Time sorted by sort number, Edit (dialog) and Delete (confirm) per row.
 */
import { PencilIcon, PlusIcon, TrashIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/grocy/data-table";
import { showGenericError } from "@/components/grocy/form";
import {
  EmptyState,
  FilterBar,
  ListPage,
  SearchFilter,
  type PageAction,
} from "@/components/grocy/page-templates";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { sprintf } from "@/i18n";

import { deleteObject } from "../api";
import type { MealPlanSectionRow } from "../types";

import { MealPlanSectionEditDialog } from "./section-form";

export const DELETE_SECTION_CONFIRM = 'Are you sure you want to delete meal plan section "%s"?';

const COLUMNS: DataTableColumn<MealPlanSectionRow>[] = [
  { id: "name", header: "Name", accessor: (row) => row.name, mobilePriority: 1 },
  {
    id: "sort_number",
    header: "Sort number",
    accessor: (row) => row.sort_number ?? "",
    mobilePriority: 2,
  },
  { id: "time_info", header: "Time", accessor: (row) => row.time_info ?? "", mobilePriority: 3 },
];

const DEFAULT_SORT: readonly DataTableSort[] = [{ id: "sort_number", desc: false }];

export function MealPlanSectionsList({ rows }: { readonly rows: readonly MealPlanSectionRow[] }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<MealPlanSectionRow | "new" | null>(null);
  const data = useMemo(() => [...rows], [rows]);

  const add: PageAction = { label: "Add", icon: <PlusIcon />, onSelect: () => setEditing("new") };

  const remove = async (row: MealPlanSectionRow) => {
    const ok = await confirm({
      title: sprintf(DELETE_SECTION_CONFIRM, row.name),
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteObject("meal_plan_sections", row.id);
      router.refresh();
    } catch (error) {
      showGenericError("Error while deleting", error);
    }
  };

  return (
    <>
      <ListPage
        title="Meal plan sections"
        back={{ fallbackHref: "/mealplan" }}
        primaryAction={add}
        filters={
          <FilterBar onClear={search ? () => setSearch("") : undefined}>
            <SearchFilter value={search} onChange={setSearch} />
          </FilterBar>
        }
      >
        <DataTable
          tableId="mealplansections-table"
          label="Meal plan sections"
          data={data}
          columns={COLUMNS}
          getRowId={(row) => String(row.id)}
          search={search}
          defaultSort={DEFAULT_SORT}
          rowLabel={(row) => row.name}
          emptyState={<EmptyState title="No meal plan sections yet" action={add} />}
          rowActions={(row) => [
            {
              label: "Edit this item",
              icon: <PencilIcon />,
              inline: true,
              onSelect: () => setEditing(row),
            },
            {
              label: "Delete this item",
              icon: <TrashIcon />,
              destructive: true,
              inline: true,
              onSelect: () => void remove(row),
            },
          ]}
        />
      </ListPage>
      {editing !== null ? (
        <MealPlanSectionEditDialog
          key={editing === "new" ? "new" : editing.id}
          row={editing === "new" ? null : editing}
          onClose={(saved) => {
            setEditing(null);
            if (saved) router.refresh();
          }}
        />
      ) : null}
    </>
  );
}
