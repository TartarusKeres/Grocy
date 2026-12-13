// Owner WP: P1-04
import "server-only";

import { createCollections } from "./0001-create-collections";
import type { Migration } from "./types";

export type { Migration } from "./types";

/** All Mongo-side migrations, in order. Append new ones; never reorder or edit applied ones. */
export const MIGRATIONS: readonly Migration[] = [createCollections];
