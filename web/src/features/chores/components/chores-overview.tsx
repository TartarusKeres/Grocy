"use client";
// Owner WP: P5-16
// Legacy: views/choresoverview.blade.php, public/viewjs/choresoverview.js
import { ArrowLeftRightIcon, ClockIcon, FastForwardIcon, PlayIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { ChoreCardDialog } from "@/components/grocy/cards/chore-card";
import {
  DataTable,
  type DataTableColumn,
  type DataTableRowAction,
  type DataTableSort,
} from "@/components/grocy/data-table";
import { SAVE_ERROR_MESSAGE, errorDetails } from "@/components/grocy/form";
import {
  FilterBar,
  OverviewPage,
  PageActionButton,
  STATUS_ROW_CLASS,
  SearchFilter,
  SelectFilter,
  StatusSummary,
  type StatusSummaryItem,
  type StatusTone,
} from "@/components/grocy/page-templates";
import { useHasPermission } from "@/components/providers/shell";
import { sprintf } from "@/i18n";
import { formatDateTime } from "@/lib/format/date";

import { trackChore } from "../api";
import { matchesStatus, overviewTrackedTime } from "../logic";
import type { ChoresOverviewData, ChoresOverviewRow, DateCell } from "../types";

import { RescheduleDialog } from "./reschedule-dialog";

const DEFAULT_SORT: readonly DataTableSort[] = [{ id: "next", desc: false }];

const ROW_TONE: Readonly<Record<"overdue" | "duetoday" | "duesoon", StatusTone>> = {
  overdue: "destructive",
  duetoday: "info",
  duesoon: "warning",
};

function When({ cell }: { readonly cell: DateCell | null }) {
  if (!cell) return <span>-</span>;
  return (
    <span>
      {cell.text} <time className="text-xs text-muted-foreground">{cell.relative}</time>
    </span>
  );
}

function buildColumns(
  assignments: boolean,
  openCard: (choreId: number) => void,
): DataTableColumn<ChoresOverviewRow>[] {
  return [
    {
      id: "chore",
      header: "Chore",
      accessor: (row) => row.chore_name,
      mobilePriority: 1,
      cell: (row) => (
        <button
          type="button"
          className="text-left hover:underline"
          onClick={() => openCard(row.chore_id)}
        >
          {row.chore_name}
        </button>
      ),
    },
    {
      id: "next",
      header: "Next estimated tracking",
      accessor: (row) => row.next_estimated_execution_time ?? "",
      mobilePriority: 2,
      cell: (row) => (
        <span className="inline-flex items-center gap-1">
          <When cell={row.next} />
          {row.is_rescheduled ? (
            <ClockIcon className="size-4 text-muted-foreground" aria-label="Rescheduled">
              <title>Rescheduled</title>
            </ClockIcon>
          ) : null}
        </span>
      ),
    },
    {
      id: "last",
      header: "Last tracked",
      accessor: (row) => row.last_tracked_time ?? "",
      cell: (row) => <When cell={row.last} />,
    },
    {
      id: "assigned_to",
      header: "Assigned to",
      accessor: (row) => row.assigned_user_name ?? "-",
      allowGrouping: true,
      disabled: !assignments,
      mobilePriority: 3,
      cell: (row) => (
        <span className="inline-flex items-center gap-1">
          {row.assigned_user_name ?? "-"}
          {row.is_reassigned ? (
            <ArrowLeftRightIcon className="size-4 text-muted-foreground" aria-label="Reassigned">
              <title>Reassigned</title>
            </ArrowLeftRightIcon>
          ) : null}
        </span>
      ),
    },
  ];
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/** Status messages (legacy `#info-*-chores`), each a filter chip. */
function statusItems(data: ChoresOverviewData): StatusSummaryItem[] {
  const { counts, dueSoonDays } = data;
  const items: StatusSummaryItem[] = [
    {
      id: "overdue",
      label: plural(counts.overdue, "chore is overdue to be done", "chores are overdue to be done"),
      count: counts.overdue,
      tone: "destructive",
    },
    {
      id: "duetoday",
      label: plural(
        counts.duetoday,
        "chore is due to be done today",
        "chores are due to be done today",
      ),
      count: counts.duetoday,
      tone: "info",
    },
  ];
  if (dueSoonDays > 0) {
    items.push({
      id: "duesoon",
      label: `${plural(counts.duesoon, "chore is due to be done", "chores are due to be done")} ${
        dueSoonDays === 1 ? "within the next day" : `within the next ${dueSoonDays} days`
      }`,
      count: counts.duesoon,
      tone: "warning",
    });
  }
  if (data.assignments) {
    items.push({
      id: "assigned",
      label: plural(counts.assignedToMe, "chore is assigned to me", "chores are assigned to me"),
      count: counts.assignedToMe,
      tone: "muted",
    });
  }
  return items;
}

export function ChoresOverview({ data }: { readonly data: ChoresOverviewData }) {
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [user, setUser] = useState(data.userFilter);
  const [cardChoreId, setCardChoreId] = useState<number | null>(null);
  const [rescheduling, setRescheduling] = useState<ChoresOverviewRow | null>(null);
  const [busy, setBusy] = useState(false);
  const canTrack = useHasPermission("CHORE_TRACK_EXECUTION");
  const canEdit = useHasPermission("MASTER_DATA_EDIT");
  const swap = data.swapTrackingButtons;

  const columns = useMemo(() => buildColumns(data.assignments, setCardChoreId), [data.assignments]);
  const rows = useMemo(
    () =>
      data.rows.filter(
        (row) =>
          matchesStatus(row.due_type, status) &&
          (user === "" || String(row.assigned_user_id) === user),
      ),
    [data.rows, status, user],
  );

  /** Assignment filter: written back as `?user=` (legacy `UpdateUriParam`). */
  const changeUser = (value: string) => {
    setUser(value);
    router.replace(value === "" ? pathname : `${pathname}?user=${value}`, { scroll: false });
  };

  /** `.track-chore-button`: track now, track the next schedule or skip it, without a dialog. */
  const track = async (row: ChoresOverviewRow, skipped: boolean, trackNow: boolean) => {
    setBusy(true);
    try {
      const trackedTime = overviewTrackedTime({
        now: formatDateTime(new Date()),
        next: row.next_estimated_execution_time,
        skipped,
        trackNow,
        dateOnly: row.track_date_only,
      });
      await trackChore(row.chore_id, { tracked_time: trackedTime, skipped });
      toast.success(
        sprintf("Tracked execution of chore %1$s on %2$s", row.chore_name, trackedTime),
      );
      router.refresh();
    } catch (error) {
      toast.error(errorDetails(error) ?? SAVE_ERROR_MESSAGE);
    } finally {
      setBusy(false);
    }
  };

  const rowActions = (row: ChoresOverviewRow): DataTableRowAction[] => {
    const actions: DataTableRowAction[] = [];
    const nextLabel = "Track next chore schedule";
    const nowLabel = "Track chore execution now";
    if (canTrack) {
      actions.push(
        {
          label: swap ? nowLabel : nextLabel,
          icon: <PlayIcon />,
          inline: true,
          disabled: busy,
          onSelect: () => void track(row, false, swap),
        },
        {
          label: "Skip next chore schedule",
          icon: <FastForwardIcon />,
          inline: true,
          disabled: busy || row.period_type === "manually",
          onSelect: () => void track(row, true, false),
        },
        {
          label: swap ? nextLabel : nowLabel,
          disabled: busy,
          onSelect: () => void track(row, false, !swap),
        },
        { label: "Reschedule next execution", onSelect: () => setRescheduling(row) },
      );
    }
    actions.push(
      { label: "Chore overview", onSelect: () => setCardChoreId(row.chore_id) },
      { label: "Chore journal", href: `/choresjournal?chore=${row.chore_id}` },
    );
    if (canEdit) actions.push({ label: "Edit chore", href: `/chore/${row.chore_id}` });
    actions.push({
      label: "Download Chore Grocycode",
      href: `/chore/${row.chore_id}/grocycode?download=true`,
    });
    return actions;
  };

  const clear = () => {
    setSearch("");
    setStatus("");
    changeUser("");
  };

  const statusOptions = [
    { value: "overdue", label: "Overdue" },
    { value: "duetoday", label: "Due today" },
    ...(data.dueSoonDays > 0 ? [{ value: "duesoon", label: "Due soon" }] : []),
  ];

  const chip =
    status !== "" ? status : user !== "" && user === String(data.currentUserId) ? "assigned" : null;

  return (
    <OverviewPage
      title="Chores overview"
      actions={<PageActionButton secondary action={{ label: "Journal", href: "/choresjournal" }} />}
      summary={
        <StatusSummary
          items={statusItems(data)}
          value={chip}
          onChange={(value) => {
            if (value === "assigned") {
              setStatus("");
              changeUser(String(data.currentUserId ?? ""));
            } else {
              setStatus(value ?? "");
              if (value === null && chip === "assigned") changeUser("");
            }
          }}
        />
      }
      filters={
        <FilterBar onClear={clear}>
          <SearchFilter value={search} onChange={setSearch} />
          <SelectFilter
            label="Status"
            value={status}
            onChange={setStatus}
            options={statusOptions}
          />
          {data.assignments ? (
            <SelectFilter
              label="Assignment"
              value={user}
              onChange={changeUser}
              options={data.users.map((u) => ({ value: String(u.id), label: u.display_name }))}
            />
          ) : null}
        </FilterBar>
      }
    >
      <DataTable
        tableId="chores-overview-table"
        label="Chores overview"
        data={rows}
        columns={columns}
        getRowId={(row) => String(row.chore_id)}
        search={search}
        defaultSort={DEFAULT_SORT}
        maxHeight={null}
        rowLabel={(row) => row.chore_name}
        rowClassName={(row) =>
          row.due_type ? STATUS_ROW_CLASS[ROW_TONE[row.due_type]] : undefined
        }
        rowActions={rowActions}
      />
      <ChoreCardDialog choreId={cardChoreId} onClose={() => setCardChoreId(null)} />
      {rescheduling ? (
        <RescheduleDialog
          row={rescheduling}
          users={data.users}
          now={formatDateTime(new Date())}
          onClose={(saved) => {
            setRescheduling(null);
            if (saved) router.refresh();
          }}
        />
      ) : null}
    </OverviewPage>
  );
}
