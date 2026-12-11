import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { decodeBody, normalizeContentType } from "./decode.ts";
import { parseIcs } from "./ics.ts";
import { imageSize } from "./image.ts";

const utf8 = (s: string) => new TextEncoder().encode(s);

function png(width: number, height: number): Uint8Array {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(25);
  ihdr.writeUInt32BE(13, 0);
  ihdr.write("IHDR", 4, "ascii");
  ihdr.writeUInt32BE(width, 8);
  ihdr.writeUInt32BE(height, 12);
  return new Uint8Array(Buffer.concat([sig, ihdr, deflateSync(Buffer.alloc(1))]));
}

describe("normalizeContentType", () => {
  it("lower-cases and drops the default charset", () => {
    expect(normalizeContentType("text/html; charset=UTF-8")).toBe("text/html");
    expect(normalizeContentType("application/json")).toBe("application/json");
    expect(normalizeContentType("text/plain;charset=ISO-8859-1")).toBe(
      "text/plain; charset=iso-8859-1",
    );
    expect(normalizeContentType(undefined)).toBeNull();
  });
});

describe("decodeBody", () => {
  it("decodes empty, JSON (by header or by content) and text", () => {
    expect(decodeBody(new Uint8Array(), "application/json")).toEqual({ kind: "empty" });
    expect(decodeBody(utf8('{"a":1}'), "application/json")).toEqual({
      kind: "json",
      value: { a: 1 },
    });
    expect(decodeBody(utf8("[1]"), "text/html; charset=UTF-8")).toEqual({
      kind: "json",
      value: [1],
    });
    expect(decodeBody(utf8("<p>hi</p>"), "text/html")).toEqual({
      kind: "text",
      value: "<p>hi</p>",
    });
    expect(decodeBody(utf8("123"), "application/json")).toEqual({ kind: "json", value: 123 });
  });

  it("decodes images to their size and other binaries to a hash", () => {
    const img = decodeBody(png(40, 20), "image/png");
    expect(img).toMatchObject({ kind: "image", width: 40, height: 20 });
    const bin = decodeBody(new Uint8Array([0, 1, 2]), "application/octet-stream");
    expect(bin).toMatchObject({ kind: "binary", size: 3 });
  });

  it("decodes calendars semantically", () => {
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Something//EN",
      "BEGIN:VEVENT",
      "UID:random-1",
      "DTSTAMP:20260115T120000Z",
      "SUMMARY:Second",
      "DTSTART;VALUE=DATE:20260116",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "SUMMARY:First with a long",
      "  folded line",
      "DTSTART;VALUE=DATE:20260115",
      "BEGIN:VALARM",
      "TRIGGER:-PT15M",
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    expect(decodeBody(utf8(ics), "text/calendar; charset=utf-8")).toEqual({
      kind: "ics",
      calendar: { VERSION: "2.0" },
      events: [
        { "DTSTART;VALUE=DATE": "20260115", SUMMARY: "First with a long folded line" },
        { "DTSTART;VALUE=DATE": "20260116", SUMMARY: "Second" },
      ],
    });
  });

  it("orders events independently of the feed order", () => {
    const a =
      "BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:A\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:B\nEND:VEVENT\nEND:VCALENDAR";
    const b =
      "BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:B\nEND:VEVENT\nBEGIN:VEVENT\nSUMMARY:A\nEND:VEVENT\nEND:VCALENDAR";
    expect(parseIcs(a)).toEqual(parseIcs(b));
  });
});

describe("imageSize", () => {
  it("reads GIF and JPEG headers", () => {
    const gif = Buffer.from("GIF89a\x05\x00\x07\x00", "latin1");
    expect(imageSize(gif)).toEqual({ width: 5, height: 7 });
    const jpeg = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x00, 0x30,
      0x00, 0x50, 0x03, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
    expect(imageSize(jpeg)).toEqual({ width: 80, height: 48 });
    expect(imageSize(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});
