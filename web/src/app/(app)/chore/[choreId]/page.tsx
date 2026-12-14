// Owner WP: P5-16
// Legacy route (reference/ui-routes.md):
//   GET /chore/{choreId} -> ChoresController::ChoreEditForm (views/choreform.blade.php, public/viewjs/choreform.js)
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ChoreForm } from "@/features/chores/components/chore-form";
import { loadChoreForm } from "@/features/chores/server/loaders";
import { getPageRequestContext } from "@/server/auth";

export const metadata: Metadata = { title: "Chore" };

export default async function Page({ params }: PageProps<"/chore/[choreId]">) {
  const ctx = await getPageRequestContext();
  const raw = (await params).choreId;
  const n = Number(raw);
  const id = raw === "new" ? "new" : raw.trim() !== "" && Number.isInteger(n) ? n : null;
  if (id === null) notFound();
  const data = await loadChoreForm(ctx, id);
  if (!data) notFound();
  return <ChoreForm key={String(id)} data={data} />;
}
