"use client";

import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import {
  Bold,
  Code2,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";

type Props = {
  value: string;
  onChange: (html: string) => void;
};

export default function RichTextEditor({ value, onChange }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  // The last HTML this editor produced, so an incoming `value` can be told
  // apart from the echo of our own onChange.
  const lastEmitted = useRef(value);

  const editor = useEditor({
    // Required in the App Router: rendering on the server would otherwise
    // produce a hydration mismatch.
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        codeBlock: { HTMLAttributes: { class: "font-mono" } },
      }),
      Underline,
      Link.configure({ openOnClick: false, autolink: true }),
      Image.configure({ HTMLAttributes: { class: "rounded-xl" } }),
      Placeholder.configure({ placeholder: "Start writing your post…" }),
    ],
    content: value,
    editorProps: {
      attributes: { class: "article max-w-none px-5 py-6" },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      lastEmitted.current = html;
      onChange(html);
    },
  });

  // Pull in content that arrived after mount (an existing post finished
  // loading, say) without clobbering what is being typed.
  useEffect(() => {
    if (!editor || value === lastEmitted.current) return;
    lastEmitted.current = value;
    editor.commands.setContent(value || "", false);
  }, [editor, value]);

  const addLink = () => {
    if (!editor) return;
    const previous = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link URL", previous || "https://");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href: url, target: "_blank" })
      .run();
  };

  const uploadImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !editor) return;

    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/posts/upload", { method: "POST", body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Upload failed");

      const alt = window.prompt("Describe the image (alt text)") || "";
      editor.chain().focus().setImage({ src: data.url, alt }).run();
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  if (!editor) {
    return (
      <div className="h-96 animate-pulse rounded-xl border border-line bg-surface" />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface focus-within:border-ink/30">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-line bg-paper/60 px-2 py-1.5">
        <Tool
          editor={editor}
          label="Bold"
          icon={Bold}
          active="bold"
          onClick={(e) => e.chain().focus().toggleBold().run()}
        />
        <Tool
          editor={editor}
          label="Italic"
          icon={Italic}
          active="italic"
          onClick={(e) => e.chain().focus().toggleItalic().run()}
        />
        <Tool
          editor={editor}
          label="Underline"
          icon={UnderlineIcon}
          active="underline"
          onClick={(e) => e.chain().focus().toggleUnderline().run()}
        />
        <Tool
          editor={editor}
          label="Strikethrough"
          icon={Strikethrough}
          active="strike"
          onClick={(e) => e.chain().focus().toggleStrike().run()}
        />

        <Divider />

        <Tool
          editor={editor}
          label="Heading"
          icon={Heading2}
          active={{ name: "heading", attrs: { level: 2 } }}
          onClick={(e) => e.chain().focus().toggleHeading({ level: 2 }).run()}
        />
        <Tool
          editor={editor}
          label="Subheading"
          icon={Heading3}
          active={{ name: "heading", attrs: { level: 3 } }}
          onClick={(e) => e.chain().focus().toggleHeading({ level: 3 }).run()}
        />

        <Divider />

        <Tool
          editor={editor}
          label="Bullet list"
          icon={List}
          active="bulletList"
          onClick={(e) => e.chain().focus().toggleBulletList().run()}
        />
        <Tool
          editor={editor}
          label="Numbered list"
          icon={ListOrdered}
          active="orderedList"
          onClick={(e) => e.chain().focus().toggleOrderedList().run()}
        />
        <Tool
          editor={editor}
          label="Quote"
          icon={Quote}
          active="blockquote"
          onClick={(e) => e.chain().focus().toggleBlockquote().run()}
        />
        <Tool
          editor={editor}
          label="Code block"
          icon={Code2}
          active="codeBlock"
          onClick={(e) => e.chain().focus().toggleCodeBlock().run()}
        />
        <Tool
          editor={editor}
          label="Divider"
          icon={Minus}
          onClick={(e) => e.chain().focus().setHorizontalRule().run()}
        />

        <Divider />

        <Tool
          editor={editor}
          label="Link"
          icon={LinkIcon}
          active="link"
          onClick={addLink}
        />
        <button
          type="button"
          title="Insert image"
          onClick={() => fileInput.current?.click()}
          disabled={uploading}
          className="rounded-md p-1.5 text-muted transition-colors hover:bg-line/60 hover:text-ink disabled:opacity-50"
        >
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ImagePlus className="h-4 w-4" />
          )}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          hidden
          onChange={uploadImage}
        />

        <div className="ml-auto flex items-center gap-0.5">
          <Tool
            editor={editor}
            label="Undo"
            icon={Undo2}
            onClick={(e) => e.chain().focus().undo().run()}
          />
          <Tool
            editor={editor}
            label="Redo"
            icon={Redo2}
            onClick={(e) => e.chain().focus().redo().run()}
          />
        </div>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}

function Divider() {
  return <span className="mx-1 h-5 w-px bg-line" />;
}

type ActiveCheck = string | { name: string; attrs: Record<string, unknown> };

function Tool({
  editor,
  label,
  icon: Icon,
  active,
  onClick,
}: {
  editor: Editor;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active?: ActiveCheck;
  onClick: (editor: Editor) => void;
}) {
  const isActive = active
    ? typeof active === "string"
      ? editor.isActive(active)
      : editor.isActive(active.name, active.attrs)
    : false;

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={isActive}
      onClick={() => onClick(editor)}
      className={`rounded-md p-1.5 transition-colors ${
        isActive
          ? "bg-ink text-paper"
          : "text-muted hover:bg-line/60 hover:text-ink"
      }`}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
