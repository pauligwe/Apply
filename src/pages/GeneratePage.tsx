import { useState, useCallback } from "react";
import { useFolders } from "../hooks/useFolders";
import { useGeneration } from "../hooks/useGeneration";
import type { GenerationSpecs } from "../types";

const TONE_OPTIONS: { value: GenerationSpecs["tone"]; label: string }[] = [
  { value: undefined, label: "No preference" },
  { value: "formal", label: "Formal" },
  { value: "casual", label: "Casual" },
  { value: "academic", label: "Academic" },
  { value: "creative", label: "Creative" },
];

export function GeneratePage() {
  const { folders } = useFolders();
  const {
    generatedText,
    setGeneratedText,
    isStreaming,
    error,
    generate,
    clearOutput,
  } = useGeneration();

  const [folderId, setFolderId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [specs, setSpecs] = useState<GenerationSpecs>({
    maxWords: undefined,
    minWords: undefined,
    maxCharacters: undefined,
    tone: undefined,
    additionalInstructions: "",
  });

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = prompt.trim();
      if (!trimmed) return;
      await generate(folderId, trimmed, specs);
    },
    [folderId, prompt, specs, generate]
  );

  const updateSpec = useCallback(<K extends keyof GenerationSpecs>(key: K, value: GenerationSpecs[K]) => {
    setSpecs((prev) => ({ ...prev, [key]: value }));
  }, []);

  return (
    <div className="flex min-h-0 flex-1 flex-col p-6">
      <div className="mx-auto w-full max-w-3xl">
        <h1 className="mb-6 text-xl font-semibold text-[var(--color-text)]">
          Generate
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)]">
              Use style from (optional)
            </label>
            <select
              value={folderId ?? ""}
              onChange={(e) => setFolderId(e.target.value || null)}
              className="mt-1.5 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-[var(--color-text)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
            >
              <option value="">General / None</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-[var(--color-muted)]">
              Pick a category to match your saved samples’ style, or leave as General.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)]">
              Question / prompt
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Name a time when you showed leadership."
              rows={4}
              className="mt-1.5 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
              required
            />
          </div>

          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4">
            <h2 className="mb-3 text-sm font-medium text-[var(--color-text)]">
              Specifications
            </h2>
            <p className="mb-4 text-xs text-[var(--color-muted)]">
              Word/character limits, tone, or anything else the answer should follow.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[var(--color-muted)]">Max words</label>
                <input
                  type="number"
                  min={1}
                  value={specs.maxWords ?? ""}
                  onChange={(e) => updateSpec("maxWords", e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="e.g. 250"
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--color-muted)]">Min words</label>
                <input
                  type="number"
                  min={1}
                  value={specs.minWords ?? ""}
                  onChange={(e) => updateSpec("minWords", e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="e.g. 100"
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[var(--color-muted)]">Max characters</label>
                <input
                  type="number"
                  min={1}
                  value={specs.maxCharacters ?? ""}
                  onChange={(e) => updateSpec("maxCharacters", e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="e.g. 1500"
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[var(--color-muted)]">Tone</label>
                <select
                  value={specs.tone ?? ""}
                  onChange={(e) => updateSpec("tone", (e.target.value || undefined) as GenerationSpecs["tone"])}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-[var(--color-text)] focus:border-[var(--color-accent)] focus:outline-none"
                >
                  {TONE_OPTIONS.map((o) => (
                    <option key={o.label} value={o.value ?? ""}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[var(--color-muted)]">Additional instructions</label>
                <textarea
                  value={specs.additionalInstructions ?? ""}
                  onChange={(e) => updateSpec("additionalInstructions", e.target.value)}
                  placeholder="Anything else to consider (e.g. avoid mentioning X, focus on Y)"
                  rows={2}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={isStreaming || !prompt.trim()}
              className="rounded-lg bg-[var(--color-accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:opacity-50"
            >
              {isStreaming ? "Generating…" : "Generate"}
            </button>
            {(generatedText || error) && !isStreaming && (
              <button
                type="button"
                onClick={clearOutput}
                className="rounded-lg border border-[var(--color-border)] px-4 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-border)]"
              >
                Clear output
              </button>
            )}
          </div>
        </form>

        {(generatedText || isStreaming) && (
          <div className="mt-8">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-medium text-[var(--color-text)]">
                Output
              </h2>
              {isStreaming && (
                <span className="text-xs text-[var(--color-accent)]">Streaming…</span>
              )}
            </div>
            <textarea
              value={generatedText}
              onChange={(e) => setGeneratedText(e.target.value)}
              readOnly={isStreaming}
              placeholder="Generated text will appear here…"
              rows={14}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-4 py-3 text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)] disabled:opacity-90"
            />
            <p className="mt-1 text-xs text-[var(--color-muted)]">
              You can edit the output above after generation finishes.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
