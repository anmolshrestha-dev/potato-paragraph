// Canonical site config used for metadata, canonicals, robots, sitemap and
// JSON-LD. Set NEXT_PUBLIC_SITE_URL in production.
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/$/, "");

export const SITE_NAME = "Potato Paragraph";

export const SITE_DESCRIPTION =
  "Notes, essays and field reports — one paragraph at a time.";

/** Hostname without protocol, for the editor's search-result preview. */
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");

export function postUrl(slug: string) {
  return `${SITE_URL}/blog/${slug}`;
}
