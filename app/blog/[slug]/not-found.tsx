import Link from "next/link";

export default function PostNotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-32 text-center sm:px-8">
      <p className="text-xs uppercase tracking-[0.2em] text-accent">404</p>
      <h1 className="mt-4 font-display text-4xl tracking-tight text-ink">
        That post isn&apos;t here
      </h1>
      <p className="mt-4 leading-relaxed text-muted">
        It may have been unpublished, renamed, or never written in the first
        place.
      </p>
      <Link
        href="/blog"
        className="mt-8 inline-flex rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-accent"
      >
        Back to the journal
      </Link>
    </div>
  );
}
