import { supabase } from "./supabase";
import type { Folder, Source, Entry } from "../types";

async function getUserId(): Promise<string> {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return user.id;
}

function rowToEntry(row: { id: string; question: string; answer: string; created_at: string }): Entry {
  return {
    id: row.id,
    question: row.question ?? "",
    answer: row.answer ?? "",
    createdAt: new Date(row.created_at),
  };
}

function rowToSource(
  row: { id: string; folder_id: string; name: string; created_at: string },
  entries: Entry[]
): Source {
  return {
    id: row.id,
    folderId: row.folder_id,
    name: row.name ?? "Untitled",
    createdAt: new Date(row.created_at),
    entries,
  };
}

function rowToFolder(
  row: { id: string; name: string; created_at: string },
  sources: Source[]
): Folder {
  return {
    id: row.id,
    name: row.name,
    createdAt: new Date(row.created_at),
    sources,
  };
}

export async function getAllFolders(): Promise<Folder[]> {
  const userId = await getUserId();
  const { data: folderRows, error: folderError } = await supabase
    .from("folders")
    .select("id, name, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (folderError) throw new Error(folderError.message);
  if (!folderRows?.length) return [];

  const folderIds = folderRows.map((r) => r.id);

  const { data: sourceRows, error: sourceError } = await supabase
    .from("sources")
    .select("id, folder_id, name, created_at")
    .in("folder_id", folderIds)
    .order("created_at", { ascending: true });

  if (sourceError) throw new Error(sourceError.message);
  const sourcesByFolder = new Map<string, typeof sourceRows>();
  for (const row of sourceRows ?? []) {
    const list = sourcesByFolder.get(row.folder_id) ?? [];
    list.push(row);
    sourcesByFolder.set(row.folder_id, list);
  }

  const sourceIds = (sourceRows ?? []).map((r) => r.id);
  let entryRows: { id: string; source_id: string; question: string; answer: string; created_at: string }[] = [];
  if (sourceIds.length > 0) {
    const { data: entries, error: entryError } = await supabase
      .from("entries")
      .select("id, source_id, question, answer, created_at")
      .in("source_id", sourceIds)
      .order("created_at", { ascending: true });
    if (!entryError) entryRows = entries ?? [];
  }

  const entriesBySource = new Map<string, Entry[]>();
  for (const row of entryRows) {
    const list = entriesBySource.get(row.source_id) ?? [];
    list.push(rowToEntry(row));
    entriesBySource.set(row.source_id, list);
  }

  const folders: Folder[] = [];
  for (const row of folderRows) {
    const sourceList = sourcesByFolder.get(row.id) ?? [];
    const sources: Source[] = sourceList.map((s) =>
      rowToSource(s, entriesBySource.get(s.id) ?? [])
    );
    folders.push(rowToFolder(row, sources));
  }
  return folders;
}

export async function getFolderById(id: string): Promise<Folder | null> {
  const userId = await getUserId();
  const { data: folderRow, error: folderError } = await supabase
    .from("folders")
    .select("id, name, created_at")
    .eq("id", id)
    .eq("user_id", userId)
    .single();

  if (folderError || !folderRow) return null;

  const { data: sourceRows, error: sourceError } = await supabase
    .from("sources")
    .select("id, folder_id, name, created_at")
    .eq("folder_id", id)
    .order("created_at", { ascending: true });

  if (sourceError) throw new Error(sourceError.message);
  const sourceList = sourceRows ?? [];
  const sourceIds = sourceList.map((s) => s.id);
  let entryRows: { id: string; source_id: string; question: string; answer: string; created_at: string }[] = [];
  if (sourceIds.length > 0) {
    const { data: entries, error: entryError } = await supabase
      .from("entries")
      .select("id, source_id, question, answer, created_at")
      .in("source_id", sourceIds)
      .order("created_at", { ascending: true });
    if (!entryError) entryRows = entries ?? [];
  }
  const entriesBySource = new Map<string, Entry[]>();
  for (const row of entryRows) {
    const list = entriesBySource.get(row.source_id) ?? [];
    list.push(rowToEntry(row));
    entriesBySource.set(row.source_id, list);
  }
  const sources: Source[] = sourceList.map((s) =>
    rowToSource(s, entriesBySource.get(s.id) ?? [])
  );
  return rowToFolder(folderRow, sources);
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
  const userId = await getUserId();
  const { data, error } = await supabase
    .from("folders")
    .insert({ user_id: userId, name, created_at: new Date().toISOString() })
    .select("id, name, created_at")
    .single();

  if (error) throw new Error(error.message);
  return rowToFolder(data, []);
}

export async function updateFolder(folder: Folder): Promise<void> {
  const userId = await getUserId();
  const { error } = await supabase
    .from("folders")
    .update({ name: folder.name, created_at: folder.createdAt.toISOString() })
    .eq("id", folder.id)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}

export async function deleteFolder(id: string): Promise<void> {
  const userId = await getUserId();
  const { error } = await supabase.from("folders").delete().eq("id", id).eq("user_id", userId);

  if (error) throw new Error(error.message);
}

export async function addSourceToFolder(folderId: string, source: Source): Promise<void> {
  const { error: sourceError } = await supabase.from("sources").insert({
    id: source.id,
    folder_id: folderId,
    name: source.name,
    created_at: source.createdAt.toISOString(),
  });

  if (sourceError) throw new Error(sourceError.message);

  if (source.entries.length > 0) {
    const rows = source.entries.map((e) => ({
      id: e.id,
      source_id: source.id,
      question: e.question,
      answer: e.answer,
      created_at: e.createdAt.toISOString(),
    }));
    const { error: entriesError } = await supabase.from("entries").insert(rows);
    if (entriesError) throw new Error(entriesError.message);
  }
}

export async function addOrReplaceSourceInFolder(folderId: string, source: Source): Promise<void> {
  const folder = await getFolderById(folderId);
  if (!folder) throw new Error("Folder not found");
  const existing = folder.sources.find((s) => s.name === source.name);
  if (existing) {
    await supabase.from("entries").delete().eq("source_id", existing.id);
    await supabase
      .from("sources")
      .update({ name: source.name, created_at: source.createdAt.toISOString() })
      .eq("id", existing.id);
    if (source.entries.length > 0) {
      const rows = source.entries.map((e) => ({
        id: e.id,
        source_id: existing.id,
        question: e.question,
        answer: e.answer,
        created_at: e.createdAt.toISOString(),
      }));
      await supabase.from("entries").insert(rows);
    }
  } else {
    await addSourceToFolder(folderId, source);
  }
}

export async function updateSourceInFolder(folderId: string, source: Source): Promise<void> {
  const { error: sourceError } = await supabase
    .from("sources")
    .update({ name: source.name, created_at: source.createdAt.toISOString() })
    .eq("id", source.id)
    .eq("folder_id", folderId);

  if (sourceError) throw new Error(sourceError.message);

  await supabase.from("entries").delete().eq("source_id", source.id);
  if (source.entries.length > 0) {
    const rows = source.entries.map((e) => ({
      id: e.id,
      source_id: source.id,
      question: e.question,
      answer: e.answer,
      created_at: e.createdAt.toISOString(),
    }));
    const { error: entriesError } = await supabase.from("entries").insert(rows);
    if (entriesError) throw new Error(entriesError.message);
  }
}

export async function deleteSourceFromFolder(folderId: string, sourceId: string): Promise<void> {
  const { error } = await supabase
    .from("sources")
    .delete()
    .eq("id", sourceId)
    .eq("folder_id", folderId);

  if (error) throw new Error(error.message);
}

export async function addEntryToSource(
  _folderId: string,
  sourceId: string,
  entry: Entry
): Promise<void> {
  const { error } = await supabase.from("entries").insert({
    id: entry.id,
    source_id: sourceId,
    question: entry.question,
    answer: entry.answer,
    created_at: entry.createdAt.toISOString(),
  });

  if (error) throw new Error(error.message);
}

export async function updateEntryInSource(
  _folderId: string,
  sourceId: string,
  entry: Entry
): Promise<void> {
  const { error } = await supabase
    .from("entries")
    .update({
      question: entry.question,
      answer: entry.answer,
      created_at: entry.createdAt.toISOString(),
    })
    .eq("id", entry.id)
    .eq("source_id", sourceId);

  if (error) throw new Error(error.message);
}

export async function deleteEntryFromSource(
  _folderId: string,
  sourceId: string,
  entryId: string
): Promise<void> {
  const { error } = await supabase
    .from("entries")
    .delete()
    .eq("id", entryId)
    .eq("source_id", sourceId);

  if (error) throw new Error(error.message);
}

export async function clearAllData(): Promise<void> {
  const userId = await getUserId();
  const { data: folders } = await supabase.from("folders").select("id").eq("user_id", userId);
  if (folders?.length) {
    const ids = folders.map((f) => f.id);
    await supabase.from("folders").delete().in("id", ids);
  }
}
