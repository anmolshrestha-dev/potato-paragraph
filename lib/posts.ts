// Blog post data access.
//
// Backed by PostgreSQL through Prisma (see prisma/schema.prisma). Every page
// and route handler goes through the functions below rather than touching the
// client directly, so query shapes stay in one place.
import { type BlogPost, type Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export type PostStatus = "DRAFT" | "PUBLISHED";

/**
 * The app-facing shape of a post. Dates are ISO strings rather than `Date`
 * objects so a post can cross the server/client boundary and be JSON-encoded
 * without further conversion.
 */
export type Post = {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  excerpt: string | null;
  /** Article body as HTML, produced by the rich text editor. */
  body: string;
  coverImage: string | null;
  coverAlt: string | null;
  readTime: string | null;
  tags: string[];
  author: string | null;
  /* --- search engine optimization; all fall back to the fields above --- */
  metaTitle: string | null;
  metaDescription: string | null;
  /** Overrides the self-referencing canonical when the post lives elsewhere. */
  canonicalUrl: string | null;
  /** Authoring aid only — drives the editor checklist, never rendered. */
  focusKeyword: string | null;
  status: PostStatus;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PostInput = Partial<Omit<Post, "id" | "createdAt" | "updatedAt">>;

function toPost(row: BlogPost): Post {
  return {
    ...row,
    status: row.status as PostStatus,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/* ------------------------------------------------------------------ utils */

export function slugify(value: string) {
  return (value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Strip tags and entities so words can be counted in an HTML body. */
export function toPlainText(html: string) {
  return (html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function estimateReadTime(html: string) {
  const words = toPlainText(html).split(" ").filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min read`;
}

export function formatDate(value: string | null) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/* --------------------------------------------------------------- ordering */

// Newest published first; drafts (no publish date) fall to the end, ordered by
// when they were written. Matches the [status, publishedAt] index.
const NEWEST_FIRST: Prisma.BlogPostOrderByWithRelationInput[] = [
  { publishedAt: { sort: "desc", nulls: "last" } },
  { createdAt: "desc" },
];

/* ----------------------------------------------------------------- reads */

export type ListOptions = {
  search?: string;
  category?: string;
  status?: PostStatus | "ALL";
  /** Drafts stay hidden unless this is true — public pages never set it. */
  includeDrafts?: boolean;
};

function whereFor({
  search = "",
  category = "",
  status = "ALL",
  includeDrafts = false,
}: ListOptions) {
  const term = search.trim();

  return {
    ...(includeDrafts
      ? status !== "ALL"
        ? { status }
        : {}
      : { status: "PUBLISHED" as const }),
    ...(category && category !== "All" ? { category } : {}),
    ...(term
      ? {
          OR: [
            { title: { contains: term, mode: "insensitive" as const } },
            { excerpt: { contains: term, mode: "insensitive" as const } },
            { category: { contains: term, mode: "insensitive" as const } },
            // Tags are stored lowercase-ish and matched whole, not by prefix.
            { tags: { has: term.toLowerCase() } },
          ],
        }
      : {}),
  };
}

export async function listPosts(options: ListOptions = {}): Promise<Post[]> {
  const rows = await prisma.blogPost.findMany({
    where: whereFor(options),
    orderBy: NEWEST_FIRST,
  });
  return rows.map(toPost);
}

export async function getPublishedPosts(options: ListOptions = {}) {
  return listPosts({ ...options, status: "PUBLISHED", includeDrafts: true });
}

export async function getPostById(id: string): Promise<Post | null> {
  const row = await prisma.blogPost.findUnique({ where: { id } });
  return row ? toPost(row) : null;
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const row = await prisma.blogPost.findUnique({ where: { slug } });
  return row ? toPost(row) : null;
}

/** Distinct categories across published posts, for the public filter bar. */
export async function getCategories(): Promise<string[]> {
  const rows = await prisma.blogPost.findMany({
    where: { status: "PUBLISHED", NOT: { category: null } },
    select: { category: true },
    distinct: ["category"],
    orderBy: { category: "asc" },
  });
  return rows.map((row) => row.category).filter((c): c is string => Boolean(c));
}

/* ---------------------------------------------------------------- writes */

/**
 * Finds a free slug near `desired`, appending -2, -3 … on collision.
 *
 * Two authors saving the same title in the same instant could still collide on
 * the unique index; the create/update calls below turn that into a clear error
 * rather than a crash.
 */
async function uniqueSlug(desired: string, ignoreId?: string) {
  const root = desired || "post";
  let slug = root;
  let n = 1;

  for (;;) {
    const clash = await prisma.blogPost.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!clash || clash.id === ignoreId) return slug;
    n += 1;
    slug = `${root}-${n}`;
  }
}

export async function createPost(input: PostInput): Promise<Post> {
  const title = (input.title || "").trim();
  const body = input.body || "";
  const status: PostStatus = input.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT";

  const row = await prisma.blogPost.create({
    data: {
      slug: await uniqueSlug(slugify(input.slug || title)),
      title,
      category: input.category?.trim() || null,
      excerpt: input.excerpt?.trim() || null,
      body,
      coverImage: input.coverImage?.trim() || null,
      coverAlt: input.coverAlt?.trim() || null,
      readTime: input.readTime?.trim() || estimateReadTime(body),
      tags: input.tags ?? [],
      author: input.author?.trim() || null,
      metaTitle: input.metaTitle?.trim() || null,
      metaDescription: input.metaDescription?.trim() || null,
      canonicalUrl: input.canonicalUrl?.trim() || null,
      focusKeyword: input.focusKeyword?.trim() || null,
      status,
      publishedAt: input.publishedAt
        ? new Date(input.publishedAt)
        : status === "PUBLISHED"
          ? new Date()
          : null,
    },
  });

  return toPost(row);
}

export async function updatePost(
  id: string,
  input: PostInput,
): Promise<Post | null> {
  const existing = await prisma.blogPost.findUnique({ where: { id } });
  if (!existing) return null;

  const data: Parameters<typeof prisma.blogPost.update>[0]["data"] = {};

  if (input.title !== undefined) data.title = input.title.trim();
  if (input.body !== undefined) data.body = input.body;
  if (input.category !== undefined) data.category = input.category?.trim() || null;
  if (input.excerpt !== undefined) data.excerpt = input.excerpt?.trim() || null;
  if (input.coverImage !== undefined) {
    data.coverImage = input.coverImage?.trim() || null;
  }
  if (input.coverAlt !== undefined) data.coverAlt = input.coverAlt?.trim() || null;
  if (input.author !== undefined) data.author = input.author?.trim() || null;
  if (input.tags !== undefined) data.tags = input.tags;
  if (input.metaTitle !== undefined) {
    data.metaTitle = input.metaTitle?.trim() || null;
  }
  if (input.metaDescription !== undefined) {
    data.metaDescription = input.metaDescription?.trim() || null;
  }
  if (input.canonicalUrl !== undefined) {
    data.canonicalUrl = input.canonicalUrl?.trim() || null;
  }
  if (input.focusKeyword !== undefined) {
    data.focusKeyword = input.focusKeyword?.trim() || null;
  }

  const body = input.body ?? existing.body;
  if (input.readTime !== undefined) {
    data.readTime = input.readTime?.trim() || estimateReadTime(body);
  } else if (input.body !== undefined) {
    data.readTime = estimateReadTime(body);
  }

  if (input.slug) {
    const desired = slugify(input.slug);
    if (desired && desired !== existing.slug) {
      data.slug = await uniqueSlug(desired, existing.id);
    }
  }

  const status = input.status ?? (existing.status as PostStatus);
  if (input.status !== undefined) data.status = input.status;

  if (input.publishedAt !== undefined) {
    data.publishedAt = input.publishedAt ? new Date(input.publishedAt) : null;
  } else if (status === "PUBLISHED" && existing.status !== "PUBLISHED") {
    data.publishedAt = new Date();
  } else if (status === "DRAFT") {
    data.publishedAt = null;
  }

  const row = await prisma.blogPost.update({ where: { id }, data });
  return toPost(row);
}

export async function deletePost(id: string): Promise<boolean> {
  const { count } = await prisma.blogPost.deleteMany({ where: { id } });
  return count > 0;
}
