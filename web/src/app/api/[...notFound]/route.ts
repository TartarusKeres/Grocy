// Owner WP: P1-08
// Fallback for unknown /api paths: 404 {"error_message": "Not found"} for every method (ADR-011:
// one JSON error shape; legacy answered 200 with an empty body).
import { notFoundRoute } from "@/server/api";

export const { GET, POST, PUT, DELETE, PATCH, OPTIONS } = notFoundRoute();
