import type { Source } from "../../types";

interface SourceCardProps {
  source: Source;
  onClick?: (source: Source) => void;
  onDelete?: (sourceId: string) => void;
}

export function SourceCard({ source, onClick, onDelete }: SourceCardProps) {
  const entryCount = source.entries?.length ?? 0;

  const handleClick = () => {
    if (onClick) onClick(source);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onDelete) onDelete(source.id);
  };

  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick ? handleClick : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleClick();
              }
            }
          : undefined
      }
      className={`rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4 ${onClick ? "cursor-pointer transition-colors hover:border-[var(--color-accent)]/50 hover:bg-[var(--color-surface-elevated)]/90" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="font-medium text-[var(--color-text)]">
            {source.name || "Unnamed source"}
          </h3>
          <p className="mt-0.5 text-sm text-[var(--color-text-secondary)]">
            {entryCount} question{entryCount !== 1 ? "s" : ""} &amp; answer{entryCount !== 1 ? "s" : ""}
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
