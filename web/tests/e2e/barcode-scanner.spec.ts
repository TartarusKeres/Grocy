// Owner WP: P4-10
// Smoke test of /barcodescannertesting with the keyboard scanner and a fake camera that shows the
// EAN-13 4006381333931 (fixtures/camera-ean13-4006381333931.mjpeg, made with bwip-js + ffmpeg).
// Chromium's fake capture device feeds the file; the page decodes it with ZXing (Linux Chromium
// has no native BarcodeDetector).
import path from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "@playwright/test";

// Aliased: the react-hooks lint takes `use*` calls at the top level for hooks.
import { useLogin as loginForTests, resetFixture } from "../helpers/playwright";

const CAMERA_FILE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "fixtures/camera-ean13-4006381333931.mjpeg",
);
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined;

test.describe.configure({ mode: "serial" });
test.beforeAll(async () => {
  await resetFixture("edge");
});
if (!process.env.GROCY_DISABLE_AUTH) loginForTests(test);
test.use({
  launchOptions: {
    ...(executablePath ? { executablePath } : {}),
    args: [
      "--use-fake-ui-for-media-stream",
      "--use-fake-device-for-media-stream",
      `--use-file-for-fake-video-capture=${CAMERA_FILE}`,
    ],
  },
});

test("counts keyboard scans as hits and misses", async ({ page }) => {
  await page.goto("./barcodescannertesting?barcode=4006381333931");
  await expect(
    page.getByRole("heading", { level: 1, name: "Barcode scanner testing" }),
  ).toBeVisible();
  const scan = page.getByLabel("Scan field");
  await expect(scan).toBeFocused();
  await scan.fill("4006381333931");
  await scan.press("Enter");
  await scan.fill("123");
  await scan.press("Enter");
  await expect(page.getByTestId("hit-count")).toHaveText("1");
  await expect(page.getByTestId("miss-count")).toHaveText("1");
  await expect(page.locator("#scanned_codes li").first()).toContainText("123");
  await expect(scan).toHaveValue("");
});

test("scans a barcode with the camera", async ({ page }) => {
  await page.goto("./barcodescannertesting");
  const camera = page.getByRole("button", { name: "Scan a barcode with the camera" });
  await expect(camera).toBeDisabled();
  await page.getByLabel("Expected barcode").fill("4006381333931");
  await expect(camera).toBeEnabled();
  await camera.click();
  // The dialog closes itself once the code is decoded.
  await expect(page.getByTestId("hit-count")).toHaveText("1", { timeout: 15_000 });
  await expect(page.getByRole("dialog", { name: "Scan a barcode" })).toBeHidden();
  await expect(page.locator("#scanned_codes li").first()).toContainText("4006381333931");
});
