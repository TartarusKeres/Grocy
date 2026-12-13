// Owner WP: P5-01
// Legacy route (reference/ui-routes.md):
//   GET /manageapikeys -> OpenApiController::ApiKeysList (views/manageapikeys.blade.php, public/viewjs/manageapikeys.js)
// Dropped by ADR-011: no API docs page and no API keys; the route answers 404.
import { notFound } from "next/navigation";

export default function Page(): never {
  notFound();
}
