import { NextRequest, NextResponse } from "next/server";
import { createPost, listPosts, type PostStatus } from "@/lib/posts";
import { sanitizeHtml } from "@/lib/sanitize";
import { parsePostInput } from "@/lib/validate-post";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status");
  const status: PostStatus | "ALL" =
    statusParam === "DRAFT" || statusParam === "PUBLISHED" ? statusParam : "ALL";

  try {
    const posts = await listPosts({
      search: searchParams.get("search") || "",
      category: searchParams.get("category") || "",
      status,
      includeDrafts: searchParams.get("includeDrafts") === "1",
    });
    return NextResponse.json({ posts });
  } catch (error) {
    console.error("Posts GET failed:", error);
    return NextResponse.json({ error: "Failed to load posts" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const parsed = parsePostInput(await request.json(), { partial: false });
    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const post = await createPost({
      ...parsed.data,
      body: sanitizeHtml(parsed.data.body ?? ""),
    });
    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    console.error("Posts POST failed:", error);
    return NextResponse.json(
      { error: "Failed to create post" },
      { status: 500 },
    );
  }
}
