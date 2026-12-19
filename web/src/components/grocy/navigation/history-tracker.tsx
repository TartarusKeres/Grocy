"use client";
// Owner WP: ADD-002
import { useEffect } from "react";

import { installHistoryTracker } from "./history";

/** Mounted once in `AppProviders`: starts the in-app history tracking. Renders nothing. */
export function HistoryTracker() {
  useEffect(() => {
    installHistoryTracker();
  }, []);
  return null;
}
