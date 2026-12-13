// Owner WP: P1-12
import { inject } from "vitest";

// Workers forked before globalSetup changed the environment still get the shared replica set.
process.env.GROCY_TEST_MONGODB_URI ??= inject("mongodbUri");
