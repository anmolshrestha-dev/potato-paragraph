import { NextRequest, NextResponse } from "next/server";
import { deletePost, getPostById, getPostBySlug, updatePost } from "@/lib/posts";
import { sanitizeHtml } from "@/lib/sanitize";
import { parsePostInput } from "@/lib/validate-post";

/** Accepts either an id or a slug, so the route works from both admin and public. */
export async function GET(
  _request: NextRequest,
  { params }: RouteContext<"/api/posts/[id]">,
) {
  const { id } = await params;
  const post = (await getPostById(id)) ?? (await getPostBySlug(id));
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ post });
}

export async function PATCH(
  request: NextRequest,
  { params }: RouteContext<"/api/posts/[id]">,
) {
  const { id } = await params;

  try {
    const parsed = parsePostInput(await request.json(), { partial: true });
    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const input = { ...parsed.data };
    if (input.body !== undefined) input.body = sanitizeHtml(input.body);

    const post = await updatePost(id, input);
    if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ post });
  } catch (error) {
    console.error("Post PATCH failed:", error);
    return NextResponse.json(
      { error: "Failed to update post" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: RouteContext<"/api/posts/[id]">,
) {
  const { id } = await params;

  try {
    const removed = await deletePost(id);
    if (!removed) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Post DELETE failed:", error);
    return NextResponse.json(
      { error: "Failed to delete post" },
      { status: 500 },
    );
  }
}
