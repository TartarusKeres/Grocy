// Owner WP: P4-02
import { z } from "zod";

import { validateNumber, type NumberRules } from "./number";

/**
 * Zod schema for a number-input value (`number | null`, `NaN` for unparseable text) with the
 * legacy numberpicker rules and message. `NumberField` validates itself; use this where a
 * schema must own the rule (server-shared schemas, non-form inputs).
 */
export function zNumber(rules: NumberRules) {
  return z
    .custom<number | null>((v) => v === null || typeof v === "number")
    .superRefine((value, ctx) => {
      const message = validateNumber(value, rules);
      if (message) {
        ctx.addIssue({ code: "custom", message });
      }
    });
}
