"use client";

/**
 * Rich text editor for course descriptions and lesson notes, built on Tiptap
 * (https://tiptap.dev). It produces HTML, which the backend sanitizes before
 * saving (see backend/src/lib/sanitize.ts) - so the toolbar only offers things
 * the sanitizer allows: headings, bold/italic/underline/strike, lists, quotes,
 * inline code, code blocks and links.
 *
 * Usage:
 *   <RichTextEditor value={html} onChange={setHtml} label="Lesson notes" />
 *
 * The editor reads `value` only when it first mounts. To load different content
 * (e.g. switching lessons), give it a new `key`.
 */
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { ReactNode } from "react";

function ToolbarButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={`rte-button${active ? " active" : ""}`}
      aria-label={label}
      aria-pressed={active}
      title={label}
      // onMouseDown + preventDefault keeps the text selection while clicking.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  // Re-render the toolbar whenever the selection's formatting changes.
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bulletList: e.isActive("bulletList"),
      orderedList: e.isActive("orderedList"),
      blockquote: e.isActive("blockquote"),
      code: e.isActive("code"),
      codeBlock: e.isActive("codeBlock"),
      link: e.isActive("link"),
    }),
  });

  function toggleLink() {
    if (state.link) {
      editor.chain().focus().unsetLink().run();
      return;
    }
    const url = window.prompt("Link address (https://...)");
    if (!url) return;
    // Only allow normal web links. (The backend enforces this too.)
    if (!/^https?:\/\//i.test(url.trim())) {
      window.alert("Links must start with http:// or https://");
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  }

  const chain = () => editor.chain().focus();

  return (
    <div className="rte-toolbar" role="toolbar" aria-label="Formatting">
      <ToolbarButton label="Heading" active={state.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()}>H2</ToolbarButton>
      <ToolbarButton label="Subheading" active={state.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()}>H3</ToolbarButton>
      <span className="rte-divider" />
      <ToolbarButton label="Bold" active={state.bold} onClick={() => chain().toggleBold().run()}><b>B</b></ToolbarButton>
      <ToolbarButton label="Italic" active={state.italic} onClick={() => chain().toggleItalic().run()}><i>I</i></ToolbarButton>
      <ToolbarButton label="Underline" active={state.underline} onClick={() => chain().toggleUnderline().run()}><u>U</u></ToolbarButton>
      <ToolbarButton label="Strikethrough" active={state.strike} onClick={() => chain().toggleStrike().run()}><s>S</s></ToolbarButton>
      <span className="rte-divider" />
      <ToolbarButton label="Bullet list" active={state.bulletList} onClick={() => chain().toggleBulletList().run()}>• List</ToolbarButton>
      <ToolbarButton label="Numbered list" active={state.orderedList} onClick={() => chain().toggleOrderedList().run()}>1. List</ToolbarButton>
      <ToolbarButton label="Quote" active={state.blockquote} onClick={() => chain().toggleBlockquote().run()}>“ ”</ToolbarButton>
      <span className="rte-divider" />
      <ToolbarButton label="Inline code" active={state.code} onClick={() => chain().toggleCode().run()}>{"<>"}</ToolbarButton>
      <ToolbarButton label="Code block" active={state.codeBlock} onClick={() => chain().toggleCodeBlock().run()}>{"{ }"}</ToolbarButton>
      <ToolbarButton label={state.link ? "Remove link" : "Add link"} active={state.link} onClick={toggleLink}>🔗</ToolbarButton>
      <span className="rte-divider" />
      <ToolbarButton label="Undo" onClick={() => chain().undo().run()}>↶</ToolbarButton>
      <ToolbarButton label="Redo" onClick={() => chain().redo().run()}>↷</ToolbarButton>
    </div>
  );
}

export function RichTextEditor({
  value,
  onChange,
  label,
  placeholder = "Start writing...",
}: {
  value: string;
  onChange: (html: string) => void;
  label: string;
  placeholder?: string;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, protocols: ["http", "https", "mailto"] },
      }),
    ],
    content: value,
    // Required with Next.js: don't render on the server, avoid hydration mismatches.
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "rte-content rich-text", "aria-label": label, "data-placeholder": placeholder },
    },
    onUpdate: ({ editor: current }) => {
      // An empty editor gives "<p></p>" - store an empty string instead.
      onChange(current.isEmpty ? "" : current.getHTML());
    },
  });

  return (
    <div className="rte">
      <span className="rte-label">{label}</span>
      {editor ? <Toolbar editor={editor} /> : null}
      <EditorContent editor={editor} />
    </div>
  );
}
