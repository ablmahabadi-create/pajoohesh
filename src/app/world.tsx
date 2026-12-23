"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Expand, Minus, Plus, RotateCcw } from "lucide-react";
import { useAtlas } from "./state";
import type { mountGlobe, Region } from "./globe";

export function HeroGlobe() {
  return <World hero />;
}

export default function World({ hero = false }: { hero?: boolean }) {
  const { t, en, open, globeRegion, setGlobeRegion } = useAtlas();
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<ReturnType<typeof mountGlobe> | null>(null);
  const [regions, setRegions] = useState<Region[]>([]);
  const [query, setQuery] = useState("");
  const container = useRef<HTMLDivElement>(null);
  const iso = globeRegion || "ir";
  const [preview, hover] = useState<Region>();
  const [status, setStatus] = useState("loading");
  const selected = regions.find((region) => region.code === iso || region.iso === iso);
  const visibleRegions = query.trim()
    ? regions.filter((region) =>
        t(region.name).toLowerCase().includes(query.trim().toLowerCase()) ||
        region.code.toLowerCase().includes(query.trim().toLowerCase()) ||
        region.iso.toLowerCase().includes(query.trim().toLowerCase()),
      )
    : regions;
  const lang = en ? "en" : "fa";
  const num = (n: number) => n.toLocaleString(en ? "en" : "fa-IR");

  useEffect(() => {
    const abort = new AbortController();
    async function start() {
      const response = await fetch("/regions.json", { signal: abort.signal });
      const data: Region[] = (await response.json() as Region[]).map((region) =>
        region.code === "ISR"
          ? { ...region, name: "رژیم صهیونیستی|Zionist regime" }
          : region,
      );
      if (abort.signal.aborted) return;
      const locale = en ? "en" : "fa";
      const names = new Intl.Collator(locale);
      data.sort((first, second) => names.compare(
        first.name.split("|")[+en], second.name.split("|")[+en],
      ));
      setRegions(data);
      if (!canvas.current?.getContext("webgl2", { alpha: true, antialias: true })) {
        setStatus("fallback");
        return;
      }
      const { mountGlobe } = await import("./globe");
      if (abort.signal.aborted) return;
      view.current = mountGlobe(canvas.current!, data, (region) => {
        setGlobeRegion(region.code);
        if (hero) open("globe");
      }, hover);
      setStatus("ready");
    }
    start().catch(() => {
      if (!abort.signal.aborted) setStatus("fallback");
    });
    return () => {
      abort.abort();
      view.current?.dispose();
      view.current = null;
    };
  }, [en, hero, open, setGlobeRegion]);

  useEffect(() => {
    if (selected) view.current?.focus(selected);
  }, [selected, status]);

  const [flat, setFlat] = useState(false);
  const [summary, setSummary] = useState<{ iso: string; count: number | null }>();
  const code = selected?.iso.toUpperCase();

  useEffect(() => {
    if (hero || !code) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/${lang}/atlas-count?country=${encodeURIComponent(code)}`, { signal: controller.signal });
        const count = response.ok ? (await response.json()).count : null;
        if (!controller.signal.aborted) setSummary({ iso: code, count });
      } catch {
        if (!controller.signal.aborted) setSummary({ iso: code, count: null });
      }
    }, 180);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [hero, code, lang]);

  const live = status === "ready";

  if (hero) return (
    <div className="planet">
      <canvas ref={canvas} hidden={!live} aria-label={t("کره را بچرخانید و کشور را انتخاب کنید|Rotate and select a country")} />
      {!live && <Image src="/atlas-globe.webp" unoptimized width={840} height={840} alt="" />}
      {preview && <strong>{t(preview.name)}</strong>}
      <button onClick={() => open("globe")}>
        <Expand size={18} />
        {t(live ? "انتخاب کشور روی کره |Select a country · " : "فهرست کشورها|Country list")}
        {live && selected && <b>{t(selected.name)}</b>}
      </button>
    </div>
  );

  function toggleFullscreen() {
    const element = container.current;
    if (!element) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.();
    } else {
      element.requestFullscreen?.();
    }
  }

  return (
    <div className="explorer" ref={container}>
      <div className="world">
        <canvas ref={canvas} hidden={!live} aria-label={t("کرهٔ تعاملی زمین|Interactive globe")} />
        {!live && <Image src="/atlas-globe.webp" width={420} height={420} alt="" unoptimized />}
        {preview && <strong>{t(preview.name)}</strong>}
        {live && !flat && <div className="orbit-tools">
          <button type="button" aria-label={t("بزرگ‌نمایی|Zoom in")} onClick={() => view.current?.zoom(1.5)}><Plus /></button>
          <button type="button" aria-label={t("کوچک‌نمایی|Zoom out")} onClick={() => view.current?.zoom(1 / 1.5)}><Minus /></button>
          <button type="button" aria-label={t("بازگشت به کشور انتخابی|Recenter")} onClick={() => {
            view.current?.zoom(0);
            if (selected) view.current?.focus(selected);
          }}><RotateCcw /></button>
          <button type="button" aria-label={t("تمام‌صفحه|Fullscreen")} onClick={toggleFullscreen}><Expand /></button>
        </div>}
      </div>
      <div className="stack destinations">
        {live && <button type="button" className="outline" aria-pressed={flat} onClick={() => {
          view.current?.unfold(!flat);
          setFlat(!flat);
          hover(undefined);
        }}>{t(flat ? "بازگشت به کرهٔ سه‌بعدی|Back to globe" : "باز کردن نقشهٔ گسترده|Unfold world map")}</button>}
        <small>{t(flat ? "روی کشور مورد نظر بزنید.|Tap a country." : live ? "کره را بچرخانید و روی کشور بزنید.|Drag to rotate. Tap a country to select it." :
          status === "loading" ? "در حال آماده‌سازی نقشه…|Loading map…" :
          "نمای سه‌بعدی در دسترس نیست. از فهرست انتخاب کنید.|3D unavailable. Choose from the list.")}</small>
        <small>{t("راهنما: کره را بکشید، روی کشور بزنید، از فهرست یا جست‌وجو انتخاب کنید، بزرگ‌نمایی و بازگشت را امتحان کنید.|Guide: drag the globe, tap a country, use search/list, try zoom and reset.")}</small>
        <input
          type="search"
          aria-label={t("جست‌وجوی کشور|Search country")}
          placeholder={t("نام یا کد کشور…|Country name or code…")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {visibleRegions.length > 0 && <select aria-label={t("انتخاب کشور|Choose country")} value={selected?.code || ""}
          onChange={(event) => setGlobeRegion(event.target.value)}>
          {visibleRegions.map((region) => <option key={region.code} value={region.code}>{t(region.name)}</option>)}
        </select>}
        <div aria-live="polite">
          <h3>{selected ? t(selected.name) : "…"}</h3>
          {code && <p>{!summary || summary.iso !== code ? t("در حال بررسی سامانه…|Checking listings…") : summary.count === null ? t("اتصال به سامانه برقرار نشد.|Listings unavailable.") : <>{num(summary.count)} {t("فرصت منتشرشده|published opportunities")}</>}</p>}
        </div>
        {code && <a className="primary" href={`/${lang}/opportunities?country=${encodeURIComponent(code)}`}>{t("فرصت‌های این کشور در سامانه|Browse published opportunities")}</a>}
        <a className="outline" href={`/${lang}/atlas/countries`}>{t("فهرست کامل کشورها|All countries in the atlas")}</a>
      </div>
    </div>
  );
}
