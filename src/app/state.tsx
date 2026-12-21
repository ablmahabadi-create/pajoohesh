"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { Scale, X } from "lucide-react";
import { catalog, filter, tr, Filters } from "./catalog";
const Panel = dynamic(() => import("./panel"), {
  ssr: false,
  loading: () => (
    <div role="status" className="spinner">
      …
    </div>
  ),
});
export type Watch = {
  name: string;
  query: Filters;
  event: string;
  period: string;
  created: string;
};
const initial = {
  saved: [] as string[],
  compare: [] as string[],
  recent: [] as string[],
  viewed: [] as string[],
  watches: [] as Watch[],
  drafts: [] as string[],
  reminders: {} as Record<string, string>,
  folders: {} as Record<string, string[]>,
  interest: "",
  name: "",
  read: "",
};
type Personal = typeof initial;
function useStore(en: boolean, today: string) {
  const [data, setData] = useState(initial),
    [query, setQuery] = useState<Filters>({}),
    [draft, setDraft] = useState<Filters>({}),
    [panel, open] = useState(""),
    [globeRegion, setGlobeRegion] = useState(""),
    [message, toast] = useState(""),
    [theme, setTheme] = useState("system"),
    [ready, setReady] = useState(false);
  const t = tr(en),
    items = useMemo(() => catalog(today), [today]),
    num = (n: number) => n.toLocaleString(en ? "en" : "fa");
  const results = filter(items, query, data.saved, data.interest);
  const alerts = items.filter(
    (i) =>
      (data.reminders[i.id] && data.reminders[i.id] <= today) ||
      (data.saved.includes(i.id) && i.left >= 0 && i.left <= 14),
  );
  const unread = data.read === today ? 0 : alerts.length;
  function update(change: Partial<Personal>) {
    setData((d) => ({ ...d, ...change }));
  }
  function reset() {
    setData(initial);
    setTheme("system");
    open("");
  }
  function toggle(key: "saved" | "compare", id: string) {
    const list = data[key],
      remove = list.includes(id);
    if (!remove && key === "compare" && list.length >= 4)
      return toast(t("حداکثر چهار فرصت|Up to four opportunities"));
    update({ [key]: remove ? list.filter((x) => x !== id) : [id, ...list] });
    toast(
      remove
        ? t("حذف شد|Removed")
        : key === "saved"
          ? t("ذخیره شد|Saved")
          : t("به مقایسه اضافه شد|Added to comparison"),
    );
  }
  function visit(id: string) {
    update({ viewed: [id, ...data.viewed.filter((x) => x !== id)] });
    open(id);
  }
  function run(f: Filters, record = false) {
    const clean = Object.fromEntries(
      Object.entries(f).filter(([, v]) => v !== ""),
    );
    if (record && clean.q?.trim())
      update({
        recent: [clean.q, ...data.recent.filter((x) => x !== clean.q)].slice(
          0,
          8,
        ),
      });
    setQuery(clean);
    open("");
    const params = new URLSearchParams(clean);
    history.pushState(
      {},
      "",
      location.pathname + (params.size ? "?" + params : "") + "#results",
    );
    requestAnimationFrame(() =>
      document.getElementById("results")?.scrollIntoView(),
    );
  }
  useEffect(() => {
    function sync() {
      setQuery(Object.fromEntries(new URLSearchParams(location.search)));
      open("");
    }
    const timer = window.setTimeout(() => {
      sync();
      try {
        setData({
          ...initial,
          ...JSON.parse(localStorage.getItem("atlas-data") || "{}"),
        });
        setTheme(localStorage.getItem("atlas-theme") || "system");
      } catch {}
      setReady(true);
    }, 0);
    window.addEventListener("popstate", sync);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  useEffect(() => {
    if (ready) {
      document.documentElement.dataset.theme = theme;
      try {
        localStorage.setItem("atlas-data", JSON.stringify(data));
        localStorage.setItem("atlas-theme", theme);
      } catch {
        queueMicrotask(() =>
          toast(en ? "Storage unavailable" : "ذخیره‌سازی در دسترس نیست"),
        );
      }
    }
  }, [data, theme, ready, en]);
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => toast(""), 2200);
      return () => clearTimeout(timer);
    }
  }, [message]);
  return {
    t,
    en,
    num,
    today,
    items,
    data,
    update,
    toggle,
    visit,
    reset,
    query,
    run,
    results,
    panel,
    globeRegion,
    setGlobeRegion,
    draft,
    setDraft,
    open,
    toast,
    message,
    theme,
    setTheme,
    alerts,
    unread,
    ready,
  };
}
const Context = createContext<ReturnType<typeof useStore> | null>(null);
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
  const value = useStore(en, today),
    { panel, message, t, num, open, data, update } = value;
  return (
    <Context.Provider value={value}>
      {children}
      {panel && <Panel key={panel} />}
      {!!data.compare.length && !panel && (
        <div className="compare">
          <button onClick={() => open("compare")}>
            <Scale />
            {t("مقایسه|Compare")} ({num(data.compare.length)})
          </button>
          <button
            aria-label={t("پاک کردن مقایسه|Clear comparison")}
            onClick={() => update({ compare: [] })}
          >
            <X />
          </button>
        </div>
      )}
      <div role="status" className={message ? "toast" : ""}>
        {message}
      </div>
    </Context.Provider>
  );
}
