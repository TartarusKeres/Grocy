// Owner WP: P4-11
import type { ReactNode } from "react";

/** A framed gallery entry with its own heading and anchor. */
export function GallerySection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="grid scroll-mt-4 gap-3">
      <div className="grid gap-1 border-b pb-2">
        <p id={`${id}-heading`} className="font-mono text-sm font-medium text-muted-foreground">
          {title}
        </p>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      <div className="rounded-xl border bg-background p-4 lg:p-6">{children}</div>
    </section>
  );
}
