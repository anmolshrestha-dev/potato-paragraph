import type { Metadata } from "next";
import Link from "next/link";
import { FeaturedPost, PostCard } from "@/app/_components/post-card";
import { getCategories, getPublishedPosts } from "@/lib/posts";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

// Posts are read from disk on every request so a publish shows up immediately.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Journal",
  description: SITE_DESCRIPTION,
  // Deliberately static: ?category= views are filtered slices of this page and
  // should consolidate onto it rather than compete with it in the index.
  alternates: { canonical: "/blog" },
  openGraph: {
    type: "website",
    title: `Journal · ${SITE_NAME}`,
    description: SITE_DESCRIPTION,
    url: "/blog",
  },
};

export default async function BlogIndexPage({
  searchParams,
}: PageProps<"/blog">) {
  const { category = "" } = await searchParams;
  const active = typeof category === "string" ? category : "";

  const [posts, categories] = await Promise.all([
    getPublishedPosts({ category: active }),
    getCategories(),
  ]);

  const [lead, ...rest] = posts;

  return (
    <div className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-24">
      <header className="max-w-2xl">
        <p className="text-xs uppercase tracking-[0.2em] text-accent">
          Potato Paragraph
        </p>
        <h1 className="mt-4 font-display text-5xl leading-[1.05] tracking-tight text-ink sm:text-6xl">
          Journal
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted">
          Notes, essays and field reports — written slowly, published one
          paragraph at a time.
        </p>
      </header>

      {categories.length > 0 ? (
        <nav className="mt-10 flex flex-wrap gap-2">
          <CategoryPill label="All" href="/blog" active={!active} />
          {categories.map((name) => (
            <CategoryPill
              key={name}
              label={name}
              href={`/blog?category=${encodeURIComponent(name)}`}
              active={active === name}
            />
          ))}
        </nav>
      ) : null}

      {posts.length === 0 ? (
        <EmptyState filtered={Boolean(active)} />
      ) : (
        <>
          <div className="mt-14">
            <FeaturedPost post={lead} />
          </div>

          {rest.length > 0 ? (
            <div className="mt-16 border-t border-line pt-16">
              <div className="grid gap-x-10 gap-y-14 sm:grid-cols-2">
                {rest.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function CategoryPill({
  label,
  href,
  active,
}: {
  label: string;
  href: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
        active
          ? "border-ink bg-ink text-paper"
          : "border-line text-muted hover:border-ink hover:text-ink"
      }`}
    >
      {label}
    </Link>
  );
}

function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <div className="mt-16 rounded-2xl border border-dashed border-line px-8 py-20 text-center">
      <p className="font-display text-2xl text-ink">
        {filtered ? "Nothing filed under that yet" : "No posts yet"}
      </p>
      <p className="mx-auto mt-3 max-w-sm leading-relaxed text-muted">
        {filtered
          ? "Try another category — or clear the filter to see everything."
          : "The first paragraph is always the hardest. Write one to get started."}
      </p>
      <Link
        href={filtered ? "/blog" : "/admin/blog/new"}
        className="mt-7 inline-flex rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-accent"
      >
        {filtered ? "Show all posts" : "Write a post"}
      </Link>
    </div>
  );
}
