import { Link } from "react-router-dom";

export function Navbar() {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-6">
      <Link
        to="/"
        className="flex items-center gap-2 text-lg font-semibold text-[var(--color-text)] no-underline"
      >
        <span className="text-[var(--color-accent)]">Apply</span>
        <span className="text-[var(--color-text-secondary)]">Writing Assistant</span>
      </Link>
      <nav className="flex items-center gap-4">
        <Link
          to="/"
          className="text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)]"
        >
          Folders
        </Link>
        <Link
          to="/generate"
          className="text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)]"
        >
          Generate
        </Link>
      </nav>
    </header>
  );
}
