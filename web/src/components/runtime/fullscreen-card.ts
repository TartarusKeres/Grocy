"use client";
// Owner WP: P6-01
/**
 * "Fullscreen card" toggling (legacy: `body.fullscreen-card` + `.fullscreen` on the card, see
 * `public/viewjs/recipes.js` and `public/css/grocy.css`). The body class drives auto reload (paused)
 * and "Keep screen on while displaying a fullscreen-card". Styles: `runtime.css`
 * (`.fullscreen`, `.card-header-fullscreen`, `.hide-on-fullscreen-card`).
 */
import { useSyncExternalStore } from "react";

export const FULLSCREEN_CARD_CLASS = "fullscreen-card";
/** Class for the card element shown fullscreen (legacy `.fullscreen`). */
export const FULLSCREEN_CLASS = "fullscreen";

export function isFullscreenCard(doc: Document = document): boolean {
  return doc.body.classList.contains(FULLSCREEN_CARD_CLASS);
}

/** Adds/removes `fullscreen-card` on <body>; also toggles `fullscreen` on `card` when given. */
export function setFullscreenCard(
  on: boolean,
  card?: Element | null,
  doc: Document = document,
): void {
  doc.body.classList.toggle(FULLSCREEN_CARD_CLASS, on);
  card?.classList.toggle(FULLSCREEN_CLASS, on);
}

/** Legacy `.recipe-fullscreen` click: toggles and returns the new state. */
export function toggleFullscreenCard(card?: Element | null, doc: Document = document): boolean {
  const on = !isFullscreenCard(doc);
  setFullscreenCard(on, card, doc);
  return on;
}

/** Subscribes to <body> class changes. */
export function subscribeFullscreenCard(
  listener: () => void,
  doc: Document = document,
): () => void {
  const observer = new MutationObserver(listener);
  observer.observe(doc.body, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/** Whether a fullscreen card is shown (reactive). */
export function useFullscreenCard(): boolean {
  return useSyncExternalStore(
    (listener) => subscribeFullscreenCard(listener),
    () => isFullscreenCard(),
    () => false,
  );
}
