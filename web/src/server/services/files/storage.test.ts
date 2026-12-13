import { describe, expect, it } from "vitest";

import { bestFitParam, decodeFileName, downscaledSize, requireFileGroup } from "./storage";
import { sniffContentType } from "./content-type";

const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");

describe("downscaledSize (gumlet php-image-resize)", () => {
  const tomatoes = { width: 480, height: 320 };
  // Observed on the legacy oracle (edge, productpictures/tomatoes.jpg).
  it.each([
    [null, 400, 400, 267],
    [32, 32, 32, 21],
    [250, 250, 250, 167],
    [null, 1000, 480, 320],
    [null, 100.7, 100, 67],
    [100, 600, 150, 100],
    [null, null, 480, 320],
    [400, 400, 400, 267],
    [320, 480, 480, 320],
  ])("height %s width %s -> %sx%s", (h, w, width, height) => {
    expect(downscaledSize(tomatoes, h, w)).toEqual({ width, height });
  });

  it("resizes to a height-only bound (legacy crashed)", () => {
    expect(downscaledSize(tomatoes, 100, null)).toEqual({ width: 150, height: 100 });
  });

  it("never enlarges", () => {
    expect(downscaledSize({ width: 10, height: 100 }, 50, 400)).toEqual({ width: 5, height: 50 });
    expect(downscaledSize({ width: 10, height: 10 }, 64, 64)).toEqual({ width: 10, height: 10 });
  });
});

describe("bestFitParam (!empty && is_numeric)", () => {
  it.each([
    ["400", "400"],
    ["100.7", "100.7"],
    [" 12", " 12"],
    ["1e2", "1e2"],
    ["abc", null],
    ["", null],
    ["0", null],
    ["-5", null],
    ["0x1A", null],
    [null, null],
  ])("%s -> %s", (input, expected) => {
    expect(bestFitParam(input)).toBe(expected);
  });
});

describe("decodeFileName", () => {
  it("decodes base64 names", () => {
    expect(decodeFileName(b64("tomatoes.jpg"))).toBe("tomatoes.jpg");
    expect(decodeFileName(b64("Äpfel grün.png"))).toBe("Äpfel grün.png");
  });

  it("skips characters outside the alphabet like PHP base64_decode", () => {
    expect(decodeFileName(`!!!${b64("tomatoes.jpg")}`)).toBe("tomatoes.jpg");
  });

  it.each(["nodot", "../../etc/passwd", "a/b.txt", "..\\x.jpg", "a\0.jpg", "a:b.jpg", ".jpg"])(
    "rejects %j (path traversal impossible)",
    (name) => {
      expect(() => decodeFileName(b64(name))).toThrow("Invalid filename");
    },
  );

  it("checks the group", () => {
    expect(requireFileGroup("productpictures")).toBe("productpictures");
    expect(() => requireFileGroup("../productpictures")).toThrow("Invalid file group");
    expect(() => requireFileGroup("foo")).toThrow("Invalid file group");
  });
});

describe("sniffContentType", () => {
  it.each([
    [[0xff, 0xd8, 0xff, 0xe0], "image/jpeg"],
    [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], "image/png"],
    [Buffer.from("GIF89a"), "image/gif"],
    [Buffer.from("RIFF\0\0\0\0WEBPVP8 "), "image/webp"],
    [Buffer.from("%PDF-1.7\n"), "application/pdf"],
    [Buffer.from('<?xml version="1.0"?>\n<svg xmlns="x"></svg>'), "image/svg+xml"],
    [Buffer.from("<!DOCTYPE html><p>x"), "text/html"],
    [Buffer.from("hello world\n"), "text/plain"],
    [[1, 2, 0, 3], "application/octet-stream"],
    [[], "application/x-empty"],
  ])("%#", (bytes, type) => {
    expect(sniffContentType(Buffer.from(bytes as Uint8Array))).toBe(type);
  });
});
