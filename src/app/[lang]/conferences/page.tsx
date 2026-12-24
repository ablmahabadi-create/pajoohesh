import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Filter,
  Grid2x2,
  List,
  RotateCcw,
  Search,
  SearchX,
  Telescope,
} from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { StateNotice } from "@/components/StateNotice";
import { ConferenceCard } from "@/components/conferences/conference-card";
import {
  buildQuery,
  listResults,
  type ConferenceListItem,
  type Country,
  type Discipline,
  type Facets,
  type Paginated,
} from "@/lib/api";
import { serverFetch } from "@/lib/server-api";
import { makeT } from "@/lib/discovery";
import { formatDateDual, tehranToday } from "@/lib/format";
import {
  ATTENDANCE_MODES,
  CONFERENCE_COLLECTIONS,
  CONFERENCE_EVENT_TYPES,
  CONFERENCE_ORDERINGS,
  CONFERENCE_SCOPES,
  INDEX_NAMES,
  confLabel,
} from "@/lib/conferences";

export const metadata: Metadata = {
  title: "همایش‌های علمی | Scientific conferences",
};

const PAGE_SIZE = 12;

type RawParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function ConferencesPage({
  params,
  searchParams,
}: PageProps<"/[lang]/conferences">) {
  const { lang } = await params;
  const raw = (await searchParams) as RawParams;
  const en = lang === "en";
  const t = makeT(en);
  const Arrow = en ? ArrowRight : ArrowLeft;
  const today = tehranToday();

  const q = first(raw.q).slice(0, 200);
  const collection = CONFERENCE_COLLECTIONS.some((row) => row.value === first(raw.collection))
    ? first(raw.collection)
    : "all";
  const scope = CONFERENCE_SCOPES[first(raw.scope)] ? first(raw.scope) : "";
  const mode = ATTENDANCE_MODES[first(raw.attendance_mode)] ? first(raw.attendance_mode) : "";
  const eventType = CONFERENCE_EVENT_TYPES[first(raw.event_type)] ? first(raw.event_type) : "";
  const country = first(raw.country);
  const discipline = first(raw.discipline);
  const organization = first(raw.organization);
  const index = INDEX_NAMES[first(raw.index)] ? first(raw.index) : "";
  const extended = first(raw.is_extended) === "true";
  const accepting = first(raw.accepting) === "papers" ? "papers" : "";
  const ordering = CONFERENCE_ORDERINGS.some((row) => row.value === first(raw.ordering))
    ? first(raw.ordering)
    : "start_date";
  const page = Math.max(1, Number(first(raw.page)) || 1);
  const view = first(raw.view) === "list" ? "list" : "grid";

  const apiParams = {
    q: undefined,
    search: q || undefined,
    collection: collection !== "all" ? collection : undefined,
    scope: scope || undefined,
    attendance_mode: mode || undefined,
    event_type: eventType || undefined,
    country: country || undefined,
    discipline: discipline || undefined,
    organization: organization || undefined,
    index: index || undefined,
    is_extended: extended ? "true" : undefined,
    accepting: accepting || undefined,
    ordering,
    page,
    page_size: PAGE_SIZE,
  };

  const [listRes, countriesRes, disciplinesRes] = await Promise.all([
    serverFetch<Paginated<ConferenceListItem> & { facets?: Facets }>(`/conferences/${buildQuery(apiParams)}`, {
      revalidate: 0,
    }),
    serverFetch<Country[] | { results: Country[] }>(`/countries/${buildQuery({ page_size: 300 })}`, {
      revalidate: 600,
    }),
    serverFetch<Discipline[] | { results: Discipline[] }>(
      `/disciplines/${buildQuery({ page_size: 300 })}`,
      { revalidate: 600 },
    ),
  ]);

  const items = listRes.ok ? listRes.data.results : [];
  const total = listRes.ok ? listRes.data.count : 0;
  const facets = listRes.ok ? listRes.data.facets : undefined;
  const countries = countriesRes.ok ? listResults(countriesRes.data as Paginated<Country> | Country[]) : [];
  const disciplines = disciplinesRes.ok ? listResults(disciplinesRes.data as Paginated<Discipline> | Discipline[]) : [];
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  function href(overrides: Record<string, string | number | undefined>): string {
    const params: Record<string, string | number | undefined> = {
      q: q || undefined,
      collection: collection !== "all" ? collection : undefined,
      scope: scope || undefined,
      attendance_mode: mode || undefined,
      event_type: eventType || undefined,
      country: country || undefined,
      discipline: discipline || undefined,
      organization: organization || undefined,
      index: index || undefined,
      is_extended: extended ? "true" : undefined,
      accepting: accepting || undefined,
      ordering: ordering !== "start_date" ? ordering : undefined,
      page: page > 1 ? page : undefined,
      view: view !== "grid" ? view : undefined,
      ...overrides,
    };
    const query = buildQuery(params);
    return `/${lang}/conferences${query}`;
  }

  const activeFilters: Array<{ label: string; remove: string }> = [];
  if (q) activeFilters.push({ label: `${t("جست‌وجو", "Search")}: ${q}`, remove: href({ q: undefined, page: undefined }) });
  if (collection !== "all") {
    const label = CONFERENCE_COLLECTIONS.find((row) => row.value === collection)?.label || collection;
    activeFilters.push({ label: t(label), remove: href({ collection: undefined, page: undefined }) });
  }
  if (scope) activeFilters.push({ label: confLabel(CONFERENCE_SCOPES, scope, en), remove: href({ scope: undefined, page: undefined }) });
  if (mode) activeFilters.push({ label: confLabel(ATTENDANCE_MODES, mode, en), remove: href({ attendance_mode: undefined, page: undefined }) });
  if (eventType) activeFilters.push({ label: confLabel(CONFERENCE_EVENT_TYPES, eventType, en), remove: href({ event_type: undefined, page: undefined }) });
  if (country) {
    const match = countries.find((row) => row.iso_code === country);
    const label = match ? (en ? match.name_en : match.name_fa) : country;
    activeFilters.push({ label: `${t("کشور", "Country")}: ${label}`, remove: href({ country: undefined, page: undefined }) });
  }
  if (discipline) {
    const match = disciplines.find((row) => String(row.id) === discipline);
    const label = match ? (en ? match.name_en : match.name_fa) : discipline;
    activeFilters.push({ label: `${t("رشته", "Discipline")}: ${label}`, remove: href({ discipline: undefined, page: undefined }) });
  }
  if (index) activeFilters.push({ label: `${t("نمایه", "Index")}: ${confLabel(INDEX_NAMES, index, en)}`, remove: href({ index: undefined, page: undefined }) });
  if (extended) activeFilters.push({ label: t("فقط تمدیدشده", "Extended only"), remove: href({ is_extended: undefined, page: undefined }) });
  if (accepting) activeFilters.push({ label: t("پذیرش مقاله باز", "Accepting papers"), remove: href({ accepting: undefined, page: undefined }) });

  return (
    <PageShell lang={lang} crumbs={[{ label: t("همایش‌های علمی|Scientific conferences") }]}>
      <PageHead
        en={en}
        eyebrow={t("کاوش|Discovery")}
        title={t("همایش‌های علمی|Scientific conferences")}
        desc={t(
          "همایش‌های ملی و بین‌المللی با مهلت‌های مستقل مقاله و ثبت‌نام، وضعیت شفاف نمایه‌ها و تقویم رویدادها.|National and international conferences with independent paper and registration deadlines, transparent indexing status and an events calendar.",
        )}
        actions={
          <>
            <Link className="outline" href={`/${lang}/conferences/calendar`}>
              <CalendarDays size={16} aria-hidden="true" />
              {t("نمای تقویمی|Calendar view")}
            </Link>
            <Link className="outline" href={href({ view: view === "list" ? undefined : "list", page: undefined })}>
              {view === "list" ? <Grid2x2 size={16} aria-hidden="true" /> : <List size={16} aria-hidden="true" />}
              {view === "list" ? t("نمای کارتی", "Card view") : t("نمای فهرستی", "List view")}
            </Link>
          </>
        }
      />

      <nav className="conf-tabs" aria-label={t("دسته‌بندی همایش‌ها|Conference categories")}>
        {CONFERENCE_COLLECTIONS.map((row) => (
          <Link
            key={row.value}
            href={href({ collection: row.value === "all" ? undefined : row.value, page: undefined })}
            className={`conf-tab${collection === row.value ? " is-active" : ""}`}
            aria-current={collection === row.value ? "page" : undefined}
          >
            {t(row.label)}
          </Link>
        ))}
      </nav>

      <form className="filter-bar conf-filter" method="get" action={`/${lang}/conferences`} role="search">
        {collection !== "all" && <input type="hidden" name="collection" value={collection} />}
        {organization && <input type="hidden" name="organization" value={organization} />}
        {view !== "grid" && <input type="hidden" name="view" value={view} />}
        <div className="filter-field grow">
          <label htmlFor="conf-q">{t("جست‌وجوی همایش|Search conferences")}</label>
          <input
            id="conf-q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder={t("عنوان، نام اختصاری، شهر یا محور…|Title, acronym, city or topic…")}
          />
        </div>
        <div className="filter-field">
          <label htmlFor="conf-scope">{t("دامنه", "Scope")}</label>
          <select id="conf-scope" name="scope" defaultValue={scope}>
            <option value="">{t("همه", "All")}</option>
            {Object.entries(CONFERENCE_SCOPES).map(([value, names]) => (
              <option key={value} value={value}>
                {confLabel({ [value]: names }, value, en)}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="conf-mode">{t("نحوه برگزاری", "Attendance")}</label>
          <select id="conf-mode" name="attendance_mode" defaultValue={mode}>
            <option value="">{t("همه", "All")}</option>
            {Object.keys(ATTENDANCE_MODES).map((value) => (
              <option key={value} value={value}>
                {confLabel(ATTENDANCE_MODES, value, en)}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="conf-type">{t("نوع رویداد", "Event type")}</label>
          <select id="conf-type" name="event_type" defaultValue={eventType}>
            <option value="">{t("همه", "All")}</option>
            {Object.keys(CONFERENCE_EVENT_TYPES).map((value) => (
              <option key={value} value={value}>
                {confLabel(CONFERENCE_EVENT_TYPES, value, en)}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="conf-country">{t("کشور", "Country")}</label>
          <select id="conf-country" name="country" defaultValue={country}>
            <option value="">{t("همه", "All")}</option>
            {countries.map((row) => (
              <option key={row.iso_code} value={row.iso_code}>
                {en ? row.name_en : row.name_fa}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="conf-discipline">{t("رشته علمی", "Discipline")}</label>
          <select id="conf-discipline" name="discipline" defaultValue={discipline}>
            <option value="">{t("همه", "All")}</option>
            {disciplines.map((row) => (
              <option key={row.id} value={row.id}>
                {en ? row.name_en : row.name_fa}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="conf-index">{t("نمایه علمی", "Indexing")}</label>
          <select id="conf-index" name="index" defaultValue={index}>
            <option value="">{t("همه", "All")}</option>
            {Object.keys(INDEX_NAMES).map((value) => (
              <option key={value} value={value}>
                {confLabel(INDEX_NAMES, value, en)}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="conf-order">{t("ترتیب", "Ordering")}</label>
          <select id="conf-order" name="ordering" defaultValue={ordering}>
            {CONFERENCE_ORDERINGS.map((row) => (
              <option key={row.value} value={row.value}>
                {t(row.label)}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field conf-check-field">
          <label htmlFor="conf-accepting">{t("پذیرش مقاله", "Paper acceptance")}</label>
          <select id="conf-accepting" name="accepting" defaultValue={accepting}>
            <option value="">{t("همه", "All")}</option>
            <option value="papers">{t("در حال پذیرش مقاله", "Accepting papers")}</option>
          </select>
        </div>
        <div className="filter-field conf-check-field">
          <label htmlFor="conf-extended">{t("مهلت", "Deadline")}</label>
          <select id="conf-extended" name="is_extended" defaultValue={extended ? "true" : ""}>
            <option value="">{t("همه", "All")}</option>
            <option value="true">{t("فقط تمدیدشده", "Extended only")}</option>
          </select>
        </div>
        <button className="primary" type="submit">
          <Filter size={16} aria-hidden="true" />
          {t("اعمال فیلترها", "Apply filters")}
        </button>
        {(activeFilters.length > 0 || collection !== "all") && (
          <Link className="outline" href={`/${lang}/conferences`}>
            <RotateCcw size={15} aria-hidden="true" />
            {t("پاک کردن", "Clear")}
          </Link>
        )}
      </form>

      {activeFilters.length > 0 && (
        <div className="conf-active-filters" aria-label={t("فیلترهای فعال", "Active filters")}>
          {activeFilters.map((filter) => (
            <Link key={filter.label} className="chip conf-chip-remove" href={filter.remove}>
              {filter.label} <span aria-hidden="true">×</span>
            </Link>
          ))}
        </div>
      )}

      {!listRes.ok ? (
        <StateNotice tone="error" icon={Telescope} title={t("دریافت همایش‌ها ممکن نشد|Could not load conferences")}>
          <p>
            {listRes.status === 0
              ? t(
                  "ارتباط با سامانه برقرار نشد. اجرا بودن API و نشانی آن را بررسی کنید.|The service did not respond. Check that the API is running and reachable.",
                )
              : t(
                  "سامانه خطا برگرداند. لطفاً دوباره تلاش کنید.|The service returned an error. Please try again.",
                )}
          </p>
          <p className="muted ltr-inline">({listRes.status})</p>
          <div className="actions">
            <Link className="outline" href={href({ page: undefined })}>
              {t("تلاش دوباره", "Retry")}
            </Link>
          </div>
        </StateNotice>
      ) : items.length === 0 ? (
        <StateNotice icon={SearchX} title={t("همایشی با این شرایط یافت نشد|No conferences match these filters")}>
          <p>
            {total === 0 && !q && collection === "all"
              ? t(
                  "هنوز همایش منتشرشده‌ای ثبت نشده است. پس از انتشار تحریریه، همایش‌ها همین‌جا نمایش داده می‌شوند.|No conferences have been published yet. Published conferences will appear here.",
                )
              : t(
                  "فیلترها را تغییر دهید یا جست‌وجو را پاک کنید.|Change the filters or clear the search.",
                )}
          </p>
          <div className="actions">
            <Link className="primary" href={`/${lang}/conferences`}>
              {t("همه همایش‌ها", "All conferences")}
            </Link>
            <Link className="outline" href={`/${lang}/conferences/calendar`}>
              {t("نمای تقویمی", "Calendar view")}
            </Link>
          </div>
        </StateNotice>
      ) : (
        <>
          <div className="result-bar">
            <p className="muted" role="status">
              {total.toLocaleString(en ? "en" : "fa-IR")} {t("همایش منتشرشده", "published conferences")}
              {facets?.scope && facets.scope.length > 0 && (
                <>
                  {" · "}
                  {facets.scope
                    .map((facet) => `${confLabel(CONFERENCE_SCOPES, facet.value, en)}: ${facet.count.toLocaleString(en ? "en" : "fa-IR")}`)
                    .join(en ? " · " : " · ")}
                </>
              )}
            </p>
            <span className="muted">{t("تازه‌آوری:", "Today:")} {formatDateDual(`${today}T00:00:00Z`, lang)}</span>
          </div>

          <div className={view === "list" ? "conf-list" : "conf-grid"}>
            {items.map((item) => (
              <ConferenceCard key={item.id} item={item} lang={lang} view={view} today={today} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="pager conf-pager" aria-label={t("صفحه‌بندی همایش‌ها|Conference pagination")}>
              {page > 1 ? (
                <Link className="outline sm" href={href({ page: page - 1 })}>
                  {t("صفحه قبل", "Previous")}
                </Link>
              ) : (
                <span className="outline sm is-disabled" aria-disabled="true">
                  {t("صفحه قبل", "Previous")}
                </span>
              )}
              <span className="muted">
                {t("صفحه", "Page")} {page.toLocaleString(en ? "en" : "fa-IR")} / {totalPages.toLocaleString(en ? "en" : "fa-IR")}
              </span>
              {page < totalPages ? (
                <Link className="outline sm" href={href({ page: page + 1 })}>
                  {t("صفحه بعد", "Next")} <Arrow size={14} aria-hidden="true" />
                </Link>
              ) : (
                <span className="outline sm is-disabled" aria-disabled="true">
                  {t("صفحه بعد", "Next")} <Arrow size={14} aria-hidden="true" />
                </span>
              )}
            </nav>
          )}

          <p className="muted conf-foot-note">
            {t(
              "همایش‌ها فقط پس از بررسی و انتشار تحریریه در این فهرست دیده می‌شوند. نمایه‌های تأییدشده با ادعای برگزارکننده جدا نمایش داده می‌شوند و پژوه‌نما رتبه‌بندی علمی منتشر نمی‌کند.",
              "Conferences appear here only after editorial review and publication. Independently verified indexes are shown separately from organizer claims, and PajouhNama publishes no scientific ranking.",
            )}
          </p>
        </>
      )}
    </PageShell>
  );
}
