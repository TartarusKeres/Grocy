// Owner WP: P2-01
import "server-only";

import { z } from "zod";

import {
  GrocyError,
  HttpError,
  type RequestContext,
  type UserSettingValue,
} from "@/server/contracts";

import type { UserInput } from "./users";

/**
 * Runs a service call the way the legacy `UsersApiController` actions do: every exception the
 * service throws becomes `GenericErrorResponse` (400 `{"error_message"}`). HTTP errors keep
 * their status.
 */
export async function asGenericError<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof GrocyError && !(error instanceof HttpError)) {
      throw new HttpError(400, error.message, { cause: error });
    }
    throw error;
  }
}

/** A validated value, or `HttpError(400)` with the first zod issue as message. */
function parse<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const path = issue?.path.join(".");
  throw new HttpError(400, path ? `${path}: ${issue?.message}` : (issue?.message ?? "Invalid"));
}

/** A positive integer route id (`/api/users/{userId}`). */
export function parseUserId(value: string | undefined): number {
  if (value === undefined || !/^\d+$/.test(value)) throw new HttpError(400, "Invalid user id");
  return Number(value);
}

/** The body filter turns `null` into `''`: optional text fields map `''`/missing to null. */
const optionalText = z
  .string()
  .optional()
  .transform((v) => (v === undefined || v === "" ? null : v));

const userBody = z.object({
  username: z.string().min(1, "A username is required"),
  first_name: optionalText,
  last_name: optionalText,
  password: z.string().optional(),
  password_base64: z.string().optional(),
  picture_file_name: optionalText,
});

/** `password_base64` wins over `password` (legacy `base64_decode`). */
function userInput(body: Record<string, unknown>): UserInput {
  const parsed = parse(userBody, body);
  const password =
    parsed.password_base64 !== undefined
      ? Buffer.from(parsed.password_base64, "base64").toString("utf8")
      : (parsed.password ?? null);
  return {
    username: parsed.username,
    first_name: parsed.first_name,
    last_name: parsed.last_name,
    password,
    picture_file_name: parsed.picture_file_name,
  };
}

/** Body of `POST /api/users`: a password is required. */
export function parseCreateUserBody(
  body: Record<string, unknown>,
): UserInput & { readonly password: string } {
  const input = userInput(body);
  if (input.password === null || input.password === "") {
    throw new HttpError(400, "A password is required");
  }
  return { ...input, password: input.password };
}

/** Body of `PUT /api/users/{userId}`: no password keeps the current one. */
export function parseEditUserBody(body: Record<string, unknown>): UserInput {
  return userInput(body);
}

const permissionId = z.coerce.number().int().positive();

/** Body of `POST /api/users/{userId}/permissions`: `{"permission_id": n}`. */
export function parseAddPermissionBody(body: Record<string, unknown>): number {
  return parse(z.object({ permission_id: permissionId }), body).permission_id;
}

/** Body of `PUT /api/users/{userId}/permissions`: `{"permissions": [n, ...]}`. */
export function parseSetPermissionsBody(body: Record<string, unknown>): number[] {
  return parse(z.object({ permissions: z.array(permissionId) }), body).permissions;
}

/** Body of `PUT /api/user/settings/{settingKey}`: `{"value": scalar}` (`null` arrives as `''`). */
export function parseUserSettingBody(body: Record<string, unknown>): UserSettingValue {
  return parse(
    z.object(
      { value: z.union([z.string(), z.number(), z.boolean()]) },
      {
        error: "value: a string, number or boolean is required",
      },
    ),
    body,
  ).value;
}

/** `GROCY_USER_ID`: the authenticated user (API routes always have one). */
export function currentUserId(ctx: RequestContext): number {
  if (!ctx.user) throw new HttpError(401, "Unauthorized");
  return ctx.user.id;
}
