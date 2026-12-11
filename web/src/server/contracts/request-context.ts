import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";

import type { Clock } from "./clock";
import type { Config, GrocyMode } from "./config";
import type { PermissionName } from "./permissions";

/**
 * Request context contract (frozen after GATE-1).
 *
 * Replaces the legacy per-request constants (`GROCY_USER_ID`, `GROCY_USER_USERNAME`,
 * `GROCY_LOCALE`, `GROCY_AUTHENTICATED`, …). Built once per request by the API wrapper (P1-08) or
 * the app layout / page loaders (P1-13, P5) through the auth module (P1-09), and propagated with
 * AsyncLocalStorage ({@link runWithRequestContext}). Services receive it as their first parameter
 * (`ctx`); deep helpers may call {@link getRequestContext}.
 */

/** The authenticated user (legacy `GROCY_USER_*` constants plus `users_dto` fields). */
export interface RequestUser {
  readonly id: number;
  readonly username: string;
  readonly first_name: string | null;
  readonly last_name: string | null;
  /** Port of `GetUserDisplayName()` (helpers/extensions.php). */
  readonly display_name: string;
  readonly picture_file_name: string | null;
}

/** A user setting value: the stored string, else the typed default from `config-dist.php`, else null. */
export type UserSettingValue = string | number | boolean | null;

/**
 * Read access to the current user's settings. Port of `UsersService::GetUserSetting` for the
 * request user; replaces the SQL function `grocy_user_setting(key)` used by legacy views.
 */
export interface UserSettingsReader {
  get(key: string): Promise<UserSettingValue>;
}

/** Everything server code may know about the current request. */
export interface RequestContext {
  /** Unique id for log correlation. */
  readonly requestId: string;
  /**
   * The current user. `null` only on public routes (`/`, `/login`) and before authentication.
   * In `dev`/`demo`/`prerelease`/embedded/`DISABLE_AUTH` modes this is the default (first) user,
   * like `SessionService::GetDefaultUser()`.
   */
  readonly user: RequestUser | null;
  /** Legacy `GROCY_AUTHENTICATED`. */
  readonly authenticated: boolean;
  /** Resolved permissions of {@link user}, implied permissions included (`user_permissions_resolved`). */
  readonly permissions: ReadonlySet<PermissionName>;
  /** Resolved UI locale, for example `en` or `pt_BR` (P1-10, port of `LocaleMiddleware`). */
  readonly locale: string;
  /** Run mode (`GROCY_MODE`). */
  readonly mode: GrocyMode;
  /** Server configuration (P1-03). */
  readonly config: Config;
  /** The clock every server computation must use (P1-03). */
  readonly clock: Clock;
  /** Settings of {@link user} with legacy defaults (P1-09 wires, P2-01 serves). */
  readonly userSettings: UserSettingsReader;
  /**
   * MongoDB database name for this request: normally `grocy`; in demo and prerelease mode one
   * database per locale (`grocy_<locale>`, ADR-002), like the legacy per-locale DB files (P1-04).
   */
  readonly database: string;
  /**
   * Request-scoped memo for expensive read-model computations (data-model.md). Keys are namespaced
   * by the owner, for example `"P2-03:qu-conversions"`. Never cache across a write in the same
   * request unless the writer invalidates the key.
   */
  readonly cache: Map<string, unknown>;
  /**
   * Schedules `fn` to run after the surrounding transaction commits (webhooks, file writes). It is
   * dropped when the transaction rolls back (P1-04, data-model.md). Outside a transaction it runs
   * once the current repository operation has completed.
   */
  afterCommit(fn: () => void | Promise<void>): void;
}

const storage = new AsyncLocalStorage<RequestContext>();

/** Runs `fn` with `ctx` as the current request context. */
export function runWithRequestContext<T>(ctx: RequestContext, fn: () => T): T {
  return storage.run(ctx, fn);
}

/** The current request context, or `undefined` outside {@link runWithRequestContext}. */
export function tryGetRequestContext(): RequestContext | undefined {
  return storage.getStore();
}

/** The current request context. Throws when called outside {@link runWithRequestContext}. */
export function getRequestContext(): RequestContext {
  const ctx = storage.getStore();
  if (!ctx) {
    throw new Error("No request context: call this inside runWithRequestContext()");
  }
  return ctx;
}
