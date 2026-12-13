// Owner WP: P4-02
"use client";

import { useEffect, useRef } from "react";

import { useConfirm } from "@/components/providers/confirm-dialog";

export const UNSAVED_CHANGES_TITLE =
  "You have unsaved changes. Do you really want to leave this page?";

function isGuardedLink(event: MouseEvent): HTMLAnchorElement | null {
  if (event.defaultPrevented || event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  const anchor = (event.target as Element | null)?.closest?.("a[href]");
  if (!(anchor instanceof HTMLAnchorElement)) return null;
  if (anchor.target && anchor.target !== "_self") return null;
  if (anchor.hasAttribute("download") || anchor.dataset.skipUnsavedGuard !== undefined) return null;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  // Same-page anchors do not leave the form.
  if (url.pathname === window.location.pathname && url.search === window.location.search) {
    return null;
  }
  return anchor;
}

/**
 * Warns before leaving a page with unsaved changes: the browser prompt on reload/close
 * (`beforeunload`) and a confirm dialog for in-app links. Legacy forms had no such guard
 * (decision p4-02-unsaved-changes-guard). Browser back/forward is not intercepted.
 */
export function useUnsavedChangesGuard(active: boolean): void {
  const confirm = useConfirm();
  const activeRef = useRef(active);
  const bypassRef = useRef(false);
  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    if (!active) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (bypassRef.current) return;
      event.preventDefault();
      // Older browsers need returnValue set.
      event.returnValue = "";
    };
    const onClick = (event: MouseEvent) => {
      if (!activeRef.current || bypassRef.current) return;
      const anchor = isGuardedLink(event);
      if (!anchor) return;
      event.preventDefault();
      event.stopPropagation();
      void confirm({
        title: UNSAVED_CHANGES_TITLE,
        confirmLabel: "Leave",
        cancelLabel: "Stay",
        destructive: true,
      }).then((leave) => {
        if (!leave) return;
        bypassRef.current = true;
        anchor.click();
        bypassRef.current = false;
      });
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    // Capture phase: runs before next/link's own click handler.
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [active, confirm]);
}
