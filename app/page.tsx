import Link from "next/link";
import { SiteFooter, SiteHeader } from "./_components/site-chrome";
import { PostCard } from "./_components/post-card";
import { getPublishedPosts } from "@/lib/posts";

export const dynamic = "force-dynamic";

export default async function Home() {
  const posts = (await getPublishedPosts()).slice(0, 3);

  return (
    <>
      <SiteHeader />

      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-5 py-24 sm:px-8 sm:py-32">
          <p className="text-xs uppercase tracking-[0.2em] text-accent">
            A small journal
          </p>
          <h1 className="mt-5 max-w-3xl font-display text-5xl leading-[1.03] tracking-tight text-ink sm:text-7xl">
            Notes, essays and field reports — one paragraph at a time.
          </h1>
          <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted">
            Potato Paragraph is a place to write things down properly: slower
            than a tweet, shorter than a book.
          </p>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href="/blog"
              className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-accent"
            >
              Read the journal
            </Link>
            <Link
              href="/admin/blog/new"
              className="rounded-full border border-line px-5 py-2.5 text-sm text-ink transition-colors hover:border-ink"
            >
              Write a post
            </Link>
          </div>
        </section>

        {posts.length > 0 ? (
          <section className="mx-auto max-w-5xl border-t border-line px-5 py-16 sm:px-8 sm:py-20">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-2xl tracking-tight text-ink">
                Recent writing
              </h2>
              <Link
                href="/blog"
                className="text-sm text-muted transition-colors hover:text-accent"
              >
                All posts →
              </Link>
            </div>

            <div className="mt-10 grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <SiteFooter />
    </>
  );
}
