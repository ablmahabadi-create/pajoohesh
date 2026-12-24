import type { Metadata } from "next";
import Link from "next/link";
import {
  Building2,
  CalendarDays,
  Database,
  FileText,
  GraduationCap,
  Landmark,
  Lightbulb,
  MapPin,
  RefreshCw,
  Search,
  Telescope,
} from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { StateNotice } from "@/components/StateNotice";
import { RetryButton } from "@/components/discovery/retry-button";
import { tr } from "../../catalog";
import { serverFetch } from "@/lib/server-api";

export const metadata: Metadata = {
  title: "پوشش داده‌ها | Data coverage",
};

type Counted = { count: number };

function countOf(data: unknown): number | null {
  if (Array.isArray(data)) return data.length;
  if (data && typeof data === "object" && "count" in data && typeof (data as Counted).count === "number") {
    return (data as Counted).count;
  }
  return null;
}

export default async function CoveragePage({ params }: PageProps<"/[lang]/coverage">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);

  const [opportunities, needs, conferences, organizations, countries, disciplines, programs, sources] =
    await Promise.all([
      serverFetch<unknown>("/opportunities/?page_size=1", { revalidate: 300 }),
      serverFetch<unknown>("/needs/?page_size=1", { revalidate: 300 }),
      serverFetch<unknown>("/conferences/?page_size=1", { revalidate: 300 }),
      serverFetch<unknown>("/organizations/?page_size=1", { revalidate: 300 }),
      serverFetch<unknown>("/countries/", { revalidate: 600 }),
      serverFetch<unknown>("/disciplines/", { revalidate: 600 }),
      serverFetch<unknown>("/programs/?page_size=1", { revalidate: 300 }),
      serverFetch<unknown>("/sources/?page_size=1", { revalidate: 300 }),
    ]);

  const rows = [
    {
      href: `/${lang}/opportunities`,
      Icon: FileText,
      label: t("فرصت‌های پژوهشی منتشرشده|Published research opportunities"),
      note: t("فراخوان‌ها، گرنت‌ها و فرصت‌های مطالعاتی|Calls, grants and fellowships"),
      value: opportunities.ok ? countOf(opportunities.data) : null,
    },
    {
      href: `/${lang}/needs`,
      Icon: Lightbulb,
      label: t("نیازهای پژوهشی منتشرشده|Published research needs"),
      note: t("مسئله‌ها و نیازهای اعلام‌شده سازمان‌ها|Problems and needs announced by organizations"),
      value: needs.ok ? countOf(needs.data) : null,
    },
    {
      href: `/${lang}/conferences`,
      Icon: Telescope,
      label: t("همایش‌های علمی منتشرشده|Published scientific conferences"),
      note: t("همایش‌های ملی و بین‌المللی|National and international conferences"),
      value: conferences.ok ? countOf(conferences.data) : null,
    },
    {
      href: `/${lang}/conferences/calendar`,
      Icon: CalendarDays,
      label: t("تقویم همایش‌ها|Conference calendar"),
      note: t("مهلت‌ها و رویدادهای همایش‌ها بر پایه تاریخ‌های ثبت‌شده|Conference deadlines and events from recorded dates"),
      value: null,
      hideCount: true,
    },
    {
      href: `/${lang}/atlas/organizations`,
      Icon: Building2,
      label: t("سازمان‌ها|Organizations"),
      note: t("حامیان، برگزارکنندگان و نهادهای پژوهشی|Sponsors, organizers and research bodies"),
      value: organizations.ok ? countOf(organizations.data) : null,
    },
    {
      href: `/${lang}/atlas/countries`,
      Icon: MapPin,
      label: t("کشورها|Countries"),
      note: t("کشورهای فعال در فهرست جغرافیایی|Active countries in the geography list"),
      value: countries.ok ? countOf(countries.data) : null,
    },
    {
      href: `/${lang}/atlas/disciplines`,
      Icon: GraduationCap,
      label: t("رشته‌های علمی|Disciplines"),
      note: t("درخت رشته‌ها برای دسته‌بندی|Discipline tree used for classification"),
      value: disciplines.ok ? countOf(disciplines.data) : null,
    },
    {
      href: `/${lang}/atlas/programs`,
      Icon: Landmark,
      label: t("برنامه‌های حمایتی|Support programs"),
      note: t("برنامه‌های چندساله و دوره‌های آن‌ها|Multi-year programs and their rounds"),
      value: programs.ok ? countOf(programs.data) : null,
    },
    {
      href: `/${lang}/sources`,
      Icon: Database,
      label: t("منابع اطلاعاتی عمومی|Public data sources"),
      note: t("منابع با اجازه نمایش عمومی|Sources marked for public visibility"),
      value: sources.ok ? countOf(sources.data) : null,
    },
  ];

  const failed = rows.filter((row) => !row.hideCount && row.value === null).length;
  const updated = new Intl.DateTimeFormat(en ? "en-GB" : "fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tehran",
  }).format(new Date());

  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("درباره پژوه‌نما|About"), href: `/${lang}/about` },
        { label: t("پوشش داده‌ها|Data coverage") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("شفافیت داده|Data transparency")}
        title={t("پوشش داده‌ها|Data coverage")}
        desc={t(
          "تعداد رکوردهای عمومی در هر بخش، خوانده‌شده به‌صورت زنده از API. رکوردهای پیش‌نویس، ردشده و بایگانی‌شده در این شمارش نیستند.|The number of public records in each section, read live from the API. Draft, rejected and archived records are not counted.",
        )}
        actions={
          <>
            <Link className="outline" href={`/${lang}/sources`}>
              {t("منابع اطلاعاتی|Data sources")}
            </Link>
            <Link className="outline" href={`/${lang}/methodology`}>
              {t("روش‌شناسی|Methodology")}
            </Link>
            <Link className="primary" href={`/${lang}/submit`}>
              {t("معرفی رکورد جدید|Suggest a record")}
            </Link>
          </>
        }
      />

      {failed > 0 && (
        <StateNotice
          tone="warning"
          icon={RefreshCw}
          title={t("شمارش برخی بخش‌ها در دسترس نیست|Some counts are unavailable")}
        >
          <p>
            {t(
              "API برای برخی بخش‌ها پاسخ نداد. عددهای موجود واقعی هستند و مقدار «در دسترس نیست» جای داده ساختگی می‌نشیند.|The API did not answer for some sections. The numbers shown are real, and “Unavailable” is used instead of invented data.",
            )}
          </p>
          <div className="actions">
            <RetryButton en={en} />
          </div>
        </StateNotice>
      )}

      <div className="grid coverage-grid">
        {rows.map(({ href, Icon, label, note, value, hideCount }) => (
          <Link className="card atlas-card coverage-card" key={href} href={href}>
            <span className="badge">
              <Icon size={15} aria-hidden="true" />
              {hideCount
                ? t("نمایش تقویم|Open calendar")
                : value === null
                  ? t("در دسترس نیست|Unavailable")
                  : value.toLocaleString(en ? "en" : "fa-IR")}
            </span>
            <h2>{label}</h2>
            <p>{note}</p>
            <span className="more">
              {t("مشاهده|View")} <Search size={15} aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>

      <section className="panel content-cta">
        <h2 className="panel-title">{t("این عددها چگونه محاسبه می‌شوند؟|How are these numbers calculated?")}</h2>
        <ul className="content-list">
          <li>
            {t("هر عدد از فیلد count پاسخ API عمومی همان بخش خوانده می‌شود؛ هیچ عدد ثابتی در صفحه ذخیره نشده است.|Each number comes from the count field of that section's public API response; no number is hard-coded in the page.")}
          </li>
          <li>
            {t("فقط رکوردهای منتشرشده در API عمومی برمی‌گردند؛ پیش‌نویس‌ها و بایگانی‌شده‌ها شمرده نمی‌شوند.|Only published records are returned by the public API; drafts and archived records are not counted.")}
          </li>
          <li>
            {t("شمارش‌ها تا ۵ دقیقه (و فهرست کشورها و رشته‌ها تا ۱۰ دقیقه) روی سرور نگه داشته می‌شوند.|Counts are cached on the server for up to 5 minutes (countries and disciplines for up to 10 minutes).")}
          </li>
        </ul>
        <p className="muted">
          {t("زمان خواندن این صفحه|This page was read at")}: <bdi>{updated}</bdi>
        </p>
      </section>
    </PageShell>
  );
}
