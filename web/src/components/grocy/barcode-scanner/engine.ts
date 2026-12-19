// Owner WP: P4-10
/**
 * Camera barcode decoding (port of the scanning part of
 * `public/viewjs/components/camerabarcodescanner.js`). Uses the native `BarcodeDetector` when the
 * browser has one that reads EAN-13, otherwise ZXing (`@zxing/browser`, as legacy). Both read the
 * legacy formats: EAN-8, EAN-13, Code 39, Code 128, Data Matrix and QR codes, plus UPC-A and UPC-E
 * (FIX-012), so a 12-digit UPC-A is not reported as an EAN-13 with a leading 0.
 */
import { BarcodeFormat, DecodeHintType } from "@zxing/library";

/** localStorage key of the chosen camera (legacy `window.localStorage.cameraId`). */
export const CAMERA_STORAGE_KEY = "cameraId";

/** Delay between two decode attempts, in ms. */
const SCAN_INTERVAL_MS = 100;

/** Formats legacy configured for ZXing, as `BarcodeDetector` format names. */
export const NATIVE_FORMATS = [
  "ean_8",
  "ean_13",
  // FIX-012: without the UPC formats a UPC-A is decoded as EAN-13 with a leading 0.
  "upc_a",
  "upc_e",
  "code_39",
  "code_128",
  "data_matrix",
  "qr_code",
] as const;

const ZXING_FORMATS = [
  BarcodeFormat.EAN_8,
  BarcodeFormat.EAN_13,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.CODE_39,
  BarcodeFormat.CODE_128,
  BarcodeFormat.DATA_MATRIX,
  BarcodeFormat.QR_CODE,
];

/** The part of the (not yet typed) Shape Detection API this module uses. */
interface NativeBarcodeDetector {
  detect(source: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}
interface NativeBarcodeDetectorClass {
  new (options: { formats: string[] }): NativeBarcodeDetector;
  getSupportedFormats(): Promise<string[]>;
}

/** A running scan: the camera track (torch, settings) and a way to stop it. */
export interface CameraScan {
  readonly track: MediaStreamTrack | null;
  stop(): void;
}

export class CameraUnavailableError extends Error {
  constructor(message = "Camera access is not available") {
    super(message);
    this.name = "CameraUnavailableError";
  }
}

async function nativeDetector(): Promise<NativeBarcodeDetector | null> {
  const Detector = (globalThis as { BarcodeDetector?: NativeBarcodeDetectorClass }).BarcodeDetector;
  if (!Detector) return null;
  try {
    const supported = await Detector.getSupportedFormats();
    const formats = NATIVE_FORMATS.filter((f) => supported.includes(f));
    return formats.includes("ean_13") ? new Detector({ formats }) : null;
  } catch {
    return null;
  }
}

/** Legacy `decodeFromVideoDevice(cameraId)`: the stored camera, else the back camera. */
export function cameraConstraints(deviceId: string | null): MediaStreamConstraints {
  return {
    audio: false,
    video: deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "environment" },
  };
}

/**
 * Opens the camera `deviceId` (null = the default back camera), shows it in `video` and calls
 * `onDetected` once with the first decoded barcode; the scan stops itself after that. Rejects
 * when the camera cannot be opened (no `getUserMedia`, insecure context, permission denied).
 */
export async function startCameraScan(
  video: HTMLVideoElement,
  deviceId: string | null,
  onDetected: (barcode: string) => void,
): Promise<CameraScan> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
    throw new CameraUnavailableError();
  }
  const stream = await navigator.mediaDevices.getUserMedia(cameraConstraints(deviceId));
  const track = stream.getVideoTracks()[0] ?? null;
  let stopped = false;
  let stopDecoder: () => void = () => undefined;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    stopDecoder();
    for (const t of stream.getTracks()) t.stop();
    video.srcObject = null;
  };
  const detected = (code: string) => {
    if (stopped) return;
    stop();
    onDetected(code);
  };

  try {
    const detector = await nativeDetector();
    if (detector) {
      video.srcObject = stream;
      video.muted = true;
      video.playsInline = true;
      await video.play();
      let timer: ReturnType<typeof setTimeout> | undefined;
      const tick = async () => {
        if (stopped) return;
        if (video.readyState >= 2) {
          try {
            const [first] = await detector.detect(video);
            if (first?.rawValue) return detected(first.rawValue);
          } catch {
            // A frame that cannot be read: try the next one.
          }
        }
        if (!stopped) timer = setTimeout(() => void tick(), SCAN_INTERVAL_MS);
      };
      stopDecoder = () => clearTimeout(timer);
      void tick();
    } else {
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      const reader = new BrowserMultiFormatReader(
        new Map([[DecodeHintType.POSSIBLE_FORMATS, ZXING_FORMATS]]),
        { delayBetweenScanAttempts: SCAN_INTERVAL_MS },
      );
      const controls = await reader.decodeFromStream(stream, video, (result) => {
        if (result) detected(result.getText());
      });
      stopDecoder = () => controls.stop();
      if (stopped) controls.stop();
    }
  } catch (err) {
    stop();
    throw err;
  }
  return { track, stop };
}

/** Video inputs for the camera select (labels are only known once access was granted). */
export async function listCameras(): Promise<MediaDeviceInfo[]> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) return [];
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter((d) => d.kind === "videoinput");
}

/** Whether the camera of `track` has a torch (legacy `CheckCapabilities`). */
export function hasTorch(track: MediaStreamTrack | null): boolean {
  if (!track || typeof track.getCapabilities !== "function") return false;
  return (track.getCapabilities() as { torch?: unknown }).torch === true;
}

/** Legacy `TorchToggle`: switches the torch of `track` on or off. */
export async function setTorch(track: MediaStreamTrack, on: boolean): Promise<void> {
  await track.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] });
}

export function readStoredCamera(): string | null {
  try {
    return globalThis.localStorage?.getItem(CAMERA_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function storeCamera(deviceId: string | null): void {
  try {
    if (deviceId) globalThis.localStorage?.setItem(CAMERA_STORAGE_KEY, deviceId);
    else globalThis.localStorage?.removeItem(CAMERA_STORAGE_KEY);
  } catch {
    // Storage blocked (private mode): the choice only lasts for this dialog.
  }
}
