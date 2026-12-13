"use client";
// Owner WP: P4-10
/**
 * "Barcode scanner testing" (legacy `barcodescannertesting.js`): type the expected barcode, then
 * scan into the scan field (keyboard/USB scanner + Enter, or the camera). Every scan is counted
 * as a hit or a miss and listed, newest first.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { CameraScanButton } from "@/components/grocy/barcode-scanner";
import { EditPage, EditSection } from "@/components/grocy/page-templates";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface ScannedCode {
  readonly key: number;
  readonly barcode: string;
  readonly hit: boolean;
}

export interface BarcodeScannerTestingProps {
  /** Legacy `?barcode=`: fills the expected barcode and focuses the scan field. */
  readonly initialExpected: string;
}

/** Legacy: the scan field and camera button stay disabled until the expected barcode has 2+ characters. */
export function scanEnabled(expected: string): boolean {
  return expected.length > 1;
}

export function BarcodeScannerTesting({ initialExpected }: BarcodeScannerTestingProps) {
  const [expected, setExpected] = useState(initialExpected);
  const [scanned, setScanned] = useState("");
  const [codes, setCodes] = useState<readonly ScannedCode[]>([]);
  const expectedRef = useRef<HTMLInputElement>(null);
  const scanRef = useRef<HTMLInputElement>(null);
  const nextKey = useRef(0);
  const enabled = scanEnabled(expected);
  const hits = codes.filter((c) => c.hit).length;
  const misses = codes.length - hits;

  useEffect(() => {
    if (scanEnabled(initialExpected)) scanRef.current?.focus();
    else expectedRef.current?.focus();
  }, [initialExpected]);

  function check(barcode: string) {
    if (barcode.length === 0) return;
    const key = nextKey.current++;
    setCodes((list) => [{ key, barcode, hit: barcode === expected }, ...list]);
    setScanned("");
    // Legacy refocuses the scan field unless the user moved to the expected barcode.
    setTimeout(() => {
      if (document.activeElement !== expectedRef.current) scanRef.current?.focus();
    }, 0);
  }

  function onScanKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    check(e.currentTarget.value);
  }

  return (
    <EditPage title="Barcode scanner testing">
      <EditSection>
        <form noValidate className="grid gap-4" onSubmit={(e) => e.preventDefault()}>
          <div className="grid gap-1.5">
            <Label htmlFor="expected_barcode">Expected barcode</Label>
            <Input
              ref={expectedRef}
              id="expected_barcode"
              name="expected_barcode"
              required
              aria-required
              value={expected}
              onChange={(e) => setExpected(e.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="scanned_barcode">Scan field</Label>
            <div className="flex items-center gap-2">
              <Input
                ref={scanRef}
                id="scanned_barcode"
                name="scanned_barcode"
                autoComplete="off"
                disabled={!enabled}
                value={scanned}
                onChange={(e) => setScanned(e.target.value)}
                onKeyDown={onScanKeyDown}
                onBlur={(e) => check(e.currentTarget.value)}
              />
              <CameraScanButton target="scanned_barcode" disabled={!enabled} onScan={check} />
            </div>
          </div>
          <div className="grid gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span id="scanned_codes-label" className="text-sm font-medium">
                Scanned barcodes
              </span>
              <span className="text-sm font-bold" aria-live="polite">
                <span className="text-success">
                  Hit: <span data-testid="hit-count">{hits}</span>
                </span>
                {" // "}
                <span className="text-destructive">
                  Miss: <span data-testid="miss-count">{misses}</span>
                </span>
              </span>
            </div>
            <ul
              id="scanned_codes"
              aria-labelledby="scanned_codes-label"
              className="h-[30lh] overflow-y-auto rounded-md border text-sm"
            >
              {codes.map((c) => (
                <li
                  key={c.key}
                  className={cn(
                    "flex justify-between gap-2 px-3 py-1",
                    c.hit
                      ? "bg-success text-success-foreground"
                      : "bg-destructive text-destructive-foreground",
                  )}
                >
                  <span className="break-all">{c.barcode}</span>
                  <span className="shrink-0 text-xs font-medium">{c.hit ? "Hit" : "Miss"}</span>
                </li>
              ))}
            </ul>
          </div>
        </form>
      </EditSection>
    </EditPage>
  );
}
