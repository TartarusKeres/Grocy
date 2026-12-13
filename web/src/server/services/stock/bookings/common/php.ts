// Owner WP: P2-07
import "server-only";

/**
 * A float as PHP's string conversion writes it into SQL (`precision` = 14 significant digits), e.g.
 * `'UPDATE stock SET amount = ' . $total` in CompactStockEntries: 0.1 + 0.2 becomes `0.3`.
 */
export function phpFloat(value: number): number {
  return Number.isFinite(value) ? Number(value.toPrecision(14)) : value;
}
