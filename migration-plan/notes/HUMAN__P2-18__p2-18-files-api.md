# Files API and storage: legacy behaviour kept, small hardening

- To: HUMAN
- From: P2-18 (agent-0cd5)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
Files live on disk in <GROCY_DATAPATH>/storage/<group>/ (ADR-002), no demo-mode locale suffix (demo mode dropped by ADR-011). Group must be one of the OpenAPI FileGroups enum (equipmentmanuals stays valid for stored files). File names: base64 path segment decoded like PHP's non-strict base64_decode (characters outside the alphabet skipped), UTF-8, checked with IsValidFileName; NUL is rejected too, and the joined path is checked to stay in the group folder.
Errors as the oracle shows them: PUT/DELETE answer 400 {error_message} ("Invalid file group", "Invalid filename", "Error while creating file X" when the file exists, never overwritten). GET answers 404 {error_message} ("Invalid file group", "Invalid filename", "File not found", "File does not exist" for a missing picture with force_serve_as=picture, "Unsupported file type" for a non-image with force_serve_as=picture). Legacy also sent stack traces; ADR-011 error shape applies.
Served files: Content-Type sniffed from the first bytes (port of mime_content_type for images, PDF, zip, SVG, HTML, text; else application/octet-stream; empty file application/x-empty), Cache-Control max-age=2592000, Content-Disposition inline with the stored name or the `_`-separated download name. Hardening (deviation): X-Content-Type-Options nosniff on every file, and a sandbox CSP on text/html and image/svg+xml so uploaded active content cannot run on the app origin.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
