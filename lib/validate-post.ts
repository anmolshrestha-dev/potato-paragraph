import type { PostInput, PostStatus } from "./posts";

type Result = { data: PostInput } | { error: string };

function asString(value: unknown) {
  return typeof value === "string" ? value : undefined;
}

/**
 * Validates the JSON payload of a create/update request.
 *
 * `partial: true` (PATCH) only checks the fields that are present;
 * `partial: false` (POST) additionally requires a title and a body.
 */
export function parsePostInput(
  raw: unknown,
  { partial }: { partial: boolean },
): Result {
  if (typeof raw !== "object" || raw === null) {
    return { error: "Expected a JSON object" };
  }
  const input = raw as Record<string, unknown>;
  const data: PostInput = {};

  for (const key of [
    "title",
    "slug",
    "category",
    "excerpt",
    "body",
    "coverImage",
    "coverAlt",
    "readTime",
    "author",
    "metaTitle",
    "metaDescription",
    "focusKeyword",
  ] as const) {
    if (input[key] === undefined || input[key] === null) continue;
    const value = asString(input[key]);
    if (value === undefined) return { error: `"${key}" must be a string` };
    data[key] = value;
  }

  if (input.canonicalUrl !== undefined && input.canonicalUrl !== null) {
    const value = asString(input.canonicalUrl);
    if (value === undefined) return { error: '"canonicalUrl" must be a string' };
    if (value.trim() && !/^https?:\/\/\S+$/i.test(value.trim())) {
      return { error: "Canonical URL must be a full http(s) address" };
    }
    data.canonicalUrl = value.trim();
  }

  if (input.tags !== undefined) {
    if (!Array.isArray(input.tags) || input.tags.some((t) => typeof t !== "string")) {
      return { error: '"tags" must be an array of strings' };
    }
    data.tags = (input.tags as string[]).map((t) => t.trim()).filter(Boolean);
  }

  if (input.status !== undefined) {
    if (input.status !== "DRAFT" && input.status !== "PUBLISHED") {
      return { error: '"status" must be DRAFT or PUBLISHED' };
    }
    data.status = input.status as PostStatus;
  }

  if (input.publishedAt !== undefined) {
    const value = asString(input.publishedAt) ?? "";
    if (value && Number.isNaN(Date.parse(value))) {
      return { error: '"publishedAt" must be a valid date' };
    }
    data.publishedAt = value ? new Date(value).toISOString() : null;
  }

  if (!partial) {
    if (!data.title?.trim()) return { error: "Title is required" };
    if (!data.body?.trim()) return { error: "Body is required" };
  }
  if (partial && data.title !== undefined && !data.title.trim()) {
    return { error: "Title cannot be empty" };
  }

  return { data };
}
