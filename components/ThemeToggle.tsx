"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type ResolvedScheme = "light" | "dark";
type ThemePreference = ResolvedScheme | null;

const THEME_COLORS: Record<ResolvedScheme, string> = {
  light: "#f7f8fb",
  dark: "#0a0f1d",
};

function readPreference(): ThemePreference {
  const attr = document.documentElement.dataset.theme;
  if (attr === "light" || attr === "dark") return attr;
  const meta = document.querySelector('meta[name="color-scheme"]');
  const content = meta?.getAttribute("content");
  if (content === "light" || content === "dark") return content;
  return null;
}

function getSystemScheme(): ResolvedScheme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function resolveRenderedScheme(): ResolvedScheme {
  return readPreference() ?? getSystemScheme();
}

function applyThemePreference(pref: ThemePreference) {
  const root = document.documentElement;
  const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
  const themeColorMetas = document.querySelectorAll('meta[name="theme-color"]');

  if (pref === "light" || pref === "dark") {
    root.dataset.theme = pref;
    colorSchemeMeta?.setAttribute("content", pref);
    themeColorMetas.forEach((meta) => {
      meta.setAttribute("content", THEME_COLORS[pref]);
    });
    return;
  }

  delete root.dataset.theme;
  colorSchemeMeta?.setAttribute("content", "light dark");
  themeColorMetas.forEach((meta) => {
    const media = meta.getAttribute("media") ?? "";
    if (media.includes("dark")) {
      meta.setAttribute("content", THEME_COLORS.dark);
    } else if (media.includes("light")) {
      meta.setAttribute("content", THEME_COLORS.light);
    } else {
      meta.setAttribute("content", THEME_COLORS[getSystemScheme()]);
    }
  });
}

export function ThemeToggle() {
  const [scheme, setScheme] = useState<ResolvedScheme | null>(null);

  useEffect(() => {
    const sync = () => {
      const pref = readPreference();
      if (pref === "light" || pref === "dark") {
        applyThemePreference(pref);
        setScheme(pref);
      } else {
        setScheme(getSystemScheme());
      }
    };

    const syncFromStorage = () => {
      let stored: ThemePreference = null;
      try {
        const value = localStorage.getItem("color-scheme");
        if (value === "light" || value === "dark") stored = value;
      } catch {
        // Ignore storage restrictions
      }
      applyThemePreference(stored);
      setScheme(stored ?? getSystemScheme());
    };

    sync();

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onMediaChange = () => sync();
    const onStorage = (event: StorageEvent) => {
      if (event.key !== "color-scheme") return;
      const next: ThemePreference =
        event.newValue === "light" || event.newValue === "dark"
          ? event.newValue
          : null;
      applyThemePreference(next);
      setScheme(next ?? getSystemScheme());
    };
    const onPageShow = () => syncFromStorage();

    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", onMediaChange);
    } else if (typeof media.addListener === "function") {
      media.addListener(onMediaChange);
    }
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onPageShow);

    return () => {
      if (typeof media.removeEventListener === "function") {
        media.removeEventListener("change", onMediaChange);
      } else if (typeof media.removeListener === "function") {
        media.removeListener(onMediaChange);
      }
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  function handleToggle() {
    const current = resolveRenderedScheme();
    const target: ResolvedScheme = current === "dark" ? "light" : "dark";
    const systemPref = getSystemScheme();

    if (target === systemPref) {
      try {
        localStorage.removeItem("color-scheme");
      } catch {
        // Ignore storage restrictions
      }
      applyThemePreference(null);
    } else {
      try {
        localStorage.setItem("color-scheme", target);
      } catch {
        // Ignore storage restrictions
      }
      applyThemePreference(target);
    }

    setScheme(target);
  }

  const label =
    scheme === "dark"
      ? "Switch to light theme"
      : scheme === "light"
        ? "Switch to dark theme"
        : "Toggle color theme";

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={label}
      title={label}
      className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm font-medium text-[var(--fg-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] sm:min-h-10 sm:min-w-10 sm:px-3 md:px-2.5 lg:px-3 cursor-pointer"
    >
      <Sun className="h-4 w-4 shrink-0 theme-show-when-dark" aria-hidden="true" />
      <Moon className="h-4 w-4 shrink-0 theme-show-when-light" aria-hidden="true" />
      <span className="hidden whitespace-nowrap sm:inline md:hidden lg:inline">
        <span className="theme-show-when-dark">Light</span>
        <span className="theme-show-when-light">Dark</span>
      </span>
    </button>
  );
}
