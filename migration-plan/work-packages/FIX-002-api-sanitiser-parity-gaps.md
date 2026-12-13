# FIX-002 · API body sanitiser parity gaps and download filename encoding

| | |
|---|---|
| Phase | [1 – Foundation](../phases/phase-1-foundation.md) |
| Size | S |
| Model | sonnet |
| Effort | low |
| Release | base |
| Depends on | [P1-08](P1-08-api-framework-route-wrapper-errors-cors-body-par.md) |
| Unblocks | — |
| Status | Tracked only in [STATUS.md](../STATUS.md) |
| Origin | FIX for P1-08, found in a review of P1-08 requested by HUMAN (2026-12-13) |

## Goal

P1-08's HTMLPurifier port (`web/src/server/api/sanitize.ts`) matches its own corpus, but probes with
real HTMLPurifier 4.19 found 22 more differences that are not documented. Fix the cheap ones and list
the rest as known differences. Also fix the RFC 5987 encoding of `fileResponse` download names.

## Owns (exclusive write scope)

- `web/src/server/api/sanitize.ts`
- `web/src/server/api/sanitize.test.ts`
- `web/src/server/api/css-colors.ts`
- `web/src/server/api/sanitize-corpus/**`
- `web/src/server/api/responses.ts`
- `web/src/server/api/route.test.ts`

## Read first

- [PROTOCOL.md](../PROTOCOL.md), [architecture/conventions.md](../architecture/conventions.md), P1-08's handoff notes, `notes/` addressed to FIX-002
- `web/src/server/api/sanitize-corpus/README.md` (how to regenerate `expected.json`)
- `mp php BaseApiController::GetParsedAndFilteredRequestBody` (the legacy HTMLPurifier config)

## Tasks

- [ ] Add the probe inputs below to `sanitize-corpus/inputs.json`, keeping the existing keys. Regenerate `expected.json` with real HTMLPurifier (README steps). Never write expected output by hand.
- [ ] Keep `background-color: transparent` like HTMLPurifier (`pBgTransparent`). `color: transparent` stays dropped (`pColorTransparent`).
- [ ] Validate the values of `img` `width`/`height`, `table` `border`/`width` and `iframe` `width`/`height`/`frameborder` like HTMLPurifier: drop the attribute when the value is invalid (`pImgWidthBad`, `pTableBorderBad`, `pIframeAttrsBad`).
- [ ] Keep the text inside `textarea`, `option` and `xmp` like HTMLPurifier (`pTextarea`, `pOption`, `pXmp`). The content of `script` and `style` must still be dropped.
- [ ] List every corpus case that still differs in `KNOWN_DIFFERENCES` (`sanitize.test.ts`) with what the port returns and a one-line reason. Expected leftovers: HTML nesting rules HTMLPurifier enforces (`pPInP`, `pDivInSpan`, `pLiAlone`, `pTdAlone`, `pTableText`, `pSelfClosingDiv`), URI normalisation (`pTabJs`, `pHrefQuote`, `pHrefBackslash`, `pHrefUnicode`) and tokenizer edge cases (`pBadEntities`, `pLtSlash`, `pLtBang`, `pProcessing`, `pCommentTrick`). Fixing one of them is fine if it is small and safe.
- [ ] `fileResponse` (`responses.ts`): percent-encode `'`, `(`, `)` and `*` in the `filename*` parameter (not RFC 5987 `attr-char`; `encodeURIComponent` leaves them). Add a test in `route.test.ts`.
- [ ] Write an fyi note to P3-08: `body()` answers 400 on an empty body. Legacy `AddNotFulfilledProductsToShoppingList` accepted a missing body, but the legacy UI always sends `{}` or `{ excludedProductIds }` (`public/viewjs/recipes.js` line 219, `public/viewjs/mealplan.js` line 773). The new UI should do the same; no framework change.

## Acceptance criteria

- [ ] Global Definition of Done (PROTOCOL section 7)
- [ ] Every probe input is in the corpus, and `expected.json` comes from real HTMLPurifier 4.19.
- [ ] Every `rt…` case (rich-text editor output) matches HTMLPurifier exactly; none is in `KNOWN_DIFFERENCES`.
- [ ] In no corpus case does the port keep something HTMLPurifier never allows: a tag outside `HTML.Allowed`, an event handler or other unlisted attribute, a URI scheme other than `http`, `https`, `data` (images only), or a CSS property outside `CSS.AllowedProperties`.

## Notes & pitfalls

- Security first. Never widen the allow-lists (`ALLOWED`, `GLOBAL_ATTRIBUTES`, `allowedSchemes`, `CSS_PROPERTIES`) to make a case match. A difference where the port removes more than HTMLPurifier is acceptable when documented. One where it keeps more is acceptable only for attribute values that are already escaped and cannot run script (`pHrefQuote`, `pHrefBackslash`).
- PHP 8.3 and Composer are in the cloud container. Install HTMLPurifier in your scratchpad, not in the repo, and point `HTMLPURIFIER_VENDOR` at its `vendor` folder.
- Attribute rules live in the HTMLPurifier sources under `vendor/ezyang/htmlpurifier/library/HTMLPurifier/`: `HTMLModule/Image.php`, `HTMLModule/Tables.php`, `HTMLModule/Iframe.php`, `AttrDef/HTML/Pixels.php`, `AttrDef/HTML/Length.php`, `AttrDef/HTML/MultiLength.php`, and `CSSDefinition.php` for `background-color`. Note that `img height="50%"` is kept.
- `sanitize-html` drops the text of its `nonTextTags` option (default `script`, `style`, `textarea`, `option`). `xmp` is parsed as raw text.
- Numbers stay numbers (P1-08 deviation, `NUMBER_CASES` in the test). The probes below are all strings.
- Key prefixes: `p…` are probes from the P1-08 review; `rt…` are TipTap and Summernote output shapes that already match and must keep matching.

### Probe inputs

```json
{
 "pTextarea": "<textarea>abc</textarea>z",
 "pOption": "<select><option>o1</option></select>",
 "pXmp": "<xmp><b>x</b></xmp>",
 "pTabJs": "<a href=\"java\tscript:alert(1)\">x</a>",
 "pBgTransparent": "<span style=\"background-color:transparent\">x</span>",
 "pColorTransparent": "<span style=\"color:transparent\">x</span>",
 "pPInP": "<p>a<p>b</p></p>",
 "pDivInSpan": "<span><div>x</div></span>",
 "pLiAlone": "<li>x</li>",
 "pTdAlone": "<td>x</td>",
 "pTableText": "<table>stray<tr><td>c</td></tr></table>",
 "pBadEntities": "&#xD800; &#0; &#x110000;",
 "pHrefQuote": "<a href='https://x.com/\"onmouseover=\"x'>x</a>",
 "pHrefBackslash": "<a href=\"https://x.com\\\\evil\">x</a>",
 "pHrefUnicode": "<a href=\"https://x.com/käse\">x</a>",
 "pImgWidthBad": "<img src=\"a.png\" width=\"abc\" height=\"50%\">",
 "pTableBorderBad": "<table border=\"x\" width=\"50%\"><tr><td>c</td></tr></table>",
 "pIframeAttrsBad": "<iframe src=\"https://x\" width=\"x\" frameborder=\"2\"></iframe>",
 "pSelfClosingDiv": "<div/>x",
 "pLtSlash": "</ b>x",
 "pLtBang": "<!x>y",
 "pProcessing": "<?php echo 1; ?>z",
 "pCommentTrick": "<!--><script>alert(1)</script>-->",
 "pEntityJs": "<a href=\"java&#115;cript:alert(1)\">x</a>",
 "pVbscript": "<a href=\"vbscript:x\">x</a>",
 "pIframeData": "<iframe src=\"data:text/html,<script>alert(1)</script>\"></iframe>",
 "pIframeExtra": "<iframe src=\"https://x.com\" srcdoc=\"<script>a</script>\" sandbox=\"\" style=\"width:10px\"></iframe>",
 "pSvg": "<svg onload=\"alert(1)\"><circle/></svg>s",
 "pStyleEntity": "<span style=\"color:&#x72;ed;background-color:u&#x72;l(x)\">x</span>",
 "pStyleComment": "<span style=\"color:/**/red;width:1/**/0px\">x</span>",
 "pEscapedTags": "&lt;script&gt;alert(1)&lt;/script&gt;",
 "pObject": "<object data=\"x.swf\"><embed src=\"x.swf\"></object>o",
 "pMetaBase": "<meta http-equiv=\"refresh\" content=\"0;url=x\"><base href=\"https://evil\">m",
 "rtTiptap1": "<p>Text <strong>bold</strong> <em>it</em> <s>strike</s> <code>c</code> <u>u</u></p>",
 "rtTiptap2": "<pre><code class=\"language-js\">const a = 1 < 2 && b;</code></pre><hr>",
 "rtTiptap3": "<ul><li><p>a</p></li><li><p>b</p><ul><li><p>c</p></li></ul></li></ul>",
 "rtTiptap4": "<ol start=\"3\"><li><p>b</p></li></ol><blockquote><p>q</p></blockquote>",
 "rtTiptap5": "<h2>Heading</h2><p>a<br>b</p><p></p>",
 "rtTiptap6": "<p><a target=\"_blank\" rel=\"noopener noreferrer nofollow\" href=\"https://grocy.info/x?a=1&amp;b=2\">link</a></p>",
 "rtTiptap7": "<p style=\"text-align: center\">c</p><p><span style=\"color: #958DF1\">col</span></p>",
 "rtTiptap8": "<p>Tom &amp; Jerry &lt;3 &quot;q&quot; it&#39;s</p>",
 "rtTiptap9": "<p>   spaces   and\ttab</p>",
 "rtSummer1": "<p><span style=\"background-color: rgb(255, 255, 0);\">hl</span><br></p><p><font color=\"#ff0000\">f</font></p>",
 "rtSummer2": "<table class=\"table table-bordered\"><tbody><tr><td>1</td><td><br></td></tr></tbody></table>",
 "rtSummer3": "<p><img style=\"width: 50%;\" src=\"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJCAsIDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==\" data-filename=\"x.jpg\"></p>",
 "rtSummer4": "<p><a href=\"https://x.com\" target=\"_blank\">x</a></p><h4>h</h4><ul><li>a</li></ul>",
 "rtNote": "Buy at store, 2 for 1 < 3€",
 "rtUrl": "https://example.com/?a=1&b=<2>"
}
```

## Handoff notes

## Work log

_Append-only, owner only. One line per session: date, agent id, what happened, next step._
