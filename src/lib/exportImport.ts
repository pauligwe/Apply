import type { Folder, Source, Entry } from "../types";
import { getAllFolders, getFolderByName, getFolderById, createFolder, addSourceToFolder, addOrReplaceSourceInFolder } from "./db";

const EXPORT_VERSION = 1;

export interface ExportData {
  version: number;
  exportDate: string;
  folders: SerializedFolder[];
}

export interface SerializedFolder {
  name: string;
  sources: SerializedSource[];
}

export interface SerializedSource {
  name: string;
  entries: { question: string; answer: string }[];
}

export interface ImportConflict {
  folderId: string;
  folderName: string;
  sourceName: string;
  original: Source;
  imported: SerializedSource;
}

export interface ImportResult {
  applied: number;
  conflicts: ImportConflict[];
}

function serializeFolderForExport(folder: Folder): SerializedFolder {
  return {
    name: folder.name,
    sources: folder.sources.map((s) => ({
      name: s.name,
      entries: s.entries.map((e) => ({ question: e.question, answer: e.answer })),
    })),
  };
}

export async function exportData(): Promise<string> {
  const folders = await getAllFolders();
  const data: ExportData = {
    version: EXPORT_VERSION,
    exportDate: new Date().toISOString(),
    folders: folders.map(serializeFolderForExport),
  };
  return JSON.stringify(data, null, 2);
}

function serializedToSource(serSource: SerializedSource, folderId: string): Source {
  const sourceName = String(serSource.name || "Imported").trim() || "Untitled";
  const entries: Entry[] = (Array.isArray(serSource.entries) ? serSource.entries : [])
    .filter((e: unknown) => e && typeof e === "object" && "question" in e && "answer" in e)
    .map((e: { question: string; answer: string }) => ({
      id: crypto.randomUUID(),
      question: String((e as { question: string }).question ?? "").trim(),
      answer: String((e as { answer: string }).answer ?? "").trim(),
      createdAt: new Date(),
    }))
    .filter((e) => e.question || e.answer);
  return {
    id: crypto.randomUUID(),
    folderId,
    name: sourceName,
    createdAt: new Date(),
    entries,
  };
}

export async function importData(json: string): Promise<ImportResult> {
  let data: ExportData;
  try {
    data = JSON.parse(json) as ExportData;
  } catch {
    throw new Error("Invalid export file.");
  }
  if (!data.folders || !Array.isArray(data.folders)) {
    throw new Error("Invalid export format.");
  }

  let applied = 0;
  const conflicts: ImportConflict[] = [];

  for (const serFolder of data.folders) {
    const folderName = String(serFolder.name || "Imported").trim();
    if (!folderName) continue;
    let folder = await getFolderByName(folderName);
    if (!folder) {
      folder = await createFolder(folderName);
    }
    const sources = Array.isArray(serFolder.sources) ? serFolder.sources : [];
    for (const serSource of sources) {
      const sourceName = String(serSource.name || "Imported").trim() || "Untitled";
      const existing = folder.sources.find((s) => s.name === sourceName);
      if (existing) {
        conflicts.push({
          folderId: folder.id,
          folderName: folder.name,
          sourceName,
          original: existing,
          imported: serSource,
        });
        continue;
      }
      const source = serializedToSource(serSource, folder.id);
      await addSourceToFolder(folder.id, source);
      applied++;
      const updated = await getFolderById(folder.id);
    if (updated) folder = updated;
    }
  }

  return { applied, conflicts };
}

/** Apply the imported version of a conflict (replaces existing source). */
export async function applyImportedSource(conflict: ImportConflict): Promise<void> {
  const source = serializedToSource(conflict.imported, conflict.folderId);
  await addOrReplaceSourceInFolder(conflict.folderId, source);
}

export function downloadExport(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
