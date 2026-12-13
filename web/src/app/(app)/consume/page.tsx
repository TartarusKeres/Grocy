// Owner WP: P5-09
// Legacy route (reference/ui-routes.md):
//   GET /consume -> StockController::Consume (views/consume.blade.php, public/viewjs/consume.js)
import type { Metadata } from "next";

import { ConsumeForm } from "@/features/consume/components/consume-form";
import { loadConsumePageData, parseConsumeQuery } from "@/features/consume/server/load";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Consume" };

export default async function Page({ searchParams }: PageProps<"/consume">) {
  const ctx = await getPageRequestContext();
  const data = await loadConsumePageData(ctx);
  return <ConsumeForm data={data} query={parseConsumeQuery(await searchParams)} />;
}
