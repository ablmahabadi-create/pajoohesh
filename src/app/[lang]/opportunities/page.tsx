import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Filter, Search, SearchX } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { OpportunityCard } from "@/components/opportunity-card";
import { tr } from "../../catalog";
import {
  buildQuery,
  listResults,
  localizeTitle,
  type Country,
  type Discipline,
  type OpportunityListItem,
  type Paginated,
} from "@/lib/api";
import { serverFetch } from "@/lib/server-api";
import { COLLECTION_TYPES, TYPE_GROUPS, label } from "@/lib/labels";

export const metadata: Metadata = {
  title: "فرصت‌های پژوهشی | Research opportunities",
};

const ORDERINGS = [
  { value: "-publication_date", fa: "جدیدترین", en: "Newest" },
  { value: "-next_required_deadline", fa: "نزدیک‌ترین مهلت", en: "Closing soon" },
  { value: "original_title", fa: "عنوان (الفبا)", en: "Title (A–Z)" },
  { value: "-maximum_amount", fa: "بیشترین مبلغ", en: "Highest funding" },
];

const COLLECTIONS = [
  { value: "", fa: "همه وضعیت‌ها", en: "All statuses" },
  { value: "open", fa: "باز", en: "Open" },
  { value: "upcoming", fa: "به‌زودی", en: "Upcoming" },
  { value: "rolling", fa: "بدون مهلت ثابت", en: "Rolling" },
  { value: "closed", fa: "بسته‌شده", en: "Closed" },
];

const TYPE_OPTIONS = [
  { value: "", fa: "همه انواع", en: "All types" },
  ...Object.keys(TYPE_GROUPS).map((key) => ({
    value: key,
    fa: { grants: "گرنت‌ها", calls: "فراخوان‌ها", fellowships: "فلوشیپ‌ها", study: "فرصت‌های مطالعاتی", phd_postdoc: "دکتری و پسادکتری" }[key]!,
    en: { grants: "Grants", calls: "Calls & tenders", fellowships: "Fellowships", study: "Study visits", phd_postdoc: "PhD & postdoc" }[key]!,
  })),
];

export default async function OpportunitiesPage({
  params,
  searchParams,
}: PageProps<"/[lang]/opportunities">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const t = tr(en);
  const Arrow = en ? ArrowRight : ArrowLeft;
  const str = (key: string) =>
    typeof query[key] === "string" ? (query[key] as string) : "";

  const q = str("q");
  const country = str("country");
  const discipline = str("discipline");
  const collection = str("collection_type");
  const typeGroup = str("type");
  const typeValues = TYPE_GROUPS[typeGroup];
  const closing = Math.max(0, Math.min(365, Math.floor(Number(str("closing")) || 0)));
  const ordering = str("ordering") || "-publication_date";
  const page = Math.max(1, Number(str("page") || "1") || 1);

  const [result, countriesRes, disciplinesRes] = await Promise.all([
    serverFetch<Paginated<OpportunityListItem>>(
      `/opportunities/${buildQuery({
        search: q,
        opportunity_type: typeValues,
        collection_type: collection,
        country,
        discipline,
        ordering,
        page,
        deadline_before: closing
          ? new Date(Date.now() + closing * 86400000).toISOString()
          : "",
      })}`,
      { revalidate: closing || typeValues ? 0 : 60 },
    ),
    serverFetch<Paginated<Country> | Country[]>(`/countries/${buildQuery({ page_size: 300 })}`, {
      revalidate: 600,
    }),
    serverFetch<Paginated<Discipline> | Discipline[]>(`/disciplines/${buildQuery({ page_size: 200 })}`, {
      revalidate: 600,
    }),
  ]);

  const countries = countriesRes.ok ? listResults(countriesRes.data) : [];
  const disciplines = disciplinesRes.ok ? listResults(disciplinesRes.data) : [];
  const pageSize = 20;
  const totalPages = result.ok ? Math.max(1, Math.ceil(result.data.count / pageSize)) : 1;
  const pageHref = (target: number) =>
    `/${lang}/opportunities/${buildQuery({
      q,
      country,
      discipline,
      collection_type: collection,
      type: typeGroup,
      closing: closing ? String(closing) : "",
      ordering: ordering === "-publication_date" ? "" : ordering,
      page: target === 1 ? "" : target,
    })}`;
  const hasFilters = Boolean(q || country || discipline || collection || typeValues || closing);

  return (
    <PageShell
      lang={lang}
      crumbs={[{ label: t("فرصت‌های پژوهشی|Opportunities") }]}
    >
      <PageHead
        en={en}
        eyebrow={t("کشف|Discovery")}
        title={t("فرصت‌های پژوهشی|Research opportunities")}
        desc={t(
          "گرنت‌ها، فراخوان‌ها، فلوشیپ‌ها و فرصت‌های مطالعاتی منتشرشده را جست‌وجو کنید و با کشور، حوزه و مهلت محدودشان کنید.|Search published grants, calls, fellowships and study visits, and narrow them down by country, field and deadline.",
        )}
        actions={
          <Link className="outline" href={`/${lang}/opportunities/advanced`}>
            <Filter size={16} />
            {t("جست‌وجوی پیشرفته|Advanced search")}
          </Link>
        }
      />

      <form className="filter-bar" method="get" role="search">
        <div className="filter-field grow">
          <label htmlFor="q">{t("جست‌وجو|Search")}</label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder={t("عنوان، موضوع، سازمان یا کشور…|Title, topic, organization or country…")}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="type">{t("نوع فرصت|Type")}</label>
          <select id="type" name="type" defaultValue={typeGroup}>
            {TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {en ? option.en : option.fa}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="collection_type">{t("وضعیت|Status")}</label>
          <select id="collection_type" name="collection_type" defaultValue={collection}>
            {COLLECTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {en ? option.en : option.fa}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="country">{t("کشور|Country")}</label>
          <select id="country" name="country" defaultValue={country}>
            <option value="">{t("همه کشورها|All countries")}</option>
            {countries.map((item) => (
              <option key={item.iso_code} value={item.iso_code}>
                {en ? item.name_en : item.name_fa}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="discipline">{t("حوزه|Discipline")}</label>
          <select id="discipline" name="discipline" defaultValue={discipline}>
            <option value="">{t("همه حوزه‌ها|All disciplines")}</option>
            {disciplines.map((item) => (
              <option key={item.id} value={item.id}>
                {en ? item.name_en : item.name_fa}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="ordering">{t("مرتب‌سازی|Sort by")}</label>
          <select id="ordering" name="ordering" defaultValue={ordering}>
            {ORDERINGS.map((option) => (
              <option key={option.value} value={option.value}>
                {en ? option.en : option.fa}
              </option>
            ))}
          </select>
        </div>
        <button className="primary" type="submit">
          <Search size={17} />
          {t("اعمال|Apply")}
        </button>
        {hasFilters && (
          <Link className="outline" href={`/${lang}/opportunities`}>
            <Filter size={16} />
            {t("پاک کردن|Clear")}
          </Link>
        )}
      </form>

      {!result.ok ? (
        <div className="notice" role="alert">
          <strong>{t("API در دسترس نیست|API unavailable")}</strong>
          <p>
            {t(
              "دریافت داده واقعی ممکن نشد. اجرا بودن بک‌اند و تنظیم API_BASE_URL را بررسی کنید.|We could not load real data. Check that the backend is running and API_BASE_URL is set.",
            )}
          </p>
          <p className="muted">{result.message}</p>
        </div>
      ) : result.data.results.length === 0 ? (
        <div className="notice" role="status">
          <strong>
            <SearchX size={17} /> {t("نتیجه‌ای یافت نشد|No results")}
          </strong>
          <p>
            {t(
              "عبارت دیگری را امتحان کنید یا فیلترها را پاک کنید. اگر فراخوانی می‌شناسید، از دکمه «ثبت فراخوان» معرفی کنید.|Try a different query or clear the filters. If you know a call, suggest it via the “Add a call” button.",
            )}
          </p>
          <div className="actions">
            {hasFilters && (
              <Link className="outline" href={`/${lang}/opportunities`}>
                {t("پاک کردن فیلترها|Clear filters")}
              </Link>
            )}
            <Link className="outline" href={`/${lang}/submit`}>
              {t("ثبت فراخوان|Add a call")}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="result-bar">
            <p className="muted" role="status">
              {en
                ? `${result.data.count.toLocaleString("en")} opportunities · page ${page} of ${totalPages}`
                : `${result.data.count.toLocaleString("fa-IR")} فرصت · صفحه ${page.toLocaleString("fa-IR")} از ${totalPages.toLocaleString("fa-IR")}`}
            </p>
            {closing > 0 && (
              <span className="badge">
                {t("مهلت تا|Deadline within")} {closing.toLocaleString(en ? "en" : "fa-IR")} {t("روز|days")}
              </span>
            )}
            {typeValues && (
              <span className="badge">{label(COLLECTION_TYPES, typeGroup, en) || ""}</span>
            )}
            <Link className="outline sm" href={`/${lang}/needs`}>
              {t("نیازهای پژوهشی|Research needs")}
              <Arrow size={15} />
            </Link>
          </div>
          <div className="grid">
            {result.data.results.map((item) => (
              <OpportunityCard item={item} lang={lang} key={item.id} />
            ))}
          </div>
          <nav className="pager" aria-label={t("صفحه‌بندی|Pagination")}>
            {result.data.previous && (
              <Link className="outline" href={pageHref(Math.max(1, page - 1))}>
                {t("قبلی|Previous")}
              </Link>
            )}
            {result.data.next && (
              <Link className="outline" href={pageHref(page + 1)}>
                {t("بعدی|Next")}
              </Link>
            )}
          </nav>
        </>
      )}
    </PageShell>
  );
}
