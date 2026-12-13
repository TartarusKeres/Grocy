// Owner WP: P4-09
import { mergeAttributes, Node } from "@tiptap/react";

/**
 * Minimal inline image node (no extra Tiptap package). Keeps only the attributes the API allow-list
 * keeps for `img`, plus legacy's `img-fluid` class (summernote `onImageLinkInsert`).
 */
export const RichTextImage = Node.create({
  name: "image",
  inline: true,
  group: "inline",
  draggable: true,
  atom: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: null },
      width: { default: null },
      height: { default: null },
      class: { default: "img-fluid" },
    };
  },

  parseHTML() {
    return [{ tag: "img[src]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["img", mergeAttributes(HTMLAttributes)];
  },
});
