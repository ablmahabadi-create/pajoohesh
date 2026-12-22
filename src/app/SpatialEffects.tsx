"use client";

import { useEffect } from "react";

/** Pointer decoration only; navigation and forms still work without JS. */
export default function SpatialEffects() {
  useEffect(() => {
    const motion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    let active: HTMLElement | null = null;
    let frame = 0;
    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!active) return;
      for (const key of ['--sx', '--sy', '--rx', '--ry']) active.style.removeProperty(key);
      active = null;
    }
    function move(e: PointerEvent) {
      if (!motion.matches || e.pointerType === 'touch') return;
      const card = e.target instanceof Element ? e.target.closest<HTMLElement>('.goal,.ws-card,.atlas-card,.directory a') : null;
      if (active !== card) reset();
      if (!card || frame) return;
      active = card;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        card.style.setProperty('--sx', `${100*x}%`);
        card.style.setProperty('--sy', `${100*y}%`);
        card.style.setProperty('--rx', `${(0.5-y)*8}deg`);
        card.style.setProperty('--ry', `${(x-0.5)*9}deg`);
      });
    }
    function shortcut(e: KeyboardEvent) {
      if (e.defaultPrevented || e.code !== 'KeyK' || !(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || document.querySelector('dialog[open],[aria-modal="true"]')) return;
      const search = document.querySelector<HTMLInputElement>('.hero #search');
      if (!search) return;
      e.preventDefault();
      search.focus();
    }
    document.addEventListener('keydown', shortcut);
    document.addEventListener('pointermove', move, {passive:true});
    document.addEventListener('pointerleave', reset);
    motion.addEventListener('change', reset);
    return () => {
      document.removeEventListener('keydown', shortcut);
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', reset);
      motion.removeEventListener('change', reset);
      reset();
    };
  }, []);
  return null;
}
