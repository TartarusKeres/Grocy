"use client";
// Owner WP: P4-01
/** Row actions: inline icon buttons (desktop) plus a menu with every action. */
import { EllipsisVerticalIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import type { DataTableRowAction } from "./types";

export interface RowActionsProps {
  actions: readonly DataTableRowAction[];
  /** Accessible name of the row, e.g. the product name ("Actions for Milk"). */
  rowLabel: string;
  /** Card mode: everything goes into the menu. */
  compact?: boolean;
}

function InlineAction({ action }: { action: DataTableRowAction }) {
  const button = (
    <Button
      variant={action.destructive ? "destructive" : "outline"}
      size="icon-sm"
      aria-label={action.label}
      disabled={action.disabled}
      onClick={action.href ? undefined : action.onSelect}
      asChild={Boolean(action.href) && !action.disabled}
    >
      {action.href && !action.disabled ? (
        <Link href={action.href}>{action.icon}</Link>
      ) : (
        action.icon
      )}
    </Button>
  );
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>{action.label}</TooltipContent>
    </Tooltip>
  );
}

export function RowActions({ actions, rowLabel, compact = false }: RowActionsProps) {
  if (actions.length === 0) return null;
  const inline = compact ? [] : actions.filter((action) => action.inline && action.icon);
  const menu = compact ? actions : actions.filter((action) => !inline.includes(action));
  return (
    <div className="flex items-center gap-1">
      {inline.map((action) => (
        <InlineAction key={action.label} action={action} />
      ))}
      {menu.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size={compact ? "icon-lg" : "icon-sm"}
              aria-label={`Actions for ${rowLabel}`}
            >
              <EllipsisVerticalIcon />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {menu.map((action) =>
              action.href && !action.disabled ? (
                <DropdownMenuItem
                  key={action.label}
                  asChild
                  variant={action.destructive ? "destructive" : "default"}
                >
                  <Link href={action.href}>
                    {action.icon}
                    {action.label}
                  </Link>
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem
                  key={action.label}
                  disabled={action.disabled}
                  variant={action.destructive ? "destructive" : "default"}
                  onSelect={action.onSelect}
                >
                  {action.icon}
                  {action.label}
                </DropdownMenuItem>
              ),
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
}
