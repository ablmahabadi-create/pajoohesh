"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { tr } from "./catalog";

const GlobeDialog = dynamic(() => import("./globe-dialog"), {
  ssr: false,
  loading: () => (
    <div role="status" className="spinner">
      …
    </div>
  ),
});

type Theme = "system" | "light" | "dark";
export type AtlasState = {
  en: boolean;
  t: (text: string) => string;
  today: string;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  panel: string;
  open: (id: string) => void;
  globeRegion: string;
  setGlobeRegion: (code: string) => void;
};

function useStore(en: boolean, today: string): AtlasState {
  const [panel, open] = useState("");
  const [globeRegion, setGlobeRegion] = useState("");
  const [theme, setTheme] = useState<Theme>("system");

  useEffect(() => {
    const saved = (() => {
      try {
        return localStorage.getItem("atlas-theme");
      } catch {
        return null;
      }
    })();
    if (saved !== "light" && saved !== "dark") return;
    const frame = requestAnimationFrame(() => setTheme(saved));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("atlas-theme", theme);
    } catch {
      // Storage may be unavailable; the theme still applies for this view.
    }
  }, [theme]);

  return {
    en,
    t: tr(en),
    today,
    theme,
    setTheme,
    panel,
    open,
    globeRegion,
    setGlobeRegion,
  };
}

const Context = createContext<AtlasState | null>(null);
export function useAtlas() {
  return useContext(Context)!;
}

export function Atlas({
  en,
  today,
  children,
}: {
  en: boolean;
  today: string;
  children: ReactNode;
}) {
  const value = useStore(en, today);
  return (
    <Context.Provider value={value}>
      {children}
      {value.panel === "globe" && <GlobeDialog />}
    </Context.Provider>
  );
}
