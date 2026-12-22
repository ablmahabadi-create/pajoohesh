import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Filter, Search, SearchX } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { OpportunityCard } from "@/components/opportunity-card";
import { tr } from "../../../catalog";
import {
  buildQuery,
  listResults,
  type Country,
  type Discipline,
  type OpportunityListItem,
  type Paginated,
} from "@/lib/api";
import { serverFetch } from "@/lib/server-api";
import { ACCEPTANCE_STATUSES, COLLECTION_TYPES, OPPORTUNITY_TYPES, label } from "@/lib/labels";

export const metadata: Metadata = {
  title: "جست‌وجوی پیشرفته | Advanced search",
};

const ORDERINGS = [
  { value: "-publication_date", fa: "جدیدترین", en: "Newest" },
  { value: "-next_required_deadline", fa: "نزدیک‌ترین مهلت", en: "Closing soon" },
  { value: "original_title", fa: "عنوان (الفبا)", en: "Title (A–Z)" },
  { value: "-maximum_amount", fa: "بیشترین مبلغ", en: "Highest funding" },
];

const COLLECTIONS = ["", "open", "upcoming", "rolling", "closed", "archived"];

export default async function AdvancedSearchPage({
  params,
  searchParams,
}: PageProps<"/[lang]/opportunities/advanced">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const t = tr(en);
  const str = (key: string) =>
    typeof query[key] === "string" ? (query[key] as string) : "";

  const q = str("q");
  const opportunityType = str("opportunity_type");
  const collection = str("collection_type");
  const acceptance = str("acceptance_status");
  const country = str("country");
  const discipline = str("discipline");
  const deadlineAfter = str("deadline_after");
  const deadlineBefore = str("deadline_before");
  const minAmount = str("min_amount");
  const maxAmount = str("max_amount");
  const ordering = str("ordering") || "-publication_date";
  const page = Math.max(1, Number(str("page") || "1") || 1);
  const searched =
    q || opportunityType || collection || acceptance || country || discipline ||
    deadlineAfter || deadlineBefore || minAmount || maxAmount;

  const [result, countriesRes, disciplinesRes] = await Promise.all([
    serverFetch<Paginated<OpportunityListItem>>(
      `/opportunities/${buildQuery({
        search: q,
        opportunity_type: opportunityType || "",
        collection_type: collection,
        acceptance_status: acceptance,
        country,
        discipline,
        deadline_after: deadlineAfter ? `${deadlineAfter}T00:00:00` : "",
        deadline_before: deadlineBefore ? `${deadlineBefore}T23:59:59` : "",
        min_amount: minAmount,
        max_amount: maxAmount,
        ordering,
        page,
      })}`,
      { revalidate: searched ? 0 : 60 },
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
    `/${lang}/opportunities/advanced/${buildQuery({
      q,
      opportunity_type: opportunityType,
      collection_type: collection,
      acceptance_status: acceptance,
      country,
      discipline,
      deadline_after: deadlineAfter,
      deadline_before: deadlineBefore,
      min_amount: minAmount,
      max_amount: maxAmount,
      ordering: ordering === "-publication_date" ? "" : ordering,
      page: target === 1 ? "" : target,
    })}`;

  const typeValues = Object.entries(OPPORTUNITY_TYPES);

  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("فرصت‌های پژوهشی|Opportunities"), href: `/${lang}/opportunities` },
        { label: t("جست‌وجوی پیشرفته|Advanced search") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("کشف|Discovery")}
        title={t("جست‌وجوی پیشرفته|Advanced search")}
        desc={t(
          "جست‌وجوی دقیق‌تر فرصت‌ها با نوع، وضعیت پذیرش، بازه مهلت و بازه مبلغ حمایت.|A finer-grained search over opportunities by type, acceptance status, deadline range and funding range.",
        )}
        actions={
          <Link className="outline" href={`/${lang}/opportunities`}>
            {t("جست‌وجوی ساده|Simple search")}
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
          <label htmlFor="opportunity_type">{t("نوع فرصت|Opportunity type")}</label>
          <select id="opportunity_type" name="opportunity_type" defaultValue={opportunityType}>
            <option value="">{t("همه انواع|All types")}</option>
            {typeValues.map(([value, names]) => (
              <option key={value} value={value}>
                {en ? names.split("|")[1] : names.split("|")[0]}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="collection_type">{t("مجموعه|Collection")}</label>
          <select id="collection_type" name="collection_type" defaultValue={collection}>
            {COLLECTIONS.map((value) => (
              <option key={value} value={value}>
                {value ? label(COLLECTION_TYPES, value, en) : t("همه|All")}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="acceptance_status">{t("وضعیت پذیرش|Acceptance")}</label>
          <select id="acceptance_status" name="acceptance_status" defaultValue={acceptance}>
            <option value="">{t("همه وضعیت‌ها|All statuses")}</option>
            {Object.entries(ACCEPTANCE_STATUSES).map(([value, names]) => (
              <option key={value} value={value}>
                {en ? names.split("|")[1] : names.split("|")[0]}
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
          <label htmlFor="deadline_after">{t("مهلت از|Deadline from")}</label>
          <input id="deadline_after" name="deadline_after" type="date" defaultValue={deadlineAfter} />
        </div>
        <div className="filter-field">
          <label htmlFor="deadline_before">{t("مهلت تا|Deadline until")}</label>
          <input id="deadline_before" name="deadline_before" type="date" defaultValue={deadlineBefore} />
        </div>
        <div className="filter-field">
          <label htmlFor="min_amount">{t("حداقل مبلغ|Minimum amount")}</label>
          <input id="min_amount" name="min_amount" type="number" min="0" defaultValue={minAmount} />
        </div>
        <div className="filter-field">
          <label htmlFor="max_amount">{t("حداکثر مبلغ|Maximum amount")}</label>
          <input id="max_amount" name="max_amount" type="number" min="0" defaultValue={maxAmount} />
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
          {t("جست‌وجو|Search")}
        </button>
        {searched && (
          <Link className="outline" href={`/${lang}/opportunities/advanced`}>
            <Filter size={16} />
            {t("پاک کردن|Clear")}
          </Link>
        )}
      </form>

      {!result.ok ? (
        <div className="notice" role="alert">
          <strong>{t("API در دسترس نیست|API unavailable")}</strong>
          <p>{result.message}</p>
        </div>
      ) : !searched ? (
        <div className="notice" role="status">
          <strong>{t("برای شروع، فیلترها را تنظیم کنید|Set filters to begin")}</strong>
          <p>
            {t(
              "می‌توانید همه فیلترها را خالی بگذارید و همه فرصت‌های منتشرشده را ببینید.|You can also leave every filter empty to browse all published opportunities.",
            )}
          </p>
        </div>
      ) : result.data.results.length === 0 ? (
        <div className="notice" role="status">
          <strong>
            <SearchX size={17} /> {t("نتیجه‌ای یافت نشد|No results")}
          </strong>
          <p>{t("فیلترهای کمتری امتحان کنید.|Try fewer filters.")}</p>
        </div>
      ) : (
        <>
          <div className="result-bar">
            <p className="muted" role="status">
              {en
                ? `${result.data.count.toLocaleString("en")} opportunities · page ${page} of ${totalPages}`
                : `${result.data.count.toLocaleString("fa-IR")} فرصت · صفحه ${page.toLocaleString("fa-IR")} از ${totalPages.toLocaleString("fa-IR")}`}
            </p>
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
