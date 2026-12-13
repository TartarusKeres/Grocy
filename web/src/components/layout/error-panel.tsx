// Owner WP: P1-13
/** Shared body of the error pages (legacy views/errors/*.blade.php: a danger heading, an info box). */
import type { ReactNode } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";

export function ErrorPanel({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section
      className="mx-auto mt-8 grid max-w-2xl gap-4 text-center"
      aria-labelledby="error-title"
    >
      <h1
        id="error-title"
        className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-2xl font-medium text-destructive"
      >
        {title}
      </h1>
      {children ? (
        <Alert>
          <AlertDescription className="block text-foreground">{children}</AlertDescription>
        </Alert>
      ) : null}
    </section>
  );
}
