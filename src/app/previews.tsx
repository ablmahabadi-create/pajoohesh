import Link from "next/link";
import { CalendarDays, Library, Telescope } from "lucide-react";
import {
  buildQuery,
  localizeTitle,
  type ConferenceListItem,
  type OpportunityListItem,
  type Paginated,
} from "@/lib/api";
import { serverFetch } from "@/lib/server-api";
import { ConferenceCard } from "@/components/conferences/conference-card";
import { tr } from "./catalog";
import { Arrow } from "./navigation";

/** R08: up to three upcoming published conferences from the real API. */
export async function Conferences({ lang, preview = false }: { lang: string; preview?: boolean }) {
  const en = lang === "en";
  const t = tr(en);
  const result = await serverFetch<Paginated<ConferenceListItem>>(
    `/conferences/${buildQuery({ collection: "upcoming", page_size: 3, ordering: "start_date" })}`,
    { revalidate: 60 },
  );
  const records = result.ok ? result.data.results.slice(0, 3) : [];
  return (
    <section id="conferences">
      <div className="line">
        <h2><Telescope />{t("همایش‌های آینده|Upcoming conferences")}</h2>
        {preview && <Link className="more" href={`/${lang}/conferences`}>
          {t("مشاهده همه|View all")} <Arrow />
        </Link>}
      </div>
      {!result.ok ? (
        <p className="muted" role="status">
          {result.status === 0
            ? t("اتصال به سامانه برقرار نشد. همایش‌های آینده فعلاً در دسترس نیستند.|Could not connect to the service. Upcoming conferences are temporarily unavailable.")
            : t("خطا در دریافت همایش‌ها از سامانه.|The service returned an error while loading conferences.")}
          {" "}
          {result.status > 0 && <span className="ltr-inline">({result.status})</span>}
        </p>
      ) : records.length === 0 ? (
        <p className="muted" role="status">
          {t("هنوز همایش آینده‌ای منتشر نشده است. پس از انتشار تحریریه، همایش‌ها همین‌جا نمایش داده می‌شوند.|No upcoming conferences have been published yet. Published conferences will appear here.")}
        </p>
      ) : (
        <>
          <div className="conf-grid conf-grid--compact">
            {records.map((item) => (
              <ConferenceCard key={item.id} item={item} lang={lang} compact />
            ))}
          </div>
          <p className="muted conf-foot-note">
            <CalendarDays size={14} aria-hidden="true" />{" "}
            <Link href={`/${lang}/conferences/calendar`}>
              {t("تقویم کامل همایش‌ها و مهلت‌ها|Full conferences and deadlines calendar")}
            </Link>
          </p>
        </>
      )}
    </section>
  );
}

export async function Previews({ lang }: { lang: string }) {
  const t = tr(lang === "en");
  const result = await serverFetch<Paginated<OpportunityListItem>>(
    "/opportunities/?page_size=3&ordering=-publication_date",
    { revalidate: 60 },
  );
  const records = result.ok ? result.data.results.slice(0, 3) : [];
  return (
    <>
      <section id="featured">
        <div className="line">
          <h2><Library />{t("فرصت‌های پژوهشی منتخب|Featured opportunities")}</h2>
          <Link className="more" href={`/${lang}/opportunities`}>
            {t("مشاهده همه|View all")} <Arrow />
          </Link>
        </div>
        {!result.ok ? (
          <p className="muted" role="status">
            {result.status === 0
              ? t("اتصال به سامانه برقرار نشد. فرصت‌های منتخب فعلاً در دسترس نیستند.|Could not connect to the service. Featured opportunities are temporarily unavailable.")
              : t("خطا در دریافت فرصت‌ها از سامانه.|The service returned an error while loading opportunities.")}
            {" "}
            {result.status > 0 && <span className="ltr-inline">({result.status})</span>}
          </p>
        ) : records.length === 0 ? (
          <p className="muted" role="status">
            {t("هنوز فرصتی منتشر نشده است.|No opportunities have been published yet.")}
          </p>
        ) : (
          <div className="grid">
            {records.map((item) => (
              <article className="card" key={item.id}>
                <h3>
                  <Link href={`/${lang}/opportunities/${item.id}/${item.slug || "detail"}`}>
                    {localizeTitle(item, lang)}
                  </Link>
                </h3>
                {item.program_name && <p>{item.program_name}</p>}
              </article>
            ))}
          </div>
        )}
      </section>
      <Conferences lang={lang} preview />
    </>
  );
}
