// Owner WP: ADD-001
// No legacy route: the quick scan page is a deliberate addition (decision add-001-scan-page).
import type { Metadata } from "next";
import { forbidden } from "next/navigation";

import { ScanPage } from "@/features/scan/components/scan-page";
import { loadScanPage } from "@/features/scan/server/load";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Scan" };

export default async function Page() {
  const ctx = await getPageRequestContext();
  const data = await loadScanPage(ctx);
  if (data.modes.length === 0) forbidden();
  return <ScanPage data={data} />;
}
