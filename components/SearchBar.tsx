"use client";

import { useId } from "react";
import { Search, X } from "lucide-react";

export function SearchBar({
  value,
  onChange,
  placeholder = "Search headlines, publishers, or tags...",
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
}) {
  const inputId = useId();

  return (
    <form
      id="search-stories"
      role="search"
      onSubmit={(e) => e.preventDefault()}
      className="relative w-full min-w-0"
    >
      <label htmlFor={inputId} className="sr-only">
        Search AI stories
      </label>
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]"
        aria-hidden="true"
      />
      <input
        id={inputId}
        name="q"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-10 pr-12 text-base text-[var(--fg)] placeholder:text-[var(--fg-muted)] transition-colors focus:border-[var(--accent)] lg:text-sm [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search query"
          className="absolute right-0 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl text-[var(--fg-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </form>
  );
}
