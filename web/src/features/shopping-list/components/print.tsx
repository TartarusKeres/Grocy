"use client";
// Owner WP: P5-12
/**
 * Print of the shopping list (legacy print dialog + `#shopping-list-print-shadow-table`): options
 * Show header, Group by product group and layout Table / List are user settings
 * (`shopping_list_print_*`); Print calls `window.print()` and only `ShoppingListPrintView` is
 * printed. ADR-011: no thermal printer.
 */
import { useState } from "react";

import { RichTextContent } from "@/components/grocy/rich-text";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useUserSetting } from "@/components/providers/user-settings";
import { formatPrintTimestamp } from "@/lib/format";

import type { ShoppingListItemView } from "../types";

const SHOW_HEADER = "shopping_list_print_show_header";
const GROUP_BY_GROUP = "shopping_list_print_group_by_product_group";
const LAYOUT = "shopping_list_print_layout_type";

function boolSetting(value: unknown): boolean {
  return value === true || value === 1 || value === "1" || value === "true";
}

export function usePrintOptions() {
  const [header, setHeader] = useUserSetting(SHOW_HEADER);
  const [group, setGroup] = useUserSetting(GROUP_BY_GROUP);
  const [layout, setLayout] = useUserSetting(LAYOUT);
  return {
    showHeader: boolSetting(header ?? true),
    groupByProductGroup: boolSetting(group ?? true),
    layout: layout === "list" ? ("list" as const) : ("table" as const),
    setShowHeader: (v: boolean) => void setHeader(v),
    setGroupByProductGroup: (v: boolean) => void setGroup(v),
    setLayout: (v: "table" | "list") => void setLayout(v),
  };
}

export function PrintDialog({
  onClose,
  onPrint,
}: {
  readonly onClose: () => void;
  readonly onPrint: () => void;
}) {
  const options = usePrintOptions();
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogTitle>Print</DialogTitle>
        <div className="grid gap-3">
          <Label className="flex items-center gap-2">
            <Checkbox
              id="print-show-header"
              checked={options.showHeader}
              onCheckedChange={(v) => options.setShowHeader(v === true)}
            />
            Show header
          </Label>
          <Label className="flex items-center gap-2">
            <Checkbox
              id="print-group-by-product-group"
              checked={options.groupByProductGroup}
              onCheckedChange={(v) => options.setGroupByProductGroup(v === true)}
            />
            Group by product group
          </Label>
          <RadioGroup
            aria-label="Layout type"
            value={options.layout}
            onValueChange={(v) => options.setLayout(v === "list" ? "list" : "table")}
            className="flex gap-4"
          >
            <Label className="flex items-center gap-2">
              <RadioGroupItem id="print-layout-type-table" value="table" />
              Table
            </Label>
            <Label className="flex items-center gap-2">
              <RadioGroupItem id="print-layout-type-list" value="list" />
              List
            </Label>
          </RadioGroup>
        </div>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={onPrint}>
            Print
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ItemText({ item }: { readonly item: ShoppingListItemView }) {
  return (
    <>
      {item.product_name ? (
        <>
          {item.product_name}
          <br />
        </>
      ) : null}
      <em className="whitespace-pre-line">{item.note ?? ""}</em>
    </>
  );
}

export interface PrintViewProps {
  readonly listName: string | null;
  readonly description: string | null;
  readonly items: readonly ShoppingListItemView[];
  readonly amountText: (item: ShoppingListItemView) => string;
  /** Set when printing starts (legacy `.print-timestamp`). */
  readonly printedAt: Date | null;
}

/** Only visible when printing. */
export function ShoppingListPrintView({
  listName,
  description,
  items,
  amountText,
  printedAt,
}: PrintViewProps) {
  const options = usePrintOptions();
  const groups = new Map<string, ShoppingListItemView[]>();
  for (const item of items) {
    const key = options.groupByProductGroup ? (item.product_group_name ?? "Ungrouped") : "";
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  const sortedGroups = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
  return (
    <div className="hidden print:block" data-testid="shopping-list-print">
      {options.showHeader ? (
        <header className="mb-4 text-center">
          <h1 className="text-2xl">Shopping list</h1>
          {listName && listName !== "Shopping list" ? <h2>{listName}</h2> : null}
          <p className="text-sm">
            Time of printing: {printedAt ? formatPrintTimestamp(printedAt) : ""}
          </p>
        </header>
      ) : null}
      {sortedGroups.map(([group, rows]) => (
        <section key={group} className="mb-3">
          {group ? <h3 className="font-semibold">{group}</h3> : null}
          {options.layout === "table" ? (
            <table className="w-full border-collapse text-left">
              <thead>
                <tr>
                  <th>
                    Product / <em>Note</em>
                  </th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id} className="border-t">
                    <td>
                      <ItemText item={item} />
                    </td>
                    <td>{amountText(item)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <ul>
              {rows.map((item) => (
                <li key={item.id}>
                  {amountText(item)} <ItemText item={item} />
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      {description ? (
        <section className="mt-4">
          <h3 className="font-semibold">Notes</h3>
          <RichTextContent html={description} />
        </section>
      ) : null}
    </div>
  );
}

/** State of the print dialog: `open`, then `print()` stamps the time and calls `window.print()`. */
export function usePrint() {
  const [open, setOpen] = useState(false);
  const [printedAt, setPrintedAt] = useState<Date | null>(null);
  return {
    open,
    printedAt,
    show: () => setOpen(true),
    close: () => setOpen(false),
    print: () => {
      setPrintedAt(new Date());
      setOpen(false);
      // Let the dialog close and the timestamp render first.
      window.setTimeout(() => window.print(), 50);
    },
  };
}
