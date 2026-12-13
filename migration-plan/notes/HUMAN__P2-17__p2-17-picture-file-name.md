# Looked-up pictures are only saved under a valid file name

- To: HUMAN
- From: P2-17 (agent-b520)
- Date: 2026-12-13
- Status: decided
- Urgency: review

## Decision
Legacy writes the picture to storage/productpictures/<__barcode>.<ext> without checking the name, so a barcode containing "/" or ".." could write outside the folder. The port applies legacy IsValidFileName (and rejects names starting with "..") and skips the picture otherwise (the product is still created, picture_file_name stays NULL). The Content-Type fallback drops MIME parameters ("image/jpeg; charset=x" -> "jpeg"). Storage path is <dataPath>/storage/productpictures with no demo/prerelease locale suffix (demo mode dropped, ADR-011); P2-18 may replace the local path code with its files service.

## Review
_The human may overrule this: set Status: resolved and add a FIX WP if the decision must change._
