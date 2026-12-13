"use client";
// Owner WP: P6-01
/** Runs `data/custom_js.html` (see `custom-html.tsx`). */
import { useEffect, useRef } from "react";

let executed = false;

/** Test hook: allows running the custom JS again. */
export function resetCustomJsForTests(): void {
  executed = false;
}

/**
 * Inserts the HTML once per document. `<script>` elements inserted through `innerHTML` never run,
 * so the markup is parsed with `createContextualFragment`, whose scripts run when inserted.
 */
export function CustomJs({ html }: { html: string }) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const target = container.current;
    if (executed || !target) return;
    executed = true;
    target.append(document.createRange().createContextualFragment(html));
  }, [html]);
  return <div ref={container} style={{ display: "contents" }} data-custom-html="js" />;
}
