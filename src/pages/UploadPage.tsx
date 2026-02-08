import { useCallback, useEffect, useRef, useState } from "react";

function useFolderInputRef() {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.setAttribute("webkitdirectory", "");
    el.setAttribute("directory", "");
    el.setAttribute("multiple", "true");
  }, []);
  return ref;
}
import { Link } from "react-router-dom";
import { extractTextFromFile, isAcceptedFile, ACCEPT_UPLOAD } from "../lib/documentParser";
import { parseDocumentWithAI } from "../lib/groq";
import { getOrCreateFolderByName, addSourceToFolder } from "../lib/db";
import type { Source, Entry } from "../types";

const PARSE_RETRY_DELAYS_MS = [3000, 10000, 30000];
const MAX_PARSE_RETRIES = PARSE_RETRY_DELAYS_MS.length;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type FileResult =
  | { file: string; status: "ok"; folderId: string; folderName: string; sourceName: string }
  | { file: string; status: "err"; message: string };

export function UploadPage() {
  const [results, setResults] = useState<FileResult[]>([]);
  const [processing, setProcessing] = useState(false);
  const [retryState, setRetryState] = useState<{ file: string; attempt: number; nextRetryInSec: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useFolderInputRef();
  const retryCountdownRef = useRef<number | null>(null);

  useEffect(() => {
    if (!retryState) return;
    retryCountdownRef.current = window.setInterval(() => {
      setRetryState((prev) => {
        if (!prev || prev.nextRetryInSec <= 1) return null;
        return { ...prev, nextRetryInSec: prev.nextRetryInSec - 1 };
      });
    }, 1000);
    return () => {
      if (retryCountdownRef.current != null) {
        clearInterval(retryCountdownRef.current);
        retryCountdownRef.current = null;
      }
    };
  }, [retryState?.file, retryState?.attempt]);

  const processFiles = useCallback(async (files: FileList | File[]) => {
    const list = Array.from(files).filter((f) => f.name && !f.name.startsWith(".") && isAcceptedFile(f));
    if (list.length === 0) {
      setResults((r) => [...r, { file: "(no accepted files)", status: "err", message: "No PDF, DOCX, or TXT files selected." }]);
      return;
    }
    setProcessing(true);
    setResults([]);
    const newResults: FileResult[] = [];
    for (const file of list) {
      try {
        const text = await extractTextFromFile(file);
        const trimmed = text.trim();
        if (!trimmed) {
          newResults.push({ file: file.name, status: "err", message: "No text could be extracted." });
          setResults([...newResults]);
          continue;
        }
        let parsed: Awaited<ReturnType<typeof parseDocumentWithAI>> | null = null;
        let lastParseError: Error | null = null;
        for (let attempt = 0; attempt <= MAX_PARSE_RETRIES; attempt++) {
          try {
            parsed = await parseDocumentWithAI(trimmed);
            break;
          } catch (e) {
            lastParseError = e instanceof Error ? e : new Error("Unknown error");
            if (attempt < MAX_PARSE_RETRIES) {
              const delayMs = PARSE_RETRY_DELAYS_MS[attempt];
              setRetryState({ file: file.name, attempt: attempt + 1, nextRetryInSec: Math.ceil(delayMs / 1000) });
              await sleep(delayMs);
              setRetryState(null);
            } else {
              throw lastParseError;
            }
          }
        }
        if (!parsed) throw lastParseError;
        const { category, name: sourceName, qaPairs } = parsed;
        const folder = await getOrCreateFolderByName(category);
        const entries: Entry[] = qaPairs.map((qa) => ({
          id: crypto.randomUUID(),
          question: qa.question,
          answer: qa.answer,
          createdAt: new Date(),
        }));
        const source: Source = {
          id: crypto.randomUUID(),
          folderId: folder.id,
          name: sourceName,
          createdAt: new Date(),
          entries,
        };
        await addSourceToFolder(folder.id, source);
        newResults.push({ file: file.name, status: "ok", folderId: folder.id, folderName: folder.name, sourceName: source.name });
      } catch (e) {
        newResults.push({
          file: file.name,
          status: "err",
          message: e instanceof Error ? e.message : "Unknown error",
        });
      }
      setResults([...newResults]);
    }
    setRetryState(null);
    setProcessing(false);
  }, []);

  const onFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files?.length) processFiles(files);
      e.target.value = "";
    },
    [processFiles]
  );

  const onFolderChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files?.length) processFiles(files);
      e.target.value = "";
    },
    [processFiles]
  );

  const triggerFile = () => fileInputRef.current?.click();
  const triggerFolder = () => folderInputRef.current?.click();
  const clearResults = () => setResults([]);

  return (
    <div className="flex min-h-0 flex-1 flex-col p-6">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-xl font-semibold text-[var(--color-text)]">Upload documents</h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Upload PDF, DOCX, or TXT files (choose multiple files or a folder—folder is just another way to select many files).
          Each file is parsed into Q&A pairs; the AI names each source and assigns a category based on content.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPT_UPLOAD}
          multiple
          className="hidden"
          onChange={onFileChange}
        />
        <input
          ref={folderInputRef}
          type="file"
          className="hidden"
          onChange={onFolderChange}
        />

        {retryState && (
          <div className="mt-4 rounded-lg border border-amber-500/50 bg-amber-500/10 px-4 py-2 text-sm text-amber-800 dark:text-amber-200">
            Model busy or rate limited. Retrying <strong>{retryState.file}</strong> (attempt {retryState.attempt + 1} of {MAX_PARSE_RETRIES + 1}) in {retryState.nextRetryInSec}s…
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={triggerFile}
            disabled={processing}
            className="rounded-lg bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {processing ? (retryState ? "Waiting to retry…" : "Processing…") : "Choose files"}
          </button>
          <button
            type="button"
            onClick={triggerFolder}
            disabled={processing}
            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-4 py-2 text-sm font-medium text-[var(--color-text)] transition-colors hover:bg-[var(--color-border)] disabled:opacity-50"
          >
            Choose folder (multi-select)
          </button>
          {results.length > 0 && (
            <button
              type="button"
              onClick={clearResults}
              className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
            >
              Clear results
            </button>
          )}
        </div>

        {results.length > 0 && (
          <div className="mt-6 space-y-2">
            <h2 className="text-sm font-medium text-[var(--color-text)]">Results</h2>
            <ul className="space-y-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3">
              {results.map((r, i) => (
                <li key={`${r.file}-${i}`} className="flex flex-wrap items-baseline gap-2 text-sm">
                  <span className="font-medium text-[var(--color-text)]">{r.file}</span>
                  {r.status === "ok" ? (
                    <>
                      <span className="text-[var(--color-text-secondary)]">→</span>
                      <Link to={`/folder/${r.folderId}`} className="text-[var(--color-accent)] hover:underline">
                        {r.folderName}
                      </Link>
                      <span className="text-[var(--color-text-secondary)]">({r.sourceName})</span>
                    </>
                  ) : (
                    <span className="text-red-500">{r.message}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        <p className="mt-6 text-xs text-[var(--color-text-secondary)]">
          Accepted: {ACCEPT_UPLOAD}. Each file becomes one source; the AI names the source and assigns a category from the content, then extracts questions and answers. Choosing a folder does not create a folder in the app—it only lets you select many files at once.
        </p>
      </div>
    </div>
  );
}
