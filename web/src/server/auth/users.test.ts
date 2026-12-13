// Owner WP: P1-09
import { describe, expect, it } from "vitest";

import { getUserDisplayName } from "./users";

describe("getUserDisplayName (port of GetUserDisplayName)", () => {
  it.each([
    [{ username: "u", first_name: "A", last_name: "B" }, "A B"],
    [{ username: "u", first_name: "A", last_name: null }, "A"],
    [{ username: "u", first_name: "", last_name: "B" }, "B"],
    [{ username: "u", first_name: null, last_name: "" }, "u"],
  ])("%j → %s", (user, expected) => {
    expect(getUserDisplayName(user)).toBe(expected);
  });
});
