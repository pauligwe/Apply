import type { Folder, Source, Entry } from "../types";

const DB_NAME = "ApplyWritingAssistant";
const DB_VERSION = 3;
const FOLDERS_STORE = "folders";

let db: IDBDatabase | null = null;

export function openDB(): Promise<IDBDatabase> {
  if (db) return Promise.resolve(db);
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };
    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;
      if (!database.objectStoreNames.contains(FOLDERS_STORE)) {
        const foldersStore = database.createObjectStore(FOLDERS_STORE, {
          keyPath: "id",
        });
        foldersStore.createIndex("createdAt", "createdAt", { unique: false });
      }
    };
  });
}

function serializeEntry(entry: Entry): Record<string, unknown> {
  return {
    ...entry,
    createdAt:
      entry.createdAt instanceof Date ? entry.createdAt.toISOString() : entry.createdAt,
  };
}

function deserializeEntry(raw: Record<string, unknown>): Entry {
  return {
    id: raw.id as string,
    question: raw.question as string,
    answer: raw.answer as string,
    embedding: raw.embedding as number[] | undefined,
    createdAt: raw.createdAt ? new Date(raw.createdAt as string) : new Date(),
  };
}

function serializeSource(source: Source): Record<string, unknown> {
  return {
    id: source.id,
    folderId: source.folderId,
    name: source.name,
    createdAt:
      source.createdAt instanceof Date ? source.createdAt.toISOString() : source.createdAt,
    entries: source.entries.map(serializeEntry),
  };
}

function deserializeSource(raw: Record<string, unknown>, folderId: string): Source {
  const rawEntries = (raw.entries as Record<string, unknown>[]) || [];
  return {
    id: raw.id as string,
    folderId: folderId,
    name: (raw.name as string) ?? "Unnamed",
    createdAt: raw.createdAt ? new Date(raw.createdAt as string) : new Date(),
    entries: rawEntries.map((r) => deserializeEntry(r as Record<string, unknown>)),
  };
}

function serializeFolder(folder: Folder): Record<string, unknown> {
  return {
    id: folder.id,
    name: folder.name,
    createdAt:
      folder.createdAt instanceof Date ? folder.createdAt.toISOString() : folder.createdAt,
    sources: folder.sources.map(serializeSource),
  };
}

function deserializeFolder(raw: Record<string, unknown>): Folder {
  const folderId = raw.id as string;
  const rawSources = raw.sources as Record<string, unknown>[] | undefined;
  let sources: Source[] = [];

  if (rawSources?.length) {
    sources = rawSources.map((r) => deserializeSource(r as Record<string, unknown>, folderId));
  } else {
    const rawEntries = (raw.entries as Record<string, unknown>[]) || [];
    if (rawEntries.length) {
      sources = [
        {
          id: crypto.randomUUID(),
          folderId,
          name: "Imported",
          createdAt: new Date(),
          entries: rawEntries.map((r) => {
            const e = r as Record<string, unknown>;
            return {
              id: (e.id as string) ?? crypto.randomUUID(),
              question: (e.question as string) ?? "",
              answer: (e.answer as string) ?? "",
              embedding: e.embedding as number[] | undefined,
              createdAt: e.createdAt ? new Date(e.createdAt as string) : new Date(),
            };
          }),
        },
      ];
    } else {
      const oldSamples = (raw.samples as Record<string, unknown>[]) || [];
      for (const s of oldSamples) {
        const qaList = (s.questions as Record<string, unknown>[]) || [];
        const entries: Entry[] = qaList.map((qa) => ({
          id: (qa.id as string) ?? crypto.randomUUID(),
          question: (qa.question as string) ?? "",
          answer: (qa.answer as string) ?? "",
          embedding: qa.embedding as number[] | undefined,
          createdAt: new Date(),
        }));
        if (entries.length) {
          sources.push({
            id: crypto.randomUUID(),
            folderId,
            name: "Imported",
            createdAt: new Date(),
            entries,
          });
        }
      }
    }
  }

  return {
    id: folderId,
    name: raw.name as string,
    createdAt: new Date(raw.createdAt as string),
    sources,
  };
}

export async function getAllFolders(): Promise<Folder[]> {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(FOLDERS_STORE, "readonly");
    const store = tx.objectStore(FOLDERS_STORE);
    const request = store.getAll();
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const rows = request.result as Record<string, unknown>[];
      const folders = rows.map(deserializeFolder);
      resolve(folders);
    };
  });
}

export async function getFolderById(id: string): Promise<Folder | null> {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(FOLDERS_STORE, "readonly");
    const request = tx.objectStore(FOLDERS_STORE).get(id);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const raw = request.result;
      resolve(raw ? deserializeFolder(raw as Record<string, unknown>) : null);
    };
  });
}

export async function getFolderByName(name: string): Promise<Folder | null> {
  const folders = await getAllFolders();
  return folders.find((f) => f.name === name) ?? null;
}

export async function getOrCreateFolderByName(name: string): Promise<Folder> {
  const existing = await getFolderByName(name);
  if (existing) return existing;
  return createFolder(name);
}

export async function createFolder(name: string): Promise<Folder> {
  const database = await openDB();
  const id = crypto.randomUUID();
  const folder: Folder = {
    id,
    name,
    createdAt: new Date(),
    sources: [],
  };
  return new Promise((resolve, reject) => {
    const tx = database.transaction(FOLDERS_STORE, "readwrite");
    tx.objectStore(FOLDERS_STORE).put(serializeFolder(folder) as unknown);
    tx.onerror = () => reject(tx.error);
    tx.oncomplete = () => resolve(folder);
  });
}

export async function updateFolder(folder: Folder): Promise<void> {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(FOLDERS_STORE, "readwrite");
    tx.objectStore(FOLDERS_STORE).put(serializeFolder(folder) as unknown);
    tx.onerror = () => reject(tx.error);
    tx.oncomplete = () => resolve();
  });
}

export async function deleteFolder(id: string): Promise<void> {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(FOLDERS_STORE, "readwrite");
    tx.objectStore(FOLDERS_STORE).delete(id);
    tx.onerror = () => reject(tx.error);
    tx.oncomplete = () => resolve();
  });
}

export async function addSourceToFolder(folderId: string, source: Source): Promise<void> {
  const database = await openDB();
  const folder = await getFolderById(folderId);
  if (!folder) throw new Error("Folder not found");
  folder.sources.push(source);
  return new Promise((resolve, reject) => {
    const tx = database.transaction(FOLDERS_STORE, "readwrite");
    tx.objectStore(FOLDERS_STORE).put(serializeFolder(folder) as unknown);
    tx.onerror = () => reject(tx.error);
    tx.oncomplete = () => resolve();
  });
}

export async function addOrReplaceSourceInFolder(folderId: string, source: Source): Promise<void> {
  const folder = await getFolderById(folderId);
  if (!folder) throw new Error("Folder not found");
  const existing = folder.sources.find((s) => s.name === source.name);
  if (existing) {
    existing.entries = source.entries;
    existing.createdAt = source.createdAt;
  } else {
    folder.sources.push(source);
  }
  return updateFolder(folder);
}

export async function updateSourceInFolder(folderId: string, source: Source): Promise<void> {
  const database = await openDB();
  const folder = await getFolderById(folderId);
  if (!folder) throw new Error("Folder not found");
  const idx = folder.sources.findIndex((s) => s.id === source.id);
  if (idx === -1) throw new Error("Source not found in folder");
  folder.sources[idx] = source;
  return new Promise((resolve, reject) => {
    const tx = database.transaction(FOLDERS_STORE, "readwrite");
    tx.objectStore(FOLDERS_STORE).put(serializeFolder(folder) as unknown);
    tx.onerror = () => reject(tx.error);
    tx.oncomplete = () => resolve();
  });
}

export async function deleteSourceFromFolder(folderId: string, sourceId: string): Promise<void> {
  const database = await openDB();
  const folder = await getFolderById(folderId);
  if (!folder) throw new Error("Folder not found");
  folder.sources = folder.sources.filter((s) => s.id !== sourceId);
  return new Promise((resolve, reject) => {
    const tx = database.transaction(FOLDERS_STORE, "readwrite");
    tx.objectStore(FOLDERS_STORE).put(serializeFolder(folder) as unknown);
    tx.onerror = () => reject(tx.error);
    tx.oncomplete = () => resolve();
  });
}

export async function addEntryToSource(
  folderId: string,
  sourceId: string,
  entry: Entry
): Promise<void> {
  const folder = await getFolderById(folderId);
  if (!folder) throw new Error("Folder not found");
  const source = folder.sources.find((s) => s.id === sourceId);
  if (!source) throw new Error("Source not found");
  source.entries.push(entry);
  return updateSourceInFolder(folderId, source);
}

export async function updateEntryInSource(
  folderId: string,
  sourceId: string,
  entry: Entry
): Promise<void> {
  const folder = await getFolderById(folderId);
  if (!folder) throw new Error("Folder not found");
  const source = folder.sources.find((s) => s.id === sourceId);
  if (!source) throw new Error("Source not found");
  const idx = source.entries.findIndex((e) => e.id === entry.id);
  if (idx === -1) throw new Error("Entry not found in source");
  source.entries[idx] = entry;
  return updateSourceInFolder(folderId, source);
}

export async function deleteEntryFromSource(
  folderId: string,
  sourceId: string,
  entryId: string
): Promise<void> {
  const folder = await getFolderById(folderId);
  if (!folder) throw new Error("Folder not found");
  const source = folder.sources.find((s) => s.id === sourceId);
  if (!source) throw new Error("Source not found");
  source.entries = source.entries.filter((e) => e.id !== entryId);
  return updateSourceInFolder(folderId, source);
}

export async function clearAllData(): Promise<void> {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction(FOLDERS_STORE, "readwrite");
    tx.objectStore(FOLDERS_STORE).clear();
    tx.onerror = () => reject(tx.error);
    tx.oncomplete = () => resolve();
  });
}
