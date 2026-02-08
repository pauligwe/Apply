import { useCallback, useEffect, useState } from "react";
import type { Folder } from "../types";
import { DEFAULT_CATEGORIES } from "../types";
import * as db from "../lib/db";

export function useFolders() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let list = await db.getAllFolders();
      const existingNames = new Set(list.map((f) => f.name));
      for (const name of DEFAULT_CATEGORIES) {
        if (!existingNames.has(name)) {
          const folder = await db.createFolder(name);
          list = [...list, folder];
          existingNames.add(name);
        }
      }
      const fullList = [...list];
      list.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
      const seen = new Set<string>();
      list = list.filter((f) => {
        if (seen.has(f.name)) return false;
        seen.add(f.name);
        return true;
      });
      const keptIds = new Set(list.map((f) => f.id));
      for (const f of fullList) {
        if (!keptIds.has(f.id)) await db.deleteFolder(f.id);
      }
      if (!list.some((f) => f.name === "General")) {
        const general = await db.createFolder("General");
        list = [...list, general];
      }
      setFolders(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load folders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createFolder = useCallback(async (name: string) => {
    const folder = await db.createFolder(name);
    setFolders((prev) => [...prev, folder]);
    return folder;
  }, []);

  const deleteFolder = useCallback(async (id: string) => {
    await db.deleteFolder(id);
    setFolders((prev) => prev.filter((f) => f.id !== id));
  }, []);

  return {
    folders,
    loading,
    error,
    refresh,
    createFolder,
    deleteFolder,
  };
}
