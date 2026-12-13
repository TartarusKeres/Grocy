// Owner WP: P1-09
import "server-only";

import { randomUUID } from "node:crypto";

import { clock as processClock } from "@/server/clock";
import { getConfig } from "@/server/config";
import type {
  AuthRequestInfo,
  Clock,
  Config,
  PermissionName,
  RequestContext,
  RequestUser,
} from "@/server/contracts";
import { databaseNameFor } from "@/server/db/connection";
import { createSystemContext } from "@/server/db/context";
import { afterCommit } from "@/server/db/transaction";

import type { CookieChange } from "./cookies";
import { isAuthBypassed } from "./modes";
import { resolveUserPermissions } from "./permissions";
import { createAuthProvider } from "./providers";
import { getDefaultUser } from "./sessions";
import { createUserSettingsReader } from "./user-settings";
import { toRequestUser } from "./users";

/** Inputs of {@link authenticate}. */
export interface AuthenticateOptions {
  readonly request: AuthRequestInfo;
  /** Public routes (`/`, `/login`): no authentication, like the legacy `root`/`login` routes. */
  readonly isPublic?: boolean;
  /** See `ProviderDependencies.canSetCookies`. */
  readonly canSetCookies: boolean;
  readonly config?: Config;
  readonly clock?: Clock;
  /** Overrides the configured database (tests). */
  readonly database?: string;
}

/** What {@link authenticate} returns. */
export interface AuthenticationResult {
  /** The request context: `authenticated` false and `user` null when not authenticated. */
  readonly ctx: RequestContext;
  /** Session cookie changes to write to the response. */
  readonly cookies: readonly CookieChange[];
}

/** Builds the request context of `user` (permissions, settings, locale). */
export async function buildRequestContext(
  base: RequestContext,
  user: RequestUser | null,
  authenticated: boolean,
): Promise<RequestContext> {
  const permissions: ReadonlySet<PermissionName> = user
    ? await resolveUserPermissions(base, user.id)
    : new Set();
  return {
    ...base,
    requestId: randomUUID(),
    user,
    authenticated,
    permissions,
    userSettings: createUserSettingsReader(base, user?.id ?? null),
    cache: new Map(),
    afterCommit,
  };
}

/**
 * Port of `BaseAuthMiddleware::__invoke` + the configured `*AuthMiddleware`: authenticates the
 * request and builds its {@link RequestContext}. Never throws for missing credentials (the
 * context is then unauthenticated); provider misconfiguration throws.
 */
export async function authenticate(options: AuthenticateOptions): Promise<AuthenticationResult> {
  const config = options.config ?? getConfig();
  const clock = options.clock ?? processClock;
  // ADR-011: English only, so the locale is the configured default (P1-10).
  const locale = config.settings.DEFAULT_LOCALE;
  const base: RequestContext = {
    ...createSystemContext({
      config,
      clock,
      database: options.database ?? databaseNameFor(config, locale),
    }),
    locale,
  };
  const cookies: CookieChange[] = [];

  if (options.isPublic) {
    return { ctx: await buildRequestContext(base, null, false), cookies };
  }
  if (isAuthBypassed(config)) {
    const user = await getDefaultUser(base);
    return {
      ctx: await buildRequestContext(base, user ? toRequestUser(user) : null, true),
      cookies,
    };
  }
  const provider = createAuthProvider({
    ctx: base,
    setCookie: (change) => cookies.push(change),
    canSetCookies: options.canSetCookies,
    userAgent: options.request.headers.get("user-agent") ?? "unknown",
  });
  const user = await provider.authenticateRequest(options.request);
  return { ctx: await buildRequestContext(base, user, user !== null), cookies };
}
