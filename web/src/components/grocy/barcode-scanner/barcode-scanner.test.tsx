// Owner WP: P4-10
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { QueryProvider } from "@/client/api";
import { GrocyForm, useGrocyForm } from "@/components/grocy/form";
import { ProductPicker } from "@/components/grocy/product-picker";
import { ConfirmProvider } from "@/components/providers/confirm-dialog";
import { ShellProvider, type ClientShellData } from "@/components/providers/shell";
import { UserSettingsProvider } from "@/components/providers/user-settings";

import { CameraScanButton, createCameraBarcodeSource } from "./camera-scan-button";
import { CAMERA_ACCESS_HINT } from "./camera-scanner-dialog";
import type * as Engine from "./engine";

const engine = vi.hoisted(() => ({
  startCameraScan: vi.fn(),
  listCameras: vi.fn(),
  setTorch: vi.fn(),
  stop: vi.fn(),
  torch: false,
}));
vi.mock("./engine", async (importOriginal) => {
  const actual = await importOriginal<typeof Engine>();
  return {
    ...actual,
    startCameraScan: engine.startCameraScan,
    listCameras: engine.listCameras,
    setTorch: engine.setTorch,
    hasTorch: () => engine.torch,
  };
});

const sound = vi.hoisted(() => ({ beep: vi.fn() }));
vi.mock("@/components/runtime/ui-sound", () => ({
  uiSound: { barcodeScannerBeep: sound.beep },
}));

const toastMock = vi.hoisted(() => ({ error: vi.fn(), warning: vi.fn(), info: vi.fn() }));
vi.mock("sonner", () => ({ toast: toastMock }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/purchase",
  useSearchParams: () => new URLSearchParams(),
}));

Element.prototype.scrollIntoView ??= () => {};

vi.mock("@/components/grocy/product-picker/api", () => ({
  existsAsProductOrBarcode: () => Promise.resolve(false),
  fetchProductDetails: vi.fn(),
  addBarcodeToProduct: vi.fn(),
}));

/** Lets a test "show" a barcode to the mocked camera. */
let detect: ((barcode: string) => void) | null = null;

function shellData(flags: Record<string, boolean> = {}, pluginName = ""): ClientShellData {
  return {
    featureFlags: flags,
    permissions: [],
    externalBarcodeLookupPluginName: pluginName,
  } as unknown as ClientShellData;
}

function Providers({ shell, children }: { shell?: ClientShellData; children: ReactNode }) {
  const inner = (
    <QueryProvider>
      <UserSettingsProvider initial={{}}>
        <ConfirmProvider>{children}</ConfirmProvider>
      </UserSettingsProvider>
    </QueryProvider>
  );
  return shell ? <ShellProvider data={shell}>{inner}</ShellProvider> : inner;
}

beforeEach(() => {
  detect = null;
  engine.torch = false;
  engine.stop.mockReset();
  engine.setTorch.mockReset().mockResolvedValue(undefined);
  engine.listCameras.mockReset().mockResolvedValue([
    { deviceId: "back", label: "Back camera", kind: "videoinput" },
    { deviceId: "front", label: "Front camera", kind: "videoinput" },
  ]);
  engine.startCameraScan
    .mockReset()
    .mockImplementation((_video: unknown, _id: unknown, onDetected: (b: string) => void) => {
      detect = onDetected;
      return Promise.resolve({ track: null, stop: engine.stop });
    });
  sound.beep.mockReset();
  toastMock.error.mockReset();
  toastMock.info.mockReset();
  localStorage.clear();
});
afterEach(cleanup);

describe("CameraScanButton", () => {
  it("opens the dialog, beeps, closes and hands over the first scanned code", async () => {
    const user = userEvent.setup();
    const onScan = vi.fn();
    render(<CameraScanButton onScan={onScan} disabled={false} />);
    await user.click(screen.getByRole("button", { name: "Scan a barcode with the camera" }));
    expect(await screen.findByRole("dialog", { name: "Scan a barcode" })).toBeTruthy();
    await waitFor(() => expect(detect).not.toBeNull());
    expect(engine.startCameraScan.mock.calls[0]?.[1]).toBeNull();
    // The camera select appears once the camera runs.
    expect(await screen.findByRole("combobox", { name: "Camera" })).toBeTruthy();
    act(() => detect!("4006381333931"));
    expect(onScan).toHaveBeenCalledWith("4006381333931");
    expect(sound.beep).toHaveBeenCalledOnce();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(engine.stop).toHaveBeenCalled();
  });

  it("is disabled with its input", () => {
    render(<CameraScanButton onScan={vi.fn()} disabled />);
    expect((screen.getByRole("button", { name: /camera/ }) as HTMLButtonElement).disabled).toBe(
      true,
    );
  });

  it("is hidden when browser camera scanning is disabled", () => {
    render(<CameraScanButton onScan={vi.fn()} disabled={false} />, {
      wrapper: ({ children }) => (
        <Providers shell={shellData({ DISABLE_BROWSER_BARCODE_CAMERA_SCANNING: true })}>
          {children}
        </Providers>
      ),
    });
    expect(screen.queryByRole("button", { name: /camera/ })).toBeNull();
  });

  it("uses the stored camera and keeps a new choice", async () => {
    localStorage.setItem("cameraId", "front");
    const user = userEvent.setup();
    render(<CameraScanButton onScan={vi.fn()} disabled={false} />);
    await user.click(screen.getByRole("button", { name: /camera/ }));
    await waitFor(() => expect(engine.startCameraScan).toHaveBeenCalled());
    expect(engine.startCameraScan.mock.calls[0]?.[1]).toBe("front");
    await user.click(await screen.findByRole("combobox", { name: "Camera" }));
    await user.click(await screen.findByRole("option", { name: "Back camera" }));
    expect(localStorage.getItem("cameraId")).toBe("back");
    await waitFor(() => expect(engine.startCameraScan).toHaveBeenCalledTimes(2));
    expect(engine.startCameraScan.mock.calls[1]?.[1]).toBe("back");
    expect(engine.stop).toHaveBeenCalled();
  });

  it("switches the torch on automatically and toggles it", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      engine.torch = true;
      const track = {} as MediaStreamTrack;
      engine.startCameraScan.mockResolvedValue({ track, stop: engine.stop });
      const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
      render(<CameraScanButton onScan={vi.fn()} disabled={false} />);
      await user.click(screen.getByRole("button", { name: /camera/ }));
      await screen.findByRole("combobox", { name: "Camera" });
      await act(() => vi.advanceTimersByTimeAsync(300));
      expect(engine.setTorch).toHaveBeenCalledWith(track, true);
      const torch = await screen.findByRole("button", { name: "Torch off" });
      await user.click(torch);
      expect(engine.setTorch).toHaveBeenLastCalledWith(track, false);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the torch off without FEATURE_FLAG_AUTO_TORCH_ON_WITH_CAMERA", async () => {
    engine.torch = true;
    engine.startCameraScan.mockResolvedValue({ track: {}, stop: engine.stop });
    const user = userEvent.setup();
    render(<CameraScanButton onScan={vi.fn()} disabled={false} />, {
      wrapper: ({ children }) => (
        <Providers shell={shellData({ AUTO_TORCH_ON_WITH_CAMERA: false })}>{children}</Providers>
      ),
    });
    await user.click(screen.getByRole("button", { name: /camera/ }));
    expect(await screen.findByRole("button", { name: "Torch on" })).toBeTruthy();
    await new Promise((r) => setTimeout(r, 300));
    expect(engine.setTorch).not.toHaveBeenCalled();
  });

  it("shows the legacy errors, forgets the camera and closes when the camera fails", async () => {
    localStorage.setItem("cameraId", "gone");
    engine.startCameraScan.mockRejectedValue(new Error("Permission denied"));
    const user = userEvent.setup();
    render(<CameraScanButton onScan={vi.fn()} disabled={false} />);
    await user.click(screen.getByRole("button", { name: /camera/ }));
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith(
        "Error while initializing the barcode scanning library",
        expect.objectContaining({ description: "Permission denied" }),
      ),
    );
    expect(toastMock.info).toHaveBeenCalledWith(CAMERA_ACCESS_HINT);
    expect(localStorage.getItem("cameraId")).toBeNull();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("createCameraBarcodeSource", () => {
  it("retry.start opens the dialog and sends the scan to the retry callback", async () => {
    const source = createCameraBarcodeSource();
    const onScan = vi.fn();
    const retryScan = vi.fn();
    const { Control } = source;
    render(<Control onScan={onScan} disabled={false} />);
    act(() => source.retry!.start(retryScan));
    expect(await screen.findByRole("dialog", { name: "Scan a barcode" })).toBeTruthy();
    await waitFor(() => expect(detect).not.toBeNull());
    act(() => detect!("ABC123"));
    expect(retryScan).toHaveBeenCalledWith("ABC123");
    expect(onScan).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("ProductPicker defaults (P4-10)", () => {
  const schema = z.object({ product_id: z.number().nullable() });
  type Values = z.infer<typeof schema>;
  const products = [{ id: 3, name: "Milk", barcodes: "9900" }];

  function Picker() {
    const form = useGrocyForm<Values>({ schema, defaultValues: { product_id: null } });
    return (
      <GrocyForm form={form} onSubmit={() => {}} aria-label="Purchase">
        <ProductPicker<Values> products={products} />
      </GrocyForm>
    );
  }

  it("scans with the camera into the picker", async () => {
    const user = userEvent.setup();
    render(<Picker />, { wrapper: ({ children }) => <Providers>{children}</Providers> });
    await user.click(screen.getByRole("button", { name: /camera/ }));
    await waitFor(() => expect(detect).not.toBeNull());
    act(() => detect!("9900"));
    await waitFor(() =>
      expect((screen.getByRole("combobox", { name: /Product/ }) as HTMLInputElement).value).toBe(
        "Milk",
      ),
    );
  });

  it("has no camera button when camera scanning is disabled", () => {
    render(<Picker />, {
      wrapper: ({ children }) => (
        <Providers shell={shellData({ DISABLE_BROWSER_BARCODE_CAMERA_SCANNING: true })}>
          {children}
        </Providers>
      ),
    });
    expect(screen.getByRole("combobox", { name: /Product/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /camera/ })).toBeNull();
  });

  it("offers the configured lookup plugin as E", async () => {
    {
      const user = userEvent.setup();
      render(<Picker />, {
        wrapper: ({ children }) => (
          <Providers shell={shellData({}, "OpenFoodFacts")}>{children}</Providers>
        ),
      });
      await user.type(screen.getByRole("combobox", { name: /Product/ }), "12345{Enter}");
      const e = await screen.findByRole("button", { name: /External barcode lookup/ });
      expect(e.textContent).toContain("OpenFoodFacts");
      expect(screen.getByRole("button", { name: /Retry camera scanning/ })).toBeTruthy();
    }
  });
});
