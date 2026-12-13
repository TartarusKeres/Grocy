// Owner WP: P4-10
"use client";

import { Camera } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

import type { BarcodeSource, BarcodeSourceProps } from "@/components/grocy/product-picker";
import { useOptionalShell } from "@/components/providers/shell";
import { Button } from "@/components/ui/button";

import { CameraScannerDialog } from "./camera-scanner-dialog";

/** Legacy `FEATURE_FLAG_DISABLE_BROWSER_BARCODE_CAMERA_SCANNING` hides every camera button. */
export function useCameraScanningEnabled(): boolean {
  const shell = useOptionalShell();
  return shell?.featureFlags.DISABLE_BROWSER_BARCODE_CAMERA_SCANNING !== true;
}

export interface CameraScanButtonProps extends BarcodeSourceProps {
  /** Id of the input the scan goes to (legacy `data-target`), for the button's accessible name. */
  target?: string;
  /** Open the dialog from outside (retry from the picker's workflow dialog). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

/**
 * Legacy `#camerabarcodescanner-start-button`: a camera button next to a barcode input that opens
 * the scanner dialog. Renders nothing when browser camera scanning is disabled.
 */
export function CameraScanButton({
  onScan,
  disabled,
  target,
  open: openProp,
  onOpenChange,
}: CameraScanButtonProps) {
  const enabled = useCameraScanningEnabled();
  const [ownOpen, setOwnOpen] = useState(false);
  const open = openProp ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  if (!enabled) return null;
  return (
    <>
      <Button
        type="button"
        size="icon"
        variant="default"
        className="camerabarcodescanner-start-button shrink-0"
        disabled={disabled}
        aria-label="Scan a barcode with the camera"
        aria-controls={target}
        onClick={() => setOpen(true)}
      >
        <Camera aria-hidden />
      </Button>
      <CameraScannerDialog open={open} onOpenChange={setOpen} onScan={onScan} />
    </>
  );
}

/** A tiny store per source: lets `retry.start` open the dialog of the mounted button. */
function createOpenStore() {
  let request: ((barcode: string) => void) | null = null;
  const listeners = new Set<() => void>();
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get: () => request,
    set(next: ((barcode: string) => void) | null) {
      request = next;
      for (const l of listeners) l();
    },
  };
}

/**
 * The camera as a product-picker {@link BarcodeSource}: the button next to the input, and "C"
 * (retry camera scanning) in the "Create or assign product" dialog. Create one per picker.
 */
export function createCameraBarcodeSource(id = "camera"): BarcodeSource {
  const store = createOpenStore();
  function CameraSourceControl({ onScan, disabled }: BarcodeSourceProps) {
    const retryScan = useSyncExternalStore(store.subscribe, store.get, () => null);
    const [ownOpen, setOwnOpen] = useState(false);
    return (
      <CameraScanButton
        disabled={disabled}
        open={ownOpen || retryScan !== null}
        onOpenChange={(next) => {
          setOwnOpen(next);
          if (!next) store.set(null);
        }}
        onScan={(barcode) => (retryScan ?? onScan)(barcode)}
      />
    );
  }
  return {
    id,
    Control: CameraSourceControl,
    retry: { label: "Retry camera scanning", start: (onScan) => store.set(onScan) },
  };
}
