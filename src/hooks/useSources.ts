import { useCallback, useState } from "react";
import type { Source, Entry } from "../types";
import * as db from "../lib/db";

export function useSources(folderId: string | null) {
  const [sources, setSources] = useState<Source[]>([]);
  const [loading, setLoading] = useState(false);

  const loadSources = useCallback(async () => {
    if (!folderId) {
      setSources([]);
      return;
    }
    setLoading(true);
    try {
      const folder = await db.getFolderById(folderId);
      setSources(folder?.sources ?? []);
    } finally {
      setLoading(false);
    }
  }, [folderId]);

  const addSource = useCallback(
    async (source: Source) => {
      if (!folderId) return;
      await db.addSourceToFolder(folderId, source);
      setSources((prev) => [...prev, source]);
    },
    [folderId]
  );

  const updateSource = useCallback(
    async (source: Source) => {
      if (!folderId) return;
      await db.updateSourceInFolder(folderId, source);
      setSources((prev) => prev.map((s) => (s.id === source.id ? source : s)));
    },
    [folderId]
  );

  const removeSource = useCallback(
    async (sourceId: string) => {
      if (!folderId) return;
      await db.deleteSourceFromFolder(folderId, sourceId);
      setSources((prev) => prev.filter((s) => s.id !== sourceId));
    },
    [folderId]
  );

  const addEntryToSource = useCallback(
    async (sourceId: string, entry: Entry) => {
      if (!folderId) return;
      const source = sources.find((s) => s.id === sourceId);
      if (!source) return;
      source.entries.push(entry);
      await db.updateSourceInFolder(folderId, source);
      setSources((prev) =>
        prev.map((s) => (s.id === sourceId ? { ...s, entries: [...s.entries, entry] } : s))
      );
    },
    [folderId, sources]
  );

  const removeEntryFromSource = useCallback(
    async (sourceId: string, entryId: string) => {
      if (!folderId) return;
      const source = sources.find((s) => s.id === sourceId);
      if (!source) return;
      source.entries = source.entries.filter((e) => e.id !== entryId);
      await db.updateSourceInFolder(folderId, source);
      setSources((prev) =>
        prev.map((s) =>
          s.id === sourceId ? { ...s, entries: s.entries.filter((e) => e.id !== entryId) } : s
        )
      );
    },
    [folderId, sources]
  );

  return {
    sources,
    loading,
    loadSources,
    addSource,
    updateSource,
    removeSource,
    addEntryToSource,
    removeEntryFromSource,
  };
}
