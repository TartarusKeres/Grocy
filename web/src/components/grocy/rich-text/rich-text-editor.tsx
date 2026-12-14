"use client";

// Owner WP: P4-09
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import {
  BoldIcon,
  CodeIcon,
  ImageIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  QuoteIcon,
  RedoIcon,
  RemoveFormattingIcon,
  UnderlineIcon,
  UndoIcon,
} from "lucide-react";
import { useEffect, useId, useState, useSyncExternalStore, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import { cn } from "@/lib/utils";

import { richTextExtensions } from "./extensions";
import { RICH_TEXT_CLASSES } from "./rich-text-styles";
import { hasUnsupportedMarkup, normalizeEditorHtml } from "./sanitize";

type Mode = "visual" | "source";

export interface RichTextEditorProps {
  /** Id of the focusable element (the editable area, or the HTML textarea), for `<label htmlFor>`. */
  id?: string;
  value: string | null | undefined;
  /** Receives HTML within the API allow-list; `""` for an empty document. */
  onChange: (html: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  /** Minimum height of the editing area; legacy summernote uses 300 px. */
  minHeight?: number | string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

/**
 * Tiptap rich text editor replacing legacy summernote (`textarea.wysiwyg-editor`). Produces only
 * tags of the API allow-list (paragraphs, headings, bold/italic/underline, lists, quotes, links,
 * images). Content with markup it cannot represent opens in the HTML source view instead, so
 * existing descriptions are never silently stripped.
 */
export function RichTextEditor({
  id,
  value,
  onChange,
  onBlur,
  disabled = false,
  minHeight = 300,
  className,
  ...aria
}: RichTextEditorProps) {
  const html = value ?? "";
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [userMode, setUserMode] = useState<Mode | null>(null);
  const mode: Mode = userMode ?? (hydrated && hasUnsupportedMarkup(html) ? "source" : "visual");
  const hintId = useId();
  const unsupported = mode === "source" && userMode === null;

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: richTextExtensions(),
    content: html,
    editorProps: {
      attributes: {
        ...(id ? { id } : {}),
        role: "textbox",
        "aria-multiline": "true",
        ...(aria["aria-label"] ? { "aria-label": aria["aria-label"] } : {}),
        ...(aria["aria-labelledby"] ? { "aria-labelledby": aria["aria-labelledby"] } : {}),
        ...(aria["aria-describedby"] ? { "aria-describedby": aria["aria-describedby"] } : {}),
        ...(aria["aria-invalid"] ? { "aria-invalid": "true" } : {}),
        class: cn(RICH_TEXT_CLASSES, "px-3 py-2 outline-none"),
        style: `min-height: ${typeof minHeight === "number" ? `${minHeight}px` : minHeight}`,
      },
    },
    // Only real document edits: `setEditable` and selection changes also emit updates.
    onUpdate: ({ editor: e, transaction }) => {
      if (transaction.docChanged) onChange(normalizeEditorHtml(e.getHTML()));
    },
    onBlur: () => onBlur?.(),
  });

  // External value changes (form reset, switching back from the source view) reach the editor.
  useEffect(() => {
    if (!editor || mode !== "visual") return;
    if (normalizeEditorHtml(editor.getHTML()) !== html) {
      editor.commands.setContent(html, { emitUpdate: false });
    }
  }, [editor, html, mode]);

  // `<label for>` cannot name a contenteditable div: link it with aria-labelledby and make a
  // click on the label focus the editor, so `<label htmlFor={id}>` works like for the textarea.
  const labelled = Boolean(aria["aria-label"] || aria["aria-labelledby"]);
  useEffect(() => {
    if (!editor || !id || labelled || mode !== "visual") return;
    const label = document.querySelector<HTMLLabelElement>(`label[for="${CSS.escape(id)}"]`);
    if (!label) return;
    if (!label.id) label.id = `${id}-label`;
    editor.view.dom.setAttribute("aria-labelledby", label.id);
    const focus = () => editor.commands.focus();
    label.addEventListener("click", focus);
    return () => label.removeEventListener("click", focus);
  }, [editor, id, labelled, mode]);

  useEffect(() => {
    if (editor && editor.isEditable === disabled) editor.setEditable(!disabled, false);
  }, [editor, disabled]);

  return (
    <div
      data-slot="rich-text-editor"
      className={cn(
        "rounded-lg border border-input bg-transparent focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 dark:bg-input/30",
        aria["aria-invalid"] && "border-destructive",
        disabled && "opacity-50",
        className,
      )}
    >
      <Toolbar
        editor={editor}
        mode={mode}
        disabled={disabled}
        onModeChange={(next) => setUserMode(next)}
      />
      {unsupported && (
        <p id={hintId} className="border-b px-3 py-2 text-xs text-muted-foreground">
          This text contains formatting the visual editor cannot keep, so it is shown as HTML.
          Switching to the visual editor removes that formatting when you save.
        </p>
      )}
      {mode === "source" ? (
        <Textarea
          id={id}
          value={html}
          disabled={disabled}
          spellCheck={false}
          onChange={(e) => {
            setUserMode("source");
            onChange(e.target.value);
          }}
          onBlur={onBlur}
          aria-label={aria["aria-label"]}
          aria-labelledby={aria["aria-labelledby"]}
          aria-describedby={cn(aria["aria-describedby"], unsupported && hintId) || undefined}
          aria-invalid={aria["aria-invalid"]}
          className="rounded-none border-0 font-mono text-xs focus-visible:ring-0"
          style={{ minHeight }}
        />
      ) : (
        <EditorContent editor={editor} />
      )}
    </div>
  );
}

const HEADINGS = [1, 2, 3, 4] as const;

function Toolbar({
  editor,
  mode,
  disabled,
  onModeChange,
}: {
  editor: Editor | null;
  mode: Mode;
  disabled: boolean;
  onModeChange: (mode: Mode) => void;
}) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            underline: e.isActive("underline"),
            bulletList: e.isActive("bulletList"),
            orderedList: e.isActive("orderedList"),
            blockquote: e.isActive("blockquote"),
            link: e.isActive("link"),
            href: (e.getAttributes("link").href as string | undefined) ?? "",
            heading: HEADINGS.find((level) => e.isActive("heading", { level })) ?? 0,
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
          }
        : null,
  });
  const off = disabled || !editor || mode === "source";
  const chain = () => editor!.chain().focus();

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 p-1"
    >
      <ToolButton
        label="Undo"
        disabled={off || !state?.canUndo}
        onClick={() => chain().undo().run()}
      >
        <UndoIcon />
      </ToolButton>
      <ToolButton
        label="Redo"
        disabled={off || !state?.canRedo}
        onClick={() => chain().redo().run()}
      >
        <RedoIcon />
      </ToolButton>
      <Separator orientation="vertical" className="mx-1 h-5" />
      <select
        aria-label="Text style"
        disabled={off}
        value={state?.heading ?? 0}
        onChange={(e) => {
          const level = Number(e.target.value);
          if (level === 0) chain().setParagraph().run();
          else
            chain()
              .setHeading({ level: level as (typeof HEADINGS)[number] })
              .run();
        }}
        className="h-7 rounded-md border border-input bg-background px-1 text-xs disabled:opacity-50 max-md:h-10"
      >
        <option value={0}>Paragraph</option>
        {HEADINGS.map((level) => (
          <option key={level} value={level}>
            Heading {level}
          </option>
        ))}
      </select>
      <Separator orientation="vertical" className="mx-1 h-5" />
      <ToolToggle
        label="Bold"
        pressed={state?.bold}
        disabled={off}
        onToggle={() => chain().toggleBold().run()}
      >
        <BoldIcon />
      </ToolToggle>
      <ToolToggle
        label="Italic"
        pressed={state?.italic}
        disabled={off}
        onToggle={() => chain().toggleItalic().run()}
      >
        <ItalicIcon />
      </ToolToggle>
      <ToolToggle
        label="Underline"
        pressed={state?.underline}
        disabled={off}
        onToggle={() => chain().toggleUnderline().run()}
      >
        <UnderlineIcon />
      </ToolToggle>
      <ToolButton
        label="Clear formatting"
        disabled={off}
        onClick={() => chain().unsetAllMarks().clearNodes().run()}
      >
        <RemoveFormattingIcon />
      </ToolButton>
      <Separator orientation="vertical" className="mx-1 h-5" />
      <ToolToggle
        label="Bullet list"
        pressed={state?.bulletList}
        disabled={off}
        onToggle={() => chain().toggleBulletList().run()}
      >
        <ListIcon />
      </ToolToggle>
      <ToolToggle
        label="Numbered list"
        pressed={state?.orderedList}
        disabled={off}
        onToggle={() => chain().toggleOrderedList().run()}
      >
        <ListOrderedIcon />
      </ToolToggle>
      <ToolToggle
        label="Quote"
        pressed={state?.blockquote}
        disabled={off}
        onToggle={() => chain().toggleBlockquote().run()}
      >
        <QuoteIcon />
      </ToolToggle>
      <Separator orientation="vertical" className="mx-1 h-5" />
      <UrlPopover
        label="Link"
        icon={<LinkIcon />}
        active={state?.link}
        disabled={off}
        initial={state?.href ?? ""}
        removable={state?.link}
        onApply={(url) => {
          if (url === "") chain().extendMarkRange("link").unsetLink().run();
          else chain().extendMarkRange("link").setLink({ href: url }).run();
        }}
      />
      <UrlPopover
        label="Picture"
        icon={<ImageIcon />}
        disabled={off}
        initial=""
        withAlt
        onApply={(url, alt) => {
          if (url !== "")
            chain()
              .insertContent({ type: "image", attrs: { src: url, alt: alt || null } })
              .run();
        }}
      />
      <div className="ml-auto">
        <ToolToggle
          label="Code view"
          pressed={mode === "source"}
          disabled={disabled}
          onToggle={() => onModeChange(mode === "source" ? "visual" : "source")}
        >
          <CodeIcon />
        </ToolToggle>
      </div>
    </div>
  );
}

function ToolButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function ToolToggle({
  label,
  pressed,
  disabled,
  onToggle,
  children,
}: {
  label: string;
  pressed: boolean | undefined;
  disabled?: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <Toggle
      size="sm"
      className="max-md:size-10"
      aria-label={label}
      title={label}
      pressed={pressed ?? false}
      disabled={disabled}
      onPressedChange={onToggle}
    >
      {children}
    </Toggle>
  );
}

function UrlPopover({
  label,
  icon,
  active,
  disabled,
  initial,
  removable,
  withAlt,
  onApply,
}: {
  label: string;
  icon: ReactNode;
  active?: boolean;
  disabled?: boolean;
  initial: string;
  removable?: boolean;
  withAlt?: boolean;
  onApply: (url: string, alt: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState(initial);
  const [alt, setAlt] = useState("");
  const urlId = useId();
  const altId = useId();

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setUrl(initial);
          setAlt("");
        }
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          title={label}
          disabled={disabled}
          className={cn(active && "bg-muted")}
        >
          {icon}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72">
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onApply(url.trim(), alt.trim());
            setOpen(false);
          }}
        >
          <Label htmlFor={urlId}>URL</Label>
          <Input
            id={urlId}
            type="url"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            autoFocus
          />
          {withAlt && (
            <>
              <Label htmlFor={altId}>Alternative text</Label>
              <Input id={altId} value={alt} onChange={(e) => setAlt(e.target.value)} />
            </>
          )}
          <div className="flex justify-end gap-2">
            {removable && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  onApply("", "");
                  setOpen(false);
                }}
              >
                Remove link
              </Button>
            )}
            <Button type="submit" size="sm">
              OK
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
