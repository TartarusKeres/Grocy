import { Editor } from "@tiptap/react";
import { describe, expect, it } from "vitest";

import { purifyHtml } from "@/server/api/sanitize";

import { richTextExtensions } from "./extensions";
import { hasUnsupportedMarkup, normalizeEditorHtml, sanitizeRichText } from "./sanitize";

/** HTMLPurifier (and its port) writes void elements XHTML-style (`<br />`); the DOM writes `<br>`. */
const html5 = (html: string) => html.replace(/\s*\/>/g, ">");

describe("sanitizeRichText", () => {
  it("keeps allow-listed markup", () => {
    const html =
      '<h2>Steps</h2><p style="text-align: center;">Mix <strong>well</strong> and <em>wait</em>, <u>then</u> <a href="https://example.com/x" title="X">serve</a>.</p><ul><li><p>One</p></li></ul><blockquote><p>Tip</p></blockquote>';
    expect(sanitizeRichText(html)).toBe(
      html.replace(
        '<a href="https://example.com/x" title="X">',
        '<a href="https://example.com/x" title="X" rel="noopener noreferrer nofollow">',
      ),
    );
  });

  it("drops scripts, event handlers and dangerous URLs", () => {
    expect(sanitizeRichText('<p onclick="x()">a<script>alert(1)</script></p>')).toBe("<p>a</p>");
    expect(sanitizeRichText('<a href="javascript:alert(1)">x</a>')).toBe("<a>x</a>");
    expect(sanitizeRichText('<a href=" java\tscript:alert(1)">x</a>')).toBe("<a>x</a>");
    expect(sanitizeRichText('<img src="data:text/html;base64,AAAA">')).toBe('<img loading="lazy">');
    expect(sanitizeRichText('<p style="background: url(x)">a</p>')).toBe("<p>a</p>");
    expect(sanitizeRichText('<iframe src="javascript:alert(1)"></iframe>')).toBe("");
    expect(sanitizeRichText("<svg><script>alert(1)</script></svg>b")).toBe("b");
  });

  it("unwraps unknown elements but keeps their text", () => {
    expect(sanitizeRichText("<section><p>a</p><code>b</code></section>")).toBe("<p>a</p>b");
  });

  it("keeps relative and mail links, sandboxes iframes", () => {
    expect(sanitizeRichText('<a href="/recipes?x=1">r</a><a href="mailto:a@b.c">m</a>')).toBe(
      '<a href="/recipes?x=1" rel="noopener noreferrer nofollow">r</a><a href="mailto:a@b.c" rel="noopener noreferrer nofollow">m</a>',
    );
    expect(
      sanitizeRichText('<iframe src="https://www.youtube.com/embed/x" width="560"></iframe>'),
    ).toBe(
      '<iframe src="https://www.youtube.com/embed/x" width="560" sandbox="allow-scripts allow-same-origin allow-popups allow-presentation" loading="lazy"></iframe>',
    );
  });

  it("treats empty input as empty", () => {
    expect(sanitizeRichText(null)).toBe("");
    expect(sanitizeRichText("")).toBe("");
  });

  it("keeps everything the API purifier keeps for allow-listed tags", () => {
    const samples = [
      '<table border="1" width="100%"><tbody><tr><th>a</th><td>b</td></tr></tbody></table>',
      '<div class="embed-responsive" id="v1"><span style="color: #ff0000;">red</span></div>',
      "<h1>a</h1><h3>b</h3><h6>c</h6><ol><li>x</li></ol><b>b</b><i>i</i><br>",
    ];
    for (const sample of samples) {
      const purified = purifyHtml(sample);
      expect(sanitizeRichText(purified)).toBe(html5(purified));
    }
  });
});

describe("hasUnsupportedMarkup", () => {
  it("accepts what the editor produces", () => {
    expect(
      hasUnsupportedMarkup(
        '<p>a <strong>b</strong> <a href="/x">c</a></p><img src="/i.png" class="img-fluid">',
      ),
    ).toBe(false);
    expect(hasUnsupportedMarkup("")).toBe(false);
  });

  it("flags tables, iframes, spans and inline styles", () => {
    expect(hasUnsupportedMarkup("<table><tbody><tr><td>a</td></tr></tbody></table>")).toBe(true);
    expect(hasUnsupportedMarkup('<iframe src="https://x"></iframe>')).toBe(true);
    expect(hasUnsupportedMarkup("<p><span>a</span></p>")).toBe(true);
    expect(hasUnsupportedMarkup('<p style="text-align: center;">a</p>')).toBe(true);
  });
});

describe("editor output", () => {
  it("passes the API purifier unchanged", () => {
    const editor = new Editor({ extensions: richTextExtensions() });
    editor.commands.setContent(
      '<h2>Title</h2><p><strong>b</strong> <em>i</em> <u>u</u> <a href="https://example.com">l</a> <img src="https://example.com/a.png" alt="A"></p><ul><li><p>x</p></li></ul><ol><li><p>y</p></li></ol><blockquote><p>q</p></blockquote><p>line<br>break</p>',
    );
    const html = editor.getHTML();
    expect(html).toContain('<img src="https://example.com/a.png" alt="A" class="img-fluid">');
    expect(html).toContain('<a href="https://example.com">l</a>');
    expect(html5(purifyHtml(html))).toBe(html);
    expect(hasUnsupportedMarkup(html)).toBe(false);
    editor.destroy();
  });

  it("normalises an empty document to an empty string", () => {
    const editor = new Editor({ extensions: richTextExtensions() });
    expect(normalizeEditorHtml(editor.getHTML())).toBe("");
    expect(normalizeEditorHtml("<p>a</p>")).toBe("<p>a</p>");
    editor.destroy();
  });
});
