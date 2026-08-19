import Link from "next/link";

// Belt and braces alongside robots.ts — the authoring surface is never indexed.
export const metadata = { robots: { index: false, follow: false } };

// Note: these routes are intentionally unauthenticated — this is a local
// authoring surface. Put an auth check here before deploying it anywhere
// public.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <Link href="/admin/blog" className="text-sm font-medium text-ink">
              Editor
            </Link>
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.65rem] font-medium uppercase tracking-[0.12em] text-accent">
              Admin
            </span>
          </div>
          <Link
            href="/blog"
            className="text-sm text-muted transition-colors hover:text-ink"
          >
            View journal →
          </Link>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </>
  );
}
