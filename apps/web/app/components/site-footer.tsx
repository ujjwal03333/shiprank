import Link from "next/link";

const linkClass =
  "font-mono text-xs text-ink-subtle transition-colors hover:text-ink";

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="min-w-0 break-words font-body text-sm text-ink-muted">
          Don&apos;t ship AI-built software without a ShipRank.
        </p>
        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center gap-x-4 gap-y-2"
        >
          <Link href="/dare" className={linkClass}>
            Dare
          </Link>
          <Link href="/leaderboard" className={linkClass}>
            Board
          </Link>
          <Link href="/about" className={linkClass}>
            About
          </Link>
          <Link href="/compile" className={linkClass}>
            Compile
          </Link>
          <Link href="/privacy" className={linkClass}>
            Privacy
          </Link>
          <Link href="/terms" className={linkClass}>
            Terms
          </Link>
          <code className="font-mono text-xs text-ink-subtle">npx shiprank</code>
        </nav>
      </div>
    </footer>
  );
}
