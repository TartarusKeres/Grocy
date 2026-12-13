"use client";
// Owner WP: P1-13
// Errors in the root layout itself: replaces the whole document (legacy views/errors/500.blade.php).
import "./globals.css";

import { ServerError } from "@/components/layout/server-error";

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="min-h-dvh antialiased">
        <title>Server error</title>
        <ServerError error={error} retry={retry} />
      </body>
    </html>
  );
}
