// Owner WP: P1-09
import "server-only";

import { hash, parseOptions, verify } from "@node-rs/argon2";

/**
 * Password hashing, port of PHP `password_hash(…, PASSWORD_ARGON2ID)`, `password_verify` and
 * `password_needs_rehash`. ADR-011: fresh installs only, so only argon2id PHC strings are accepted
 * (no `$2y$` bcrypt). Parameters are PHP's argon2id defaults, so hashes look like legacy ones.
 */
export const ARGON2ID_OPTIONS = {
  algorithm: 2, // Algorithm.Argon2id (an ambient const enum, not importable with isolatedModules)
  memoryCost: 65536,
  timeCost: 4,
  parallelism: 1,
  outputLen: 32,
} as const;

/** Port of `password_hash($password, PASSWORD_ARGON2ID)`. */
export function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2ID_OPTIONS);
}

/** Port of `password_verify`: false for anything that is not a valid argon2id hash. */
export async function verifyPassword(password: string, hashed: string | null): Promise<boolean> {
  if (!hashed || !hashed.startsWith("$argon2id$")) return false;
  try {
    return await verify(hashed, password);
  } catch {
    return false;
  }
}

/** Port of `password_needs_rehash($hash, PASSWORD_ARGON2ID)` with PHP's default cost options. */
export function passwordNeedsRehash(hashed: string): boolean {
  if (!hashed.startsWith("$argon2id$")) return true;
  try {
    const options = parseOptions(hashed);
    return (
      options.memoryCost !== ARGON2ID_OPTIONS.memoryCost ||
      options.timeCost !== ARGON2ID_OPTIONS.timeCost ||
      options.parallelism !== ARGON2ID_OPTIONS.parallelism
    );
  } catch {
    return true;
  }
}
