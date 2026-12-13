"use client";
// Owner WP: P5-02
// Legacy: views/managesessions.blade.php, public/viewjs/managesessions.js
import { TrashIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { api } from "@/client/api";
import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/grocy/data-table";
import { showGenericError } from "@/components/grocy/form";
import { EmptyState, FilterBar, ListPage, SearchFilter } from "@/components/grocy/page-templates";
import { useConfirm } from "@/components/providers/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import type { Timeago } from "@/lib/format";

import { listSearchValue } from "./search";
import type { SessionListRow } from "./types";

function TimeagoCell({ value }: { readonly value: Timeago }) {
  return (
    <span>
      {value.date}
      {value.relative ? (
        <span className="ml-1 text-sm text-muted-foreground">({value.relative})</span>
      ) : null}
    </span>
  );
}

const columns: DataTableColumn<SessionListRow>[] = [
  {
    id: "token_type",
    header: "Token type",
    accessor: (row) => row.token_type,
    allowGrouping: true,
    mobilePriority: 2,
  },
  {
    id: "token_hash",
    header: "Token hash",
    accessor: (row) => row.token_hash,
    searchValue: (row) => (row.this_session ? `${row.token_hash} This session` : row.token_hash),
    cell: (row) => (
      <span className="inline-flex items-center gap-2">
        <span className="font-mono">{row.token_hash}</span>
        {row.this_session ? <Badge variant="secondary">This session</Badge> : null}
      </span>
    ),
    mobilePriority: 1,
  },
  {
    id: "created",
    header: "Created",
    accessor: (row) => row.created.date,
    cell: (row) => <TimeagoCell value={row.created} />,
    mobilePriority: 3,
  },
  {
    id: "expires",
    header: "Expires",
    accessor: (row) => row.expires.date,
    cell: (row) => <TimeagoCell value={row.expires} />,
    mobilePriority: 3,
  },
  {
    id: "last_used",
    header: "Last access",
    accessor: (row) => row.last_used.date,
    sortValue: (row) => row.last_used_sort,
    cell: (row) => <TimeagoCell value={row.last_used} />,
    mobilePriority: 3,
  },
  {
    id: "client_info",
    header: "Client",
    accessor: (row) => row.client_info,
    mobilePriority: 3,
  },
];

const DEFAULT_SORT: readonly DataTableSort[] = [{ id: "last_used", desc: true }];

export function SessionsList({
  userDisplayName,
  sessions,
}: {
  readonly userDisplayName: string;
  readonly sessions: readonly SessionListRow[];
}) {
  const confirm = useConfirm();
  const [search, setSearch] = useState("");
  const [deleted, setDeleted] = useState<ReadonlySet<number>>(new Set());
  const data = useMemo(() => sessions.filter((s) => !deleted.has(s.id)), [sessions, deleted]);

  return (
    <ListPage
      title={
        <>
          Sessions{" "}
          <span className="text-base font-normal text-muted-foreground">
            User <strong>{userDisplayName}</strong>
          </span>
        </>
      }
      filters={
        <FilterBar onClear={search ? () => setSearch("") : undefined}>
          <SearchFilter value={search} onChange={setSearch} />
        </FilterBar>
      }
    >
      <DataTable
        tableId="sessions-table"
        label="Sessions"
        data={data}
        columns={columns}
        getRowId={(row) => String(row.id)}
        search={listSearchValue(search)}
        defaultSort={DEFAULT_SORT}
        maxHeight={null}
        emptyState={<EmptyState title="No sessions" />}
        rowActions={(row) => [
          {
            label: "Delete this item",
            icon: <TrashIcon />,
            destructive: true,
            inline: true,
            onSelect: async () => {
              const ok = await confirm({
                title: "Are you sure you want to delete the selected session?",
                destructive: true,
              });
              if (!ok) return;
              try {
                await api.DELETE("/objects/{entity}/{objectId}", {
                  params: { path: { entity: "sessions", objectId: row.id } },
                });
                setDeleted((current) => new Set(current).add(row.id));
              } catch (error) {
                showGenericError("Error while deleting", error);
              }
            },
          },
        ]}
      />
    </ListPage>
  );
}
