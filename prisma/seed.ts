// Loads the starter posts in data/posts.json into Postgres.
//
// Idempotent: posts are upserted by id, so re-running updates rather than
// duplicating, and anything written since the last run is left alone.
// tsx does not read .env on its own the way `next` and prisma.config.ts do.
import "dotenv/config";
import { promises as fs } from "fs";
import path from "path";
import { PrismaClient } from "../lib/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

type SeedPost = {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  excerpt: string | null;
  body: string;
  coverImage: string | null;
  coverAlt: string | null;
  readTime: string | null;
  tags: string[];
  author: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  focusKeyword: string | null;
  status: "DRAFT" | "PUBLISHED";
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const file = path.join(process.cwd(), "prisma", "seed-posts.json");
  const posts: SeedPost[] = JSON.parse(await fs.readFile(file, "utf8"));

  for (const post of posts) {
    const data = {
      slug: post.slug,
      title: post.title,
      category: post.category,
      excerpt: post.excerpt,
      body: post.body,
      coverImage: post.coverImage,
      coverAlt: post.coverAlt,
      readTime: post.readTime,
      tags: post.tags ?? [],
      author: post.author,
      metaTitle: post.metaTitle ?? null,
      metaDescription: post.metaDescription ?? null,
      canonicalUrl: post.canonicalUrl ?? null,
      focusKeyword: post.focusKeyword ?? null,
      status: post.status,
      publishedAt: post.publishedAt ? new Date(post.publishedAt) : null,
      createdAt: new Date(post.createdAt),
      updatedAt: new Date(post.updatedAt),
    };

    await prisma.blogPost.upsert({
      where: { id: post.id },
      create: { id: post.id, ...data },
      update: data,
    });
  }

  console.log(`Seeded ${posts.length} posts.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
