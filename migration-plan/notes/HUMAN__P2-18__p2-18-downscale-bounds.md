# Image downscaling: gumlet sizes and names, sharp encoder

- To: HUMAN
- From: P2-18 (agent-0cd5)
- Date: 2026-12-14
- Status: decided
- Urgency: review

## Decision
Downscaled copies keep the legacy cache name <name>__downscaledto<best_fit_height|auto>x<best_fit_width|auto>.<ext> (height first, raw query value) and gumlet/php-image-resize sizing (resizeToBestFit / resizeToWidth, never enlarge, PHP round, fractional size truncated); verified against the oracle (480x320: w400 -> 400x267, 32x32 -> 32x21, 600x100 -> 150x100, w1000 -> 480x320, w100.7 -> 100x67). force_serve_as=picture without bounds writes the autoxauto re-encoded copy like legacy.
Deviations: (1) a height-only bound resizes to that height (legacy called resizeToBestFit(null, h) and crashed with a 500); (2) bounds below 1 or "0" are ignored (legacy crashed); (3) encoding uses sharp (jpeg/webp quality 85, png compression 6, gif, avif) so bytes differ from GD; EXIF orientation is applied first, as gumlet does when PHP's exif extension is loaded; (4) the cached copy is written to a temp file and renamed (no torn files under concurrent requests); (5) an image sharp cannot re-encode (e.g. bmp/tiff output) is served unchanged.
DeleteFile keeps the legacy prefix match: deleting a.jpg also deletes a__downscaledto* copies of a.png.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
