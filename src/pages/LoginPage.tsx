import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { hasSupabaseConfig } from "../lib/supabase";

export function LoginPage() {
  const { signIn } = useAuth();
  const configured = hasSupabaseConfig();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Email and password required.");
      return;
    }
    const { error: err } = await signIn(email.trim(), password);
    if (err) setError(err.message);
  };

  if (!configured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-surface)] p-4">
        <div className="w-full max-w-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-6 text-center">
          <h1 className="text-xl font-semibold text-[var(--color-text)]">Apply</h1>
          <p className="mt-3 text-sm text-[var(--color-text-secondary)]">
            Supabase is not configured. Add <code className="rounded bg-[var(--color-surface)] px-1">VITE_SUPABASE_URL</code> and{" "}
            <code className="rounded bg-[var(--color-surface)] px-1">VITE_SUPABASE_ANON_KEY</code> to your <code className="rounded bg-[var(--color-surface)] px-1">.env</code> (see SUPABASE_SETUP.md).
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-surface)] p-4">
      <div className="w-full max-w-sm rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-6 shadow-lg">
        <h1 className="text-xl font-semibold text-[var(--color-text)]">Apply</h1>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Sign in to your account
        </p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-[var(--color-text)]">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-[var(--color-text)]">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-accent)] focus:outline-none focus:ring-1 focus:ring-[var(--color-accent)]"
              placeholder="••••••••"
            />
          </div>
          {error && (
            <p className="text-sm text-red-500" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            className="w-full rounded-lg bg-[var(--color-accent)] py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            Sign in
          </button>
        </form>
      </div>
    </div>
  );
}
