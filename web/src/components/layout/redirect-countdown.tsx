"use client";
// Owner WP: P1-13
/** Legacy 404: `<meta http-equiv="refresh" content="5;url=/">`, base-path aware. */
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function RedirectAfter({ seconds, href }: { seconds: number; href: string }) {
  const router = useRouter();
  useEffect(() => {
    const timer = window.setTimeout(() => router.replace(href), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [router, href, seconds]);
  return null;
}
