"use client";

// Owner WP: P4-09
import { useMemo, useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

import { RICH_TEXT_CLASSES } from "./rich-text-styles";
import { sanitizeRichText } from "./sanitize";

const noop = () => () => {};

export interface RichTextContentProps {
  /** Stored HTML (e.g. a recipe description or product note). */
  html: string | null | undefined;
  className?: string;
  /** Rendered when the HTML is empty. */
  empty?: React.ReactNode;
}

/**
 * Safe renderer for stored rich text: sanitises in the browser (see `sanitizeRichText`) and
 * renders nothing during server rendering, so no unsanitised markup is ever emitted.
 */
export function RichTextContent({ html, className, empty = null }: RichTextContentProps) {
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const clean = useMemo(() => (hydrated ? sanitizeRichText(html) : null), [hydrated, html]);
  if (!html) return <>{empty}</>;
  return (
    <div
      data-slot="rich-text"
      className={cn(RICH_TEXT_CLASSES, className)}
      dangerouslySetInnerHTML={{ __html: clean ?? "" }}
    />
  );
}
