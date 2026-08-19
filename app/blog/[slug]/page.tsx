import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PostCard, PostMeta } from "@/app/_components/post-card";
import { getPostBySlug, getPublishedPosts, toPlainText } from "@/lib/posts";
import { sanitizeHtml } from "@/lib/sanitize";
import { postUrl, SITE_NAME, SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Structured data needs absolute image URLs; uploads are stored as paths. */
function absolute(url: string) {
  return url.startsWith("http") ? url : `${SITE_URL}${url}`;
}

export async function generateMetadata({
  params,
}: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post || post.status !== "PUBLISHED") {
    // Keep unpublished and missing posts out of the index entirely.
    return { title: "Not found", robots: { index: false, follow: false } };
  }

  const title = post.metaTitle || post.title;
  const description = post.metaDescription || post.excerpt || undefined;
  const images = post.coverImage
    ? [{ url: post.coverImage, alt: post.coverAlt || post.title }]
    : undefined;

  return {
    title,
    description,
    keywords: post.tags.length ? post.tags : undefined,
    authors: post.author ? [{ name: post.author }] : undefined,
    // Self-referencing canonical (or the author's override) so ?utm= and other
    // query-string variants consolidate onto the clean article URL.
    alternates: { canonical: post.canonicalUrl || `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      url: `/blog/${post.slug}`,
      images,
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt,
      authors: post.author ? [post.author] : undefined,
      tags: post.tags.length ? post.tags : undefined,
    },
    twitter: {
      card: post.coverImage ? "summary_large_image" : "summary",
      title,
      description,
      images: post.coverImage ? [post.coverImage] : undefined,
    },
  };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post || post.status !== "PUBLISHED") notFound();

  const more = (await getPublishedPosts())
    .filter((other) => other.id !== post.id)
    .slice(0, 2);

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    mainEntityOfPage: { "@type": "WebPage", "@id": postUrl(post.slug) },
    headline: post.metaTitle || post.title,
    description: post.metaDescription || post.excerpt || undefined,
    image: post.coverImage ? [absolute(post.coverImage)] : undefined,
    datePublished: post.publishedAt ?? undefined,
    dateModified: post.updatedAt,
    author: post.author
      ? { "@type": "Person", name: post.author }
      : { "@type": "Organization", name: SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
    keywords: post.tags.length ? post.tags.join(", ") : undefined,
    articleSection: post.category || undefined,
    wordCount: toPlainText(post.body).split(" ").filter(Boolean).length,
  };

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Journal",
        item: `${SITE_URL}/blog`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: post.title,
        item: postUrl(post.slug),
      },
    ],
  };

  return (
    <article className="px-5 py-14 sm:px-8 sm:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <div className="mx-auto max-w-2xl">
        <Link
          href="/blog"
          className="text-sm text-muted transition-colors hover:text-accent"
        >
          ← Journal
        </Link>

        <header className="mt-8">
          <PostMeta post={post} />
          <h1 className="mt-4 font-display text-4xl leading-[1.08] tracking-tight text-ink sm:text-5xl">
            {post.title}
          </h1>
          {post.excerpt ? (
            <p className="mt-5 text-lg leading-relaxed text-muted">
              {post.excerpt}
            </p>
          ) : null}
          {post.author ? (
            <p className="mt-6 text-sm text-muted">
              By <span className="text-ink">{post.author}</span>
            </p>
          ) : null}
        </header>
      </div>

      {post.coverImage ? (
        <figure className="mx-auto mt-12 max-w-4xl">
          <img
            src={post.coverImage}
            alt={post.coverAlt || post.title}
            className="w-full rounded-2xl object-cover"
          />
          {post.coverAlt ? (
            <figcaption className="mt-3 text-center text-xs text-muted">
              {post.coverAlt}
            </figcaption>
          ) : null}
        </figure>
      ) : null}

      <div
        className="article mx-auto mt-12 max-w-2xl"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.body) }}
      />

      {post.tags.length > 0 ? (
        <div className="mx-auto mt-12 flex max-w-2xl flex-wrap gap-2">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-line px-3 py-1 text-xs text-muted"
            >
              #{tag}
            </span>
          ))}
        </div>
      ) : null}

      {more.length > 0 ? (
        <section className="mx-auto mt-20 max-w-5xl border-t border-line pt-14">
          <h2 className="font-display text-2xl tracking-tight text-ink">
            Keep reading
          </h2>
          <div className="mt-8 grid gap-x-10 gap-y-12 sm:grid-cols-2">
            {more.map((other) => (
              <PostCard key={other.id} post={other} />
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}
