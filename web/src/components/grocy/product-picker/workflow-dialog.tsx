// Owner WP: P4-04
"use client";

import type { KeyboardEvent, ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** The workflows of the "Create or assign product" dialog (legacy bootbox buttons). */
export type WorkflowAction =
  | "add-new-product"
  | "add-barcode"
  | "add-new-product-with-barcode"
  | "external-lookup"
  | "retry-scan";

interface ActionButton {
  action: WorkflowAction;
  /** Legacy keyboard shortcut, shown bold in front of the label. */
  key: string;
  label: ReactNode;
  variant: "default" | "secondary" | "outline";
}

export interface WorkflowDialogProps {
  /** The unresolved text; the dialog is open while it is not null. */
  input: string | null;
  /** Hide "Add as new product", "…prefill barcode" and the external lookup (legacy `disallowAddProductWorkflows`). */
  disallowAdd: boolean;
  /** Name of the external barcode lookup plugin; shows its button when set. */
  externalLookupName: string | null;
  /** Label of a barcode source's "scan again" action; shows its button when set. */
  retryLabel: ReactNode | null;
  onAction: (action: WorkflowAction) => void;
  onCancel: () => void;
}

/**
 * "Create or assign product" dialog shown when typed or scanned text resolves to no product
 * (port of the bootbox dialog in productpicker.js, with its P/B/A/E/C keyboard shortcuts).
 */
export function WorkflowDialog({
  input,
  disallowAdd,
  externalLookupName,
  retryLabel,
  onAction,
  onCancel,
}: WorkflowDialogProps) {
  const buttons: ActionButton[] = [];
  if (!disallowAdd) {
    buttons.push({
      action: "add-new-product",
      key: "P",
      label: "Add as new product",
      variant: "default",
    });
  }
  buttons.push({
    action: "add-barcode",
    key: "B",
    label: "Add as barcode to existing product",
    variant: "secondary",
  });
  if (!disallowAdd) {
    buttons.push({
      action: "add-new-product-with-barcode",
      key: "A",
      label: "Add as new product and prefill barcode",
      variant: "secondary",
    });
  }
  if (!disallowAdd && externalLookupName !== null) {
    buttons.push({
      action: "external-lookup",
      key: "E",
      label: (
        <>
          External barcode lookup <Badge variant="outline">{externalLookupName}</Badge>
        </>
      ),
      variant: "outline",
    });
  }
  if (retryLabel !== null) {
    buttons.push({ action: "retry-scan", key: "C", label: retryLabel, variant: "outline" });
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const button = buttons.find((b) => b.key === e.key.toUpperCase());
    if (button) {
      e.preventDefault();
      onAction(button.action);
    }
  }

  return (
    <Dialog
      open={input !== null}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent showCloseButton={false} className="sm:max-w-2xl" onKeyDown={handleKeyDown}>
        <DialogHeader>
          <DialogTitle>Create or assign product</DialogTitle>
          <DialogDescription>
            &quot;{input}&quot; could not be resolved to a product, how do you want to proceed?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-wrap gap-2">
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          {buttons.map((b) => (
            <Button
              key={b.action}
              type="button"
              variant={b.variant}
              aria-keyshortcuts={b.key}
              onClick={() => onAction(b.action)}
            >
              <strong aria-hidden>{b.key}</strong> {b.label}
            </Button>
          ))}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
