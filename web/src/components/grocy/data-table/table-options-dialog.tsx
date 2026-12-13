"use client";
// Owner WP: P4-01
/**
 * "Table options" dialog: port of the `.change-table-columns-visibility-button` bootbox dialog of
 * `grocy_datatables.js` (hide/view columns, group by, reset), plus column reordering (legacy
 * dragged headers via ColReorder; here move buttons, which work with keyboard and touch).
 */
import { ArrowDownIcon, ArrowUpIcon } from "lucide-react";
import { useId } from "react";

import { useConfirm } from "@/components/providers/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

export interface TableOptionsColumn {
  id: string;
  header: string;
  hideable: boolean;
  groupable: boolean;
}

export interface TableOptionsDialogProps {
  open: boolean;
  onOpenChange(open: boolean): void;
  /** Columns in display order. */
  columns: readonly TableOptionsColumn[];
  hidden: readonly string[];
  /** Shows the "Group by" section (legacy: only tables with the rowGroup extension). */
  grouping: boolean;
  groupBy: string | null;
  onToggleColumn(id: string, visible: boolean): void;
  onMoveColumn(id: string, direction: -1 | 1): void;
  onGroupByChange(id: string | null): void;
  onReset(): void;
}

const NONE = "__none__";

export function TableOptionsDialog({
  open,
  onOpenChange,
  columns,
  hidden,
  grouping,
  groupBy,
  onToggleColumn,
  onMoveColumn,
  onGroupByChange,
  onReset,
}: TableOptionsDialogProps) {
  const confirm = useConfirm();
  const baseId = useId();
  const groupable = columns.filter((column) => column.groupable);

  const reset = async () => {
    const ok = await confirm({
      title: "Are you sure you want to reset the table options?",
      destructive: true,
    });
    if (ok) {
      onReset();
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Table options</DialogTitle>
          <DialogDescription className="sr-only">
            Choose the visible columns, their order and the grouping.
          </DialogDescription>
        </DialogHeader>

        <section aria-labelledby={`${baseId}-columns`} className="grid gap-2">
          <h3 id={`${baseId}-columns`} className="text-sm font-medium">
            Hide/view columns
          </h3>
          <ul className="grid gap-1">
            {columns.map((column, index) => {
              const checkboxId = `${baseId}-col-${column.id}`;
              return (
                <li key={column.id} className="flex min-h-10 items-center gap-2">
                  <Checkbox
                    id={checkboxId}
                    checked={!hidden.includes(column.id)}
                    disabled={!column.hideable}
                    onCheckedChange={(checked) => onToggleColumn(column.id, checked === true)}
                  />
                  <Label htmlFor={checkboxId} className="flex-1 font-normal">
                    {column.header}
                  </Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Move ${column.header} up`}
                    disabled={index === 0}
                    onClick={() => onMoveColumn(column.id, -1)}
                  >
                    <ArrowUpIcon />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Move ${column.header} down`}
                    disabled={index === columns.length - 1}
                    onClick={() => onMoveColumn(column.id, 1)}
                  >
                    <ArrowDownIcon />
                  </Button>
                </li>
              );
            })}
          </ul>
        </section>

        {grouping && groupable.length > 0 ? (
          <section aria-labelledby={`${baseId}-group`} className="grid gap-2">
            <h3 id={`${baseId}-group`} className="text-sm font-medium">
              Group by
            </h3>
            <RadioGroup
              aria-labelledby={`${baseId}-group`}
              value={groupBy ?? NONE}
              onValueChange={(value) => onGroupByChange(value === NONE ? null : value)}
            >
              <div className="flex min-h-8 items-center gap-2">
                <RadioGroupItem id={`${baseId}-group-none`} value={NONE} />
                <Label htmlFor={`${baseId}-group-none`} className="font-normal italic">
                  None
                </Label>
              </div>
              {groupable.map((column) => (
                <div key={column.id} className="flex min-h-8 items-center gap-2">
                  <RadioGroupItem id={`${baseId}-group-${column.id}`} value={column.id} />
                  <Label htmlFor={`${baseId}-group-${column.id}`} className="font-normal">
                    {column.header}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </section>
        ) : null}

        <DialogFooter className="sm:justify-between">
          <Button type="button" variant="destructive" onClick={() => void reset()}>
            Reset
          </Button>
          <Button type="button" onClick={() => onOpenChange(false)}>
            OK
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
