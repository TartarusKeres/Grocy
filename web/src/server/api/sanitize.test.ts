import { describe, expect, it } from "vitest";

import expected from "./sanitize-corpus/expected.json";
import inputs from "./sanitize-corpus/inputs.json";
import { filterBodyValue, filterRequestBody, filterStyle, purifyHtml } from "./sanitize";

/**
 * Corpus cases where the port knowingly differs from HTMLPurifier, with what it returns instead.
 * Keep this list short; every entry is a documented deviation.
 */
const KNOWN_DIFFERENCES: Readonly<Record<string, unknown>> = {
  // A truncated PNG: HTMLPurifier decodes the image (getimagesize) and drops it; we only check the
  // file signature.
  dataUriImg: '<img src="data:image/png;base64,iVBORw0KGgo=" alt="png;base64,iVBORw0KGgo=" />',
};

const NUMBER_CASES = new Set(["integer", "negative", "float14", "floatNoise", "floatSmall"]);

describe("filterRequestBody: HTMLPurifier corpus parity", () => {
  const actual = filterRequestBody(inputs as Record<string, unknown>);
  const legacy = expected as Record<string, unknown>;

  for (const key of Object.keys(inputs)) {
    it(key, () => {
      if (key in KNOWN_DIFFERENCES) {
        expect(actual[key]).toEqual(KNOWN_DIFFERENCES[key]);
      } else if (NUMBER_CASES.has(key)) {
        // Numbers stay numbers; their value equals the legacy string's.
        expect(typeof actual[key]).toBe("number");
        expect(actual[key]).toBe(Number(legacy[key]));
      } else {
        expect(actual[key]).toEqual(legacy[key]);
      }
    });
  }
});

describe("filterBodyValue", () => {
  it("turns null into an empty string", () => {
    expect(filterBodyValue(null)).toBe("");
  });

  it("keeps booleans, arrays and objects untouched", () => {
    const nested = { name: "<script>x</script>" };
    expect(filterBodyValue(true)).toBe(true);
    expect(filterBodyValue(["<b>"])).toEqual(["<b>"]);
    expect(filterBodyValue(nested)).toBe(nested);
  });

  it("rounds non-integers to 14 significant digits like PHP", () => {
    expect(filterBodyValue(2 / 3)).toBe(0.66666666666667);
    expect(filterBodyValue(12)).toBe(12);
  });
});

describe("purifyHtml", () => {
  it("strips script content, event handlers and javascript: URLs", () => {
    expect(purifyHtml('<a href="javascript:x" onclick="y">l</a><script>z</script>')).toBe(
      "<a>l</a>",
    );
  });

  it("keeps the text of removed tags", () => {
    expect(purifyHtml("<section>s<marquee>m</marquee></section>")).toBe("sm");
  });
});

describe("filterStyle", () => {
  it("keeps allowed properties only and normalises the output", () => {
    expect(filterStyle("position: fixed; COLOR: Red ; width: 10PX")).toBe(
      "color:#FF0000;width:10px;",
    );
  });

  it("drops url(), expression() and negative lengths", () => {
    expect(filterStyle("width: expression(1); height: -3px; color: url(x)")).toBeNull();
  });
});
