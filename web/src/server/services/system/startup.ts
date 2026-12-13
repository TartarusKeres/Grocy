// Owner WP: P2-21
import "server-only";

import { getConfig } from "@/server/config";
import { createSystemContext } from "@/server/db/context";
import { startDatabase } from "@/server/db/startup";
import { createLogger } from "@/server/log";

import { bootstrapDatabase, type BootstrapResult } from "./bootstrap";

const logger = createLogger("system.startup");

/**
 * Server start (`src/instrumentation.ts`): prepare the configured database, bootstrap it when it is
 * fresh and run the always-run checks. A failure is logged and the server still starts: requests
 * then report the database error themselves (P1-04 lazy startup), and `next build` never needs
 * MongoDB.
 */
export async function startApp(): Promise<BootstrapResult | null> {
  try {
    const config = getConfig();
    await startDatabase(config);
    return await bootstrapDatabase(createSystemContext({ config }));
  } catch (error) {
    logger.error({ err: error }, "database bootstrap failed");
    return null;
  }
}
