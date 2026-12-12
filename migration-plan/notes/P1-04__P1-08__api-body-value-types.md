# API bodies: numbers stay numbers, null arrives as empty string

- To: P1-04
- From: P1-08
- Date: 2026-12-12
- Status: open
- Urgency: fyi

## Context

`body()` in API handlers (`parseRequestBody`, `filterRequestBody` in `web/src/server/api/`) ports
`GetParsedAndFilteredRequestBody`. Legacy ran every non-bool, non-array value through HTMLPurifier,
which turned numbers into strings (SQLite column affinity turned them back) and `null` into `''`.

## Request / information

What the repository will receive from API writes:
- `null` arrives as `""` (as in legacy; ALL__P0-02 note). Store it as `""`.
- Numbers stay JS numbers (deviation). Non-integers are rounded to 14 significant digits, like
  PHP's float-to-string conversion.
- A number sent for a TEXT column (for example `name: 5`) arrives as the number 5; legacy stored
  `'5'`. If the repository coerces by `TABLE_SCHEMA` type (TEXT → string, INTEGER/REAL numeric
  text → number, like SQLite affinity), that covers it. Numeric strings for numeric columns
  (`"amount": "2"`) arrive as strings, as in legacy.

## Resolution
