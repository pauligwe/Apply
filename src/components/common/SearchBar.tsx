import { useState } from "react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder = "Search folders...",
  className = "",
}: SearchBarProps) {
  const [focused, setFocused] = useState(false);

  return (
    <div
      className={`
        flex items-center gap-2 rounded-xl border bg-[var(--color-surface-elevated)] px-4 py-2.5
        transition-colors
        ${focused ? "border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]/20" : "border-[var(--color-border)]"}
        ${className}
      `}
    >
      <svg
        className="h-5 w-5 shrink-0 text-[var(--color-muted)]"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
        />
      </svg>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        className="min-w-0 flex-1 bg-transparent text-[var(--color-text)] placeholder:text-[var(--color-muted)] focus:outline-none"
      />
    </div>
  );
}
