import Link from "next/link";
import { formatDate, type Post } from "@/lib/posts";

/** Shared meta line: category · date · read time. */
export function PostMeta({ post }: { post: Post }) {
  const parts = [post.category, formatDate(post.publishedAt), post.readTime];
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs uppercase tracking-[0.12em] text-muted">
      {parts.filter(Boolean).map((part, index) => (
        <span key={part} className="flex items-center gap-2">
          {index > 0 ? <span aria-hidden className="text-line">·</span> : null}
          {part}
        </span>
      ))}
    </p>
  );
}

export function PostCard({ post }: { post: Post }) {
  return (
    <article className="group">
      <Link href={`/blog/${post.slug}`} className="block">
        {post.coverImage ? (
          <div className="mb-5 aspect-[3/2] overflow-hidden rounded-xl bg-line/50">
            <img
              src={post.coverImage}
              alt={post.coverAlt || post.title}
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          </div>
        ) : null}

        <PostMeta post={post} />

        <h3 className="mt-3 font-display text-2xl leading-snug tracking-tight text-ink transition-colors group-hover:text-accent">
          {post.title}
        </h3>

        {post.excerpt ? (
          <p className="mt-2 line-clamp-3 text-[0.95rem] leading-relaxed text-muted">
            {post.excerpt}
          </p>
        ) : null}
      </Link>
    </article>
  );
}

export function FeaturedPost({ post }: { post: Post }) {
  return (
    <article className="group">
      <Link
        href={`/blog/${post.slug}`}
        // Without a cover there is nothing to sit beside, so the text runs at
        // a comfortable reading width instead of in a half-empty column.
        className={
          post.coverImage
            ? "grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-center md:gap-12"
            : "block max-w-2xl"
        }
      >
        {post.coverImage ? (
          <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-line/50">
            <img
              src={post.coverImage}
              alt={post.coverAlt || post.title}
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          </div>
        ) : null}

        <div>
          <span className="inline-block rounded-full bg-accent-soft px-3 py-1 text-[0.7rem] font-medium uppercase tracking-[0.12em] text-accent">
            Latest
          </span>
          <h2 className="mt-4 font-display text-3xl leading-[1.1] tracking-tight text-ink transition-colors group-hover:text-accent sm:text-4xl">
            {post.title}
          </h2>
          {post.excerpt ? (
            <p className="mt-4 text-base leading-relaxed text-muted">
              {post.excerpt}
            </p>
          ) : null}
          <div className="mt-6">
            <PostMeta post={post} />
          </div>
        </div>
      </Link>
    </article>
  );
}
