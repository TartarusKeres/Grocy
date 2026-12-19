"use client";
// Owner WP: ADD-002
import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { safeReturnPath } from "@/lib/return-path";

import { canGoBackInApp } from "./history";

/** The `?returnto=` of the current URL, when it stays inside the app (P8-04b). */
export function currentReturnTo(): string | null {
  if (typeof window === "undefined") return null;
  return safeReturnPath(new URLSearchParams(window.location.search).get("returnto"));
}

/**
 * Where Back and Cancel go: `?returnto=` first, else the previous history entry when it is an app
 * page, else `fallbackHref` (the parent list). Never leaves the app.
 */
export function useBack(fallbackHref: string): () => void {
  const router = useRouter();
  return useCallback(() => {
    const returnTo = currentReturnTo();
    if (returnTo) router.push(returnTo);
    else if (canGoBackInApp()) router.back();
    else router.push(fallbackHref);
  }, [router, fallbackHref]);
}
