// Owner WP: P8-04a
/**
 * Regression guards for the security properties the P8-04a review relies on:
 * session cookies are HttpOnly + SameSite=Lax (legacy flags), session tokens are stored hashed,
 * API bodies are JSON only (a cross-site HTML form cannot send a body the API accepts), and
 * rich text is sanitised before display.
 */
import { describe, expect, it } from "vitest";

import { parseRequestBody } from "@/server/api/body";
import { purifyHtml } from "@/server/api/sanitize";
import { nextCookieOptions, serializeCookie } from "@/server/auth/cookies";
import { hashToken } from "@/server/auth/sessions";

describe("session cookies", () => {
  it("are HttpOnly and SameSite=Lax", () => {
    const change = { name: "grocy_session", value: "t" };
    expect(nextCookieOptions(change)).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/" });
    expect(serializeCookie(change)).toMatch(/; HttpOnly; SameSite=Lax$/);
  });

  it("store only a SHA-256 hash of the token", () => {
    expect(hashToken("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});

describe("API request bodies", () => {
  const post = (contentType: string, body: string) =>
    parseRequestBody(
      new Request("http://localhost/api/x", {
        method: "POST",
        headers: { "Content-Type": contentType },
        body,
      }),
    );

  it.each([
    ["application/x-www-form-urlencoded", "amount=1"],
    ["multipart/form-data; boundary=x", "--x--"],
    ["text/plain", '{"amount":1}'],
  ])("rejects %s (no CSRF through HTML forms)", async (type, body) => {
    await expect(post(type, body)).rejects.toMatchObject({ status: 400 });
  });

  it("accepts JSON objects", async () => {
    await expect(post("application/json", '{"amount":1}')).resolves.toEqual({ amount: 1 });
  });
});

describe("stored HTML", () => {
  it.each([
    '<img src=x onerror="alert(1)">',
    "<script>alert(1)</script>",
    '<a href="javascript:alert(1)">x</a>',
    '<iframe src="javascript:alert(1)"></iframe>',
    "<svg onload=alert(1)>",
  ])("purifies %s", (html) => {
    expect(purifyHtml(html)).not.toMatch(/onerror|onload|<script|javascript:/i);
  });
});
