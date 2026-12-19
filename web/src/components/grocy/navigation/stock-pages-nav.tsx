// Owner WP: ADD-002
/**
 * The switcher linking the four stock pages (ADD-002): Stock overview, Stock entries, Stock journal
 * and Journal summary, each one tap from the others. A product filter of the current page is carried
 * to the pages that have one (`product` on entries and journal, `product_id` on the summary; the
 * stock overview has no product filter). Plain links, so each switch is one history entry. No
 * legacy equivalent (decision add-002-stock-pages-nav).
 */
import Link from "next/link";

import { cn } from "@/lib/utils";

export type StockPage = "overview" | "entries" | "journal" | "summary";

const PAGES: readonly { id: StockPage; label: string; path: string; param: string | null }[] = [
  { id: "overview", label: "Stock overview", path: "/stockoverview", param: null },
  { id: "entries", label: "Stock entries", path: "/stockentries", param: "product" },
  { id: "journal", label: "Stock journal", path: "/stockjournal", param: "product" },
  { id: "summary", label: "Journal summary", path: "/stockjournal/summary", param: "product_id" },
];

/** The link of one stock page, with the product filter when that page has one. */
export function stockPageHref(page: StockPage, productId?: string | number | null): string {
  const target = PAGES.find((p) => p.id === page)!;
  const id = productId === null || productId === undefined ? "" : String(productId);
  return target.param && id !== ""
    ? `${target.path}?${target.param}=${encodeURIComponent(id)}`
    : target.path;
}

export function StockPagesNav({
  current,
  productId,
  className,
}: {
  readonly current: StockPage;
  /** The current page's product filter, if any. */
  readonly productId?: string | number | null;
  readonly className?: string;
}) {
  return (
    <nav
      aria-label="Stock pages"
      data-testid="stock-pages-nav"
      className={cn("-mx-1 overflow-x-auto px-1", className)}
    >
      <ul className="inline-flex min-w-max items-center gap-1 rounded-lg bg-muted p-1 text-sm">
        {PAGES.map((page) => {
          const active = page.id === current;
          return (
            <li key={page.id}>
              <Link
                href={stockPageHref(page.id, productId)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-8 items-center rounded-md px-3 font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 max-md:h-10",
                  active && "bg-background text-foreground shadow-sm",
                )}
              >
                {page.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
