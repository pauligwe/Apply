import { useState, useCallback, useEffect } from "react";
import { useFolders } from "../hooks/useFolders";
import { useGeneration } from "../hooks/useGeneration";
import { addSourceToFolder } from "../lib/db";
import type { GenerationSpecs } from "../types";
import type { Source, Entry } from "../types";

const TONE_OPTIONS: { value: GenerationSpecs["tone"]; label: string }[] = [
  { value: undefined, label: "No preference" },
  { value: "formal", label: "Formal" },
  { value: "casual", label: "Casual" },
  { value: "academic", label: "Academic" },
  { value: "creative", label: "Creative" },
];

const DEFAULT_SPECS: GenerationSpecs = {
  maxWords: undefined,
  minWords: undefined,
  maxCharacters: undefined,
  tone: undefined,
  additionalInstructions: "",
};

function mergeSpecs(base: GenerationSpecs, overrides?: Partial<GenerationSpecs>): GenerationSpecs {
  if (!overrides) return base;
  return {
    maxWords: overrides.maxWords ?? base.maxWords,
    minWords: overrides.minWords ?? base.minWords,
    maxCharacters: overrides.maxCharacters ?? base.maxCharacters,
    tone: overrides.tone ?? base.tone,
    additionalInstructions: overrides.additionalInstructions ?? base.additionalInstructions,
  };
}

export function GeneratePage() {
  const { folders, createFolder, refresh: refreshFolders } = useFolders();
  const {
    generatedResults,
    isStreaming,
    currentPromptIndex,
    totalPrompts,
    error,
    generate,
    updateAnswer,
    clearOutput,
  } = useGeneration();

  const [title, setTitle] = useState("");
  const [folderId, setFolderId] = useState<string | null>(null);
  const [prompts, setPrompts] = useState<string[]>([""]);
  const [defaultSpecs, setDefaultSpecs] = useState<GenerationSpecs>(DEFAULT_SPECS);
  const [specOverrides, setSpecOverrides] = useState<(Partial<GenerationSpecs> | undefined)[]>([undefined]);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [editingIndices, setEditingIndices] = useState<boolean[]>([]);
  const [selectedForSave, setSelectedForSave] = useState<boolean[]>([]);

  useEffect(() => {
    if (generatedResults.length > 0 && selectedForSave.length !== generatedResults.length) {
      setSelectedForSave(generatedResults.map(() => true));
      setEditingIndices(generatedResults.map(() => false));
    }
  }, [generatedResults.length, selectedForSave.length]);

  const toggleEdit = useCallback((index: number) => {
    setEditingIndices((prev) => {
      const next = [...prev];
      next[index] = !next[index];
      return next;
    });
  }, []);

  const handleCopyOne = useCallback(
    (index: number) => {
      const qa = generatedResults[index];
      if (!qa) return;
      const text = `Q: ${qa.question}\n\nA: ${qa.answer}`;
      void navigator.clipboard.writeText(text);
    },
    [generatedResults]
  );

  const addPrompt = useCallback(() => {
    setPrompts((prev) => [...prev, ""]);
    setSpecOverrides((prev) => [...prev, undefined]);
  }, []);

  const removePrompt = useCallback((index: number) => {
    setPrompts((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
    setSpecOverrides((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== index)));
  }, []);

  const updatePrompt = useCallback((index: number, value: string) => {
    setPrompts((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  }, []);

  const updateSpecOverride = useCallback(
    <K extends keyof GenerationSpecs>(index: number, key: K, value: GenerationSpecs[K]) => {
      setSpecOverrides((prev) => {
        const next = [...prev];
        next[index] = { ...(next[index] ?? {}), [key]: value };
        return next;
      });
    },
    []
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const items = prompts
        .map((p, i) => ({
          prompt: p.trim(),
          specs: mergeSpecs(defaultSpecs, specOverrides[i]),
        }))
        .filter((item) => item.prompt);
      if (items.length === 0) return;
      setEditingIndices([]);
      await generate(folderId, items);
    },
    [folderId, prompts, defaultSpecs, specOverrides, generate]
  );

  const updateDefaultSpec = useCallback(<K extends keyof GenerationSpecs>(key: K, value: GenerationSpecs[K]) => {
    setDefaultSpecs((prev) => ({ ...prev, [key]: value }));
  }, []);

  const getTargetFolderId = useCallback((): string | null => {
    if (folderId) return folderId;
    const general = folders.find((f) => f.name === "General");
    return general?.id ?? null;
  }, [folderId, folders]);

  const toggleSelectedForSave = useCallback((index: number) => {
    setSelectedForSave((prev) => {
      const next = [...prev];
      next[index] = !next[index];
      return next;
    });
  }, []);

  const handleSave = useCallback(async () => {
    const toSave = generatedResults.filter((_, i) => selectedForSave[i]);
    if (toSave.length === 0) {
      setSaveStatus("error");
      return;
    }
    let targetFolderId = getTargetFolderId();
    if (!targetFolderId && !folderId) {
      const generalFolder = await createFolder("General");
      targetFolderId = generalFolder.id;
    }
    if (!targetFolderId) {
      setSaveStatus("error");
      return;
    }
    setSaveStatus("saving");
    try {
      const entries: Entry[] = toSave.map((qa) => ({
        id: crypto.randomUUID(),
        question: qa.question,
        answer: qa.answer,
        createdAt: new Date(),
      }));
      const source: Source = {
        id: crypto.randomUUID(),
        folderId: targetFolderId,
        name: title.trim() || "Untitled",
        createdAt: new Date(),
        entries,
      };
      await addSourceToFolder(targetFolderId, source);
      await refreshFolders();
      setSaveStatus("saved");
      clearOutput();
      setTitle("");
      setPrompts([""]);
      setSpecOverrides([undefined]);
      setDefaultSpecs(DEFAULT_SPECS);
      setSelectedForSave([]);
      setEditingIndices([]);
    } catch {
      setSaveStatus("error");
    }
  }, [generatedResults, selectedForSave, getTargetFolderId, folderId, createFolder, title, refreshFolders, clearOutput]);

  const handleCopy = useCallback(() => {
    const text = generatedResults
      .map((qa) => `Q: ${qa.question}\n\nA: ${qa.answer}`)
      .join("\n\n---\n\n");
    void navigator.clipboard.writeText(text);
  }, [generatedResults]);

  const hasResults = generatedResults.length > 0;
  const trimmedPrompts = prompts.map((p) => p.trim()).filter(Boolean);
  const selectedCount = selectedForSave.filter(Boolean).length;

  return (
    <div className="flex min-h-0 flex-1 flex-col p-6">
      <div className="mx-auto w-full max-w-3xl">
        <h1 className="mb-6 text-xl font-semibold text-[var(--color-text)]">
          Generate
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)]">
              Title (optional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Stanford 2025 application"
              className="mt-1.5 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
            />
            <p className="mt-1 text-xs text-[var(--color-muted)]">
              Used when you save as a source.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)]">
              Use style from
            </label>
            <select
              value={folderId ?? ""}
              onChange={(e) => setFolderId(e.target.value || null)}
              className="mt-1.5 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2.5 text-[var(--color-text)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
            >
              <option value="">General</option>
              {folders
                .filter((f) => f.name !== "General")
                .map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
            </select>
            <p className="mt-1 text-xs text-[var(--color-muted)]">
              General = no style samples. Saved results go under General when this is selected.
            </p>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="block text-sm font-medium text-[var(--color-text-secondary)]">
                Questions / prompts
              </label>
              <button
                type="button"
                onClick={addPrompt}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 py-1.5 text-sm text-[var(--color-text)] hover:bg-[var(--color-border)]"
              >
                + Add another
              </button>
            </div>
            <div className="space-y-4">
              {prompts.map((p, i) => (
                <div key={i} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4">
                  <div className="flex gap-2">
                    <textarea
                      value={p}
                      onChange={(e) => updatePrompt(i, e.target.value)}
                      placeholder="e.g. Name a time when you showed leadership."
                      rows={2}
                      className="min-w-0 flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
                    />
                    {prompts.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePrompt(i)}
                        className="shrink-0 rounded-lg px-2 text-[var(--color-muted)] hover:bg-red-500/10 hover:text-red-400"
                        aria-label="Remove question"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {(prompts.length > 1 || prompts.length === 1) && (
                    <div className="mt-3 border-t border-[var(--color-border)] pt-3">
                      <p className="mb-2 text-xs font-medium text-[var(--color-muted)]">
                        Specs for this question (optional)
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs text-[var(--color-muted)]">Max words</label>
                          <input
                            type="number"
                            min={1}
                            value={specOverrides[i]?.maxWords != null ? String(specOverrides[i].maxWords) : ""}
                            onChange={(e) =>
                              updateSpecOverride(i, "maxWords", e.target.value ? Number(e.target.value) : undefined)
                            }
                            placeholder={defaultSpecs.maxWords != null ? String(defaultSpecs.maxWords) : "Default"}
                            className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-[var(--color-muted)]">Min words</label>
                          <input
                            type="number"
                            min={1}
                            value={specOverrides[i]?.minWords != null ? String(specOverrides[i].minWords) : ""}
                            onChange={(e) =>
                              updateSpecOverride(i, "minWords", e.target.value ? Number(e.target.value) : undefined)
                            }
                            placeholder={defaultSpecs.minWords != null ? String(defaultSpecs.minWords) : "Default"}
                            className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs text-[var(--color-muted)]">Max characters</label>
                          <input
                            type="number"
                            min={1}
                            value={specOverrides[i]?.maxCharacters != null ? String(specOverrides[i].maxCharacters) : ""}
                            onChange={(e) =>
                              updateSpecOverride(
                                i,
                                "maxCharacters",
                                e.target.value ? Number(e.target.value) : undefined
                              )
                            }
                            placeholder={defaultSpecs.maxCharacters != null ? String(defaultSpecs.maxCharacters) : "Default"}
                            className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs text-[var(--color-muted)]">Tone</label>
                          <select
                            value={specOverrides[i]?.tone ?? ""}
                            onChange={(e) =>
                              updateSpecOverride(i, "tone", (e.target.value || undefined) as GenerationSpecs["tone"])
                            }
                            className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-sm text-[var(--color-text)] focus:border-[var(--color-accent)] focus:outline-none"
                          >
                            <option value="">Default</option>
                            {TONE_OPTIONS.filter((o) => o.value).map((o) => (
                              <option key={o.label} value={o.value ?? ""}>
                                {o.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs text-[var(--color-muted)]">Additional instructions</label>
                          <input
                            type="text"
                            value={specOverrides[i]?.additionalInstructions ?? ""}
                            onChange={(e) => updateSpecOverride(i, "additionalInstructions", e.target.value)}
                            placeholder={defaultSpecs.additionalInstructions || "Default"}
                            className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-sm text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4">
            <h2 className="mb-3 text-sm font-medium text-[var(--color-text)]">
              Default specifications
            </h2>
            <p className="mb-4 text-xs text-[var(--color-muted)]">
              Applied to all questions unless overridden per question above.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[var(--color-muted)]">Max words</label>
                <input
                  type="number"
                  min={1}
                  value={defaultSpecs.maxWords ?? ""}
                  onChange={(e) => updateDefaultSpec("maxWords", e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="e.g. 250"
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--color-muted)]">Min words</label>
                <input
                  type="number"
                  min={1}
                  value={defaultSpecs.minWords ?? ""}
                  onChange={(e) => updateDefaultSpec("minWords", e.target.value ? Number(e.target.value) : undefined)}
                  placeholder="e.g. 100"
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[var(--color-muted)]">Max characters</label>
                <input
                  type="number"
                  min={1}
                  value={defaultSpecs.maxCharacters ?? ""}
                  onChange={(e) =>
                    updateDefaultSpec("maxCharacters", e.target.value ? Number(e.target.value) : undefined)
                  }
                  placeholder="e.g. 1500"
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-accent)] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[var(--color-muted)]">Tone</label>
                <select
                  value={defaultSpecs.tone ?? ""}
                  onChange={(e) =>
                    updateDefaultSpec("tone", (e.target.value || undefined) as GenerationSpecs["tone"])
                  }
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
                  value={defaultSpecs.additionalInstructions ?? ""}
                  onChange={(e) => updateDefaultSpec("additionalInstructions", e.target.value)}
                  placeholder="Anything else to consider"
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
              disabled={isStreaming || trimmedPrompts.length === 0}
              className="rounded-lg bg-[var(--color-accent)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--color-accent-hover)] disabled:opacity-50"
            >
              {isStreaming
                ? `Generating ${currentPromptIndex} of ${totalPrompts}…`
                : "Generate"}
            </button>
            {hasResults && !isStreaming && (
              <button
                type="button"
                onClick={() => {
                  clearOutput();
                  setSelectedForSave([]);
                  setEditingIndices([]);
                }}
                className="rounded-lg border border-[var(--color-border)] px-4 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-border)]"
              >
                Clear output
              </button>
            )}
          </div>
        </form>

        {hasResults && (
          <div className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-medium text-[var(--color-text)]">
                Output
              </h2>
              {isStreaming && (
                <span className="text-xs text-[var(--color-accent)]">
                  Generating {currentPromptIndex} of {totalPrompts}…
                </span>
              )}
              {!isStreaming && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saveStatus === "saving" || selectedCount === 0}
                    className="rounded-lg bg-[var(--color-accent)] px-3 py-2 text-sm font-medium text-white hover:bg-[var(--color-accent-hover)] disabled:opacity-50"
                  >
                    {saveStatus === "saving" ? "Saving…" : saveStatus === "saved" ? "Saved" : selectedCount === 0 ? "Save (select at least one)" : `Save (${selectedCount} selected)`}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm font-medium text-[var(--color-text)] hover:bg-[var(--color-border)]"
                  >
                    Copy all
                  </button>
                </div>
              )}
            </div>
            {saveStatus === "saved" && (
              <p className="text-sm text-green-500">
                Saved as a source. You can find it in the folder you selected (or General).
              </p>
            )}
            {saveStatus === "error" && (
              <p className="text-sm text-red-400">
                {selectedCount === 0 ? "Select at least one response to save." : "Could not save. Make sure a General folder exists."}
              </p>
            )}
            <div className="space-y-4">
              {generatedResults.map((qa, i) => (
                <div
                  key={i}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-5"
                >
                  {!isStreaming && (
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <label className="flex cursor-pointer items-center gap-2">
                        <input
                          type="checkbox"
                          checked={selectedForSave[i] ?? true}
                          onChange={() => toggleSelectedForSave(i)}
                          className="rounded border-[var(--color-border)] text-[var(--color-accent)] focus:ring-[var(--color-accent)]"
                        />
                        <span className="text-sm font-medium text-[var(--color-text-secondary)]">
                          Include when saving
                        </span>
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyOne(i)}
                          className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm font-medium text-[var(--color-text)] hover:bg-[var(--color-border)]"
                        >
                          Copy
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleEdit(i)}
                          className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm font-medium text-[var(--color-text)] hover:bg-[var(--color-border)]"
                        >
                          {editingIndices[i] ? "Done editing" : "Edit"}
                        </button>
                      </div>
                    </div>
                  )}
                  <p className="mb-2 text-sm font-medium text-[var(--color-accent)]">
                    Question {i + 1}
                  </p>
                  <p className="mb-3 whitespace-pre-wrap text-[var(--color-text)]">
                    {qa.question}
                  </p>
                  {editingIndices[i] ? (
                    <>
                      <label className="block text-xs text-[var(--color-muted)]">Answer (editable)</label>
                      <textarea
                        value={qa.answer}
                        onChange={(e) => updateAnswer(i, e.target.value)}
                        readOnly={isStreaming}
                        rows={14}
                        className="mt-2 min-h-[280px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-[var(--color-text)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)] disabled:opacity-90"
                      />
                    </>
                  ) : (
                    <>
                      <p className="mb-1 text-xs text-[var(--color-muted)]">Answer</p>
                      <p className="whitespace-pre-wrap text-[var(--color-text)]">{qa.answer}</p>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
