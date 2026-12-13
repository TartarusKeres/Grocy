"use client";
// Owner WP: P4-01
/**
 * Gallery entry for the dev UI gallery (P4-11 mounts it): a stock-like table with search, status
 * colours, grouping, row actions and a 2 000-row toggle.
 */
import { PencilIcon, TrashIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import { DataTable } from "./data-table";
import type { DataTableColumn } from "./types";

interface GalleryRow {
  id: number;
  name: string;
  group: string;
  location: string;
  amount: number;
  due: string;
  status: "expired" | "due" | "ok";
}

const NAMES = ["Milk", "Bread", "Crème fraîche", "Apples", "Rice", "Coffee", "Butter", "Eggs"];
const GROUPS = ["Dairy", "Bakery", "Fruit", "Staples"];
const LOCATIONS = ["Fridge", "Pantry", "Freezer"];

function makeRows(count: number): GalleryRow[] {
  return Array.from({ length: count }, (_, index) => {
    const day = (index * 7) % 28;
    return {
      id: index + 1,
      name: count > NAMES.length ? `${NAMES[index % NAMES.length]} ${index + 1}` : NAMES[index]!,
      group: GROUPS[index % GROUPS.length]!,
      location: LOCATIONS[index % LOCATIONS.length]!,
      amount: (index * 3) % 11,
      due: `2026-12-${String(day + 1).padStart(2, "0")}`,
      status: day < 5 ? "expired" : day < 12 ? "due" : "ok",
    };
  });
}

const STATUS_CLASS: Record<GalleryRow["status"], string | undefined> = {
  expired: "bg-destructive/10",
  due: "bg-warning/15",
  ok: undefined,
};

const columns: DataTableColumn<GalleryRow>[] = [
  { id: "name", header: "Product", accessor: (row) => row.name, mobilePriority: 1 },
  {
    id: "group",
    header: "Product group",
    accessor: (row) => row.group,
    allowGrouping: true,
    mobilePriority: 0,
  },
  { id: "location", header: "Location", accessor: (row) => row.location, allowGrouping: true },
  {
    id: "amount",
    header: "Amount",
    accessor: (row) => row.amount,
    align: "end",
    mobilePriority: 2,
  },
  {
    id: "due",
    header: "Next due date",
    accessor: (row) => row.due,
    cell: (row) => (
      <span>
        {row.due}
        {row.status !== "ok" ? (
          <span className="ml-1 text-xs text-muted-foreground">
            ({row.status === "expired" ? "expired" : "due soon"})
          </span>
        ) : null}
      </span>
    ),
  },
];

export function DataTableGalleryExample() {
  const [search, setSearch] = useState("");
  const [large, setLarge] = useState(false);
  const data = useMemo(() => makeRows(large ? 2000 : NAMES.length), [large]);
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid gap-1">
          <Label htmlFor="gallery-table-search">Search</Label>
          <Input
            id="gallery-table-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Switch id="gallery-table-large" checked={large} onCheckedChange={setLarge} />
          <Label htmlFor="gallery-table-large">2 000 rows</Label>
        </div>
      </div>
      <DataTable
        tableId="gallery-table"
        label="Gallery table"
        data={data}
        columns={columns}
        getRowId={(row) => String(row.id)}
        search={search}
        defaultSort={[{ id: "name", desc: false }]}
        rowClassName={(row) => STATUS_CLASS[row.status]}
        rowActions={(row) => [
          { label: "Edit", icon: <PencilIcon />, inline: true, href: `#edit-${row.id}` },
          { label: "Delete", icon: <TrashIcon />, destructive: true, onSelect: () => {} },
        ]}
      />
    </div>
  );
}
