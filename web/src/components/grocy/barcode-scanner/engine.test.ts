// Owner WP: P4-10
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type * as Ponyfill from "barcode-detector/ponyfill";
import { ZXING_WASM_SHA256 } from "barcode-detector/ponyfill";
import { afterEach, describe, expect, it, vi } from "vitest";

const ponyfill = vi.hoisted(() => ({
  created: [] as { formats: string[] }[],
  prepared: [] as { overrides: { locateFile: (path: string, prefix: string) => string } }[],
  detect: vi.fn(),
}));

vi.mock("barcode-detector/ponyfill", async (importOriginal) => {
  const actual = await importOriginal<typeof Ponyfill>();
  class BarcodeDetector {
    constructor(options: { formats: string[] }) {
      ponyfill.created.push(options);
    }
    detect = ponyfill.detect;
  }
  return {
    ...actual,
    BarcodeDetector,
    prepareZXingModule: (options: (typeof ponyfill.prepared)[number]) => {
      ponyfill.prepared.push(options);
    },
  };
});

import {
  CameraUnavailableError,
  NATIVE_FORMATS,
  ZXING_WASM_PATH,
  cameraConstraints,
  hasTorch,
  setTorch,
  startCameraScan,
} from "./engine";

function fakeStream() {
  const track = { stop: vi.fn(), getCapabilities: () => ({}) };
  return {
    track,
    stream: { getVideoTracks: () => [track], getTracks: () => [track] } as unknown as MediaStream,
  };
}

function fakeVideo() {
  return {
    srcObject: null as unknown,
    muted: false,
    playsInline: false,
    readyState: 4,
    play: vi.fn(() => Promise.resolve()),
  } as unknown as HTMLVideoElement;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("camera engine", () => {
  it("asks for the stored camera, else the back camera", () => {
    expect(cameraConstraints("abc")).toEqual({
      audio: false,
      video: { deviceId: { exact: "abc" } },
    });
    expect(cameraConstraints(null)).toEqual({
      audio: false,
      video: { facingMode: "environment" },
    });
  });

  it("detects torch support from the track capabilities", async () => {
    expect(hasTorch(null)).toBe(false);
    expect(hasTorch({ getCapabilities: () => ({}) } as unknown as MediaStreamTrack)).toBe(false);
    const track = {
      getCapabilities: () => ({ torch: true }),
      applyConstraints: vi.fn(() => Promise.resolve()),
    };
    expect(hasTorch(track as unknown as MediaStreamTrack)).toBe(true);
    await setTorch(track as unknown as MediaStreamTrack, true);
    expect(track.applyConstraints).toHaveBeenCalledWith({ advanced: [{ torch: true }] });
  });

  it("rejects without camera support", async () => {
    vi.stubGlobal("navigator", {});
    await expect(startCameraScan(fakeVideo(), null, vi.fn())).rejects.toBeInstanceOf(
      CameraUnavailableError,
    );
  });

  it("uses the native BarcodeDetector with the legacy formats and stops after the first code", async () => {
    const { stream, track } = fakeStream();
    const getUserMedia = vi.fn(() => Promise.resolve(stream));
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia } });
    const created: { formats: string[] }[] = [];
    const detect = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ rawValue: "4006381333931" }]);
    class FakeDetector {
      static getSupportedFormats = () => Promise.resolve(["qr_code", "ean_13", "ean_8", "upc_a"]);
      constructor(options: { formats: string[] }) {
        created.push(options);
      }
      detect = detect;
    }
    vi.stubGlobal("BarcodeDetector", FakeDetector);
    const video = fakeVideo();
    const onDetected = vi.fn();
    const scan = await startCameraScan(video, "cam-1", onDetected);
    expect(getUserMedia).toHaveBeenCalledWith(cameraConstraints("cam-1"));
    expect(video.srcObject).toBe(stream);
    expect(created).toEqual([{ formats: ["ean_8", "ean_13", "upc_a", "qr_code"] }]);
    expect(NATIVE_FORMATS).toContain("code_128");
    await vi.waitFor(() => expect(onDetected).toHaveBeenCalledWith("4006381333931"));
    expect(onDetected).toHaveBeenCalledOnce();
    expect(track.stop).toHaveBeenCalled();
    expect(video.srcObject).toBeNull();
    expect(scan.track).toBe(track);
    scan.stop();
    expect(track.stop).toHaveBeenCalledOnce();
  });

  it("stops the camera when starting the decoder fails", async () => {
    const { stream, track } = fakeStream();
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: () => Promise.resolve(stream) } });
    class FakeDetector {
      static getSupportedFormats = () => Promise.resolve(["ean_13"]);
      detect = vi.fn();
    }
    vi.stubGlobal("BarcodeDetector", FakeDetector);
    const video = fakeVideo();
    vi.mocked(video.play).mockRejectedValue(new Error("NotAllowedError"));
    await expect(startCameraScan(video, null, vi.fn())).rejects.toThrow("NotAllowedError");
    expect(track.stop).toHaveBeenCalled();
  });

  it("falls back to the zxing-wasm ponyfill with the app's own .wasm file", async () => {
    const { stream } = fakeStream();
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: () => Promise.resolve(stream) } });
    ponyfill.detect.mockResolvedValueOnce([{ rawValue: "012345678905" }]);
    const onDetected = vi.fn();
    await startCameraScan(fakeVideo(), null, onDetected);
    await vi.waitFor(() => expect(onDetected).toHaveBeenCalledWith("012345678905"));
    expect(ponyfill.created).toEqual([{ formats: [...NATIVE_FORMATS] }]);
    const locate = ponyfill.prepared[0]?.overrides.locateFile;
    expect(locate?.("zxing_reader.wasm", "https://cdn.example/")).toBe(ZXING_WASM_PATH);
    expect(locate?.("other.js", "/x/")).toBe("/x/other.js");
  });

  it("uses the ponyfill when the native detector cannot read EAN-13", async () => {
    const { stream } = fakeStream();
    vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: () => Promise.resolve(stream) } });
    class QrOnly {
      static getSupportedFormats = () => Promise.resolve(["qr_code"]);
      detect = vi.fn();
    }
    vi.stubGlobal("BarcodeDetector", QrOnly);
    ponyfill.created.length = 0;
    ponyfill.detect.mockResolvedValueOnce([{ rawValue: "4006381333931" }]);
    const onDetected = vi.fn();
    await startCameraScan(fakeVideo(), null, onDetected);
    await vi.waitFor(() => expect(onDetected).toHaveBeenCalledWith("4006381333931"));
    expect(ponyfill.created).toHaveLength(1);
  });
});

describe("self-hosted zxing-wasm binary", () => {
  it("public/zxing holds the reader .wasm of the installed zxing-wasm version", () => {
    const file = readFileSync(join(process.cwd(), "public", ZXING_WASM_PATH));
    expect(createHash("sha256").update(file).digest("hex")).toBe(ZXING_WASM_SHA256);
  });
});
