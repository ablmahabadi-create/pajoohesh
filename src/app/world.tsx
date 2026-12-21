import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Expand, Minus, Plus, RotateCcw } from "lucide-react";
import { countries, flags, unique } from "./catalog";
import { useAtlas } from "./state";
import type { mountGlobe, Region } from "./globe";

export function HeroGlobe() {
  return <World hero />;
}

export default function World({ hero = false }: { hero?: boolean }) {
  const { items, t, num, run, en, query, open, globeRegion, setGlobeRegion } = useAtlas();
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<ReturnType<typeof mountGlobe> | null>(null);
  const [regions, setRegions] = useState<Region[]>([]);
  const iso = globeRegion || flags[Number(query.country)] || "ir";
  const [preview, hover] = useState<Region>();
  const [status, setStatus] = useState("loading");
  const selected = regions.find(region => region.code === iso || region.iso === iso);
  const country = flags.indexOf(selected?.iso || iso);
  const list = items.filter(item => item.country === country && item.left >= 0);
  useEffect(() => {
    const abort = new AbortController();
    async function start() {
      const response = await fetch("/regions.json", { signal: abort.signal });
      const data: Region[] = (await response.json() as Region[]).map(region =>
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
      view.current = mountGlobe(canvas.current!, data, region => {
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
  const live = status === "ready";
  if (hero) return (
    <div className="planet">
      <canvas ref={canvas} hidden={!live} aria-label={t("کره را بچرخانید و کشور را انتخاب کنید|Rotate and select a country")} />
      {!live && <Image src="/earth.webp" unoptimized width={840} height={840} alt="" />}
      {preview && <strong>{t(preview.name)}</strong>}
      <button onClick={() => open("globe")}>
        <Expand size={18} />
        {t(live ? "انتخاب کشور روی کره |Select a country · " : "فهرست کشورها|Country list")}
        {live && selected && <b>{t(selected.name)}</b>}
      </button>
    </div>
  );
  return (
    <div className="explorer">
      <div className="world">
        <canvas ref={canvas} hidden={!live} aria-label={t("کرهٔ تعاملی زمین|Interactive globe")} />
        {!live && <Image src="/earth.webp" width={420} height={420} alt="" unoptimized />}
        {preview && <strong>{t(preview.name)}</strong>}
        {live && <div className="orbit-tools">
          <button aria-label={t("بزرگ‌نمایی|Zoom in")} onClick={() => view.current?.zoom(1.5)}><Plus /></button>
          <button aria-label={t("کوچک‌نمایی|Zoom out")} onClick={() => view.current?.zoom(1 / 1.5)}><Minus /></button>
          <button aria-label={t("بازگشت به کشور انتخابی|Recenter")} onClick={() => {
            view.current?.zoom(0);
            if (selected) view.current?.focus(selected);
          }}><RotateCcw /></button>
        </div>}
      </div>
      <div className="stack destinations">
        <small>{t(live ? "کره را بچرخانید و روی کشور بزنید.|Drag to rotate. Tap a country to select it." :
          status === "loading" ? "در حال آماده‌سازی نقشه…|Loading map…" :
          "نمای سه‌بعدی در دسترس نیست. از فهرست انتخاب کنید.|3D unavailable. Choose from the list.")}</small>
        {regions.length > 0 && <select aria-label={t("انتخاب کشور|Choose country")} value={selected?.code}
          onChange={event => setGlobeRegion(event.target.value)}>
          {regions.map(region => <option key={region.code} value={region.code}>{t(region.name)}</option>)}
        </select>}
        <div aria-live="polite">
          <h3>{t(countries[country] ?? selected?.name ?? "…")}</h3>
          {(selected || country >= 0) && <p>{list.length ? <>{num(list.length)} {t("فرصت فعال|open calls")} · {num(unique(list, "org"))} {t("حامی|sponsors")}</> :
            t("برای این کشور فرصت فعالی ثبت نشده است.|No active calls for this country.")}</p>}
        </div>
        <button className="primary" disabled={!list.length}
          onClick={() => run({ country: String(country), all: "1" })}>
          {t("مشاهده فرصت‌ها|View opportunities")}
        </button>
        <small>{t("کشورهای دارای فرصت فعال|Countries with open calls")}</small>
        <div className="tags">
          {countries.map((name, index) => items.some(item => item.country === index && item.left >= 0) && (
            <button key={name} aria-pressed={index === country} onClick={() => {
              setGlobeRegion(flags[index]);
              if (selected && index === country) view.current?.focus(selected);
            }}>
              <Image src={"/" + flags[index] + ".svg"} width={20} height={15} alt="" />
              {t(name)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
