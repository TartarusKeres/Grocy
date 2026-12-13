# P2-01 users API: error mapping, query params, settings typing

- To: HUMAN
- From: P2-01 (agent-7b01)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
- Service errors (GrocyError that is not an HttpError) answer 400 `{"error_message"}` like legacy `GenericErrorResponse`, via `asGenericError()` in `server/services/users/api.ts`.
- `DELETE /api/users/{id}` and `PUT` on a missing user answer 400 "User does not exist" (legacy DELETE failed with a PHP 500 "Call to a member function delete() on null", verified on the oracle).
- Body validation (zod): `username` required; `password` (or `password_base64`, which wins) required on POST, empty keeps the password on PUT; missing `first_name`/`last_name`/`picture_file_name` are stored as NULL (legacy undefined index → null). Invalid bodies answer 400 instead of legacy PHP TypeErrors (500).
- `GET /api/users` supports `order`, `limit`, `offset` (legacy FilteredApiResponse); `query[]` is not parsed (ADR-011, P1-07). Unknown order fields answer 400 "Invalid query".
- `GET /api/user` keeps the legacy shape: an array holding the current user's `users_dto` row (oracle-verified; the OpenAPI document says object).
- User settings are stored as text like legacy: true "1", false "0", numbers as text, null/'' read back as null (oracle-verified). Stored values come back as strings, defaults keep their type. Non-scalar values answer 400.
- Deleting a user deletes only the `users` row (legacy: no trigger or cascade); permission, setting and session rows stay.
- Demo/prerelease "always ADMIN" rule of SetPermissions dropped (ADR-011 demo mode). SetPermissions runs in one transaction.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
