// Owner WP: P1-04
import "server-only";

import { TABLE_NAMES } from "@/server/contracts";

import { COUNTERS_COLLECTION } from "../counters";
import { META_COLLECTION } from "../changed-time";

import type { Migration } from "./types";

/** Creates the collection of every legacy table plus `_counters` and `_meta`. */
export const createCollections: Migration = {
  id: "0001-create-collections",
  async up(db) {
    const existing = new Set(
      (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name),
    );
    for (const name of [...TABLE_NAMES, COUNTERS_COLLECTION, META_COLLECTION]) {
      if (existing.has(name)) continue;
      try {
        await db.createCollection(name);
      } catch (error) {
        // NamespaceExists: another process created it meanwhile.
        if ((error as { code?: unknown }).code !== 48) throw error;
      }
    }
  },
};
