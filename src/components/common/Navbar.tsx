import { useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { exportData, importData, downloadExport } from "../../lib/exportImport";
import { useAuth } from "../../contexts/AuthContext";

export function Navbar() {
  const importInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { user, signOut } = useAuth();

  const handleExport = useCallback(async () => {
    const json = await exportData();
    const blob = new Blob([json], { type: "application/json" });
    const date = new Date().toISOString().slice(0, 10);
    downloadExport(blob, `apply-export-${date}.json`);
  }, []);

  const handleImport = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        const text = reader.result as string;
        try {
          const result = await importData(text);
          if (result.conflicts.length > 0) {
            navigate("/import/conflicts", { state: { conflicts: result.conflicts } });
          } else {
            if (result.applied > 0) window.location.reload();
          }
        } catch (err) {
          alert(err instanceof Error ? err.message : "Import failed.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    },
    [navigate]
  );

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-6">
      <Link
        to="/"
        className="flex items-center gap-2 text-lg font-semibold text-[var(--color-text)] no-underline"
      >
        <span className="text-[var(--color-accent)]">Apply</span>
      </Link>
      <nav className="flex items-center gap-4">
        <span className="text-sm text-[var(--color-text-secondary)]" title={user?.email ?? ""}>
          {user?.email ?? "—"}
        </span>
        <Link
          to="/"
          className="text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)]"
        >
          Folders
        </Link>
        <Link
          to="/upload"
          className="text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)]"
        >
          Upload
        </Link>
        <Link
          to="/generate"
          className="text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)]"
        >
          Generate
        </Link>
        <button
          type="button"
          onClick={handleExport}
          className="text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)]"
        >
          Export
        </button>
        <button
          type="button"
          onClick={() => importInputRef.current?.click()}
          className="text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)]"
        >
          Import
        </button>
        <input
          ref={importInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleImport}
        />
        <button
          type="button"
          onClick={() => signOut()}
          className="text-sm text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text)]"
        >
          Log out
        </button>
      </nav>
    </header>
  );
}
