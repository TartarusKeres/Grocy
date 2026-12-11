import type { Metadata } from "next";

// Roboto, self-hosted via Fontsource (legacy look, ADR-005). All subsets, so every UI locale renders offline.
import "@fontsource/roboto/300.css";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Grocy",
};

/**
 * Root layout: html/body only (P1-01).
 * The app shell and providers live in (app)/layout.tsx (P1-13). The document language and the
 * theme class are wired by P1-13 (see the P1-01 handoff notes).
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
