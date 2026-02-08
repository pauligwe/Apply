// Re-export Supabase-backed DB (replaces IndexedDB)
export {
  getAllFolders,
  getFolderById,
  getFolderByName,
  getOrCreateFolderByName,
  createFolder,
  updateFolder,
  deleteFolder,
  addSourceToFolder,
  addOrReplaceSourceInFolder,
  updateSourceInFolder,
  deleteSourceFromFolder,
  addEntryToSource,
  updateEntryInSource,
  deleteEntryFromSource,
  clearAllData,
} from "./supabase-db";
