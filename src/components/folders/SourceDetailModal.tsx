import { useState, useCallback } from "react";
import type { Source, Entry } from "../../types";

interface SourceDetailModalProps {
  source: Source | null;
  onClose: () => void;
  onSave: (source: Source) => Promise<void>;
  onDelete?: (sourceId: string) => void;
}

export function SourceDetailModal({
  source,
  onClose,
  onSave,
  onDelete,
}: SourceDetailModalProps) {
  const [mode, setMode] = useState<"view" | "edit">("view");
  const [editName, setEditName] = useState("");
  const [editEntries, setEditEntries] = useState<{ id: string; question: string; answer: string }[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startEdit = useCallback(() => {
    if (!source) return;
    setEditName(source.name);
    setEditEntries(
      source.entries.map((e) => ({
        id: e.id,
        question: e.question,
        answer: e.answer,
      }))
    );
    setMode("edit");
    setError(null);
  }, [source]);

  const cancelEdit = useCallback(() => {
    setMode("view");
    setError(null);
  }, []);

  const addPair = useCallback(() => {
    setEditEntries((prev) => [...prev, { id: crypto.randomUUID(), question: "", answer: "" }]);
  }, []);

  const removePair = useCallback((id: string) => {
    setEditEntries((prev) => (prev.length <= 1 ? prev : prev.filter((p) => p.id !== id)));
  }, []);

  const updatePair = useCallback((id: string, field: "question" | "answer", value: string) => {
    setEditEntries((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  }, []);

  const handleSave = useCallback(async () => {
    if (!source) return;
    setError(null);
    const name = editName.trim();
    if (!name) {
      setError("Source name is required.");
      return;
    }
    const validEntries = editEntries.filter((p) => p.question.trim() && p.answer.trim());
    if (validEntries.length === 0) {
      setError("Keep at least one question and answer.");
      return;
    }
    setSubmitting(true);
    try {
      const entries: Entry[] = validEntries.map((p) => ({
        id: p.id,
        question: p.question.trim(),
        answer: p.answer.trim(),
        createdAt: source.entries.find((e) => e.id === p.id)?.createdAt ?? new Date(),
      }));
      await onSave({
        ...source,
        name,
        entries,
      });
      setMode("view");
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSubmitting(false);
    }
  }, [source, editName, editEntries, onSave, onClose]);

  const handleDelete = useCallback(() => {
    if (!source || !onDelete) return;
    if (window.confirm("Delete this source and all its Q&As?")) {
      onDelete(source.id);
      onClose();
    }
  }, [source, onDelete, onClose]);

  if (!source) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--color-border)] p-4">
          <h2 className="text-lg font-semibold text-[var(--color-text)]">
            {mode === "view" ? source.name || "Unnamed source" : "Edit source"}
          </h2>
          <div className="flex items-center gap-2">
            {mode === "view" ? (
              <>
                <button
                  type="button"
                  onClick={startEdit}
                  className="rounded-lg bg-[var(--color-accent)] px-3 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)]"
                >
                  Edit
                </button>
                {onDelete && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10"
                  >
                    Delete
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-border)]"
                >
                  Close
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-border)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={submitting}
                  className="rounded-lg bg-[var(--color-accent)] px-3 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-50"
                >
                  {submitting ? "Saving…" : "Save"}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {mode === "view" ? (
            <div className="space-y-6">
              {source.entries.length === 0 ? (
                <p className="text-[var(--color-text-secondary)]">No questions and answers yet.</p>
              ) : (
                source.entries.map((entry, index) => (
                  <div
                    key={entry.id}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
                  >
                    <p className="mb-2 text-sm font-medium text-[var(--color-accent)]">
                      Question {index + 1}
                    </p>
                    <p className="mb-3 whitespace-pre-wrap text-[var(--color-text)]">
                      {entry.question}
                    </p>
                    <p className="mb-1 text-sm font-medium text-[var(--color-muted)]">Answer</p>
                    <p className="whitespace-pre-wrap text-[var(--color-text-secondary)]">
                      {entry.answer}
                    </p>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text-secondary)]">
                  Source name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-[var(--color-text)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                  Questions &amp; answers
                </span>
                <button
                  type="button"
                  onClick={addPair}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 py-2 text-sm text-[var(--color-text)] hover:bg-[var(--color-border)]"
                >
                  + Add another
                </button>
              </div>
              <div className="space-y-4">
                {editEntries.map((pair, index) => (
                  <div
                    key={pair.id}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-sm text-[var(--color-muted)]">Q&amp;A {index + 1}</span>
                      {editEntries.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removePair(pair.id)}
                          className="text-sm text-[var(--color-muted)] hover:text-red-400"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs text-[var(--color-muted)]">Question</label>
                        <textarea
                          value={pair.question}
                          onChange={(e) => updatePair(pair.id, "question", e.target.value)}
                          rows={2}
                          className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 py-2 text-sm text-[var(--color-text)] focus:border-[var(--color-accent)] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[var(--color-muted)]">Answer</label>
                        <textarea
                          value={pair.answer}
                          onChange={(e) => updatePair(pair.id, "answer", e.target.value)}
                          rows={4}
                          className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 py-2 text-sm text-[var(--color-text)] focus:border-[var(--color-accent)] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {error && <p className="text-sm text-red-400">{error}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
