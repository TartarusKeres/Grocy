// Owner WP: P4-10
"use client";

import { Lightbulb, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { showGenericError } from "@/components/grocy/form";
import { useOptionalShell } from "@/components/providers/shell";
import { uiSound } from "@/components/runtime/ui-sound";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  hasTorch,
  listCameras,
  readStoredCamera,
  setTorch,
  startCameraScan,
  storeCamera,
  type CameraScan,
} from "./engine";

/** Legacy toastr hint after a failed start. */
export const CAMERA_ACCESS_HINT =
  "Camera access is only possible when supported and allowed by your browser and when Grocy is served via a secure (https://) connection";

/** Legacy wait before switching the torch on (`setTimeout(…, 250)`). */
const AUTO_TORCH_DELAY_MS = 250;

export interface CameraScannerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called once with the decoded barcode; the dialog closes itself first. */
  onScan: (barcode: string) => void;
}

/**
 * Port of the camera scanner dialog (`camerabarcodescanner.js`): "Scan a barcode" with the live
 * video, a camera select (choice kept in localStorage `cameraId`, like legacy) and a torch button
 * when the camera has one (switched on automatically with `FEATURE_FLAG_AUTO_TORCH_ON_WITH_CAMERA`).
 * The first decoded code beeps, closes the dialog and goes to `onScan`.
 */
export function CameraScannerDialog({ open, onOpenChange, onScan }: CameraScannerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl" data-testid="camera-scanner-dialog">
        <DialogHeader>
          <DialogTitle>Scan a barcode</DialogTitle>
          <DialogDescription className="sr-only">
            Hold a barcode in front of the camera
          </DialogDescription>
        </DialogHeader>
        {open ? <CameraView onOpenChange={onOpenChange} onScan={onScan} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function CameraView({ onOpenChange, onScan }: Omit<CameraScannerDialogProps, "open">) {
  const shell = useOptionalShell();
  const autoTorch = shell?.featureFlags.AUTO_TORCH_ON_WITH_CAMERA ?? true;
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraId, setCameraId] = useState<string | null>(readStoredCamera);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [scan, setScan] = useState<CameraScan | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  const callbacks = useRef({ onOpenChange, onScan });
  useEffect(() => {
    callbacks.current = { onOpenChange, onScan };
  });

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let cancelled = false;
    let running: CameraScan | null = null;
    let torchTimer: ReturnType<typeof setTimeout> | undefined;
    startCameraScan(video, cameraId, (barcode) => {
      uiSound.barcodeScannerBeep();
      callbacks.current.onOpenChange(false);
      callbacks.current.onScan(barcode);
    })
      .then(async (started) => {
        if (cancelled) return started.stop();
        running = started;
        setScan(started);
        const list = await listCameras();
        if (cancelled) return;
        setCameras(list);
        if (autoTorch && hasTorch(started.track)) {
          torchTimer = setTimeout(() => {
            if (cancelled || !started.track) return;
            void setTorch(started.track, true)
              .then(() => setTorchOn(true))
              .catch(() => undefined);
          }, AUTO_TORCH_DELAY_MS);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        showGenericError("Error while initializing the barcode scanning library", err);
        toast.info(CAMERA_ACCESS_HINT);
        storeCamera(null);
        callbacks.current.onOpenChange(false);
      });
    return () => {
      cancelled = true;
      clearTimeout(torchTimer);
      running?.stop();
      setScan(null);
      setTorchOn(false);
    };
  }, [cameraId, autoTorch]);

  const track = scan?.track ?? null;
  const torch = hasTorch(track);
  const activeId = cameraId ?? track?.getSettings?.().deviceId ?? "";

  return (
    <>
      <div className="relative flex min-h-48 items-center justify-center overflow-hidden rounded-md bg-black">
        <video
          ref={videoRef}
          id="camerabarcodescanner-livestream"
          className="max-h-[60vh] w-full object-contain"
          muted
          playsInline
          aria-label="Camera preview"
        />
        {scan ? null : (
          <Loader2
            className="absolute size-8 animate-spin text-white"
            aria-label="Starting camera"
          />
        )}
      </div>
      {cameras.length > 0 ? (
        <div className="grid gap-1.5">
          <Label htmlFor="camerabarcodescanner-camera">Camera</Label>
          <Select
            value={activeId}
            onValueChange={(id) => {
              storeCamera(id);
              setCameraId(id);
            }}
          >
            <SelectTrigger id="camerabarcodescanner-camera" className="w-full">
              <SelectValue placeholder="Camera" />
            </SelectTrigger>
            <SelectContent>
              {cameras.map((c, i) => (
                <SelectItem key={c.deviceId || i} value={c.deviceId || `camera-${i}`}>
                  {c.label || `Camera ${i + 1}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ) : null}
      {torch && track ? (
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            aria-pressed={torchOn}
            onClick={() => {
              const next = !torchOn;
              void setTorch(track, next)
                .then(() => setTorchOn(next))
                .catch(() => undefined);
            }}
          >
            <Lightbulb aria-hidden />
            {torchOn ? "Torch off" : "Torch on"}
          </Button>
        </DialogFooter>
      ) : null}
    </>
  );
}
