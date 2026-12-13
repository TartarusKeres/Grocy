// Owner WP: P4-09
import type { Extensions } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";

import { RichTextImage } from "./image-extension";

/** The editor schema: only nodes and marks whose HTML survives the API allow-list. */
export function richTextExtensions(): Extensions {
  return [
    StarterKit.configure({
      // Not in the API allow-list (HTMLPurifier would strip them on save).
      code: false,
      codeBlock: false,
      horizontalRule: false,
      strike: false,
      heading: { levels: [1, 2, 3, 4, 5, 6] },
      link: {
        openOnClick: false,
        autolink: true,
        defaultProtocol: "https",
        HTMLAttributes: { target: null, rel: null, class: null },
      },
    }),
    RichTextImage,
  ];
}
