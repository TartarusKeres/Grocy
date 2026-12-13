// Owner WP: P1-13 (handed over from P1-01)
import type { Metadata } from "next";

// Roboto, self-hosted via Fontsource (legacy look, ADR-005). All subsets, so every UI locale renders offline.
import "@fontsource/roboto/300.css";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "./globals.css";

import { boolVal, nightModeInitScript } from "@/components/layout/night-mode";
import { loadShellData } from "@/components/layout/shell-data";
import { CustomCss, CustomJsHtml } from "@/components/runtime/custom-html";

export const metadata: Metadata = {
  title: { default: "Grocy", template: "%s | Grocy" },
  icons: { icon: [{ url: "/img/icon-32.png", sizes: "32x32" }], apple: "/img/icon-1024.png" },
};

/**
 * Root layout: `lang`, `dir` and the night-mode class on <html>. The inline script sets the `dark`
 * class before first paint (no flash); the server already renders the stored state
 * (`night_mode_enabled_internal`, like legacy's body class). The app shell lives in (app)/layout.tsx.
 * `data/custom_css.html` / `custom_js.html` are injected on every page like legacy (P6-01).
 */
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const shell = await loadShellData();
  const settings = shell.userSettings;
  const dark = shell.authenticated && boolVal(settings.night_mode_enabled_internal);
  return (
    <html
      lang={shell.locale.replace("_", "-")}
      dir={shell.dir}
      className={dark ? "dark" : undefined}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: nightModeInitScript(settings, shell.authenticated) }}
        />
      </head>
      <body className="min-h-dvh antialiased">
        <CustomCss />
        {children}
        <CustomJsHtml />
      </body>
    </html>
  );
}
