"use client";
// Owner WP: P1-13
/**
 * Body of the 500 pages (legacy views/errors/500.blade.php + errors/base.blade.php). Next.js hides
 * server error messages in production; the digest identifies the error in the server log.
 */
import { Button } from "@/components/ui/button";

import { ErrorPanel } from "./error-panel";

export function ServerError({ error, retry }: { error: unknown; retry: () => void }) {
  const message = error instanceof Error ? error.message : String(error);
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : undefined;
  const info = [
    "Error message:",
    "```",
    message,
    "```",
    ...(digest ? ["Error digest:", "```", digest, "```"] : []),
  ].join("\n");
  return (
    <div className="grid gap-4 p-4 lg:p-6">
      <ErrorPanel title="A server error occured while processing your request">
        If you think this is a bug, please report it
        <br />
        &rarr;{" "}
        <a
          className="underline"
          href="https://github.com/grocy/grocy/issues"
          target="_blank"
          rel="noreferrer"
        >
          https://github.com/grocy/grocy/issues
        </a>
      </ErrorPanel>
      <div className="mx-auto grid w-full max-w-2xl gap-2">
        <h2 className="font-medium">Error message</h2>
        <pre className="overflow-x-auto rounded-md bg-muted p-3 text-sm">
          <code>{message}</code>
        </pre>
        <label htmlFor="error-copy" className="font-medium">
          Easy error info copy &amp; paste (for reporting)
        </label>
        <textarea
          id="error-copy"
          readOnly
          rows={8}
          className="rounded-md border bg-background p-2 font-mono text-sm"
          value={info}
        />
        <div>
          <Button onClick={retry}>Try again</Button>
        </div>
      </div>
    </div>
  );
}
