import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Navbar } from "./components/common/Navbar";
import { FoldersPage } from "./pages/FoldersPage";
import { FolderDetailPage } from "./pages/FolderDetailPage";
import { NewSourcePage } from "./pages/NewSourcePage";
import { GeneratePage } from "./pages/GeneratePage";
import { UploadPage } from "./pages/UploadPage";
import { MergeConflictsPage } from "./pages/MergeConflictsPage";

export default function App() {
  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col bg-[var(--color-surface)]">
        <Navbar />
        <Routes>
          <Route path="/" element={<FoldersPage />} />
          <Route path="/folder/:folderId" element={<FolderDetailPage />} />
          <Route path="/folder/:folderId/source/new" element={<NewSourcePage />} />
          <Route path="/generate" element={<GeneratePage />} />
          <Route path="/upload" element={<UploadPage />} />
          <Route path="/import/conflicts" element={<MergeConflictsPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
