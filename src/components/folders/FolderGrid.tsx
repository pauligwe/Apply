import { FolderCard } from "./FolderCard";
import type { Folder } from "../../types";

interface FolderGridProps {
  folders: Folder[];
  onDeleteFolder?: (id: string) => void;
  viewMode?: "grid" | "list";
}

export function FolderGrid({
  folders,
  onDeleteFolder,
  viewMode = "grid",
}: FolderGridProps) {
  if (folders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface-elevated)]/50 py-16 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-accent)]/10 text-[var(--color-accent)]">
          <svg
            className="h-8 w-8"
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
        <p className="text-[var(--color-text-secondary)]">
          No folders in this category yet.
        </p>
        <p className="mt-1 text-sm text-[var(--color-muted)]">
          Create a folder to start adding writing samples.
        </p>
      </div>
    );
  }

  const layoutClass =
    viewMode === "list"
      ? "flex flex-col gap-2"
      : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

  return (
    <div className={layoutClass}>
      {folders.map((folder) => (
        <FolderCard
          key={folder.id}
          folder={folder}
          onDelete={onDeleteFolder}
        />
      ))}
    </div>
  );
}
