// Owner WP: ADD-001
"use client";

/**
 * Continuous camera view of the quick scan page, built on the barcode-scanner engine (P4-10):
 * `startCameraScan` reads one code and stops, so the view restarts it after every read. The same
 * code is ignored for 2 s, so holding a can in front of the camera books it once.
 */
import { useEffect, useRef, useState } from "react";

import {
  CAMERA_ACCESS_HINT,
  startCameraScan,
  type CameraScan,
} from "@/components/grocy/barcode-scanner";
import { readStoredCamera } from "@/components/grocy/barcode-scanner/engine";

import { isCameraRepeat } from "../logic";

export interface ScanCameraProps {
  readonly onCode: (code: string) => void;
}

export function ScanCamera({ onCode }: ScanCameraProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onCodeRef = useRef(onCode);
  const [error, setError] = useState<string | null>(null);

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

    const run = async () => {
      try {
        scan = await startCameraScan(video, readStoredCamera(), (code) => {
          const now = performance.now();
          // Every read of the same code extends the guard: a held can books once.
          const repeat = isCameraRepeat(last, code, now);
          last = { code, at: now };
          if (!repeat) onCodeRef.current(code);
          if (!cancelled) restart = setTimeout(() => void run(), 150);
        });
        if (cancelled) scan.stop();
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
  }, []);

  return (
    <div className="grid gap-1" data-testid="scan-camera">
      <video
        ref={videoRef}
        className="aspect-video w-full rounded-md bg-black object-cover"
        muted
        playsInline
        aria-label="Camera"
      />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
