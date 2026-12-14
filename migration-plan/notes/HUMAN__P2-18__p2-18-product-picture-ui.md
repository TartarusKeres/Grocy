# Product picture in the product form and product card

- To: HUMAN
- From: P2-18 (agent-0cd5)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
Product form: a "Picture" section after the sub tables (legacy position) with a file input (accept image/*), a "Delete picture" trash button, the current picture at best_fit_width=400 and the legacy hints ("No file selected", "The current picture will be deleted on save", "No picture available"). On save, like productform.js: a chosen file is stored as RandomString() + CleanFileName(name) (picture_file_name in the POST/PUT body) and uploaded with PUT /api/files/productpictures/<base64> after the product is saved; a pending delete sends picture_file_name null and DELETE first. Like legacy, replacing a picture does not delete the old file. Base64 of UTF-8 bytes (same as btoa for ASCII names). Product card: the picture (best_fit_width=400, alt "Picture of <name>") between the spoil rate and the price history. Equipment and battery pictures dropped (ADR-011). Recipe pictures and user pictures/files reuse fileUrl() from @/lib/files when their pages are built.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
