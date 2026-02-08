import { Link } from "react-router-dom";
import type { Folder } from "../../types";

interface FolderCardProps {
  folder: Folder;
  onDelete?: (id: string) => void;
}

export function FolderCard({ folder, onDelete }: FolderCardProps) {
  const sourceCount = folder.sources?.length ?? 0;

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (onDelete) onDelete(folder.id);
  };

  return (
    <Link
      to={`/folder/${folder.id}`}
      className="group block rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-5 transition-all hover:border-[var(--color-accent)]/50 hover:shadow-lg hover:shadow-[var(--color-accent)]/5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[var(--color-accent)]/15 text-[var(--color-accent)]">
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
              />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-medium text-[var(--color-text)]">
              {folder.name}
            </h3>
            <p className="mt-0.5 text-sm text-[var(--color-text-secondary)]">
              {sourceCount} source{sourceCount !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
        {onDelete && (
          <button
            type="button"
            onClick={handleDelete}
            className="shrink-0 rounded-lg p-2 text-[var(--color-muted)] opacity-0 transition-opacity hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100"
            aria-label="Delete folder"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
              />
            </svg>
          </button>
        )}
      </div>
    </Link>
  );
}
