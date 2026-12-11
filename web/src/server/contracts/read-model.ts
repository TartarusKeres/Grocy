import "server-only";

import type { ViewName } from "./legacy-schema";
import type { QueryAst, RowFilter, SortSpec } from "./query";
import type { RequestContext } from "./request-context";

/**
 * Read-model contract (frozen after GATE-1, ADR-004).
 *
 * One read model per legacy SQL view: `src/server/readmodels/<view>.ts` exports
 * `export const <view>: ReadModel<Row> = { … }`. Parity with the legacy view is proven against
 * `oracle/fixtures/<fixture>/views/<view>.json` (`expectReadModelParity`, P1-12).
 */

/** Options of {@link ReadModel.query}. All parts are optional and combine with AND. */
export interface ReadModelQueryOptions<Row> {
  /** Typed programmatic filter (services, hooks). */
  readonly where?: RowFilter<Row>;
  /**
   * The legacy generic API query (`/api/objects/<view>`). Its conditions are ANDed with
   * {@link where}; its order/limit/offset apply when present. Do not combine with
   * {@link order}/{@link limit}/{@link offset}: implementations may throw.
   */
  readonly query?: QueryAst;
  /** Default: the legacy view's own order, else `id` ascending (ADR-003). */
  readonly order?: SortSpec<Row>;
  readonly limit?: number;
  readonly offset?: number;
}

/** A TypeScript port of one legacy SQL view. */
export interface ReadModel<Row extends object> {
  /** The legacy view name, for example `"stock_current"`. */
  readonly name: ViewName;
  /**
   * The legacy column names in legacy order (generated in `VIEW_SCHEMA`). Every returned row has
   * exactly these keys in this order; a test compares them with the snapshot keys.
   */
  readonly columns: readonly string[];
  /**
   * Returns the rows the legacy view would return at `ctx.clock.now()` for `ctx.user`
   * (views using `grocy_user_setting()` read `ctx.userSettings`). Rows are plain objects with
   * the serialisation rules of data-model.md (`""` → `null`, numbers as numbers).
   */
  query(ctx: RequestContext, options?: ReadModelQueryOptions<Row>): Promise<Row[]>;
  /** Set only by P1-02 stubs. A real implementation omits it. */
  readonly stub?: true;
}
