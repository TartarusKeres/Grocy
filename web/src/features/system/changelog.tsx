// Owner WP: P5-01
import ReactMarkdown, { type Components } from "react-markdown";

import { formatTimeago } from "@/lib/format";

/** One changelog release (`ApplicationService::GetChangelog` item). */
export interface ChangelogEntry {
  readonly version: string;
  readonly release_date: string;
  readonly body: string;
  readonly release_number: number;
}

export interface ChangelogListProps {
  readonly items: readonly ChangelogEntry[];
  readonly newestReleaseNumber: number;
  readonly now: Date;
}

/**
 * Release bodies sit below the release's h2 (FIX-008 A6): markdown h1/h2 become h3, deeper levels
 * stay, so the outline never skips a level or climbs above the release heading.
 */
const MARKDOWN_HEADINGS: Components = {
  h1: ({ node: _node, ...props }) => <h3 {...props} />,
  h2: ({ node: _node, ...props }) => <h3 {...props} />,
};

/** How many of the newest releases start expanded (legacy: `release_number >= newest - 4`). */
export const OPEN_RELEASES = 5;

/**
 * Legacy About page "Changelog" tab: one card per release, the header toggles the body
 * (`collapse-next`), the newest 5 start open. Bodies are Markdown (legacy Parsedown); raw HTML in
 * them is not rendered (decision `p5-01-about-page`).
 */
export function ChangelogList({ items, newestReleaseNumber, now }: ChangelogListProps) {
  return (
    <div className="grid gap-2" data-testid="changelog">
      {items.map((item) => {
        const timeago = formatTimeago(item.release_date, now, { dateOnly: true });
        return (
          <details
            key={`${item.release_number}-${item.version}`}
            open={item.release_number > newestReleaseNumber - OPEN_RELEASES}
            className="group rounded-xl bg-card text-sm text-card-foreground ring-1 ring-foreground/10"
          >
            <summary className="cursor-pointer list-none rounded-t-xl border-b border-transparent px-4 py-3 text-center group-open:border-border">
              <h2 className="inline font-normal">
                Version <span className="font-bold">{item.version}</span>
                <br />
                Released on <span className="font-bold">{item.release_date}</span>{" "}
                <time dateTime={item.release_date} className="text-muted-foreground">
                  {timeago.relative}
                </time>
              </h2>
            </summary>
            <div className="changelog-body grid gap-2 px-4 py-3 text-left [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:pl-3 [&_code]:font-mono [&_h1]:font-medium [&_h2]:font-medium [&_h3]:mt-2 [&_h3]:font-medium [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc">
              <ReactMarkdown components={MARKDOWN_HEADINGS}>{item.body}</ReactMarkdown>
            </div>
          </details>
        );
      })}
    </div>
  );
}
