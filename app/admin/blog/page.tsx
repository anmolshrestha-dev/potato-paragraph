"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

type Post = {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  status: "DRAFT" | "PUBLISHED";
  updatedAt: string;
};

type Filter = "ALL" | "PUBLISHED" | "DRAFT";

export default function AdminBlogPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");

  const load = useCallback(async () => {
    const params = new URLSearchParams({ includeDrafts: "1" });
    if (search) params.set("search", search);
    if (filter !== "ALL") params.set("status", filter);

    const response = await fetch(`/api/posts?${params}`);
    const data = await response.json().catch(() => ({}));
    setPosts(data.posts || []);
    setLoading(false);
  }, [search, filter]);

  useEffect(() => {
    const timer = setTimeout(load, 180);
    return () => clearTimeout(timer);
  }, [load]);

  const remove = async (id: string) => {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    await fetch(`/api/posts/${id}`, { method: "DELETE" });
    setPosts((current) => current.filter((post) => post.id !== id));
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl tracking-tight text-ink">
            Posts
          </h1>
          <p className="mt-1 text-sm text-muted">
            Write, edit and publish everything on the journal.
          </p>
        </div>
        <Link
          href="/admin/blog/new"
          className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-accent"
        >
          <Plus className="h-4 w-4" />
          New post
        </Link>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search posts…"
            className="input pl-10"
          />
        </div>
        <div className="flex gap-1 rounded-lg border border-line bg-surface p-1">
          {(["ALL", "PUBLISHED", "DRAFT"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setFilter(option)}
              className={`rounded-md px-3 py-1.5 text-sm capitalize transition-colors ${
                filter === option
                  ? "bg-ink text-paper"
                  : "text-muted hover:text-ink"
              }`}
            >
              {option.toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-line bg-surface">
        {loading ? (
          <p className="flex items-center justify-center gap-2 px-4 py-16 text-sm text-muted">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
          </p>
        ) : posts.length === 0 ? (
          <div className="px-4 py-20 text-center">
            <p className="font-display text-xl text-ink">No posts here</p>
            <p className="mt-2 text-sm text-muted">
              {search || filter !== "ALL"
                ? "Nothing matches that filter."
                : "Start with your first paragraph."}
            </p>
            <Link
              href="/admin/blog/new"
              className="mt-6 inline-flex rounded-full border border-line px-4 py-2 text-sm text-ink transition-colors hover:border-ink"
            >
              New post
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {posts.map((post) => (
              <li
                key={post.id}
                className="flex flex-wrap items-center gap-4 px-4 py-3.5 transition-colors hover:bg-paper/60"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/admin/blog/${post.id}`}
                    className="block truncate font-medium text-ink transition-colors hover:text-accent"
                  >
                    {post.title || "Untitled"}
                  </Link>
                  <p className="truncate text-xs text-muted">/blog/{post.slug}</p>
                </div>

                <span className="hidden w-28 truncate text-sm text-muted sm:block">
                  {post.category || "—"}
                </span>

                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    post.status === "PUBLISHED"
                      ? "bg-accent-soft text-accent"
                      : "bg-line/60 text-muted"
                  }`}
                >
                  {post.status === "PUBLISHED" ? "Published" : "Draft"}
                </span>

                <span className="hidden w-24 text-right text-xs text-muted md:block">
                  {new Date(post.updatedAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                  })}
                </span>

                <div className="flex items-center gap-1">
                  {post.status === "PUBLISHED" ? (
                    <Link
                      href={`/blog/${post.slug}`}
                      target="_blank"
                      title="View live"
                      className="rounded-md p-2 text-muted transition-colors hover:bg-line/60 hover:text-ink"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  ) : null}
                  <Link
                    href={`/admin/blog/${post.id}`}
                    title="Edit"
                    className="rounded-md p-2 text-muted transition-colors hover:bg-line/60 hover:text-ink"
                  >
                    <Pencil className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => remove(post.id)}
                    title="Delete"
                    className="rounded-md p-2 text-muted transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
