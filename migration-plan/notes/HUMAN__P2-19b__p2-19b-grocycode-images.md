# Grocycode images: legacy sizing, own PNG encoder, 404/400 instead of legacy 500s, label print button

- To: HUMAN
- From: P2-19b (agent-55d4)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Checked on the legacy runner (edge): 2D images are size x size px (default 100; margin round(size*1%), 1 px border allowance, modules floor(area/cols), centred); 1D Code128 is 1 px per module with size = bar height (default 30), no quiet zone. The port draws the bwip-js module matrix (bwipjs.raw) itself with these rules and encodes an 8-bit greyscale PNG with node:zlib (no sharp at runtime). Legacy PNGs (product 1, stock entry 1, unknown entry) decode to the same payloads.
Deliberate differences: unknown stock entry -> 404 "Stock entry does not exist" (legacy rendered grcy:p:: with 200; the label page crashed with 500, now 404). Invalid or too-small size -> 400 plain text (legacy 500); size capped at 2000 px. Recipe/chore/product image routes do no existence lookup (as legacy).
Label page: renders inside the app shell; print CSS hides everything except the label; adds a "Print" button (legacy relied on the browser's print command).

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
