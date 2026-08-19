"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  ImagePlus,
  Loader2,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import RichTextEditor from "./rich-text-editor";
import { SITE_HOST, SITE_URL } from "@/lib/site";

type Status = "DRAFT" | "PUBLISHED";

type Form = {
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  body: string;
  coverImage: string;
  coverAlt: string;
  author: string;
  tags: string;
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  focusKeyword: string;
  publishedAt: string; // yyyy-mm-dd
  status: Status;
};

const EMPTY: Form = {
  title: "",
  slug: "",
  category: "",
  excerpt: "",
  body: "",
  coverImage: "",
  coverAlt: "",
  author: "",
  tags: "",
  metaTitle: "",
  metaDescription: "",
  canonicalUrl: "",
  focusKeyword: "",
  publishedAt: "",
  status: "DRAFT",
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export default function PostEditor({ postId }: { postId?: string }) {
  const router = useRouter();
  const coverInput = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<Form>(EMPTY);
  const [savedSlug, setSavedSlug] = useState("");
  const [loading, setLoading] = useState(Boolean(postId));
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    if (!postId) return;
    let cancelled = false;

    fetch(`/api/posts/${postId}`)
      .then((response) => response.json())
      .then((data) => {
        if (cancelled) return;
        if (!data.post) {
          setError("That post no longer exists.");
          return;
        }
        const post = data.post;
        setSavedSlug(post.slug);
        setForm({
          title: post.title || "",
          slug: post.slug || "",
          category: post.category || "",
          excerpt: post.excerpt || "",
          body: post.body || "",
          coverImage: post.coverImage || "",
          coverAlt: post.coverAlt || "",
          author: post.author || "",
          tags: (post.tags || []).join(", "),
          metaTitle: post.metaTitle || "",
          metaDescription: post.metaDescription || "",
          canonicalUrl: post.canonicalUrl || "",
          focusKeyword: post.focusKeyword || "",
          publishedAt: post.publishedAt
            ? new Date(post.publishedAt).toISOString().slice(0, 10)
            : "",
          status: post.status || "DRAFT",
        });
      })
      .catch(() => !cancelled && setError("Could not load this post."))
      .finally(() => !cancelled && setLoading(false));

    return () => {
      cancelled = true;
    };
  }, [postId]);

  const plainBody = useMemo(
    () =>
      form.body
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&[a-z]+;/gi, " ")
        .replace(/\s+/g, " ")
        .trim(),
    [form.body],
  );
  const words = plainBody ? plainBody.split(" ").length : 0;

  // What search engines will actually see, once the fallbacks are applied.
  const effectiveSlug = form.slug || slugify(form.title);
  const effectiveTitle = form.metaTitle || form.title;
  const effectiveDescription = form.metaDescription || form.excerpt;
  const computedCanonical = `${SITE_URL}/blog/${effectiveSlug || "post-slug"}`;
  const effectiveCanonical = form.canonicalUrl.trim() || computedCanonical;

  const checks = useMemo(() => {
    const keyword = form.focusKeyword.trim().toLowerCase();
    const items = [
      {
        label: "SEO title is 40–60 characters",
        ok: effectiveTitle.length >= 40 && effectiveTitle.length <= 60,
      },
      {
        label: "Meta description is 120–160 characters",
        ok:
          effectiveDescription.length >= 120 &&
          effectiveDescription.length <= 160,
      },
      { label: "URL slug is set", ok: Boolean(effectiveSlug) },
      { label: "Excerpt written", ok: Boolean(form.excerpt.trim()) },
      { label: "Cover image added", ok: Boolean(form.coverImage.trim()) },
      { label: "Cover image has alt text", ok: Boolean(form.coverAlt.trim()) },
      { label: "Body has a subheading", ok: /<h[23][\s>]/i.test(form.body) },
      { label: "300 words or more", ok: words >= 300 },
    ];

    if (keyword) {
      const intro = plainBody.slice(0, 300).toLowerCase();
      items.push(
        {
          label: "Focus keyword in the title",
          ok: effectiveTitle.toLowerCase().includes(keyword),
        },
        { label: "Focus keyword in the intro", ok: intro.includes(keyword) },
        {
          label: "Focus keyword in the body",
          ok: plainBody.toLowerCase().includes(keyword),
        },
      );
    }

    return items;
  }, [
    form.focusKeyword,
    form.excerpt,
    form.coverImage,
    form.coverAlt,
    form.body,
    effectiveTitle,
    effectiveDescription,
    effectiveSlug,
    words,
    plainBody,
  ]);

  const passed = checks.filter((check) => check.ok).length;
  const score = Math.round((passed / checks.length) * 100);

  const uploadCover = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploadingCover(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/posts/upload", { method: "POST", body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Upload failed");
      set("coverImage", data.url);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Upload failed");
    } finally {
      setUploadingCover(false);
    }
  };

  const save = async (status?: Status) => {
    const nextStatus = status ?? form.status;
    setError(null);

    if (!form.title.trim()) {
      setError("Give the post a title before saving.");
      return;
    }
    if (!form.body.trim() || form.body === "<p></p>") {
      setError("The post needs a body before saving.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title,
        slug: effectiveSlug,
        category: form.category,
        excerpt: form.excerpt,
        body: form.body,
        coverImage: form.coverImage,
        coverAlt: form.coverAlt,
        author: form.author,
        metaTitle: form.metaTitle,
        metaDescription: form.metaDescription,
        canonicalUrl: form.canonicalUrl,
        focusKeyword: form.focusKeyword,
        tags: form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        publishedAt: form.publishedAt || undefined,
        status: nextStatus,
      };

      const response = await fetch(
        postId ? `/api/posts/${postId}` : "/api/posts",
        {
          method: postId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not save the post.");

      set("status", data.post.status);
      set("slug", data.post.slug);
      setSavedSlug(data.post.slug);
      if (data.post.publishedAt) {
        set("publishedAt", new Date(data.post.publishedAt).toISOString().slice(0, 10));
      }
      setSavedAt(new Date().toLocaleTimeString());

      if (!postId) {
        router.replace(`/admin/blog/${data.post.id}`);
      }
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!postId) return;
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    await fetch(`/api/posts/${postId}`, { method: "DELETE" });
    router.push("/admin/blog");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-6 py-24 text-muted">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading post…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/admin/blog"
          className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          All posts
        </Link>

        <div className="flex items-center gap-2">
          {savedAt ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted">
              <Check className="h-3.5 w-3.5 text-accent" />
              Saved at {savedAt}
            </span>
          ) : null}
          {postId && form.status === "PUBLISHED" ? (
            <Link
              href={`/blog/${savedSlug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-sm text-muted transition-colors hover:border-ink hover:text-ink"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View
            </Link>
          ) : null}
          {postId ? (
            <button
              type="button"
              onClick={remove}
              className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-2 text-sm text-muted transition-colors hover:border-red-300 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => save("DRAFT")}
            disabled={saving}
            className="rounded-full border border-line px-4 py-2 text-sm text-ink transition-colors hover:border-ink disabled:opacity-50"
          >
            Save draft
          </button>
          <button
            type="button"
            onClick={() => save("PUBLISHED")}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-accent disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {form.status === "PUBLISHED" ? "Update" : "Publish"}
          </button>
        </div>
      </div>

      {error ? (
        <div className="mt-6 flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {/* ------------------------------------------------------- content */}
        <div>
          <input
            value={form.title}
            onChange={(event) => set("title", event.target.value)}
            placeholder="Post title"
            className="w-full border-0 bg-transparent font-display text-4xl leading-tight tracking-tight text-ink outline-none placeholder:text-line"
          />

          <div className="mt-3 flex items-center gap-1 text-sm text-muted">
            <span>/blog/</span>
            <input
              value={form.slug}
              onChange={(event) => set("slug", event.target.value)}
              placeholder={slugify(form.title) || "post-slug"}
              className="flex-1 border-0 bg-transparent text-ink outline-none placeholder:text-muted/60"
            />
          </div>

          <textarea
            value={form.excerpt}
            onChange={(event) => set("excerpt", event.target.value)}
            rows={2}
            placeholder="A one or two sentence summary, shown on the journal index."
            className="mt-6 w-full resize-none rounded-xl border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-ink outline-none placeholder:text-muted/70 focus:border-ink/30"
          />

          <div className="mt-6">
            <RichTextEditor
              value={form.body}
              onChange={(html) => set("body", html)}
            />
          </div>

          <p className="mt-3 text-xs text-muted">
            {words} words · about {Math.max(1, Math.round(words / 200))} min read
          </p>
        </div>

        {/* ------------------------------------------------------- sidebar */}
        <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Panel title="Status">
            <p className="flex items-center gap-2 text-sm text-ink">
              <span
                aria-hidden
                className={`h-2 w-2 rounded-full ${
                  form.status === "PUBLISHED" ? "bg-accent" : "bg-line"
                }`}
              />
              {form.status === "PUBLISHED" ? "Published" : "Draft"}
            </p>
            <p className="text-xs leading-relaxed text-muted">
              “Save draft” takes a published post back offline.
            </p>
            <Field label="Publish date">
              <input
                type="date"
                value={form.publishedAt}
                onChange={(event) => set("publishedAt", event.target.value)}
                className="input"
              />
            </Field>
          </Panel>

          <Panel title="Cover image">
            {form.coverImage ? (
              <div className="overflow-hidden rounded-lg border border-line">
                <img
                  src={form.coverImage}
                  alt={form.coverAlt || "Cover"}
                  className="aspect-[3/2] w-full object-cover"
                />
              </div>
            ) : null}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => coverInput.current?.click()}
                disabled={uploadingCover}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-line px-3 py-2 text-sm text-ink transition-colors hover:border-ink disabled:opacity-50"
              >
                {uploadingCover ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ImagePlus className="h-4 w-4" />
                )}
                {form.coverImage ? "Replace" : "Upload"}
              </button>
              {form.coverImage ? (
                <button
                  type="button"
                  onClick={() => set("coverImage", "")}
                  className="rounded-lg border border-line px-3 py-2 text-sm text-muted transition-colors hover:border-red-300 hover:text-red-600"
                >
                  Remove
                </button>
              ) : null}
            </div>
            <input
              ref={coverInput}
              type="file"
              accept="image/*"
              hidden
              onChange={uploadCover}
            />

            <Field label="Alt text">
              <input
                value={form.coverAlt}
                onChange={(event) => set("coverAlt", event.target.value)}
                placeholder="What the image shows"
                className="input"
              />
            </Field>
          </Panel>

          <Panel title="Details">
            <Field label="Category">
              <input
                value={form.category}
                onChange={(event) => set("category", event.target.value)}
                placeholder="Essays"
                className="input"
              />
            </Field>
            <Field label="Author">
              <input
                value={form.author}
                onChange={(event) => set("author", event.target.value)}
                placeholder="Your name"
                className="input"
              />
            </Field>
            <Field label="Tags">
              <input
                value={form.tags}
                onChange={(event) => set("tags", event.target.value)}
                placeholder="comma, separated"
                className="input"
              />
            </Field>
          </Panel>

          <p className="text-xs leading-relaxed text-muted">
            This post will live at{" "}
            <span className="text-ink">/blog/{effectiveSlug || "post-slug"}</span>
          </p>
        </aside>
      </div>

      {/* ----------------------------------------------------------- SEO */}
      <section className="mt-14 grid gap-6 border-t border-line pt-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-5 rounded-xl border border-line bg-surface p-5">
          <div>
            <h2 className="font-display text-xl tracking-tight text-ink">
              Search engine optimization
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Leave a field blank and it falls back to the title or excerpt
              above.
            </p>
          </div>

          <Field label="SEO title" hint="Best between 40 and 60 characters.">
            <input
              value={form.metaTitle}
              onChange={(event) => set("metaTitle", event.target.value)}
              placeholder={form.title || "SEO title"}
              className="input"
            />
            <Counter length={effectiveTitle.length} min={40} max={60} />
          </Field>

          <Field
            label="Meta description"
            hint="Best between 120 and 160 characters."
          >
            <textarea
              value={form.metaDescription}
              onChange={(event) => set("metaDescription", event.target.value)}
              rows={3}
              placeholder={
                form.excerpt || "One or two sentences for the search result…"
              }
              className="input resize-none leading-relaxed"
            />
            <Counter length={effectiveDescription.length} min={120} max={160} />
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label="Focus keyword"
              hint="Adds keyword checks to the list on the right."
            >
              <input
                value={form.focusKeyword}
                onChange={(event) => set("focusKeyword", event.target.value)}
                placeholder="writing process"
                className="input"
              />
            </Field>

            <Field label="Canonical URL" hint="Only set this if the post was published elsewhere first.">
              <div className="flex gap-2">
                <input
                  value={form.canonicalUrl}
                  onChange={(event) => set("canonicalUrl", event.target.value)}
                  placeholder={computedCanonical}
                  className="input"
                />
                <button
                  type="button"
                  onClick={() => set("canonicalUrl", computedCanonical)}
                  title="Fill in from the slug"
                  className="shrink-0 rounded-lg border border-line px-2.5 text-muted transition-colors hover:border-ink hover:text-ink"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </Field>
          </div>

          {/* What the result looks like on a search page. */}
          <div className="rounded-lg border border-line p-4">
            <p className="mb-2 text-[0.65rem] font-medium uppercase tracking-[0.14em] text-muted">
              Search preview
            </p>
            <p className="truncate text-[0.95rem] text-[#1a0dab]">
              {effectiveTitle || "Post title"}
            </p>
            <p className="truncate text-xs text-[#006621]">
              {SITE_HOST} › blog › {effectiveSlug || "post-slug"}
            </p>
            <p className="mt-1 line-clamp-2 text-[0.8rem] leading-relaxed text-[#545454]">
              {effectiveDescription || "Your meta description will appear here…"}
            </p>
            {effectiveCanonical !== computedCanonical ? (
              <p className="mt-3 truncate text-[0.7rem] text-muted">
                Canonical: <span className="text-ink">{effectiveCanonical}</span>
              </p>
            ) : null}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-muted">
              Checklist
            </h2>
            <span className="text-sm font-medium text-ink">{score}%</span>
          </div>

          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
            <div
              className={`h-full rounded-full transition-[width] duration-500 ${
                score >= 80
                  ? "bg-accent"
                  : score >= 50
                    ? "bg-amber-400"
                    : "bg-line"
              }`}
              style={{ width: `${score}%` }}
            />
          </div>

          <ul className="mt-5 space-y-2.5">
            {checks.map((check) => (
              <li key={check.label} className="flex items-start gap-2.5 text-sm">
                <span
                  className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                    check.ok
                      ? "bg-accent-soft text-accent"
                      : "bg-line/70 text-muted"
                  }`}
                >
                  {check.ok ? (
                    <Check className="h-2.5 w-2.5" />
                  ) : (
                    <X className="h-2.5 w-2.5" />
                  )}
                </span>
                <span className={check.ok ? "text-ink" : "text-muted"}>
                  {check.label}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

/** Character counter that goes quiet inside the recommended range. */
function Counter({
  length,
  min,
  max,
}: {
  length: number;
  min: number;
  max: number;
}) {
  const tone =
    length === 0
      ? "text-muted"
      : length < min || length > max
        ? "text-amber-600"
        : "text-accent";
  return (
    <span className={`block text-right text-xs ${tone}`}>
      {length} / {max}
    </span>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border border-line bg-surface p-4">
      <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-muted">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs text-muted">{label}</span>
      {children}
      {hint ? <span className="block text-xs text-muted/80">{hint}</span> : null}
    </label>
  );
}
