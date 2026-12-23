"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const PREFIX = "pj-scroll:";

/**
 * Saves the list scroll position when a detail link is opened and restores it
 * when the user comes back (browser Back or the in-page back link), so the
 * reader returns to the same card in the results.
 */
export function ScrollMemory() {
  const pathname = usePathname();
  const search = useSearchParams();
  const key = PREFIX + pathname + (search.toString() ? `?${search.toString()}` : "");

  useEffect(() => {
    const saved = (() => {
      try {
        return sessionStorage.getItem(key);
      } catch {
        return null;
      }
    })();
    if (saved !== null) {
      const y = Number(saved);
      try {
        sessionStorage.removeItem(key);
      } catch {
        // Storage unavailable.
      }
      if (Number.isFinite(y) && y > 0) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => window.scrollTo(0, y));
        });
      }
    }

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const link = target?.closest?.("a[data-detail-link]");
      if (!link) return;
      try {
        sessionStorage.setItem(key, String(window.scrollY));
      } catch {
        // Storage unavailable: browser back still restores by default.
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [key]);

  return null;
}
