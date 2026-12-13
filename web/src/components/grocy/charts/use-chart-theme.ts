"use client";

// Owner WP: P4-09
import { useMemo, useSyncExternalStore } from "react";

import { LIGHT_CHART_THEME, readChartTheme, type ChartTheme } from "./theme";

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "style"],
  });
  return () => observer.disconnect();
}

/** Snapshot key: changes whenever the theme class or inline token overrides change. */
function snapshot(): string {
  const root = document.documentElement;
  return `${root.className}|${root.getAttribute("style") ?? ""}`;
}

/** The current chart theme; re-renders when night mode toggles the `dark` class on `<html>`. */
export function useChartTheme(): ChartTheme {
  const key = useSyncExternalStore(subscribe, snapshot, () => null);
  return useMemo(() => (key === null ? LIGHT_CHART_THEME : readChartTheme()), [key]);
}
