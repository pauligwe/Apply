import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { hasSupabaseConfig } from "../lib/supabase";

export function LoginPage() {
  const { signIn, signUp } = useAuth();
  const configured = hasSupabaseConfig();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!email.trim() || !password) {
      setError("Email and password required.");
      return;
    }
    if (isSignUp) {
      const { error: err } = await signUp(email.trim(), password);
      if (err) setError(err.message);
      else setSuccess("Check your email to confirm your account, then sign in.");
    } else {
      const { error: err } = await signIn(email.trim(), password);
      if (err) setError(err.message);
    }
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
          {isSignUp ? "Create an account" : "Sign in to your account"}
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
              autoComplete={isSignUp ? "new-password" : "current-password"}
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
          {success && (
            <p className="text-sm text-green-600 dark:text-green-400" role="status">
              {success}
            </p>
          )}
          <button
            type="submit"
            className="w-full rounded-lg bg-[var(--color-accent)] py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            {isSignUp ? "Sign up" : "Sign in"}
          </button>
        </form>
        <button
          type="button"
          onClick={() => {
            setIsSignUp((v) => !v);
            setError(null);
            setSuccess(null);
          }}
          className="mt-4 w-full text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
        >
          {isSignUp ? "Already have an account? Sign in" : "Need an account? Sign up"}
        </button>
      </div>
    </div>
  );
}
