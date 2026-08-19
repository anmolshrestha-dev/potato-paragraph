# Potato Paragraph

A small Next.js blog: a public journal plus an authoring surface with full
create / read / update / delete.

Posts live in PostgreSQL via Prisma.

## Getting started

```bash
cp .env.example .env      # then set DATABASE_URL
npm install
npm run db:migrate        # create the schema
npm run db:seed           # optional: load the three starter posts
npm run dev               # http://localhost:3000
```

| Script             | What it does                                        |
| ------------------ | --------------------------------------------------- |
| `npm run db:migrate` | Create and apply a migration (development)        |
| `npm run db:deploy`  | Apply existing migrations (CI / production)       |
| `npm run db:seed`    | Upsert `prisma/seed-posts.json` — safe to re-run  |
| `npm run db:studio`  | Browse the data in Prisma Studio                  |

`dev` and `build` run `prisma generate` first, so the client is always in sync
with the schema.

## Routes

| Route              | What it is                                              |
| ------------------ | ------------------------------------------------------- |
| `/`                | Landing page with the three most recent posts           |
| `/blog`            | Journal index — featured post, grid, category filter    |
| `/blog/[slug]`     | Article page (published posts only; drafts 404)         |
| `/admin/blog`      | Post list with search and draft/published filters       |
| `/admin/blog/new`  | Editor for a new post                                   |
| `/admin/blog/[id]` | Editor for an existing post                             |

Also served: `/sitemap.xml` (published posts only) and `/robots.txt`.

API: `GET|POST /api/posts`, `GET|PATCH|DELETE /api/posts/[id]`,
`POST /api/posts/upload`.

`GET /api/posts` returns published posts only unless called with
`?includeDrafts=1`; it also accepts `search`, `category` and `status`.

## How it works

- **Storage** — PostgreSQL through Prisma. One model, `BlogPost`, in
  `prisma/schema.prisma`. Every page and route handler goes through
  `lib/posts.ts` rather than touching the client directly, so query shapes stay
  in one place; `lib/prisma.ts` holds the pooled client singleton.
- **Ordering** — newest published first, with drafts (no publish date) at the
  end ordered by when they were written. Backed by the
  `[status, publishedAt desc]` index.
- **Editor** — TipTap, trimmed to what an article actually needs: bold, italic,
  underline, strikethrough, two heading levels, lists, quote, code block,
  divider, links and images.
- **Body format** — posts are stored as HTML and rendered with
  `dangerouslySetInnerHTML`. Everything is put through the allowlist sanitiser
  in `lib/sanitize.ts` on save *and* on render, so unknown tags, `on*`
  handlers and `javascript:` URLs never survive.
- **Images** — uploaded to `public/uploads` and served from `/uploads/...`
  (git-ignored). Replace `app/api/posts/upload/route.ts` with an object store
  before deploying to a host with a read-only filesystem.
- **Styling** — Tailwind v4 with a small theme in `app/globals.css`. The
  `.article` class styles rendered post bodies and is reused inside the editor,
  so drafting looks like reading.

## SEO

Each post carries `metaTitle`, `metaDescription`, `canonicalUrl` and
`focusKeyword` alongside the editorial fields. The first two fall back to the
title and excerpt, so a post is never left without metadata.

The editor has a **Search engine optimization** panel with length counters for
the title (40–60) and description (120–160), a canonical URL override, a live
search-result preview, and a scored checklist. Setting a focus keyword adds
three more checks — keyword in the title, in the first 300 words, and in the
body.

On the article page that becomes: `<title>`, description, keywords, a
self-referencing canonical (or the override), Open Graph article tags with
published/modified times, a Twitter card, and two JSON-LD blocks —
`BlogPosting` and `BreadcrumbList`.

`/sitemap.xml` lists published posts only and is regenerated per request;
`/robots.txt` disallows `/admin` and `/api/`; drafts and missing posts return
`noindex`.

Set `NEXT_PUBLIC_SITE_URL` in production — canonicals, JSON-LD and the sitemap
all resolve against it, and it defaults to `http://localhost:3000`.

## Before deploying

- `/admin/*` and the write endpoints have **no authentication**. Add an auth
  check in `app/admin/layout.tsx` and in the `POST`/`PATCH`/`DELETE` handlers.
- Run `npm run db:deploy` (not `db:migrate`) against a production database.
- Local uploads assume a writable filesystem — see the images note above.
- On serverless, point `DATABASE_URL` at a pooled connection (PgBouncer, Neon,
  Supabase pooler) rather than the database's direct port.
