import PostEditor from "../_components/post-editor";

export const metadata = { title: "Edit post" };

export default async function EditPostPage({
  params,
}: PageProps<"/admin/blog/[id]">) {
  const { id } = await params;
  return <PostEditor postId={id} />;
}
