// Owner WP: P6-01
/** UI sounds (port of `public/js/grocy_uisound.js`). Files: `web/public/uisounds/`. */
import { basePath } from "@/client/api";

export type UiSoundName = "silence" | "success" | "error" | "barcodescannerbeep";

/** Plays `/uisounds/<name>.mp3`. Autoplay rejections are ignored (legacy left them unhandled). */
export function playUiSound(name: UiSoundName): void {
  if (typeof Audio === "undefined") return;
  const audio = new Audio(`${basePath}/uisounds/${name}.mp3`);
  void audio.play().catch(() => undefined);
}

/** Legacy `Grocy.UISound`. */
export const uiSound = {
  /** Plays silence inside a user gesture so later sounds may autoplay. */
  askForPermission: () => playUiSound("silence"),
  success: () => playUiSound("success"),
  error: () => playUiSound("error"),
  barcodeScannerBeep: () => playUiSound("barcodescannerbeep"),
} as const;
