"use client";
// Owner WP: P5-04
/**
 * The shared list of the master data pages (legacy `locations`, `shoppinglocations`,
 * `productgroups`, `quantityunits` views): title with Add, Search / "Show disabled" / Clear filter,
 * a DataTable with Edit and Delete row actions and muted disabled rows.
 *
 * - "Show disabled" reloads the page with or without `?include_disabled` (server filter, legacy).
 * - Delete asks `deleteConfirm`, calls `DELETE objects/{entity}/{id}` and reloads the list.
 * - Add/Edit either open the form in a dialog (`renderDialog`, legacy `show-as-dialog-link`) or
 *   navigate to the edit page (`editHref`, quantity units).
 */
import { PencilIcon, PlusIcon, TrashIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";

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

import { deleteObject, type MasterDataEntity } from "../api";
import { effectiveSearch } from "../entities";

export interface MasterDataListRow {
  readonly id: number;
  readonly name: string;
  readonly active: number;
}

/** What the list is editing in its dialog: a row or a new object. */
export type EditTarget<T> = T | "new";

export interface MasterDataListProps<T extends MasterDataListRow> {
  readonly title: string;
  readonly tableId: string;
  readonly entity: MasterDataEntity;
  readonly rows: readonly T[];
  readonly columns: readonly DataTableColumn<T>[];
  readonly includeDisabled: boolean;
  /** Delete confirm text, `%s` = the row name. */
  readonly deleteConfirm: string;
  readonly emptyTitle: string;
  /** Navigate to this page for Add (`null`) and Edit (row); used when no dialog is given. */
  readonly editHref?: (row: T | null) => string;
  /** Renders the edit dialog for the target; `close(saved)` closes it (and reloads when saved). */
  readonly renderDialog?: (target: EditTarget<T>, close: (saved: boolean) => void) => ReactNode;
}

const DEFAULT_SORT: readonly DataTableSort[] = [{ id: "name", desc: false }];

export function MasterDataList<T extends MasterDataListRow>({
  title,
  tableId,
  entity,
  rows,
  columns,
  includeDisabled,
  deleteConfirm,
  emptyTitle,
  editHref,
  renderDialog,
}: MasterDataListProps<T>) {
  const router = useRouter();
  const pathname = usePathname();
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<EditTarget<T> | null>(null);
  const data = useMemo(() => [...rows], [rows]);
  const tableColumns = useMemo(() => [...columns], [columns]);

  const add: PageAction = renderDialog
    ? { label: "Add", icon: <PlusIcon />, onSelect: () => setEditing("new") }
    : { label: "Add", icon: <PlusIcon />, href: editHref?.(null) ?? "#" };

  const closeDialog = (saved: boolean) => {
    setEditing(null);
    if (saved) router.refresh();
  };

  const remove = async (row: T) => {
    const ok = await confirm({ title: sprintf(deleteConfirm, row.name), destructive: true });
    if (!ok) return;
    try {
      await deleteObject(entity, row.id);
      router.refresh();
    } catch (error) {
      showGenericError("Error while deleting", error);
    }
  };

  return (
    <>
      <ListPage
        title={title}
        primaryAction={add}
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
          tableId={tableId}
          label={title}
          data={data}
          columns={tableColumns}
          getRowId={(row) => String(row.id)}
          search={effectiveSearch(search)}
          defaultSort={DEFAULT_SORT}
          rowLabel={(row) => row.name}
          rowClassName={(row) => (row.active === 1 ? undefined : STATUS_ROW_CLASS.muted)}
          emptyState={<EmptyState title={emptyTitle} action={add} />}
          rowActions={(row) => [
            renderDialog
              ? {
                  label: "Edit this item",
                  icon: <PencilIcon />,
                  inline: true,
                  onSelect: () => setEditing(row),
                }
              : {
                  label: "Edit this item",
                  icon: <PencilIcon />,
                  inline: true,
                  href: editHref?.(row) ?? "#",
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
      {renderDialog && editing !== null ? renderDialog(editing, closeDialog) : null}
    </>
  );
}
