"use client";
// Owner WP: P1-13
// Legacy: views/errors/500.blade.php
import { ServerError } from "@/components/layout/server-error";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  return <ServerError error={error} retry={retry} />;
}
