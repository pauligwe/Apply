import { useCallback, useEffect, useState } from "react";
import type { Folder } from "../types";
import { getFolderById } from "../lib/db";

export function useFolder(folderId: string | null) {
  const [folder, setFolder] = useState<Folder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!folderId) {
      setFolder(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const f = await getFolderById(folderId);
      setFolder(f);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load folder");
    } finally {
      setLoading(false);
    }
  }, [folderId]);

  useEffect(() => {
    load();
  }, [load]);

  return { folder, loading, error, refresh: load };
}
