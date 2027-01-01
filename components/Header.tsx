"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, X } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/more", label: "More" },
  { href: "/archive", label: "Archive" },
  { href: "/methodology", label: "Methodology" },
  { href: "/#categories", label: "Categories" },
];

export function Header() {
  const pathname = usePathname();
  const [openOnPath, setOpenOnPath] = useState<string | null>(null);
  const mobileOpen = openOnPath === pathname;

  useEffect(() => {
    if (!mobileOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenOnPath(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg-header)] pt-[env(safe-area-inset-top,0px)] backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 py-2.5 pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] sm:gap-3 sm:py-3 sm:pl-[max(1.5rem,env(safe-area-inset-left,0px))] sm:pr-[max(1.5rem,env(safe-area-inset-right,0px))] lg:gap-4">
        <Link
          href="/"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-[var(--fg)] transition-opacity hover:opacity-90 sm:min-h-10 sm:gap-2.5"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#0a0f1d] via-[#162038] to-[#3730a3] font-mono text-[13px] font-bold tracking-tighter text-[#f8fafc] sm:h-8 sm:w-8 sm:text-sm"
          >
            10
          </span>
          <span className="font-editorial text-[15px] font-semibold tracking-tight min-[360px]:text-base sm:text-xl md:text-lg lg:text-xl">
            Daily AI Top 10
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-0.5 md:flex lg:gap-1">
          {NAV_LINKS.map((item) => {
            const isCurrent =
              item.href === "/"
                ? pathname === "/"
                : item.href !== "/#categories" && pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
                className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors lg:px-3 ${
                  isCurrent
                    ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                    : "text-[var(--fg-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href="/#search-stories"
            aria-label="Search stories"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm font-medium text-[var(--fg-secondary)] transition-colors hover:bg-[var(--surface-hover)] hover:text-[var(--fg)] sm:min-h-10 sm:min-w-10 sm:px-3 md:px-2.5 lg:px-3"
          >
            <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden whitespace-nowrap sm:inline md:hidden lg:inline">
              Search
            </span>
          </Link>

          <ThemeToggle />

          <button
            type="button"
            onClick={() => setOpenOnPath((prev) => (prev === pathname ? null : pathname))}
            aria-expanded={mobileOpen}
            aria-controls="mobile-primary-menu"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] md:hidden cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <nav
          id="mobile-primary-menu"
          aria-label="Mobile navigation"
          className="max-h-[calc(100dvh-4rem-env(safe-area-inset-top,0px))] overflow-y-auto overscroll-contain border-t border-[var(--border)] bg-[var(--surface)] py-3 pl-[max(1rem,env(safe-area-inset-left,0px))] pr-[max(1rem,env(safe-area-inset-right,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] md:hidden"
        >
          <ul className="space-y-1">
            {NAV_LINKS.map((item) => {
              const isCurrent =
                item.href === "/"
                  ? pathname === "/"
                  : item.href !== "/#categories" && pathname.startsWith(item.href);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isCurrent ? "page" : undefined}
                    onClick={() => setOpenOnPath(null)}
                    className={`flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium ${
                      isCurrent
                        ? "bg-[var(--accent-soft)] text-[var(--accent-strong)]"
                        : "text-[var(--fg-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link
                href="/#search-stories"
                onClick={() => setOpenOnPath(null)}
                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium text-[var(--fg-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]"
              >
                Search stories
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
