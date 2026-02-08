import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { Navbar } from "./components/common/Navbar";
import { FoldersPage } from "./pages/FoldersPage";
import { FolderDetailPage } from "./pages/FolderDetailPage";
import { NewSourcePage } from "./pages/NewSourcePage";
import { GeneratePage } from "./pages/GeneratePage";
import { UploadPage } from "./pages/UploadPage";
import { MergeConflictsPage } from "./pages/MergeConflictsPage";
import { LoginPage } from "./pages/LoginPage";

function MainApp() {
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

export default function App() {
  return (
    <AuthProvider>
      <AppGate />
    </AuthProvider>
  );
}

function AppGate() {
  const { session, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-surface)]">
        <p className="text-[var(--color-text-secondary)]">Loading…</p>
      </div>
    );
  }
  if (!session) return <LoginPage />;
  return <MainApp />;
}
