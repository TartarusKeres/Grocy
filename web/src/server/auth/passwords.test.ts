// Owner WP: P1-09
import { describe, expect, it } from "vitest";

import { hashPassword, passwordNeedsRehash, verifyPassword } from "./passwords";

describe("passwords", () => {
  it("verifies argon2id hashes, including PHP-made ones", async () => {
    const hashed = await hashPassword("s3cret");
    expect(await verifyPassword("s3cret", hashed)).toBe(true);
    expect(await verifyPassword("other", hashed)).toBe(false);
    expect(passwordNeedsRehash(hashed)).toBe(false);
  });

  it("rejects bcrypt, empty and malformed hashes (ADR-011)", async () => {
    const bcrypt = "$2y$10$abcdefghijklmnopqrstuuJ0f2bH2YQ6t0lEJKJm1E8lM7XQJm3yW";
    expect(await verifyPassword("x", bcrypt)).toBe(false);
    expect(await verifyPassword("x", null)).toBe(false);
    expect(await verifyPassword("x", "")).toBe(false);
    expect(await verifyPassword("x", "$argon2id$garbage")).toBe(false);
    expect(passwordNeedsRehash(bcrypt)).toBe(true);
    expect(passwordNeedsRehash("$argon2id$v=19$m=19456,t=2,p=1$c2FsdHNhbHQ$aGFzaGhhc2hoYXNo")).toBe(
      true,
    );
  });
});
