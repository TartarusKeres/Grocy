// Owner WP: P5-01
// Legacy route (reference/ui-routes.md):
//   GET /manageapikeys/new -> OpenApiController::CreateNewApiKey
// Dropped by ADR-011: no API keys; the route answers 404.
export function GET(): Response {
  return new Response("Not Found", { status: 404 });
}
