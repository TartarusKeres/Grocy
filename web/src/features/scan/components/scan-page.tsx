// Owner WP: ADD-001
"use client";

/**
 * The quick scan page `/scan` (ADD-001): scan item after item and book each one in the current
 * mode with as few key presses as possible. Focus lives in the scan field; the action panel opens
 * per scan; every booking lands in the session log with Undo. Decision `add-001-scan-page`.
 */
import { useQueryClient } from "@tanstack/react-query";
import { Camera, ChevronDownIcon, Keyboard } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { queryKeys } from "@/client/api";
import { errorDetails, showGenericError } from "@/components/grocy/form";
import { PageHeader, showBookingToast } from "@/components/grocy/page-templates";
import {
  addBarcodeToProduct,
  FLOW,
  findProductPrefill,
  newProductUrl,
  newProductWithBarcodeUrl,
  plainSelection,
  ProductCombobox,
  productForName,
  productOptions,
  resolveProductCode,
  WorkflowDialog,
  type ProductSelection,
  type WorkflowAction,
} from "@/components/grocy/product-picker";
import { uiSound } from "@/components/runtime/ui-sound";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { undoTransaction } from "@/features/purchase/api";
import { TARE_WEIGHT_NOT_SUPPORTED } from "@/features/transfer-inventory/logic";
import { cn } from "@/lib/utils";

import { bookPanel, fetchPanelSource } from "../book";
import {
  effectiveMode,
  incrementedAmount,
  KEYBOARD_MAP,
  logReducer,
  MODES,
  newestUndoable,
  NOT_IN_STOCK,
  parseLog,
  parseScanInput,
  shortcutOf,
  type Blocker,
  type LogAction,
  type LogRow,
  type PanelField,
  type ScanMode,
} from "../logic";
import {
  isTare,
  manualBlocker,
  panelBlocker,
  prefillPanel,
  unitOptions,
  type PanelSource,
  type PanelValues,
} from "../panel";
import type { ScanPageData } from "../types";
import { readStored, STORAGE_KEYS, useStoredString, writeStored } from "../use-stored";
import { ActionPanel } from "./action-panel";
import { ScanCamera } from "./scan-camera";
import { SessionLog } from "./session-log";

interface Panel {
  readonly mode: ScanMode;
  readonly source: PanelSource;
  readonly values: PanelValues;
  readonly invalid: PanelField | null;
  readonly error: string | null;
}

type Flash = "ok" | "error" | null;

const FLASH_MS = 600;

function dispatchLog(action: LogAction): void {
  const rows = parseLog(readStored("session", STORAGE_KEYS.log));
  writeStored("session", STORAGE_KEYS.log, JSON.stringify(logReducer(rows, action)));
}

/** Focuses a field once it is rendered (the panel may still be committing). */
function focusField(field: PanelField | "scan", tries = 10) {
  setTimeout(() => {
    const el = document.getElementById(field === "scan" ? "scan-input" : `scan-${field}`);
    if (!el) {
      if (tries > 0) requestAnimationFrame(() => focusField(field, tries - 1));
      return;
    }
    el.focus();
    if (el instanceof HTMLInputElement) el.select();
  }, 0);
}

function isTextField(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el instanceof HTMLTextAreaElement) return true;
  return el instanceof HTMLInputElement && !["checkbox", "radio", "button"].includes(el.type);
}

export function ScanPage({ data }: { data: ScanPageData }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { flags, formatOptions } = data;

  const [modeRaw, setModeRaw] = useStoredString("local", STORAGE_KEYS.mode);
  const mode = effectiveMode(modeRaw, data.modes) ?? "purchase";
  const [autoRaw, setAutoRaw] = useStoredString("local", STORAGE_KEYS.auto);
  const auto = autoRaw === "1";
  const [logRaw] = useStoredString("session", STORAGE_KEYS.log);
  const rows = useMemo(() => parseLog(logRaw), [logRaw]);

  const options = useMemo(() => productOptions(data.products), [data.products]);
  const [draft, setDraft] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<Flash>(null);
  const [workflowInput, setWorkflowInput] = useState<string | null>(null);
  const [assignBarcode, setAssignBarcode] = useState<string | null>(null);
  const [assignDraft, setAssignDraft] = useState<string | null>(null);
  const [camera, setCamera] = useState(false);
  const [undoPending, setUndoPending] = useState<ReadonlySet<string>>(new Set());
  const [logOpen, setLogOpen] = useState(false);
  const [today] = useState(() => new Date());
  const seq = useRef(0);
  /** A panel is loading; Enter pressed meanwhile books it once it is ready. */
  const loading = useRef(false);
  const bookWhenReady = useRef(false);
  const stickyTo = useRef<number | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const panelRef = useRef<Panel | null>(null);
  useEffect(() => {
    panelRef.current = panel;
  }, [panel]);

  const flashOnce = useCallback((kind: Exclude<Flash, null>) => {
    clearTimeout(flashTimer.current);
    setFlash(kind);
    flashTimer.current = setTimeout(() => setFlash(null), FLASH_MS);
  }, []);

  const refuse = useCallback(
    (blocker: Blocker, current: Panel) => {
      uiSound.error();
      flashOnce("error");
      setPanel({ ...current, invalid: blocker.field, error: blocker.message });
      // Nothing to fill in when there is no stock: keep scanning.
      focusField(blocker.message === NOT_IN_STOCK ? "scan" : blocker.field);
    },
    [flashOnce],
  );

  const optionsOf = useCallback(
    (source: PanelSource) => unitOptions(data.conversions, source.details),
    [data.conversions],
  );

  const book = useCallback(
    async (current: Panel, action: "book" | "open") => {
      const unitOpts = optionsOf(current.source);
      const blocker = manualBlocker(
        current.mode,
        current.source,
        current.values,
        unitOpts,
        flags,
        formatOptions.decimalPlacesAmounts,
      );
      if (blocker) return refuse(blocker, current);
      setBusy(true);
      try {
        const result = await bookPanel({
          mode: action === "open" ? "open" : current.mode,
          source: current.source,
          values: current.values,
          options: unitOpts,
          flags,
          locations: data.locations,
          formatOptions,
        });
        const productId = current.source.selection.product_id;
        const refresh = () =>
          void queryClient.invalidateQueries({ queryKey: queryKeys.stock("products", productId) });
        refresh();
        uiSound.success();
        flashOnce("ok");
        const row: LogRow = {
          id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
          at: new Date().toISOString(),
          mode: action === "open" ? "open" : current.mode,
          productId,
          productName: String(current.source.details.product?.name ?? ""),
          amount: result.amountText,
          location: result.location,
          transactionId: result.transactionId,
          undone: false,
        };
        dispatchLog({ type: "add", row });
        showBookingToast({
          message: result.message,
          onUndo: () => undoTransaction(result.transactionId),
          undoneMessage: "Transaction successfully undone",
          afterUndo: () => {
            dispatchLog({ type: "undone", transactionId: result.transactionId });
            refresh();
            focusField("scan");
          },
        });
        if (current.mode === "transfer") stickyTo.current = current.values.location_id_to;
        setPanel((p) => (p === current || p?.source === current.source ? null : p));
      } catch (error) {
        uiSound.error();
        flashOnce("error");
        setPanel((p) =>
          p?.source === current.source
            ? { ...p, error: errorDetails(error) ?? "Error while saving" }
            : p,
        );
      } finally {
        setBusy(false);
        focusField("scan");
      }
    },
    [data.locations, flags, flashOnce, formatOptions, optionsOf, queryClient, refuse],
  );

  /** Opens the panel for a product in `inMode`; with Auto, books it right away when it can. */
  const openPanel = useCallback(
    async (
      selection: ProductSelection,
      inMode: ScanMode,
      prefixAmount: number | null,
      allowAuto: boolean,
    ) => {
      const mine = ++seq.current;
      loading.current = true;
      bookWhenReady.current = false;
      let source: PanelSource;
      try {
        source = await fetchPanelSource(selection, inMode);
      } catch (error) {
        if (mine !== seq.current) return;
        loading.current = false;
        uiSound.error();
        flashOnce("error");
        showGenericError("Error while loading the product", error);
        focusField("scan");
        return;
      }
      if (mine !== seq.current) return;
      loading.current = false;
      const queuedBook = bookWhenReady.current;
      bookWhenReady.current = false;
      const values = prefillPanel(source, {
        mode: inMode,
        flags,
        defaults: data.defaults,
        conversions: data.conversions,
        locations: data.locations,
        formatOptions,
        today,
        prefixAmount,
        stickyTo: stickyTo.current,
      });
      let next: Panel = { mode: inMode, source, values, invalid: null, error: null };
      if (inMode === "transfer" && isTare(source.details)) {
        next = { ...next, error: TARE_WEIGHT_NOT_SUPPORTED };
        setPanel(next);
        uiSound.error();
        flashOnce("error");
        focusField("scan");
        return;
      }
      const blocker = panelBlocker(
        inMode,
        source,
        values,
        optionsOf(source),
        flags,
        formatOptions.decimalPlacesAmounts,
      );
      if (allowAuto && auto && inMode !== "inventory") {
        if (blocker === null) {
          setPanel(next);
          await book(next, "book");
          return;
        }
        return refuse(blocker, next);
      }
      if (blocker?.message === NOT_IN_STOCK) next = { ...next, error: NOT_IN_STOCK };
      setPanel(next);
      if (queuedBook) {
        await book(next, "book");
        return;
      }
      focusField(inMode === "inventory" ? "new_amount" : "scan");
    },
    [auto, book, data, flags, flashOnce, formatOptions, optionsOf, refuse, today],
  );

  /** A resolved scan: same product → increment; otherwise discard and open the new one. */
  const onSelection = useCallback(
    (selection: ProductSelection, prefixAmount: number | null, allowAuto: boolean) => {
      uiSound.barcodeScannerBeep();
      flashOnce("ok");
      const current = panelRef.current;
      if (
        current &&
        current.mode === mode &&
        current.source.selection.product_id === selection.product_id &&
        current.error !== TARE_WEIGHT_NOT_SUPPORTED
      ) {
        const sameCode = current.source.selection.barcode === selection.barcode;
        const barcodeAmount = sameCode ? (current.source.barcode?.amount ?? null) : null;
        const field = mode === "inventory" ? "new_amount" : "amount";
        setPanel({
          ...current,
          values: {
            ...current.values,
            [field]: incrementedAmount(current.values[field], prefixAmount, barcodeAmount),
          },
          invalid: null,
          error: null,
        });
        focusField("scan");
        return;
      }
      setPanel(null);
      void openPanel(selection, mode, prefixAmount, allowAuto);
    },
    [flashOnce, mode, openPanel],
  );

  const resolveText = useCallback(
    (text: string) => {
      const parsed = parseScanInput(text);
      setDraft(null);
      if (parsed.code === "") return;
      const byCode = resolveProductCode(data.products, parsed.code);
      const byName = byCode ? null : productForName(data.products, parsed.code);
      const selection = byCode ?? (byName ? plainSelection(byName.id) : null);
      if (selection) return onSelection(selection, parsed.amount, true);
      uiSound.error();
      flashOnce("error");
      setWorkflowInput(parsed.code);
    },
    [data.products, flashOnce, onSelection],
  );

  const clearPanel = useCallback(() => {
    seq.current++;
    loading.current = false;
    bookWhenReady.current = false;
    setPanel(null);
    setDraft(null);
    focusField("scan");
  }, []);

  const switchMode = useCallback(
    (next: ScanMode) => {
      if (!data.modes.includes(next)) return;
      setModeRaw(next);
      const current = panelRef.current;
      if (current && current.mode !== next) {
        setPanel(null);
        void openPanel(current.source.selection, next, null, false);
      } else focusField("scan");
    },
    [data.modes, openPanel, setModeRaw],
  );

  const toggleAuto = useCallback(() => {
    if (!auto) uiSound.askForPermission();
    setAutoRaw(auto ? "0" : "1");
    focusField("scan");
  }, [auto, setAutoRaw]);

  const undoRow = useCallback(
    async (row: LogRow) => {
      setUndoPending((s) => new Set(s).add(row.transactionId));
      try {
        await undoTransaction(row.transactionId);
        dispatchLog({ type: "undone", transactionId: row.transactionId });
        toast.success("Transaction successfully undone");
        void queryClient.invalidateQueries({
          queryKey: queryKeys.stock("products", row.productId),
        });
      } catch (error) {
        uiSound.error();
        showGenericError("Error while undoing", error);
      } finally {
        setUndoPending((s) => {
          const next = new Set(s);
          next.delete(row.transactionId);
          return next;
        });
        focusField("scan");
      }
    },
    [queryClient],
  );

  /** Enter in the scan field: book the open panel, or the one still loading. */
  const bookNow = () => {
    if (panelRef.current) {
      if (!busy) void book(panelRef.current, "book");
    } else if (loading.current) bookWhenReady.current = true;
  };

  const canOpen = flags.openedTracking && data.mayOpen;

  // Page shortcuts and Esc (the combobox handles its own Esc while it has text).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || workflowInput !== null || assignBarcode !== null) return;
      if (e.key === "Escape") {
        if (document.querySelector("[data-radix-popper-content-wrapper]")) return;
        if (panelRef.current) {
          e.preventDefault();
          clearPanel();
        }
        return;
      }
      const action = shortcutOf(e, isTextField(document.activeElement));
      if (!action) return;
      e.preventDefault();
      if (action.type === "mode") switchMode(action.mode);
      else if (action.type === "auto") toggleAuto();
      else if (action.type === "undo") {
        const row = newestUndoable(parseLog(readStored("session", STORAGE_KEYS.log)));
        if (row) void undoRow(row);
      } else if (action.type === "open") {
        const current = panelRef.current;
        if (current?.mode === "consume" && canOpen && !busy) void book(current, "open");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    assignBarcode,
    book,
    busy,
    canOpen,
    clearPanel,
    switchMode,
    toggleAuto,
    undoRow,
    workflowInput,
  ]);

  // Back from the product form (`returnto=/scan`): reopen the panel for the new product.
  const returned = useRef(false);
  useEffect(() => {
    if (returned.current) return;
    const name = searchParams.get("product-name");
    if (name === null) return;
    returned.current = true;
    const product = productForName(data.products, name) ?? findProductPrefill(data.products, name);
    const flow = searchParams.get("flow");
    const barcode =
      flow === FLOW.ADD_BARCODE_TO_EXISTING_PRODUCT ? searchParams.get("barcode") : null;
    router.replace("/scan");
    if (!product) return;
    void (async () => {
      if (barcode) {
        await addBarcodeToProduct(product.id, barcode).catch((error: unknown) =>
          showGenericError("Error while saving, probably this item already exists", error),
        );
        router.refresh();
      }
      const selection: ProductSelection = barcode
        ? { product_id: product.id, barcode, grocycode: false, stock_entry_id: null }
        : plainSelection(product.id);
      await openPanel(selection, mode, null, false);
    })();
  }, [data.products, mode, openPanel, router, searchParams]);

  const onWorkflow = (action: WorkflowAction) => {
    const input = workflowInput ?? "";
    setWorkflowInput(null);
    if (action === "add-new-product") router.push(newProductUrl("/scan", input));
    else if (action === "add-new-product-with-barcode") {
      router.push(newProductWithBarcodeUrl("/scan", input));
    } else if (action === "add-barcode") {
      setAssignDraft(null);
      setAssignBarcode(input);
    } else focusField("scan");
  };

  const assignTo = async (productId: number) => {
    const barcode = assignBarcode;
    setAssignBarcode(null);
    if (barcode === null) return;
    try {
      await addBarcodeToProduct(productId, barcode);
      router.refresh();
      onSelection(
        { product_id: productId, barcode, grocycode: false, stock_entry_id: null },
        null,
        false,
      );
    } catch (error) {
      showGenericError("Error while saving, probably this item already exists", error);
      focusField("scan");
    }
  };

  const modeBar = (
    <div className="flex flex-wrap items-center gap-3">
      <ToggleGroup
        type="single"
        variant="outline"
        value={mode}
        aria-label="Mode"
        onValueChange={(v) => {
          if (v) switchMode(v as ScanMode);
        }}
      >
        {MODES.filter((m) => data.modes.includes(m.mode)).map((m) => (
          <ToggleGroupItem
            key={m.mode}
            value={m.mode}
            aria-keyshortcuts={`Alt+${m.key}`}
            title={`Alt+${m.key}`}
            className="max-md:h-10 max-md:px-2"
            onMouseUp={() => focusField("scan")}
          >
            {m.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div data-slot="toggle-row" className="flex items-center gap-2 max-md:min-h-10">
        <Switch
          id="scan-auto"
          checked={auto}
          onCheckedChange={toggleAuto}
          aria-keyshortcuts="Alt+A"
        />
        <Label htmlFor="scan-auto">
          Auto
        </Label>
      </div>
      <Popover>
        <PopoverTrigger asChild>
          <Button type="button" variant="ghost" size="icon" aria-label="Keyboard shortcuts">
            <Keyboard aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-80"
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            focusField("scan");
          }}
        >
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            {KEYBOARD_MAP.map(([keys, what]) => (
              <div key={keys} className="contents">
                <dt className="font-mono font-medium">{keys}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </PopoverContent>
      </Popover>
    </div>
  );

  const unitOpts = panel ? optionsOf(panel.source) : [];
  const log = (
    <SessionLog
      rows={rows}
      pending={undoPending}
      onUndo={(row) => void undoRow(row)}
      onClear={() => {
        dispatchLog({ type: "clear" });
        focusField("scan");
      }}
    />
  );

  return (
    <div className="grid min-w-0 gap-3" data-template="scan-page">
      <PageHeader title="Scan" className="max-md:hidden" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,720px)_minmax(18rem,1fr)] lg:items-start">
        <div className="grid min-w-0 gap-3">
          {modeBar}
          <div className="flex items-center gap-2">
            <Label htmlFor="scan-input" className="sr-only">
              Barcode, grocycode or product name
            </Label>
            <ProductCombobox
              id="scan-input"
              autoFocus
              value={null}
              options={options}
              draft={draft}
              placeholder="Scan or type a barcode or product name"
              onDraftChange={setDraft}
              onPick={(id) => {
                if (id !== null) onSelection(plainSelection(id), null, true);
              }}
              onCommit={(text, trigger) => {
                if (trigger === "blur") return;
                if (text.trim() === "") {
                  setDraft(null);
                  bookNow();
                  return;
                }
                resolveText(text);
              }}
              commitFirst={(text) => {
                const { code, amount } = parseScanInput(text);
                return (
                  amount !== null ||
                  code.startsWith("grcy") ||
                  resolveProductCode(data.products, code) !== null
                );
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.defaultPrevented) {
                  e.preventDefault();
                  bookNow();
                } else if (e.key === "Tab" && !e.shiftKey && draft) {
                  const { code, amount } = parseScanInput(draft);
                  if (amount !== null || resolveProductCode(data.products, code) !== null) {
                    e.preventDefault();
                    resolveText(draft);
                  }
                }
              }}
              className={cn(
                "[&_input]:h-12 [&_input]:text-lg [&_input]:transition-colors",
                flash === "ok" &&
                  "[&_input]:border-green-600 [&_input]:ring-2 [&_input]:ring-green-600/40",
                flash === "error" &&
                  "[&_input]:border-destructive [&_input]:ring-2 [&_input]:ring-destructive/40",
              )}
              data-flash={flash ?? undefined}
            />
            {flags.cameraScanning ? (
              <Button
                type="button"
                variant={camera ? "default" : "outline"}
                size="icon"
                className="size-12"
                aria-pressed={camera}
                aria-label="Camera"
                onClick={() => {
                  setCamera((c) => !c);
                  focusField("scan");
                }}
              >
                <Camera aria-hidden />
              </Button>
            ) : null}
          </div>
          {camera ? <ScanCamera onCode={resolveText} /> : null}
          {panel ? (
            <ActionPanel
              mode={panel.mode}
              source={panel.source}
              values={panel.values}
              onChange={(patch) =>
                setPanel((p) =>
                  p ? { ...p, values: { ...p.values, ...patch }, invalid: null } : p,
                )
              }
              options={unitOpts}
              flags={flags}
              locations={data.locations}
              shoppingLocations={data.shoppingLocations}
              formatOptions={formatOptions}
              invalid={panel.invalid}
              error={panel.error}
              busy={busy}
              onBook={() => void book(panel, "book")}
              onOpen={panel.mode === "consume" && canOpen ? () => void book(panel, "open") : null}
              onPurchaseInstead={
                panel.mode === "consume" &&
                panel.error === NOT_IN_STOCK &&
                data.modes.includes("purchase")
                  ? () => switchMode("purchase")
                  : null
              }
              onClose={clearPanel}
            />
          ) : null}
          <Collapsible open={logOpen} onOpenChange={setLogOpen} className="lg:hidden">
            <CollapsibleTrigger asChild>
              <Button type="button" variant="outline" size="lg" className="w-full justify-between">
                Session log ({rows.length})
                <ChevronDownIcon
                  aria-hidden="true"
                  className={cn("transition-transform", logOpen && "rotate-180")}
                />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="pt-3">{log}</CollapsibleContent>
          </Collapsible>
        </div>
        <aside aria-label="Session log" className="hidden lg:sticky lg:top-4 lg:block">
          {log}
        </aside>
      </div>

      <WorkflowDialog
        input={workflowInput}
        disallowAdd={false}
        externalLookupName={null}
        retryLabel={null}
        onAction={onWorkflow}
        onCancel={() => {
          setWorkflowInput(null);
          focusField("scan");
        }}
      />
      <Dialog
        open={assignBarcode !== null}
        onOpenChange={(open) => {
          if (!open) {
            setAssignBarcode(null);
            focusField("scan");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add as barcode to existing product</DialogTitle>
            <DialogDescription>
              Choose the product for the barcode &quot;{assignBarcode}&quot;.
            </DialogDescription>
          </DialogHeader>
          <Label htmlFor="scan-assign-product">Product</Label>
          <ProductCombobox
            id="scan-assign-product"
            autoFocus
            value={null}
            options={options}
            draft={assignDraft}
            onDraftChange={setAssignDraft}
            onPick={(id) => {
              if (id !== null) void assignTo(id);
            }}
            onCommit={(text, trigger) => {
              if (trigger === "blur") return;
              const product = productForName(data.products, text);
              if (product) void assignTo(product.id);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
