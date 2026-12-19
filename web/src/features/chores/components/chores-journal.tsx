"use client";
// Owner WP: P5-16
// Legacy: views/choresjournal.blade.php, public/viewjs/choresjournal.js
import { UndoIcon } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";

import {
  DataTable,
  type DataTableColumn,
  type DataTableRowAction,
  type DataTableSort,
} from "@/components/grocy/data-table";
import {
  FilterBar,
  JournalPage,
  STATUS_ROW_CLASS,
  SearchFilter,
  SelectFilter,
  useJournalUndo,
} from "@/components/grocy/page-templates";
import { useHasPermission } from "@/components/providers/shell";
import { cn } from "@/lib/utils";

import { undoChoreExecution } from "../api";
import type { ChoresJournalData, ChoresJournalRow, DateCell } from "../types";

const DATE_RANGES = [
  { value: "1", label: "1 month" },
  { value: "6", label: "6 months" },
  { value: "12", label: "1 year" },
  { value: "24", label: "2 years" },
  { value: "9999", label: "All" },
];

const DEFAULT_SORT: readonly DataTableSort[] = [{ id: "tracked_time", desc: true }];

function When({ cell }: { readonly cell: DateCell | null }) {
  if (!cell) return null;
  return (
    <span>
      {cell.text} <time className="text-xs text-muted-foreground">{cell.relative}</time>
    </span>
  );
}

function buildColumns(assignments: boolean): DataTableColumn<ChoresJournalRow>[] {
  return [
    {
      id: "chore",
      header: "Chore",
      accessor: (row) => row.chore_name,
      allowGrouping: true,
      mobilePriority: 1,
      cell: (row) => (
        <span>
          <span className={row.undone ? "line-through" : undefined}>{row.chore_name}</span>
          {row.undone_on ? (
            <span className="block text-xs">
              Undone on {row.undone_on.text}{" "}
              <time className="text-muted-foreground">{row.undone_on.relative}</time>
            </span>
          ) : null}
        </span>
      ),
    },
    {
      id: "tracked_time",
      header: "Tracked time",
      accessor: (row) => row.tracked_time,
      mobilePriority: 2,
      cell: (row) => (
        <span>
          <When cell={row.tracked} />
          {row.skipped ? <span className="ml-1 text-muted-foreground">Skipped</span> : null}
        </span>
      ),
    },
    {
      id: "scheduled",
      header: "Scheduled tracking time",
      accessor: (row) => row.scheduled?.text ?? "",
      cell: (row) => <When cell={row.scheduled} />,
    },
    {
      id: "created",
      header: "Time of tracking",
      accessor: (row) => row.created.text,
      defaultHidden: true,
      cell: (row) => <When cell={row.created} />,
    },
    {
      id: "done_by",
      header: "Done by",
      accessor: (row) => row.done_by,
      allowGrouping: true,
      disabled: !assignments,
      mobilePriority: 3,
    },
  ];
}

export function ChoresJournal({ data }: { readonly data: ChoresJournalData }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const undo = useJournalUndo();
  const canUndo = useHasPermission("CHORE_UNDO_EXECUTION");
  const [search, setSearch] = useState("");
  const columns = useMemo(() => buildColumns(data.assignments), [data.assignments]);
  const rows = useMemo(() => [...data.rows], [data.rows]);

  /** Server-side filters (`chore`, `months`) reload the page like legacy. */
  const navigate = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    const query = next.toString().replace(/embedded=(&|$)/, "embedded$1");
    // ADD-002: a filter change replaces the entry, so Back leaves the page.
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  /** Legacy clear: date range "2 years", chore filter reset unless embedded. */
  const clear = () => {
    setSearch("");
    navigate({ months: "24", ...(data.embedded ? {} : { chore: null }) });
  };

  const rowActions = (row: ChoresJournalRow): DataTableRowAction[] =>
    canUndo
      ? [
          {
            label: "Undo chore execution",
            icon: <UndoIcon />,
            inline: true,
            disabled: row.undone,
            onSelect: () =>
              void undo({
                run: () => undoChoreExecution(row.id),
                confirm: false,
                successMessage: "Chore execution successfully undone",
                onDone: () => router.refresh(),
              }),
          },
        ]
      : [];

  const rowClass = (row: ChoresJournalRow) =>
    cn(
      row.undone && "text-muted-foreground",
      row.skipped && "italic",
      row.late && STATUS_ROW_CLASS.destructive,
    ) || undefined;

  const monthOptions = DATE_RANGES.filter((r) => r.value !== "9999").concat(
    DATE_RANGES.some((r) => r.value === data.months)
      ? []
      : [{ value: data.months, label: `${data.months} months` }],
  );

  return (
    <JournalPage
      title="Chores journal"
      back={{ fallbackHref: "/choresoverview" }}
      filters={
        <FilterBar onClear={clear}>
          <SearchFilter value={search} onChange={setSearch} />
          <SelectFilter
            label="Chore"
            value={data.choreId}
            onChange={(value) => navigate({ chore: value === "" ? null : value })}
            options={data.chores.map((c) => ({ value: String(c.id), label: c.name }))}
          />
          <SelectFilter
            label="Date range"
            value={data.months === "9999" ? "" : data.months}
            onChange={(value) => navigate({ months: value === "" ? "9999" : value })}
            options={monthOptions}
          />
        </FilterBar>
      }
    >
      <DataTable
        tableId="chores-journal-table"
        label="Chores journal"
        data={rows}
        columns={columns}
        getRowId={(row) => String(row.id)}
        search={search}
        defaultSort={DEFAULT_SORT}
        maxHeight={null}
        rowClassName={rowClass}
        rowActions={rowActions}
      />
    </JournalPage>
  );
}
