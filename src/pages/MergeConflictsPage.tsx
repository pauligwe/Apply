import { useState, useCallback, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { applyImportedSource } from "../lib/exportImport";
import type { ImportConflict } from "../lib/exportImport";

export function MergeConflictsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const initialConflicts = (location.state as { conflicts?: ImportConflict[] } | null)?.conflicts ?? [];
  const [conflicts, setConflicts] = useState<ImportConflict[]>(initialConflicts);

  useEffect(() => {
    if (initialConflicts.length === 0) navigate("/", { replace: true });
  }, [initialConflicts.length, navigate]);

  const keepAllOriginals = useCallback(() => {
    navigate("/", { replace: true });
  }, [navigate]);

  const keepOriginal = useCallback((index: number) => {
    setConflicts((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length === 0) navigate("/", { replace: true });
      return next;
    });
  }, [navigate]);

  const useImported = useCallback(
    async (index: number) => {
      const conflict = conflicts[index];
      if (!conflict) return;
      await applyImportedSource(conflict);
      setConflicts((prev) => {
        const next = prev.filter((_, i) => i !== index);
        if (next.length === 0) navigate("/", { replace: true });
        return next;
      });
    },
    [conflicts, navigate]
  );

  if (initialConflicts.length === 0) return null;

  return (
    <div className="flex min-h-0 flex-1 flex-col p-6">
      <div className="mx-auto w-full max-w-[1600px] px-2">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-xl font-semibold text-[var(--color-text)]">Merge conflicts</h1>
          <button
            type="button"
            onClick={keepAllOriginals}
            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-4 py-2 text-sm font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-border)]"
          >
            Keep all originals
          </button>
        </div>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          A source with the same name already exists in each folder below. Choose which version to keep.
        </p>

        <ul className="mt-6 space-y-6">
          {conflicts.map((conflict, index) => (
            <li
              key={`${conflict.folderId}-${conflict.sourceName}-${index}`}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-medium text-[var(--color-text)]">
                  Folder: {conflict.folderName} / Source: {conflict.sourceName}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => keepOriginal(index)}
                    className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-sm text-[var(--color-text-secondary)] hover:bg-[var(--color-border)] hover:text-[var(--color-text)]"
                  >
                    Keep original
                  </button>
                  <button
                    type="button"
                    onClick={() => useImported(index)}
                    className="rounded-lg bg-[var(--color-accent)] px-3 py-1.5 text-sm font-medium text-white hover:opacity-90"
                  >
                    Use imported
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="flex min-h-0 flex-col rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                    Original
                  </h3>
                  <div className="min-h-[50vh] max-h-[70vh] flex-1 space-y-2 overflow-y-auto">
                    {conflict.original.entries.length === 0 ? (
                      <p className="text-sm text-[var(--color-text-secondary)]">No entries</p>
                    ) : (
                      conflict.original.entries.map((e) => (
                        <div key={e.id} className="rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-2 text-sm">
                          <p className="font-medium text-[var(--color-accent)]">Q: {e.question}</p>
                          <p className="mt-1 text-[var(--color-text-secondary)]">{e.answer}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
                <div className="flex min-h-0 flex-col rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
                  <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                    Imported
                  </h3>
                  <div className="min-h-[50vh] max-h-[70vh] flex-1 space-y-2 overflow-y-auto">
                    {!conflict.imported.entries?.length ? (
                      <p className="text-sm text-[var(--color-text-secondary)]">No entries</p>
                    ) : (
                      conflict.imported.entries.map((qa, i) => (
                        <div key={i} className="rounded border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-2 text-sm">
                          <p className="font-medium text-[var(--color-accent)]">Q: {qa.question}</p>
                          <p className="mt-1 text-[var(--color-text-secondary)]">{qa.answer}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
