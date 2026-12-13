// Owner WP: P4-10
// Legacy route (reference/ui-routes.md):
//   GET /barcodescannertesting -> SystemController::BarcodeScannerTesting (views/barcodescannertesting.blade.php, public/viewjs/barcodescannertesting.js)
import type { Metadata } from "next";

import { BarcodeScannerTesting } from "./barcode-scanner-testing";

export const metadata: Metadata = { title: "Barcode scanner testing" };

export default async function Page({ searchParams }: PageProps<"/barcodescannertesting">) {
  const raw = (await searchParams).barcode;
  return <BarcodeScannerTesting initialExpected={typeof raw === "string" ? raw : ""} />;
}
