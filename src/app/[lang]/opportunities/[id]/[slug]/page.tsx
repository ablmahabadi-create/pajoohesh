import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  Building2,
  CalendarClock,
  CalendarRange,
  CheckCircle2,
  CircleAlert,
  ExternalLink,
  FileText,
  GraduationCap,
  Info,
  Landmark,
  Link2,
  ListChecks,
  MapPin,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";
import { PageShell } from "@/components/PageShell";
import { StateNotice } from "@/components/StateNotice";
import { OpportunityCard } from "@/components/opportunity-card";
import { OpportunityActions } from "@/components/opportunity-actions";
import { EligibilityChecker } from "@/components/eligibility-checker";
import { BackLink } from "@/components/discovery/back-link";
import { RetryButton } from "@/components/discovery/retry-button";
import {
  buildQuery,
  listResults,
  localizeTitle,
  type Country,
  type OpportunityDetail,
  type OpportunityListItem,
  type Paginated,
} from "@/lib/api";
import { serverFetch } from "@/lib/server-api";
import {
  VALIDITY_STATUSES,
  deadlineInfo,
  label,
  makeT,
  safeUrl,
  statusTone,
  valueText,
  ACCEPTANCE_STATUSES,
  OPPORTUNITY_TYPES,
  SUPPORT_TYPES,
} from "@/lib/discovery";
import {
  formatAmount,
  formatDate,
  formatDateDual,
  formatDateTime,
  tehranToday,
} from "@/lib/format";

export const metadata: Metadata = {
  title: "جزئیات فرصت | Opportunity details",
};

function Section({
  title,
  icon,
  children,
  id,
}: {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section className="panel detail-section" id={id}>
      <h2 className="panel-title">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

function TextBlock({ label: title, text, en }: { label: string; text?: unknown; en: boolean }) {
  const content = valueText(text, en);
  if (!content.trim()) return null;
  return (
    <div className="detail-text">
      <h3>{title}</h3>
      <p>{content}</p>
    </div>
  );
}

function ValueList({
  title,
  value,
  en,
}: {
  title: string;
  value: unknown;
  en: boolean;
}) {
  if (!value) return null;
  const items = Array.isArray(value) ? value : [value];
  const rows = items.map((item) => valueText(item, en)).filter(Boolean);
  if (rows.length === 0) return null;
  return (
    <div className="detail-text">
      <h3>{title}</h3>
      <ul className="detail-list">
        {rows.map((row, index) => (
          <li key={`${title}-${index}`}>{row}</li>
        ))}
      </ul>
    </div>
  );
}

export default async function OpportunityDetailPage({
  params,
}: PageProps<"/[lang]/opportunities/[id]/[slug]">) {
  const { lang, id } = await params;
  const en = lang === "en";
  const t = makeT(en);
  const today = tehranToday();

  const result = await serverFetch<OpportunityDetail>(
    `/opportunities/${encodeURIComponent(id)}/`,
    { revalidate: 60 },
  );
  if (!result.ok && result.status === 404) notFound();

  if (!result.ok) {
    return (
      <PageShell
        lang={lang}
        crumbs={[
          { label: t("فرصت‌های پژوهشی|Opportunities"), href: `/${lang}/opportunities` },
          { label: t("جزئیات فرصت|Opportunity details") },
        ]}
      >
        <StateNotice tone="error" title={t("دریافت جزئیات فرصت ممکن نشد|Could not load opportunity details")}>
          <p>
            {t(
              "ارتباط با سامانه برقرار نشد یا پاسخ معتبری دریافت نشد. اجرا بودن API و نشانی آن را بررسی کنید.|The service did not respond with valid data. Check that the API is running and reachable.",
            )}
          </p>
          <p className="muted">
            <span className="ltr-inline">{result.message}</span>
          </p>
          <div className="actions">
            <RetryButton en={en} />
            <Link className="outline" href={`/${lang}/opportunities`}>
              {t("بازگشت به فهرست فرصت‌ها|Back to opportunities")}
            </Link>
          </div>
        </StateNotice>
      </PageShell>
    );
  }

  const item = result.data;
  const title = localizeTitle(item, lang);
  const originalTitle = item.original_title?.trim();
  const showOriginal = originalTitle && originalTitle !== title;
  const summary =
    item.localized_summaries?.[lang] ||
    item.localized_summaries?.fa ||
    item.summary ||
    "";
  const description =
    item.localized_descriptions?.[lang] ||
    item.localized_descriptions?.fa ||
    item.localized_descriptions?.en ||
    item.description ||
    "";
  const amount = formatAmount(
    lang,
    item.currency,
    item.minimum_amount,
    item.maximum_amount,
    item.fixed_amount,
  );
  const status = item.derived_acceptance_status || item.acceptance_status || "";
  const deadline = deadlineInfo(item.next_deadline, today, lang);
  const expiryBadge = deadline.expired
    ? t("مهلت گذشته|Expired")
    : status
      ? label(ACCEPTANCE_STATUSES, status, en)
      : t("وضعیت نامشخص|Status unknown");
  const expiryTone = statusTone(deadline.expired ? "closed" : status);

  const organizations =
    item.organization_links_detail && item.organization_links_detail.length > 0
      ? item.organization_links_detail.map((org) => ({
          id: org.id,
          name: en ? org.name : org.name_fa || org.name,
          role: org.role,
        }))
      : (item.organization_names ?? []).map((org) => ({
          id: org.id,
          name: en ? org.name : org.name_fa || org.name,
          role: "",
        }));
  const primaryOrg = organizations[0];
  const orgInitial = primaryOrg?.name?.trim().charAt(0) || "—";

  const countries =
    item.country_links_detail && item.country_links_detail.length > 0
      ? item.country_links_detail.map((country) => ({
          iso: country.iso_code,
          name: en ? country.name_en : country.name_fa,
        }))
      : (item.country_names ?? []).map((country) => ({
          iso: country.iso_code,
          name: en ? country.name_en : country.name_fa,
        }));
  const disciplines =
    item.discipline_links_detail && item.discipline_links_detail.length > 0
      ? item.discipline_links_detail.map((discipline) => ({
          id: discipline.id,
          name: en ? discipline.name_en : discipline.name_fa,
          primary: Boolean(discipline.is_primary),
        }))
      : (item.discipline_names ?? []).map((discipline) => ({
          id: null as number | null,
          name: en ? discipline.name_en : discipline.name_fa,
          primary: false,
        }));

  const evidence = item.evidence_items ?? [];
  const lastChecked = evidence
    .map((row) => row.checked_at)
    .filter((value): value is string => Boolean(value))
    .sort((a, b) => Date.parse(b) - Date.parse(a))[0];
  const sourceLinks: Array<{ label: string; url: string }> = [];
  const addSource = (sourceLabel: string, raw: string | null | undefined) => {
    const url = safeUrl(raw);
    if (!url) return;
    if (sourceLinks.some((entry) => entry.url === url)) return;
    sourceLinks.push({ label: sourceLabel, url });
  };
  addSource(t("اطلاعیه رسمی فراخوان|Official announcement"), item.official_announcement_url);
  addSource(t("صفحه درخواست|Application page"), item.application_url);
  addSource(t("صفحه ثبت‌نام|Registration page"), item.registration_url);
  addSource(t("راهنمای متقاضی|Applicant guidelines"), item.guidelines_url);
  addSource(t("فرم درخواست|Application form"), item.application_form_url);
  addSource(t("صفحه رسمی برنامه|Official program page"), item.official_program_url);
  addSource(t("منبع اصلی|Original source"), item.original_source_url);
  addSource(t("مرجع رسمی|Official source"), item.official_url);
  for (const row of evidence) addSource(row.source_name || t("شاهد سند", "Evidence source"), row.source_url);

  const applyUrl =
    safeUrl(item.application_url) ||
    safeUrl(item.registration_url) ||
    safeUrl(item.official_announcement_url) ||
    safeUrl(item.official_program_url) ||
    safeUrl(item.original_source_url) ||
    safeUrl(item.official_url);

  const dateEvents = (item.date_events ?? [])
    .filter((event) => event.normalized_value || event.label)
    .slice()
    .sort((a, b) => {
      const aTime = a.normalized_value ? Date.parse(a.normalized_value) : Number.MAX_SAFE_INTEGER;
      const bTime = b.normalized_value ? Date.parse(b.normalized_value) : Number.MAX_SAFE_INTEGER;
      return aTime - bTime;
    });

  const fallbackDates: Array<{ label: string; value: string | null | undefined }> = [
    { label: t("تاریخ انتشار|Publication date"), value: item.publication_date },
    { label: t("مهلت بعدی|Next deadline"), value: item.next_deadline },
  ];

  // Similar opportunities: same primary discipline, else same country, else same type.
  const primaryDiscipline = item.discipline_links_detail?.[0]?.id;
  const primaryCountry = countries[0]?.iso;
  const similarParams = primaryDiscipline
    ? { discipline: String(primaryDiscipline), ordering: "-publication_date", page_size: 6 }
    : primaryCountry
      ? { country: primaryCountry, ordering: "-publication_date", page_size: 6 }
      : { opportunity_type: item.opportunity_type || "", ordering: "-publication_date", page_size: 6 };
  const [similarRes, countriesRes] = await Promise.all([
    serverFetch<Paginated<OpportunityListItem>>(`/opportunities/${buildQuery(similarParams)}`, {
      revalidate: 120,
    }),
    serverFetch<Paginated<Country> | Country[]>(`/countries/${buildQuery({ page_size: 300 })}`, {
      revalidate: 600,
    }),
  ]);
  const similar = similarRes.ok
    ? similarRes.data.results.filter((row) => row.id !== item.id).slice(0, 4)
    : [];
  const allCountries = countriesRes.ok ? listResults(countriesRes.data) : [];

  const criteria = item.eligibility_criteria ?? [];
  const fundingRows: Array<{ label: string; value: string }> = [];
  const addFunding = (labelText: string, value: unknown) => {
    const text = valueText(value, en);
    if (text && text !== "0") fundingRows.push({ label: labelText, value: text });
  };
  addFunding(t("حداقل مبلغ|Minimum amount"), item.minimum_amount);
  addFunding(t("حداکثر مبلغ|Maximum amount"), item.maximum_amount);
  addFunding(t("مبلغ ثابت|Fixed amount"), item.fixed_amount);
  addFunding(t("ارز|Currency"), item.currency);
  addFunding(t("سازوکار حمایت|Funding mechanism"), item.funding_mechanism);
  addFunding(t("مدت حمایت|Funding duration"), item.funding_duration);
  addFunding(t("تعداد جوایز|Number of awards"), item.number_of_awards);
  addFunding(
    t("تأمین مالی مشترک الزامی|Co-funding required"),
    item.co_funding_required === null || item.co_funding_required === undefined
      ? ""
      : item.co_funding_required,
  );
  addFunding(t("مبلغ تأمین مالی مشترک|Co-funding amount"), item.co_funding_amount);
  addFunding(t("درصد تأمین مالی مشترک|Co-funding percentage"), item.co_funding_percentage);
  addFunding(t("نحوه پرداخت|Payment method"), item.payment_method);
  addFunding(t("زمان‌بندی پرداخت|Disbursement schedule"), item.disbursement_schedule);
  addFunding(t("محدودیت پرداخت|Payment restrictions"), item.payment_restrictions);
  addFunding(t("یادداشت مالی|Financial notes"), item.financial_notes);

  const fin = item.financial_information || {};
  const finRows: Array<{ key: string; label: string }> = [
    { key: "per_project_minimum", label: t("حداقل هر پروژه|Per-project minimum") },
    { key: "per_project_maximum", label: t("حداکثر هر پروژه|Per-project maximum") },
    { key: "total_program_budget", label: t("بودجه کل برنامه|Total program budget") },
    { key: "annual_budget", label: t("بودجه سالانه|Annual budget") },
    { key: "multi_year_budget", label: t("بودجه چندساله|Multi-year budget") },
    { key: "amount_basis", label: t("مبنای مبلغ|Amount basis") },
    { key: "indirect_costs_allowed", label: t("هزینه‌های غیرمستقیم مجاز|Indirect costs allowed") },
    { key: "indirect_cost_rate", label: t("نرخ هزینه غیرمستقیم|Indirect cost rate") },
  ];
  const finExtra = finRows
    .map((row) => ({ label: row.label, value: valueText(fin[row.key], en) }))
    .filter((row) => row.value && row.value !== "0" && row.value !== "false");

  const documents = [
    ...(item.required_documents ?? []).map((doc) => ({ doc, required: true })),
    ...(item.optional_documents ?? []).map((doc) => ({ doc, required: false })),
  ].filter((row) => valueText(row.doc, en));

  const dateLine = (value: string | null | undefined) =>
    value ? `${formatDateDual(value, lang)}` : "—";

  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("فرصت‌های پژوهشی|Opportunities"), href: `/${lang}/opportunities` },
        { label: title },
      ]}
    >
      <article className="opportunity-detail">
        <header className="detail-hero">
          <div className="chip-wrap detail-hero__badges">
            {item.opportunity_type && (
              <span className="badge accent">
                {label(OPPORTUNITY_TYPES, item.opportunity_type, en)}
              </span>
            )}
            <span className={`badge badge--${expiryTone}`}>{expiryBadge}</span>
            {item.deadline_precision_warning && (
              <span className="badge badge--warning">
                {t("دقت مهلت نیازمند بررسی|Deadline precision needs review")}
              </span>
            )}
          </div>
          <h1>{title}</h1>
          {showOriginal && (
            <p className="detail-original" dir="auto">
              <span>{t("عنوان اصلی / بین‌المللی", "Original / international title")}: </span>
              <bdi>{originalTitle}</bdi>
            </p>
          )}
          <div className="detail-org">
            <span className="org-logo" aria-hidden="true">
              {orgInitial}
            </span>
            <div>
              <span className="detail-org__name">
                <Building2 size={16} aria-hidden="true" />
                {organizations.length > 0 ? (
                  organizations.slice(0, 3).map((org, index) => (
                    <span key={`${org.id}-${index}`}>
                      {index > 0 && " · "}
                      {org.id ? (
                        <Link href={`/${lang}/atlas/organizations/${org.id}`}>{org.name}</Link>
                      ) : (
                        org.name
                      )}
                    </span>
                  ))
                ) : (
                  <span>{t("سازمان اعلام نشده|Organization not stated")}</span>
                )}
              </span>
              {countries.length > 0 && (
                <span className="detail-org__countries">
                  <MapPin size={14} aria-hidden="true" />
                  {countries.map((country) => country.name).join(en ? ", " : "، ")}
                </span>
              )}
            </div>
          </div>
          {summary && <p className="detail-summary">{summary}</p>}

          <dl className="meta detail-hero__meta">
            <div>
              <dt>
                <CalendarClock size={14} aria-hidden="true" /> {t("مهلت بعدی|Next deadline")}
              </dt>
              <dd>
                {dateLine(item.next_deadline)}
                {deadline.label && (
                  <span className={`deadline-tag is-${deadline.tone}`}>{deadline.label}</span>
                )}
              </dd>
            </div>
            <div>
              <dt>
                <Wallet size={14} aria-hidden="true" /> {t("مبلغ حمایت|Funding")}
              </dt>
              <dd>{amount ? <bdi>{amount}</bdi> : "—"}</dd>
            </div>
            <div>
              <dt>
                <Landmark size={14} aria-hidden="true" /> {t("تاریخ انتشار|Published")}
              </dt>
              <dd>{formatDate(item.publication_date, lang)}</dd>
            </div>
            <div>
              <dt>
                <BadgeCheck size={14} aria-hidden="true" /> {t("آخرین بررسی|Last checked")}
              </dt>
              <dd>{lastChecked ? formatDateTime(lastChecked, lang) : "—"}</dd>
            </div>
          </dl>
        </header>

        <div className="detail-mobile-actions">
          {applyUrl && (
            <a className="primary" href={applyUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={17} aria-hidden="true" />
              {t("اقدام رسمی / ثبت درخواست|Official action / apply")}
            </a>
          )}
          <a className="outline" href="#eligibility-check">
            <ShieldCheck size={17} aria-hidden="true" />
            {t("بررسی شرایط من|Check my eligibility")}
          </a>
          <BackLink lang={lang} fallback={`/${lang}/opportunities`} />
        </div>

        <div className="detail-layout">
          <div className="detail-main">
            <Section title={t("معرفی|Introduction")} icon={<Info size={19} aria-hidden="true" />}>
              {summary && <p className="detail-lead">{summary}</p>}
              <TextBlock label={t("هدف اصلی|Main objective")} text={item.main_objective} en={en} />
              <TextBlock label={t("توضیحات|Description")} text={description} en={en} />
              <TextBlock label={t("پیشینه|Background")} text={item.background} en={en} />
              <TextBlock label={t("بیان مسئله|Problem statement")} text={item.problem_statement} en={en} />
              <TextBlock label={t("نیاز پژوهشی|Research need")} text={item.research_need} en={en} />
              <TextBlock label={t("دامنه|Scope")} text={item.scope} en={en} />
              <TextBlock label={t("روش‌شناسی|Methodology")} text={item.methodology} en={en} />
              <ValueList title={t("اهداف فرعی|Secondary objectives")} value={item.secondary_objectives} en={en} />
              <ValueList title={t("پرسش‌های پژوهشی|Research questions")} value={item.research_questions} en={en} />
              <ValueList title={t("خروجی‌های مورد انتظار|Expected outputs")} value={item.expected_outputs} en={en} />
              <ValueList title={t("اقلام قابل تحویل|Deliverables")} value={item.deliverables} en={en} />
              {!summary &&
                !description &&
                !item.main_objective &&
                !item.background &&
                !item.problem_statement &&
                !item.research_need &&
                (item.secondary_objectives?.length ?? 0) === 0 &&
                (item.expected_outputs?.length ?? 0) === 0 && (
                  <p className="muted">
                    {t(
                      "توضیحات تکمیلی این فرصت در سامانه ثبت نشده است. متن رسمی سازمان را بررسی کنید.|No extended description is recorded for this opportunity. Check the organisation’s official text.",
                    )}
                  </p>
                )}
            </Section>

            <Section
              title={t("شرایط متقاضی|Applicant eligibility")}
              icon={<CheckCircle2 size={19} aria-hidden="true" />}
            >
              {(item.local_host_required || item.physical_presence_required || item.remote_participation_allowed !== undefined || item.iran_participation_status) && (
                <ul className="detail-flags">
                  {item.local_host_required && <li>{t("نیازمند میزبان داخلی|Local host required")}</li>}
                  {item.physical_presence_required && (
                    <li>{t("حضور فیزیکی الزامی|Physical presence required")}</li>
                  )}
                  {item.remote_participation_allowed === true && (
                    <li>{t("مشارکت از راه دور مجاز|Remote participation allowed")}</li>
                  )}
                  {item.remote_participation_allowed === false && (
                    <li>{t("مشارکت از راه دور مجاز نیست|Remote participation not allowed")}</li>
                  )}
                  {item.iran_participation_status && (
                    <li>
                      {t("وضعیت مشارکت از ایران|Participation from Iran")}:{" "}
                      <bdi>{item.iran_participation_status}</bdi>
                    </li>
                  )}
                  {item.international_participation_allowed === false && (
                    <li>{t("مشارکت بین‌المللی مجاز اعلام نشده|International participation not marked as allowed")}</li>
                  )}
                </ul>
              )}
              {criteria.length > 0 ? (
                <ul className="criteria-list">
                  {criteria.map((criterion) => (
                    <li key={criterion.id} className="criteria-item">
                      <div className="criteria-item__head">
                        <strong dir="auto">
                          {criterion.criterion_title || criterion.criterion_type}
                        </strong>
                        <span className="criteria-item__badges">
                          {criterion.mandatory && (
                            <span className="badge badge--danger">
                              {t("الزامی|Mandatory")}
                            </span>
                          )}
                          {criterion.verification_status && (
                            <span
                              className={`badge badge--${
                                criterion.verification_status === "verified" ? "success" : "warning"
                              }`}
                            >
                              {label(VALIDITY_STATUSES, criterion.verification_status, en)}
                            </span>
                          )}
                        </span>
                      </div>
                      {valueText(criterion.value, en) && (
                        <p className="criteria-item__value">
                          {valueText(criterion.value, en)}
                        </p>
                      )}
                      {criterion.original_text && (
                        <blockquote className="criteria-item__original" dir="auto">
                          {criterion.original_text}
                        </blockquote>
                      )}
                      {criterion.notes && <p className="muted">{criterion.notes}</p>}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">
                  {t(
                    "شرط واجد شرایط بودن به‌صورت ساختاریافته ثبت نشده است؛ متن رسمی سازمان را بررسی کنید.|No structured eligibility criteria are recorded; check the organisation’s official text.",
                  )}
                </p>
              )}
              {valueText(item.eligibility_exceptions, en) && (
                <p className="muted">
                  {t("استثناها|Exceptions")}: {valueText(item.eligibility_exceptions, en)}
                </p>
              )}
              {valueText(item.unknown_eligibility_items, en) && (
                <p className="muted">
                  {t("موارد نامشخص|Unknown items")}: {valueText(item.unknown_eligibility_items, en)}
                </p>
              )}
            </Section>

            <EligibilityChecker opportunityId={item.id} lang={lang} countries={allCountries} />

            <Section
              title={t("حوزه‌های علمی|Scientific fields")}
              icon={<GraduationCap size={19} aria-hidden="true" />}
            >
              {disciplines.length > 0 ? (
                <div className="chip-wrap">
                  {disciplines.map((discipline, index) => (
                    <Link
                      className="chip"
                      key={`${discipline.id ?? discipline.name}-${index}`}
                      href={
                        discipline.id
                          ? `/${lang}/opportunities?discipline=${discipline.id}`
                          : `/${lang}/opportunities?q=${encodeURIComponent(discipline.name)}`
                      }
                    >
                      {discipline.name}
                      {discipline.primary && (
                        <span className="chip__tag">{t("اصلی|primary")}</span>
                      )}
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="muted">
                  {t("حوزه علمی ثبت نشده است.|No discipline is recorded.")}
                </p>
              )}
              {countries.length > 0 && (
                <>
                  <h3 className="detail-subhead">{t("کشورها|Countries")}</h3>
                  <div className="chip-wrap">
                    {countries.map((country) => (
                      <Link
                        className="chip"
                        key={country.iso}
                        href={`/${lang}/opportunities?country=${encodeURIComponent(country.iso)}`}
                      >
                        <MapPin size={14} aria-hidden="true" />
                        {country.name}
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </Section>

            <Section title={t("حمایت مالی|Funding")} icon={<Wallet size={19} aria-hidden="true" />}>
              {amount && (
                <p className="detail-funding-amount">
                  <strong>{amount}</strong>
                  {item.currency && <span className="ltr-inline"> ({item.currency})</span>}
                </p>
              )}
              {(item.support_types?.length ?? 0) > 0 && (
                <div className="chip-wrap">
                  {item.support_types!.map((support) => (
                    <span className="chip" key={support}>
                      {label(SUPPORT_TYPES, support, en)}
                    </span>
                  ))}
                </div>
              )}
              {fundingRows.length > 0 || finExtra.length > 0 ? (
                <dl className="detail-kv-grid">
                  {[...fundingRows, ...finExtra].map((row) => (
                    <div className="kv" key={row.label}>
                      <dt>
                        <small>{row.label}</small>
                      </dt>
                      <dd>
                        <b>
                          <bdi>{row.value}</bdi>
                        </b>
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="muted">
                  {t(
                    "جزئیات مالی بیشتری ثبت نشده است.|No further funding details are recorded.",
                  )}
                </p>
              )}
              <ValueList title={t("هزینه‌های مجاز|Eligible costs")} value={item.eligible_costs} en={en} />
              <ValueList title={t("هزینه‌های غیرمجاز|Ineligible costs")} value={item.ineligible_costs} en={en} />
              <TextBlock label={t("حمایت غیرمالی|Non-financial support")} text={item.non_financial_support} en={en} />
            </Section>

            <Section title={t("مدارک|Documents")} icon={<FileText size={19} aria-hidden="true" />}>
              {documents.length > 0 ? (
                <ul className="detail-list">
                  {documents.map((row, index) => (
                    <li key={`doc-${index}`}>
                      {valueText(row.doc, en)}
                      <span className={`badge badge--${row.required ? "warning" : "neutral"}`}>
                        {row.required ? t("الزامی|Required") : t("اختیاری|Optional")}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">
                  {t(
                    "فهرست مدارک در سامانه ثبت نشده است؛ راهنمای رسمی را بررسی کنید.|The document list is not recorded; check the official guidelines.",
                  )}
                </p>
              )}
              <div className="chip-wrap">
                {safeUrl(item.guidelines_url) && (
                  <a
                    className="outline sm"
                    href={safeUrl(item.guidelines_url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FileText size={15} aria-hidden="true" />
                    {t("راهنمای متقاضی|Applicant guidelines")}
                  </a>
                )}
                {safeUrl(item.application_form_url) && (
                  <a
                    className="outline sm"
                    href={safeUrl(item.application_form_url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FileText size={15} aria-hidden="true" />
                    {t("فرم درخواست|Application form")}
                  </a>
                )}
              </div>
            </Section>

            <Section title={t("نحوه اقدام|How to apply")} icon={<ListChecks size={19} aria-hidden="true" />}>
              {(item.application_steps?.length ?? 0) > 0 && (
                <ol className="detail-steps">
                  {item.application_steps!.map((step, index) => (
                    <li key={`step-${index}`}>{valueText(step, en)}</li>
                  ))}
                </ol>
              )}
              <TextBlock label={t("سکوی ارسال|Submission platform")} text={item.submission_platform} en={en} />
              <TextBlock
                label={t("دستورالعمل ارسال|Submission instructions")}
                text={item.submission_instructions}
                en={en}
              />
              <TextBlock label={t("فرایند ارزیابی|Evaluation process")} text={item.evaluation_process} en={en} />
              <TextBlock
                label={t("ارتباط عمومی|Public contact")}
                text={item.public_contact_information}
                en={en}
              />
              <div className="chip-wrap">
                {safeUrl(item.application_url) && (
                  <a
                    className="primary"
                    href={safeUrl(item.application_url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink size={17} aria-hidden="true" />
                    {t("اقدام رسمی / ثبت درخواست|Official action / apply")}
                  </a>
                )}
                {safeUrl(item.registration_url) && (
                  <a
                    className="outline"
                    href={safeUrl(item.registration_url)!}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink size={16} aria-hidden="true" />
                    {t("صفحه ثبت‌نام|Registration page")}
                  </a>
                )}
                {!safeUrl(item.application_url) && applyUrl && (
                  <a
                    className="primary"
                    href={applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink size={17} aria-hidden="true" />
                    {t("مرجع رسمی اقدام|Official action link")}
                  </a>
                )}
              </div>
              {!applyUrl && (item.application_steps?.length ?? 0) === 0 && (
                <p className="muted">
                  {t(
                    "لینک رسمی اقدام در سامانه ثبت نشده است. پیش از هر اقدام، اطلاعیه سازمان را بررسی کنید.|No official action link is recorded. Check the organisation’s announcement before acting.",
                  )}
                </p>
              )}
            </Section>

            <Section
              title={t("زمان‌بندی|Timeline")}
              icon={<CalendarRange size={19} aria-hidden="true" />}
              id="timeline"
            >
              {dateEvents.length > 0 ? (
                <ol className="timeline">
                  {dateEvents.map((event) => (
                    <li key={event.id} className="timeline__item">
                      <span className="timeline__dot" aria-hidden="true" />
                      <div>
                        <strong>{event.label || event.event_type}</strong>
                        <p>
                          {event.normalized_value
                            ? formatDateDual(event.normalized_value, lang)
                            : event.original_value || "—"}
                          {event.status && (
                            <span className="badge badge--neutral">{event.status}</span>
                          )}
                          {event.mandatory && (
                            <span className="badge badge--warning">
                              {t("الزامی|Mandatory")}
                            </span>
                          )}
                        </p>
                        {safeUrl(event.source_url) && (
                          <a
                            className="inline-link"
                            href={safeUrl(event.source_url)!}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {t("منبع تاریخ", "Date source")}
                            <ExternalLink size={13} aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <>
                  <ul className="detail-list">
                    {fallbackDates
                      .filter((row) => row.value)
                      .map((row) => (
                        <li key={row.label}>
                          <strong>{row.label}:</strong> {dateLine(row.value)}
                        </li>
                      ))}
                  </ul>
                  {!item.next_deadline && !item.publication_date && (
                    <p className="muted">
                      {t(
                        "تاریخ‌های کلیدی در سامانه ثبت نشده است.|No key dates are recorded.",
                      )}
                    </p>
                  )}
                </>
              )}
            </Section>

            <Section
              title={t("منابع رسمی و شواهد|Official sources and evidence")}
              icon={<Link2 size={19} aria-hidden="true" />}
            >
              {sourceLinks.length > 0 ? (
                <ul className="source-list">
                  {sourceLinks.map((source) => (
                    <li key={source.url}>
                      <a href={source.url} target="_blank" rel="noopener noreferrer">
                        <ExternalLink size={15} aria-hidden="true" />
                        <span>{source.label}</span>
                        <bdi className="source-url" dir="ltr">
                          {source.url}
                        </bdi>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">
                  {t(
                    "لینک منبع رسمی ثبت نشده است.|No official source link is recorded.",
                  )}
                </p>
              )}
              {evidence.length > 0 && (
                <ul className="evidence-list">
                  {evidence.map((row) => (
                    <li key={row.id}>
                      <span>
                        <strong>{row.field_name || t("فیلد", "Field")}</strong>
                        {row.source_name && <> · {row.source_name}</>}
                        {row.document_name && <> · {row.document_name}</>}
                      </span>
                      <span className="muted">
                        {row.checked_at
                          ? `${t("بررسی‌شده در", "Checked")}: ${formatDateTime(row.checked_at, lang)}`
                          : t("زمان بررسی ثبت نشده", "Check time not recorded")}
                        {row.verification_status &&
                          ` · ${label(VALIDITY_STATUSES, row.verification_status, en)}`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {(item.amendment_records?.length ?? 0) > 0 && (
                <>
                  <h3 className="detail-subhead">{t("اصلاحیه‌ها|Amendments")}</h3>
                  <ul className="detail-list">
                    {item.amendment_records!.map((amendment) => (
                      <li key={amendment.id}>
                        <strong>{amendment.title || t("اصلاحیه", "Amendment")}</strong>
                        {amendment.description && <> — {amendment.description}</>}
                        {safeUrl(amendment.url) && (
                          <>
                            {" "}
                            <a
                              className="inline-link"
                              href={safeUrl(amendment.url)!}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {t("مشاهده", "Open")}
                            </a>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {item.deadline_precision_warning && (
                <div className="notice notice--warning" role="note">
                  <strong className="notice-title">
                    <CircleAlert size={16} aria-hidden="true" />
                    {t("هشدار دقت مهلت", "Deadline precision warning")}
                  </strong>
                  <p dir="auto">{item.deadline_precision_warning}</p>
                </div>
              )}
            </Section>

            <section className="detail-similar" aria-labelledby="similar-heading">
              <div className="line">
                <h2 id="similar-heading">{t("فرصت‌های مشابه|Similar opportunities")}</h2>
                <Link className="more" href={`/${lang}/opportunities`}>
                  {t("مشاهده همه|View all")}
                </Link>
              </div>
              {similar.length > 0 ? (
                <div className="opp-grid">
                  {similar.map((row) => (
                    <OpportunityCard key={row.id} item={row} lang={lang} view="grid" />
                  ))}
                </div>
              ) : (
                <p className="muted">
                  {t(
                    "فرصت مشابهی در حال حاضر پیدا نشد.|No similar opportunities were found right now.",
                  )}
                </p>
              )}
            </section>
          </div>

          <aside className="detail-sidebar" aria-label={t("اقدام‌های این فرصت|Opportunity actions")}>
            <div className="panel detail-sidebar__panel">
              <div className="detail-sidebar__status">
                <span className={`badge badge--${expiryTone}`}>{expiryBadge}</span>
                {deadline.label && (
                  <span className={`deadline-tag is-${deadline.tone}`}>{deadline.label}</span>
                )}
              </div>
              <dl className="detail-sidebar__facts">
                <div className="kv">
                  <dt>
                    <small>{t("مهلت بعدی", "Next deadline")}</small>
                  </dt>
                  <dd>
                    <b>{dateLine(item.next_deadline)}</b>
                  </dd>
                </div>
                <div className="kv">
                  <dt>
                    <small>{t("مبلغ حمایت", "Funding")}</small>
                  </dt>
                  <dd>
                    <b>{amount ? <bdi>{amount}</bdi> : "—"}</b>
                  </dd>
                </div>
                <div className="kv">
                  <dt>
                    <small>{t("وضعیت اعتبار داده", "Data validity")}</small>
                  </dt>
                  <dd>
                    <b>{label(VALIDITY_STATUSES, item.validity_status, en)}</b>
                  </dd>
                </div>
                <div className="kv">
                  <dt>
                    <small>{t("آخرین بررسی شواهد", "Last evidence check")}</small>
                  </dt>
                  <dd>
                    <b>{lastChecked ? formatDateTime(lastChecked, lang) : "—"}</b>
                  </dd>
                </div>
                <div className="kv">
                  <dt>
                    <small>{t("آخرین انتشار/به‌روزرسانی", "Published")}</small>
                  </dt>
                  <dd>
                    <b>{formatDate(item.publication_date, lang)}</b>
                  </dd>
                </div>
              </dl>
              {!lastChecked && (
                <p className="muted detail-sidebar__note">
                  {t(
                    "زمان آخرین بررسی در داده‌های API ثبت نشده است.|The last check time is not recorded in the API data.",
                  )}
                </p>
              )}
              {applyUrl && (
                <a
                  className="primary detail-sidebar__apply"
                  href={applyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink size={17} aria-hidden="true" />
                  {t("اقدام رسمی / ثبت درخواست|Official action / apply")}
                </a>
              )}
              {!applyUrl && (
                <p className="muted detail-sidebar__note">
                  {t(
                    "لینک رسمی اقدام در سامانه ثبت نشده است.|No official action link is recorded.",
                  )}
                </p>
              )}
              <OpportunityActions
                lang={lang}
                id={item.id}
                href={`/${lang}/opportunities/${item.id}/${item.slug || "detail"}`}
                title={title}
                variant="detail"
              />
              <a className="outline detail-sidebar__eligibility" href="#eligibility-check">
                <ShieldCheck size={17} aria-hidden="true" />
                {t("بررسی شرایط من|Check my eligibility")}
              </a>
              <BackLink lang={lang} fallback={`/${lang}/opportunities`} />
            </div>
          </aside>
        </div>
      </article>
    </PageShell>
  );
}
