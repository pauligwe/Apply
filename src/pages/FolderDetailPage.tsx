import { useParams, Link } from "react-router-dom";
import { useEffect, useCallback, useState } from "react";
import { useFolder } from "../hooks/useFolder";
import { useSources } from "../hooks/useSources";
import { SourceCard } from "../components/folders/SourceCard";
import { SourceDetailModal } from "../components/folders/SourceDetailModal";
import type { Source } from "../types";

export function FolderDetailPage() {
  const { folderId } = useParams<{ folderId: string }>();
  const { folder, loading: folderLoading, error: folderError } = useFolder(folderId ?? null);
  const { sources, loading: sourcesLoading, loadSources, removeSource, updateSource } = useSources(folderId ?? null);
  const [selectedSource, setSelectedSource] = useState<Source | null>(null);

  useEffect(() => {
    loadSources();
  }, [folderId, loadSources]);

  const loading = folderLoading || sourcesLoading;

  if (folderId && !folderLoading && !folder && !folderError) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-6">
        <p className="text-[var(--color-text-secondary)]">Category not found.</p>
        <Link to="/" className="mt-4 text-[var(--color-accent)] hover:underline">
          Back to categories
        </Link>
      </div>
    );
  }

  const handleDeleteSource = useCallback(
    async (sourceId: string) => {
      if (window.confirm("Delete this source and all its Q&As?")) {
        await removeSource(sourceId);
        setSelectedSource(null);
      }
    },
    [removeSource]
  );

  const handleSaveSource = useCallback(
    async (updated: Source) => {
      await updateSource(updated);
      setSelectedSource(null);
    },
    [updateSource]
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="rounded-lg p-2 text-[var(--color-muted)] transition-colors hover:bg-[var(--color-border)] hover:text-[var(--color-text)]"
            aria-label="Back to categories"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <h1 className="text-xl font-semibold text-[var(--color-text)]">
            {folder?.name ?? "…"}
          </h1>
        </div>
        <Link
          to={`/folder/${folderId}/source/new`}
          className="flex items-center gap-2 rounded-lg bg-[var(--color-accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--color-accent-hover)]"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Source
        </Link>
      </div>

      {folderError && (
        <p className="mb-4 text-sm text-red-400">{folderError}</p>
      )}

      {loading ? (
        <p className="text-[var(--color-muted)]">Loading…</p>
      ) : sources.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface-elevated)]/50 py-16 text-center">
          <p className="text-[var(--color-text-secondary)]">No sources yet.</p>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Add a named source with one or more question/answer pairs to use as references.
          </p>
          <Link
            to={`/folder/${folderId}/source/new`}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[var(--color-accent)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)]"
          >
            New Source
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sources.map((source) => (
            <SourceCard
              key={source.id}
              source={source}
              onClick={setSelectedSource}
              onDelete={handleDeleteSource}
            />
          ))}
        </div>
      )}

      {selectedSource && (
        <SourceDetailModal
          source={selectedSource}
          onClose={() => setSelectedSource(null)}
          onSave={handleSaveSource}
          onDelete={handleDeleteSource}
        />
      )}
    </div>
  );
}
