"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type ResolvedScheme = "light" | "dark";

function readMetaScheme(): "light" | "dark" | "light dark" {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const content = meta?.getAttribute("content");
  if (content === "light" || content === "dark") return content;
  return "light dark";
}

function resolveRenderedScheme(): ResolvedScheme {
  const meta = readMetaScheme();
  if (meta === "light" || meta === "dark") return meta;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ThemeToggle() {
  const [scheme, setScheme] = useState<ResolvedScheme | null>(null);

  useEffect(() => {
    const sync = () => setScheme(resolveRenderedScheme());
    sync();

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onMediaChange = () => sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key !== "color-scheme") return;
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (meta) {
        meta.setAttribute(
          "content",
          event.newValue === "light" || event.newValue === "dark"
            ? event.newValue
            : "light dark"
        );
      }
      sync();
    };

    media.addEventListener("change", onMediaChange);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", onMediaChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  function handleToggle() {
    const current = resolveRenderedScheme();
    const target: ResolvedScheme = current === "dark" ? "light" : "dark";
    const systemPref: ResolvedScheme = window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";

    const meta = document.querySelector('meta[name="color-scheme"]');
    if (target === systemPref) {
      try {
        localStorage.removeItem("color-scheme");
      } catch {
        // Ignore storage restrictions
      }
      meta?.setAttribute("content", "light dark");
    } else {
      try {
        localStorage.setItem("color-scheme", target);
      } catch {
        // Ignore storage restrictions
      }
      meta?.setAttribute("content", target);
    }

    setScheme(target);
  }

  const label =
    scheme === "dark" ? "Switch to light theme" : "Switch to dark theme";

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      className="inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm font-medium text-[var(--fg-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] cursor-pointer"
    >
      {scheme === "dark" ? (
        <Sun className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4" aria-hidden="true" />
      )}
      <span className="hidden sm:inline">{scheme === "dark" ? "Light" : "Dark"}</span>
    </button>
  );
}
