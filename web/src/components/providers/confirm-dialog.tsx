"use client";
// Owner WP: P1-13
/**
 * Confirm-dialog service: the replacement for `bootbox.confirm` (ADR-005). One AlertDialog for the
 * whole app; `const confirm = useConfirm(); if (await confirm({ title: "Delete product 'Milk'?" }))`.
 * Escape, the cancel button and closing the dialog resolve `false`; focus returns to the element
 * that asked (the menu button for a menu item), or to the next row / "Add" after a delete (FIX-008).
 */
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { captureFocusReturn, type RestoreFocus } from "./focus-return";

export interface ConfirmOptions {
  /** The question, naming the object ("Are you sure you want to delete product "Milk"?"). */
  readonly title: string;
  readonly description?: ReactNode;
  /** Default "Yes" (legacy bootbox buttons). */
  readonly confirmLabel?: string;
  /** Default "No". */
  readonly cancelLabel?: string;
  /** Use the destructive button style. */
  readonly destructive?: boolean;
}

export type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

/** The confirm function. Must be used inside {@link ConfirmProvider}. */
export function useConfirm(): ConfirmFn {
  const confirm = useContext(ConfirmContext);
  if (!confirm) {
    throw new Error("useConfirm must be used inside <ConfirmProvider>");
  }
  return confirm;
}

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((value: boolean) => void) | null>(null);
  const restoreFocus = useRef<RestoreFocus | null>(null);

  const settle = useCallback((value: boolean) => {
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  }, []);

  const confirm = useCallback<ConfirmFn>((next) => {
    // A second request cancels a pending one (and keeps the first opener).
    if (resolver.current) resolver.current(false);
    else restoreFocus.current = captureFocusReturn();
    setOptions(next);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AlertDialog
        open={options !== null}
        onOpenChange={(open) => {
          if (!open) settle(false);
        }}
      >
        <AlertDialogContent
          onCloseAutoFocus={(event) => {
            const restore = restoreFocus.current;
            restoreFocus.current = null;
            if (!restore) return;
            event.preventDefault();
            restore();
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{options?.title}</AlertDialogTitle>
            {options?.description ? (
              <AlertDialogDescription>{options.description}</AlertDialogDescription>
            ) : null}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => settle(false)}>
              {options?.cancelLabel ?? "No"}
            </AlertDialogCancel>
            <AlertDialogAction
              variant={options?.destructive ? "destructive" : "default"}
              onClick={() => settle(true)}
            >
              {options?.confirmLabel ?? "Yes"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmContext.Provider>
  );
}
