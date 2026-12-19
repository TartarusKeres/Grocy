// Owner WP: ADD-001
"use client";

/**
 * Continuous camera view of the quick scan page, built on the barcode-scanner engine (P4-10):
 * `startCameraScan` reads one code and stops, so the view restarts it after every read. The same
 * code is ignored for 2 s, so holding a can in front of the camera books it once.
 * FIX-012: camera select (shared `cameraId` storage) and torch, as in the scanner dialog.
 */
import { Lightbulb } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  CAMERA_ACCESS_HINT,
  hasTorch,
  listCameras,
  setTorch,
  startCameraScan,
  type CameraScan,
} from "@/components/grocy/barcode-scanner";
import { readStoredCamera, storeCamera } from "@/components/grocy/barcode-scanner/engine";
import { useOptionalShell } from "@/components/providers/shell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { isCameraRepeat } from "../logic";

export interface ScanCameraProps {
  readonly onCode: (code: string) => void;
}

export function ScanCamera({ onCode }: ScanCameraProps) {
  const shell = useOptionalShell();
  const autoTorch = shell?.featureFlags.AUTO_TORCH_ON_WITH_CAMERA ?? true;
  const videoRef = useRef<HTMLVideoElement>(null);
  const onCodeRef = useRef(onCode);
  const [error, setError] = useState<string | null>(null);
  const [cameraId, setCameraId] = useState<string | null>(readStoredCamera);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [track, setTrack] = useState<MediaStreamTrack | null>(null);
  const [torchOn, setTorchOn] = useState(false);
  /** The torch wish, re-applied to the new track after every restart (null: not decided yet). */
  const torchWanted = useRef<boolean | null>(null);

  useEffect(() => {
    onCodeRef.current = onCode;
  }, [onCode]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let cancelled = false;
    let scan: CameraScan | null = null;
    let last: { code: string; at: number } | null = null;
    let restart: ReturnType<typeof setTimeout> | undefined;
    let listed = false;

    const run = async () => {
      try {
        const started = await startCameraScan(video, cameraId, (code) => {
          const now = performance.now();
          // Every read of the same code extends the guard: a held can books once.
          const repeat = isCameraRepeat(last, code, now);
          last = { code, at: now };
          if (!repeat) onCodeRef.current(code);
          if (!cancelled) restart = setTimeout(() => void run(), 150);
        });
        scan = started;
        if (cancelled) return started.stop();
        setTrack(started.track);
        if (!listed) {
          listed = true;
          void listCameras().then((list) => {
            if (!cancelled) setCameras(list);
          });
        }
        if (torchWanted.current === null) torchWanted.current = autoTorch;
        if (torchWanted.current && started.track && hasTorch(started.track)) {
          void setTorch(started.track, true)
            .then(() => setTorchOn(true))
            .catch(() => undefined);
        }
      } catch {
        if (!cancelled) setError(CAMERA_ACCESS_HINT);
      }
    };
    void run();
    return () => {
      cancelled = true;
      clearTimeout(restart);
      scan?.stop();
    };
  }, [cameraId, autoTorch]);

  const torch = hasTorch(track);
  const activeId = cameraId ?? track?.getSettings?.().deviceId ?? "";

  return (
    <div className="grid gap-2" data-testid="scan-camera">
      <video
        ref={videoRef}
        className="aspect-video w-full rounded-md bg-black object-cover"
        muted
        playsInline
        aria-label="Camera"
      />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {cameras.length > 0 || torch ? (
        <div className="flex flex-wrap items-end gap-2">
          {cameras.length > 0 ? (
            <div className="grid min-w-48 flex-1 gap-1">
              <Label htmlFor="scan-camera-select">Camera</Label>
              <Select
                value={activeId}
                onValueChange={(id) => {
                  storeCamera(id);
                  setTorchOn(false);
                  setCameraId(id);
                }}
              >
                <SelectTrigger id="scan-camera-select" className="w-full">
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
            <Button
              type="button"
              variant="outline"
              aria-pressed={torchOn}
              onClick={() => {
                const next = !torchOn;
                torchWanted.current = next;
                void setTorch(track, next)
                  .then(() => setTorchOn(next))
                  .catch(() => undefined);
              }}
            >
              <Lightbulb aria-hidden />
              {torchOn ? "Torch off" : "Torch on"}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
