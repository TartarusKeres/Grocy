// Owner WP: P4-10
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BarcodeScannerTesting } from "./barcode-scanner-testing";

vi.mock("@/components/grocy/barcode-scanner", () => ({
  CameraScanButton: ({ onScan, disabled }: { onScan: (b: string) => void; disabled: boolean }) => (
    <button type="button" disabled={disabled} onClick={() => onScan("4006381333931")}>
      Camera
    </button>
  ),
}));

afterEach(cleanup);

const scanField = () => screen.getByLabelText("Scan field") as HTMLInputElement;

describe("Barcode scanner testing", () => {
  it("enables scanning from 2 characters of the expected barcode", async () => {
    const user = userEvent.setup();
    render(<BarcodeScannerTesting initialExpected="" />);
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByLabelText("Expected barcode")),
    );
    expect(scanField().disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Camera" }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    await user.type(screen.getByLabelText("Expected barcode"), "1");
    expect(scanField().disabled).toBe(true);
    await user.type(screen.getByLabelText("Expected barcode"), "2");
    expect(scanField().disabled).toBe(false);
  });

  it("counts hits and misses, newest first, and refocuses the scan field", async () => {
    const user = userEvent.setup();
    render(<BarcodeScannerTesting initialExpected="4006381333931" />);
    await waitFor(() => expect(document.activeElement).toBe(scanField()));
    await user.keyboard("4006381333931{Enter}");
    await user.keyboard("123{Enter}");
    await user.keyboard("{Enter}");
    expect(screen.getByTestId("hit-count").textContent).toBe("1");
    expect(screen.getByTestId("miss-count").textContent).toBe("1");
    const rows = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(rows).toEqual(["123Miss", "4006381333931Hit"]);
    expect(scanField().value).toBe("");
    await waitFor(() => expect(document.activeElement).toBe(scanField()));
  });

  it("checks on blur and checks camera scans", async () => {
    const user = userEvent.setup();
    render(<BarcodeScannerTesting initialExpected="4006381333931" />);
    await waitFor(() => expect(document.activeElement).toBe(scanField()));
    await user.keyboard("999");
    await user.click(screen.getByLabelText("Expected barcode"));
    expect(screen.getByTestId("miss-count").textContent).toBe("1");
    expect(document.activeElement).toBe(screen.getByLabelText("Expected barcode"));
    await user.click(screen.getByRole("button", { name: "Camera" }));
    expect(screen.getByTestId("hit-count").textContent).toBe("1");
  });
});
