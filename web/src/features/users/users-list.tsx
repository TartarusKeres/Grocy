"use client";
// Owner WP: P5-02
// Legacy: views/users.blade.php, public/viewjs/users.js
import { LockIcon, MonitorSmartphoneIcon, PencilIcon, PlusIcon, TrashIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { api } from "@/client/api";
import { DataTable, type DataTableColumn, type DataTableSort } from "@/components/grocy/data-table";
import { showGenericError } from "@/components/grocy/form";
import { EmptyState, FilterBar, ListPage, SearchFilter } from "@/components/grocy/page-templates";
import { useConfirm } from "@/components/providers/confirm-dialog";

import { listSearchValue } from "./search";
import type { UserListRow } from "./types";

const columns: DataTableColumn<UserListRow>[] = [
  { id: "username", header: "Username", accessor: (row) => row.username, mobilePriority: 1 },
  { id: "first_name", header: "First name", accessor: (row) => row.first_name, mobilePriority: 2 },
  { id: "last_name", header: "Last name", accessor: (row) => row.last_name, mobilePriority: 3 },
];

const DEFAULT_SORT: readonly DataTableSort[] = [{ id: "username", desc: false }];

export function UsersList({
  users,
  currentUserId,
}: {
  readonly users: readonly UserListRow[];
  readonly currentUserId: number | null;
}) {
  const router = useRouter();
  const confirm = useConfirm();
  const [search, setSearch] = useState("");

  const addAction = { label: "Add", icon: <PlusIcon />, href: "/user/new" };

  return (
    <ListPage
      title="Users"
      primaryAction={addAction}
      filters={
        <FilterBar onClear={search ? () => setSearch("") : undefined}>
          <SearchFilter value={search} onChange={setSearch} />
        </FilterBar>
      }
    >
      <DataTable
        tableId="users-table"
        label="Users"
        data={users}
        columns={columns}
        getRowId={(row) => String(row.id)}
        search={listSearchValue(search)}
        defaultSort={DEFAULT_SORT}
        maxHeight={null}
        emptyState={<EmptyState title="No users yet" action={addAction} />}
        rowActions={(row) => [
          {
            label: "Configure user permissions",
            icon: <LockIcon />,
            href: `/user/${row.id}/permissions`,
          },
          {
            label: "Manage user sessions",
            icon: <MonitorSmartphoneIcon />,
            href: `/user/${row.id}/sessions`,
          },
          { label: "Edit this item", icon: <PencilIcon />, inline: true, href: `/user/${row.id}` },
          {
            label: "Delete this item",
            icon: <TrashIcon />,
            destructive: true,
            disabled: row.id === currentUserId,
            onSelect: async () => {
              const ok = await confirm({
                title: `Are you sure you want to delete user "${row.username}"?`,
                destructive: true,
              });
              if (!ok) return;
              try {
                await api.DELETE("/users/{userId}", {
                  params: { path: { userId: row.id } },
                });
                router.refresh();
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
