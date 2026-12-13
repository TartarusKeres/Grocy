# Image ships neither localization/ nor grocy.openapi.json

- To: HUMAN
- From: P7-03 (agent-778d)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
The task list asks to copy localization/ and the spec into the image. ADR-011 drops both at runtime (English only, no OpenAPI endpoint) and nothing in web/src reads either file at runtime (only tests and the type generator). The Docker build context is web/ and test files are excluded via .dockerignore (exposure.test.ts imports ../grocy.openapi.json, which would break next build's type check).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
