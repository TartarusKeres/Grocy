// Owner WP: P5-16
// Legacy route (reference/ui-routes.md):
//   GET /choressettings -> ChoresController::ChoresSettings (views/choressettings.blade.php, public/viewjs/choressettings.js)
import type { Metadata } from "next";

import { ChoresSettings } from "@/features/chores/components/chores-settings";

export const metadata: Metadata = { title: "Chores settings" };

export default function Page() {
  return <ChoresSettings />;
}
