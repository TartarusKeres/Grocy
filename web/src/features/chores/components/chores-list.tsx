"use client";
// Owner WP: P5-16
// Legacy: views/chores.blade.php, public/viewjs/chores.js
/**
 * Chores list: Add, Search / "Show disabled" / Clear filter, a table of name, period type and
 * description with Edit, Delete and Merge. Disabled chores are muted.
 *
 * - "Show disabled" reloads with or without `?include_disabled` (server filter, legacy).
 * - Clear filter only clears the search: like legacy it does not reload, so disabled chores stay.
 */
import { PencilIcon, PlusIcon, TrashIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/grocy/data-table";
import { showGenericError } from "@/components/grocy/form";
import {
  EmptyState,
  FilterBar,
  ListPage,
  SearchFilter,
  STATUS_ROW_CLASS,
  SwitchFilter,
  type PageAction,
} from "@/components/grocy/page-templates";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { sprintf } from "@/i18n";

import { deleteChore } from "../api";
import { periodTypeLabel } from "../logic";
import type { ChoresListRow } from "../types";

import { MergeChoresDialog } from "./merge-chores-dialog";

const COLUMNS: DataTableColumn<ChoresListRow>[] = [
  { id: "name", header: "Name", accessor: (row) => row.name, mobilePriority: 1 },
  {
    id: "period_type",
    header: "Period type",
    accessor: (row) => periodTypeLabel(row.period_type),
    allowGrouping: true,
    mobilePriority: 2,
  },
  { id: "description", header: "Description", accessor: (row) => row.description ?? "" },
];

const DEFAULT_SORT: readonly DataTableSort[] = [{ id: "name", desc: false }];
const ADD: PageAction = { label: "Add", icon: <PlusIcon />, href: "/chore/new" };

export interface ChoresListProps {
  readonly rows: readonly ChoresListRow[];
  readonly includeDisabled: boolean;
}

export function ChoresList({ rows, includeDisabled }: ChoresListProps) {
  const router = useRouter();
  const pathname = usePathname();
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const [mergeId, setMergeId] = useState<number | null>(null);
  const data = useMemo(() => [...rows], [rows]);
  const options = useMemo(() => rows.map((r) => ({ id: r.id, name: r.name })), [rows]);

  const remove = async (row: ChoresListRow) => {
    const ok = await confirm({
      title: sprintf('Are you sure you want to delete chore "%s"?', row.name),
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteChore(row.id);
      router.refresh();
    } catch (error) {
      showGenericError("Error while deleting", error);
    }
  };

  return (
    <>
      <ListPage
        title="Chores"
        primaryAction={ADD}
        filters={
          <FilterBar onClear={search ? () => setSearch("") : undefined}>
            <SearchFilter value={search} onChange={setSearch} />
            <SwitchFilter
              label="Show disabled"
              checked={includeDisabled}
              onChange={(checked) =>
                router.replace(checked ? `${pathname}?include_disabled` : pathname)
              }
            />
          </FilterBar>
        }
      >
        <DataTable
          tableId="chores-table"
          label="Chores"
          data={data}
          columns={COLUMNS}
          getRowId={(row) => String(row.id)}
          search={search.trim().toLowerCase() === "all" ? "" : search}
          defaultSort={DEFAULT_SORT}
          rowLabel={(row) => row.name}
          rowClassName={(row) => (row.active === 1 ? undefined : STATUS_ROW_CLASS.muted)}
          emptyState={<EmptyState title="There are no chores yet" action={ADD} />}
          rowActions={(row) => [
            {
              label: "Edit this item",
              icon: <PencilIcon />,
              inline: true,
              href: `/chore/${row.id}`,
            },
            {
              label: "Delete this item",
              icon: <TrashIcon />,
              destructive: true,
              inline: true,
              onSelect: () => void remove(row),
            },
            { label: "Merge", onSelect: () => setMergeId(row.id) },
          ]}
        />
      </ListPage>
      {mergeId !== null ? (
        <MergeChoresDialog
          chores={options}
          keepId={mergeId}
          onClose={(merged) => {
            setMergeId(null);
            if (merged) router.refresh();
          }}
        />
      ) : null}
    </>
  );
}
