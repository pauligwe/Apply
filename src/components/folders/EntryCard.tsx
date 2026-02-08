import type { Entry } from "../../types";

interface EntryCardProps {
  entry: Entry;
  onDelete?: (entryId: string) => void;
}

export function EntryCard({ entry, onDelete }: EntryCardProps) {
  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onDelete) onDelete(entry.id);
  };

  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-sm font-medium text-[var(--color-accent)]">
            Q: {entry.question}
          </p>
          <p className="text-sm text-[var(--color-text-secondary)] line-clamp-3">
            {entry.answer}
          </p>
        </div>
        {onDelete && (
          <button
            type="button"
            onClick={handleDelete}
            className="shrink-0 rounded-lg p-2 text-[var(--color-muted)] transition-colors hover:bg-red-500/10 hover:text-red-400"
            aria-label="Delete source"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
