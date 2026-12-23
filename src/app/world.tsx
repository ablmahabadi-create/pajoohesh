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
  const iso = globeRegion || (query.country ? flags[Number(query.country)] : '') || 'ir';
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
  const [flat, setFlat] = useState(false);
  const [summary, setSummary] = useState<{iso:string; count:number|null}>();
  const code = selected?.iso.toUpperCase();
  const lang = en ? 'en' : 'fa';
  useEffect(() => {
    if (hero || !code) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/${lang}/atlas-count?country=${encodeURIComponent(code)}`, {signal:controller.signal});
        const count = response.ok ? (await response.json()).count : null;
        if (!controller.signal.aborted) setSummary({iso:code,count});
      } catch {
        if (!controller.signal.aborted) setSummary({iso:code,count:null});
      }
    }, 180);
    return () => {clearTimeout(timer); controller.abort();};
  }, [hero,code,lang]);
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
  return (
    <div className="explorer">
      <div className="world">
        <canvas ref={canvas} hidden={!live} aria-label={t("کرهٔ تعاملی زمین|Interactive globe")} />
        {!live && <Image src="/atlas-globe.webp" width={420} height={420} alt="" unoptimized />}
        {preview && <strong>{t(preview.name)}</strong>}
        {live && !flat && <div className="orbit-tools">
          <button aria-label={t("بزرگ‌نمایی|Zoom in")} onClick={() => view.current?.zoom(1.5)}><Plus /></button>
          <button aria-label={t("کوچک‌نمایی|Zoom out")} onClick={() => view.current?.zoom(1 / 1.5)}><Minus /></button>
          <button aria-label={t("بازگشت به کشور انتخابی|Recenter")} onClick={() => {
            view.current?.zoom(0);
            if (selected) view.current?.focus(selected);
          }}><RotateCcw /></button>
        </div>}
      </div>
      <div className="stack destinations">
        {live && <button type="button" className="outline" aria-pressed={flat} onClick={() => {
          view.current?.unfold(!flat);
          setFlat(!flat);
          hover(undefined);
        }}>{t(flat ? 'بازگشت به کرهٔ سه‌بعدی|Back to globe' : 'باز کردن نقشهٔ گسترده|Unfold world map')}</button>}
        <small>{t(flat ? 'روی کشور مورد نظر بزنید.|Tap a country.' : live ? "کره را بچرخانید و روی کشور بزنید.|Drag to rotate. Tap a country to select it." :
          status === "loading" ? "در حال آماده‌سازی نقشه…|Loading map…" :
          "نمای سه‌بعدی در دسترس نیست. از فهرست انتخاب کنید.|3D unavailable. Choose from the list.")}</small>
        {regions.length > 0 && <select aria-label={t("انتخاب کشور|Choose country")} value={selected?.code}
          onChange={event => setGlobeRegion(event.target.value)}>
          {regions.map(region => <option key={region.code} value={region.code}>{t(region.name)}</option>)}
        </select>}
        <div aria-live="polite">
          <h3>{t(countries[country] ?? selected?.name ?? "…")}</h3>
          {code && <p>{!summary || summary.iso !== code ? t('در حال بررسی سامانه…|Checking listings…') : summary.count === null ? t('اتصال به سامانه برقرار نشد.|Listings unavailable.') : <>{num(summary.count)} {t('فرصت منتشرشده|published opportunities')}</>}</p>}
        </div>
        {code && <a className="primary" href={`/${lang}/opportunities?country=${encodeURIComponent(code)}`}>{t('فرصت‌های این کشور در سامانه|Browse published opportunities')}</a>}
        <small>{t('فهرست نمونهٔ محلی|Local sample catalog')}</small>
        <button className="outline" disabled={!list.length}
          onClick={() => run({ country: String(country), all: "1" })}>
          {num(list.length)} {t('فرصت نمونه|sample calls')} · {num(unique(list,'org'))} {t('حامی|sponsors')}
        </button>
        <small>{t("کشورهای فهرست نمونه|Countries in sample catalog")}</small>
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
