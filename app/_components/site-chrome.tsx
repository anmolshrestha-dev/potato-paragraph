import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          className="font-display text-xl tracking-tight text-ink transition-colors hover:text-accent"
        >
          Potato Paragraph
        </Link>

        <nav className="flex items-center gap-6 text-sm">
          <Link href="/blog" className="text-muted transition-colors hover:text-ink">
            Journal
          </Link>
          <Link
            href="/admin/blog"
            className="rounded-full border border-line px-3.5 py-1.5 text-ink transition-colors hover:border-accent hover:text-accent"
          >
            Write
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line/70">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 py-8 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>© {new Date().getFullYear()} Potato Paragraph</p>
        <Link href="/blog" className="transition-colors hover:text-ink">
          All writing
        </Link>
      </div>
    </footer>
  );
}
