import { useParams, Link, useNavigate } from "react-router-dom";
import { useState, useCallback } from "react";
import { useFolder } from "../hooks/useFolder";
import { useSources } from "../hooks/useSources";
import type { Source, Entry } from "../types";

interface QAPair {
  id: string;
  question: string;
  answer: string;
}

export function NewSourcePage() {
  const { folderId } = useParams<{ folderId: string }>();
  const navigate = useNavigate();
  const { folder } = useFolder(folderId ?? null);
  const { addSource } = useSources(folderId ?? null);

  const [sourceName, setSourceName] = useState("");
  const [pairs, setPairs] = useState<QAPair[]>([
    { id: crypto.randomUUID(), question: "", answer: "" },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addPair = useCallback(() => {
    setPairs((prev) => [...prev, { id: crypto.randomUUID(), question: "", answer: "" }]);
  }, []);

  const removePair = useCallback((id: string) => {
    setPairs((prev) => (prev.length <= 1 ? prev : prev.filter((p) => p.id !== id)));
  }, []);

  const updatePair = useCallback((id: string, field: "question" | "answer", value: string) => {
    setPairs((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    );
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError(null);
      const name = sourceName.trim();
      if (!name) {
        setError("Source name is required.");
        return;
      }
      const validPairs = pairs.filter((p) => p.question.trim() && p.answer.trim());
      if (validPairs.length === 0) {
        setError("Add at least one question and answer.");
        return;
      }
      if (!folderId) {
        setError("Category not found.");
        return;
      }
      setSubmitting(true);
      try {
        const entries: Entry[] = validPairs.map((p) => ({
          id: crypto.randomUUID(),
          question: p.question.trim(),
          answer: p.answer.trim(),
          createdAt: new Date(),
        }));
        const source: Source = {
          id: crypto.randomUUID(),
          folderId,
          name,
          createdAt: new Date(),
          entries,
        };
        await addSource(source);
        navigate(`/folder/${folderId}`, { replace: true });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to save source");
      } finally {
        setSubmitting(false);
      }
    },
    [sourceName, pairs, folderId, addSource, navigate]
  );

  if (!folderId) {
    return (
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-6">
        <p className="text-[var(--color-text-secondary)]">Category not found.</p>
        <Link to="/" className="mt-4 text-[var(--color-accent)] hover:underline">
          Back to categories
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col p-6">
      <div className="mb-6 flex items-center gap-4">
        <Link
          to={`/folder/${folderId}`}
          className="rounded-lg p-2 text-[var(--color-muted)] transition-colors hover:bg-[var(--color-border)] hover:text-[var(--color-text)]"
          aria-label="Back to category"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </Link>
        <h1 className="text-xl font-semibold text-[var(--color-text)]">
          New source · {folder?.name ?? "…"}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mx-auto w-full max-w-4xl space-y-8"
      >
        <div>
          <label
            htmlFor="source-name"
            className="block text-sm font-medium text-[var(--color-text-secondary)]"
          >
            Source name
          </label>
          <input
            id="source-name"
            type="text"
            value={sourceName}
            onChange={(e) => setSourceName(e.target.value)}
            placeholder="e.g. Stanford 2025 application"
            className="mt-1.5 w-full max-w-xl rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
            autoFocus
          />
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[var(--color-text-secondary)]">
              Questions &amp; answers
            </h2>
            <button
              type="button"
              onClick={addPair}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 py-2 text-sm font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-border)]"
            >
              + Add another question
            </button>
          </div>

          <div className="space-y-8">
            {pairs.map((pair, index) => (
              <div
                key={pair.id}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-6"
              >
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-sm font-medium text-[var(--color-muted)]">
                    Q&amp;A {index + 1}
                  </span>
                  {pairs.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePair(pair.id)}
                      className="rounded px-2 py-1 text-sm text-[var(--color-muted)] hover:bg-red-500/10 hover:text-red-400"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor={`q-${pair.id}`}
                      className="block text-sm font-medium text-[var(--color-text-secondary)]"
                    >
                      Question
                    </label>
                    <textarea
                      id={`q-${pair.id}`}
                      value={pair.question}
                      onChange={(e) => updatePair(pair.id, "question", e.target.value)}
                      placeholder="e.g. Why do you want to attend this university?"
                      rows={3}
                      className="mt-1.5 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`a-${pair.id}`}
                      className="block text-sm font-medium text-[var(--color-text-secondary)]"
                    >
                      Answer
                    </label>
                    <textarea
                      id={`a-${pair.id}`}
                      value={pair.answer}
                      onChange={(e) => updatePair(pair.id, "answer", e.target.value)}
                      placeholder="Your answer (used as a reference for your writing style)"
                      rows={6}
                      className="mt-1.5 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-400">{error}</p>
        )}

        <div className="flex gap-3">
          <Link
            to={`/folder/${folderId}`}
            className="rounded-lg px-4 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-border)]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-[var(--color-accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:opacity-50"
          >
            {submitting ? "Saving…" : "Save source"}
          </button>
        </div>
      </form>
    </div>
  );
}
