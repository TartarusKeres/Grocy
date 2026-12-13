// Owner WP: P1-09
import "server-only";

import { phpTruthy } from "@/server/config";
import type { Config } from "@/server/contracts";

/**
 * Legacy auth-bypass modes (`BaseAuthMiddleware::__invoke`): dev, demo, prerelease, embedded
 * install and `DISABLE_AUTH` use the default (first) user without authentication.
 */
export function isAuthBypassed(config: Config): boolean {
  return (
    config.mode === "dev" ||
    config.mode === "demo" ||
    config.mode === "prerelease" ||
    config.isEmbeddedInstall ||
    phpTruthy(config.settings.DISABLE_AUTH)
  );
}
