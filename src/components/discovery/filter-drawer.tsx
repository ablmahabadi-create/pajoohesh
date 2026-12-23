"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { makeT } from "@/lib/discovery";

/**
 * Mobile filter drawer. Hidden on desktop (where the sidebar is always shown),
 * opened by a toolbar button below 1024px. Traps focus, closes on Escape and
 * restores focus, and locks page scroll like the main navigation drawer.
 */
export function FilterDrawer({
  en,
  activeCount,
  children,
}: {
  en: boolean;
  activeCount: number;
  children: ReactNode;
}) {
  const t = makeT(en);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    document.body.classList.add("drawer-open");
    closeRef.current?.focus();
    return () => document.body.classList.remove("drawer-open");
  }, [open]);

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== "Tab") return;
    const nodes = Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), summary',
      ) || [],
    ).filter((node) => node.offsetParent !== null);
    if (!nodes.length) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="outline filter-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="filter-drawer"
        onClick={() => setOpen(true)}
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        {t("فیلترها", "Filters")}
        {activeCount > 0 && (
          <span className="filter-trigger__count">
            {activeCount.toLocaleString(en ? "en" : "fa-IR")}
          </span>
        )}
      </button>
      {open && (
        <div
          className="filter-drawer-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div
            ref={panelRef}
            id="filter-drawer"
            className="filter-drawer-panel"
            role="dialog"
            aria-modal="true"
            aria-label={t("فیلترهای نتایج", "Result filters")}
            onKeyDown={onKeyDown}
          >
            <div className="filter-drawer-panel__head">
              <strong>{t("فیلترها", "Filters")}</strong>
              <button
                ref={closeRef}
                type="button"
                className="icon"
                aria-label={t("بستن فیلترها", "Close filters")}
                onClick={close}
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            <div className="filter-drawer-panel__body">{children}</div>
            <div className="filter-drawer-panel__foot">
              <button className="primary" type="button" onClick={close}>
                {t("نمایش نتایج", "Show results")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
