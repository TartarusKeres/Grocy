// Owner WP: P1-13
// Legacy: views/errors/403.blade.php. Rendered by `forbidden()` (status 403) inside the app shell.
import type { Metadata } from "next";

import { ErrorPanel } from "@/components/layout/error-panel";

export const metadata: Metadata = { title: "Unauthorized" };

export default function Forbidden() {
  return <ErrorPanel title="You are not allowed to view this page" />;
}
