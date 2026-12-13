// Owner WP: P4-11
/**
 * The UI gallery is a developer page: served by `next dev`, hidden (404) in production builds unless
 * `GROCY_UI_GALLERY=1` (e.g. to run the e2e smoke test against `next start`).
 */
export function uiGalleryEnabled(env: Readonly<Record<string, string | undefined>>): boolean {
  return env.NODE_ENV !== "production" || env.GROCY_UI_GALLERY === "1";
}
