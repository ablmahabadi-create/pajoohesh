import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  Globe2,
  GraduationCap,
  Info,
  MapPin,
  Mic,
  Milestone,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Users,
} from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { StateNotice } from "@/components/StateNotice";
import { ConferenceCard } from "@/components/conferences/conference-card";
import { ConferenceActions } from "@/components/conferences/ConferenceActions";
import { ReportConferenceError } from "@/components/conferences/ReportConferenceError";
import { serverFetch } from "@/lib/server-api";
import {
  buildQuery,
  type ConferenceDetail,
  type ConferenceListItem,
  type Paginated,
} from "@/lib/api";
import { makeT } from "@/lib/discovery";
import { formatDateDual, formatDateTime, tehranToday } from "@/lib/format";
import {
  ATTENDANCE_MODES,
  CONFERENCE_EVENT_TYPES,
  CONFERENCE_SCOPES,
  CONTACT_LABELS,
  DEADLINE_FIELDS,
  EVENT_STATUSES,
  FEE_LABELS,
  INDEX_NAMES,
  INDEX_VERIFICATION_STATUSES,
  PAPER_STATUSES,
  REGISTRATION_STATUSES,
  confLabel,
  confLocation,
  confTitle,
  localizedValue,
} from "@/lib/conferences";

interface PageParams {
  params: Promise<{ lang: string; id: string }>;
}

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { lang, id } = await params;
  const res = await serverFetch<ConferenceDetail>(`/conferences/${id}/`);
  if (!res.ok || !res.data) return { title: "همایش علمی | Scientific conference" };
  const title = lang === "en" ? res.data.title_en || res.data.title_fa : res.data.title_fa || res.data.title_en;
  return { title: `${title} | PajouhNama` };
}

function safeUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : "";
}

function JsonRows({
  data,
  labels,
  lang,
  en,
}: {
  data: Record<string, unknown> | undefined;
  labels: Record<string, string>;
  lang: string;
  en: boolean;
}) {
  if (!data || Object.keys(data).length === 0) return null;
  const rows = Object.entries(data).filter(([, value]) => value !== null && value !== "" && value !== undefined);
  if (rows.length === 0) return null;
  return (
    <dl className="kv conf-kv">
      {rows.map(([key, value]) => {
        const label = labels[key] ? (en ? labels[key].split("|")[1] || labels[key].split("|")[0] : labels[key].split("|")[0]) : key.replace(/_/g, " ");
        let display: string;
        if (typeof value === "string") {
          display = value;
        } else if (typeof value === "number" || typeof value === "boolean") {
          display = String(value);
        } else if (Array.isArray(value)) {
          display = value.map((item) => localizedValue(item, lang) || JSON.stringify(item)).join(en ? " · " : " · ");
        } else {
          display = Object.entries(value as Record<string, unknown>)
            .map(([innerKey, inner]) => `${innerKey}: ${typeof inner === "object" ? JSON.stringify(inner) : String(inner)}`)
            .join(" · ");
        }
        const link = safeUrl(value);
        return (
          <div key={key}>
            <dt>{label}</dt>
            <dd>
              {link ? (
                <a href={link} target="_blank" rel="noopener noreferrer" className="ltr-inline">
                  {link}
                </a>
              ) : (
                <bdi>{display}</bdi>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export default async function ConferenceDetailPage({ params }: PageParams) {
  const { lang, id } = await params;
  const en = lang === "en";
  const t = makeT(en);
  const Arrow = en ? ArrowRight : ArrowLeft;

  const res = await serverFetch<ConferenceDetail>(`/conferences/${id}/`);
  if (!res.ok) {
    if (res.status === 404) notFound();
    return (
      <PageShell lang={lang} crumbs={[{ label: t("همایش‌های علمی|Scientific conferences"), href: `/${lang}/conferences` }]}>
        <StateNotice tone="error" title={t("دریافت اطلاعات همایش ممکن نشد|Could not load this conference")}>
          <p>
            {res.status === 0
              ? t("ارتباط با سامانه برقرار نشد. اجرا بودن API را بررسی کنید.|The service did not respond. Check that the API is running.")
              : t("سامانه خطا برگرداند. لطفاً دوباره تلاش کنید.|The service returned an error. Please try again.")}
          </p>
          <div className="actions">
            <Link className="outline" href={`/${lang}/conferences`}>
              {t("بازگشت به فهرست همایش‌ها", "Back to conferences")}
            </Link>
          </div>
        </StateNotice>
      </PageShell>
    );
  }
  const conf = res.data;
  const title = confTitle(conf, lang);
  const location = confLocation(conf, en);
  const intro = (en ? conf.introduction_en || conf.introduction_fa : conf.introduction_fa || conf.introduction_en) || "";
  const conditions = (en ? conf.submission_conditions_en || conf.submission_conditions_fa : conf.submission_conditions_fa || conf.submission_conditions_en) || "";
  const topics = (conf.scientific_topics ?? []).map((topic) => localizedValue(topic, lang)).filter(Boolean);
  const todayMs = Date.parse(`${tehranToday()}T00:00:00Z`);
  const timeline = conf.timeline && conf.timeline.length > 0
    ? conf.timeline
    : Object.entries(DEADLINE_FIELDS)
        .map(([field, names]) => {
          const value = (conf as unknown as Record<string, unknown>)[field];
          return typeof value === "string" && value
            ? { field, label: names, date: value }
            : null;
        })
        .filter((entry): entry is { field: string; label: string; date: string } => entry !== null)
        .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

  const indexings = conf.indexings ?? [];
  const verified = indexings.filter((row) => row.verification_status === "independently_verified");
  const claims = indexings.filter((row) => row.verification_status !== "independently_verified");

  // Similar conferences: same primary discipline first, otherwise same country, otherwise upcoming.
  const firstDiscipline = conf.discipline_names?.[0]?.id;
  const similarParams = firstDiscipline
    ? { discipline: firstDiscipline }
    : conf.country_iso
      ? { country: conf.country_iso }
      : { collection: "upcoming" };
  const similarRes = await serverFetch<Paginated<ConferenceListItem>>(
    `/conferences/${buildQuery({ ...similarParams, page_size: 4, ordering: "start_date" })}`,
    { revalidate: 120 },
  );
  const similar = (similarRes.ok ? similarRes.data.results : [])
    .filter((item) => item.id !== conf.id)
    .slice(0, 3);

  const statusTone =
    conf.paper_acceptance_status === "open"
      ? "success"
      : conf.paper_acceptance_status === "upcoming"
        ? "info"
        : "neutral";

  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("همایش‌های علمی|Scientific conferences"), href: `/${lang}/conferences` },
        { label: title },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={`${confLabel(CONFERENCE_EVENT_TYPES, conf.event_type, en)} · ${confLabel(CONFERENCE_SCOPES, conf.scope, en)}`}
        title={title}
        desc={[conf.acronym, conf.round, location].filter(Boolean).join(" · ") || undefined}
        actions={
          <>
            <Link className="outline" href={`/${lang}/conferences?collection=${conf.scope}`}>
              {confLabel(CONFERENCE_SCOPES, conf.scope, en)}
            </Link>
            <Link className="outline" href={`/${lang}/conferences/calendar`}>
              <CalendarDays size={16} aria-hidden="true" />
              {t("تقویم همایش‌ها", "Conferences calendar")}
            </Link>
          </>
        }
      />

      <div className="conf-detail-top">
        <figure className="conf-detail-poster">
          {conf.poster_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={conf.poster_url} alt={t(`پوستر ${title}`, `${title} poster`)} />
          ) : (
            <span className="conf-poster__fallback">
              <strong>{conf.acronym || "—"}</strong>
              <small>{confLabel(CONFERENCE_EVENT_TYPES, conf.event_type, en)}</small>
            </span>
          )}
          <figcaption className="muted">
            {t("پوستر رسمی همایش", "Official conference poster")}
          </figcaption>
        </figure>

        <div className="conf-detail-summary">
          <div className="conf-badges">
            <span className={`badge badge--${conf.scope === "international" ? "info" : "neutral"}`}>
              {confLabel(CONFERENCE_SCOPES, conf.scope, en)}
            </span>
            <span className="badge badge--neutral">{confLabel(ATTENDANCE_MODES, conf.attendance_mode, en)}</span>
            <span className={`badge badge--${statusTone}`}>
              <Mic size={13} aria-hidden="true" /> {confLabel(PAPER_STATUSES, conf.paper_acceptance_status, en)}
            </span>
            <span className={`badge badge--${conf.registration_status === "open" ? "info" : "neutral"}`}>
              <Ticket size={13} aria-hidden="true" /> {confLabel(REGISTRATION_STATUSES, conf.registration_status, en)}
            </span>
            <span className="badge badge--neutral">{confLabel(EVENT_STATUSES, conf.event_status, en)}</span>
            {conf.is_extended && <span className="badge badge--warning">{t("مهلت تمدید شده", "Deadline extended")}</span>}
          </div>

          <ul className="conf-fact-list">
            {location && (
              <li>
                <MapPin size={16} aria-hidden="true" />
                <span>
                  <bdi>{location}</bdi>
                  {conf.venue ? <> · <bdi>{conf.venue}</bdi></> : null}
                </span>
              </li>
            )}
            {conf.start_date && (
              <li>
                <CalendarDays size={16} aria-hidden="true" />
                <span>
                  {t("برگزاری", "Dates")}: <bdi>{formatDateDual(conf.start_date, lang)}</bdi>
                  {conf.end_date ? <> — <bdi>{formatDateDual(conf.end_date, lang)}</bdi></> : null}
                </span>
              </li>
            )}
            {(conf.paper_deadline || conf.abstract_deadline) && (
              <li>
                <CalendarClock size={16} aria-hidden="true" />
                <span>
                  {t("مهلت مقاله", "Paper deadline")}: <bdi>{formatDateDual(conf.paper_deadline || conf.abstract_deadline, lang)}</bdi>
                </span>
              </li>
            )}
            {conf.registration_deadline && (
              <li>
                <Ticket size={16} aria-hidden="true" />
                <span>
                  {t("پایان ثبت‌نام", "Registration deadline")}: <bdi>{formatDateDual(conf.registration_deadline, lang)}</bdi>
                </span>
              </li>
            )}
            {conf.last_validated_at && (
              <li>
                <Clock size={16} aria-hidden="true" />
                <span>
                  {t("آخرین اعتبارسنجی", "Last validated")}: <bdi>{formatDateTime(conf.last_validated_at, lang)}</bdi>
                </span>
              </li>
            )}
          </ul>

          <div className="conf-cta-row">
            {conf.website_url && (
              <a className="primary sm" href={conf.website_url} target="_blank" rel="noopener noreferrer">
                <Globe2 size={15} aria-hidden="true" /> {t("سایت رسمی", "Official website")}
              </a>
            )}
            {conf.registration_url && (
              <a className="outline sm" href={conf.registration_url} target="_blank" rel="noopener noreferrer">
                <Ticket size={15} aria-hidden="true" /> {t("ثبت‌نام", "Register")}
              </a>
            )}
            {conf.paper_submission_url && (
              <a className="outline sm" href={conf.paper_submission_url} target="_blank" rel="noopener noreferrer">
                <FileText size={15} aria-hidden="true" /> {t("ارسال مقاله", "Submit paper")}
              </a>
            )}
          </div>

          <ConferenceActions conference={conf} lang={lang} />
        </div>
      </div>

      <div className="detail-layout">
        <div className="stack">
          <section className="panel">
            <h2 className="panel-title">
              <Info size={18} aria-hidden="true" /> {t("معرفی همایش", "Introduction")}
            </h2>
            {intro ? (
              <p className="conf-prose">{intro}</p>
            ) : (
              <p className="muted">{t("معرفی ثبت نشده است.|No introduction recorded.")}</p>
            )}
            {topics.length > 0 && (
              <>
                <h3 className="panel-subtitle">{t("محورهای علمی", "Scientific topics")}</h3>
                <div className="chip-wrap">
                  {topics.map((topic) => (
                    <span className="chip" key={topic}>
                      <bdi>{topic}</bdi>
                    </span>
                  ))}
                </div>
              </>
            )}
            {conf.languages && conf.languages.length > 0 && (
              <p className="muted">
                {t("زبان همایش", "Languages")}: <bdi>{conf.languages.join(en ? ", " : "، ")}</bdi>
              </p>
            )}
            {conf.discipline_names.length > 0 && (
              <>
                <h3 className="panel-subtitle">
                  <GraduationCap size={17} aria-hidden="true" /> {t("رشته‌های مرتبط", "Disciplines")}
                </h3>
                <div className="chip-wrap">
                  {conf.discipline_names.map((discipline) => (
                    <Link
                      key={discipline.code || discipline.name_fa}
                      className="chip"
                      href={`/${lang}/conferences${discipline.id ? `?discipline=${discipline.id}` : ""}`}
                    >
                      {en ? discipline.name_en : discipline.name_fa}
                    </Link>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className="panel">
            <h2 className="panel-title">
              <Milestone size={18} aria-hidden="true" /> {t("زمان‌بندی و مهلت‌ها", "Timeline & deadlines")}
            </h2>
            {timeline.length === 0 ? (
              <p className="muted">{t("تاریخی ثبت نشده است.|No dates recorded.")}</p>
            ) : (
              <ol className="conf-timeline">
                {timeline.map((entry) => {
                  const passed = Date.parse(entry.date) < todayMs;
                  return (
                    <li key={`${entry.field}-${entry.date}`} className={passed ? "is-passed" : ""}>
                      <span className="conf-timeline__dot" aria-hidden="true" />
                      <div>
                        <strong>{confLabel(DEADLINE_FIELDS, entry.field, en) || localizedValue(entry.label, lang)}</strong>
                        <p className="muted">
                          <bdi>{formatDateDual(entry.date, lang)}</bdi>
                          {passed ? ` · ${t("گذشته", "passed")}` : ""}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
            {conf.deadline_extensions && conf.deadline_extensions.length > 0 && (
              <div className="conf-extensions">
                <h3 className="panel-subtitle">
                  <ShieldCheck size={17} aria-hidden="true" /> {t("سابقه تمدید مهلت", "Deadline extension history")}
                </h3>
                <ul className="conf-extension-list">
                  {conf.deadline_extensions.map((item) => (
                    <li key={item.id}>
                      <strong>{confLabel(DEADLINE_FIELDS, item.field_name, en)}</strong>:{" "}
                      <bdi className="muted">{formatDateTime(item.old_value, lang)}</bdi> →{" "}
                      <bdi>{formatDateTime(item.new_value, lang)}</bdi>
                      {item.reason ? <span className="muted"> — {item.reason}</span> : null}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="muted conf-note">
              {t(
                "وضعیت پذیرش مقاله، ثبت‌نام و برگزاری مستقل از هم محاسبه می‌شوند؛ بسته‌شدن پذیرش مقاله به معنی پایان ثبت‌نام نیست.",
                "Paper acceptance, registration and event dates are computed independently; closed paper acceptance does not mean registration is closed.",
              )}
            </p>
          </section>

          {conditions && (
            <section className="panel">
              <h2 className="panel-title">
                <FileText size={18} aria-hidden="true" /> {t("شرایط ارسال مقاله", "Submission conditions")}
              </h2>
              <p className="conf-prose">{conditions}</p>
            </section>
          )}

          <section className="panel">
            <h2 className="panel-title">
              <Award size={18} aria-hidden="true" /> {t("نمایه‌ها و اعتبار علمی", "Indexing & academic credit")}
            </h2>
            <p className="muted conf-note">
              {t(
                "پژوه‌نما هیچ رتبه‌بندی یا اعتبار علمی ساختگی منتشر نمی‌کند. هر نمایه یا ادعای برگزارکننده است یا با شاهد مستقل تأیید شده است.",
                "PajouhNama publishes no ranking or invented academic credit. Every index is either an organizer claim or supported by independent evidence.",
              )}
            </p>
            {indexings.length === 0 ? (
              <p className="muted">
                {t("نمایه‌ای برای این همایش ثبت نشده است.|No indexing record is recorded for this conference.")}
              </p>
            ) : (
              <div className="conf-index-grid">
                {verified.length > 0 && (
                  <div className="conf-index-box conf-index-box--verified">
                    <h3>
                      <CheckCircle2 size={17} aria-hidden="true" /> {t("تأیید مستقل‌شده", "Independently verified")}
                    </h3>
                    <ul>
                      {verified.map((row) => (
                        <li key={row.id}>
                          <strong>{confLabel(INDEX_NAMES, row.index_name, en)}</strong>
                          {row.other_index_name ? ` — ${row.other_index_name}` : ""}
                          {row.verified_at ? <span className="muted"> · {formatDateTime(row.verified_at, lang)}</span> : null}
                          {safeUrl(row.evidence_url) && (
                            <a href={safeUrl(row.evidence_url)} target="_blank" rel="noopener noreferrer" className="conf-ext-link">
                              {t("شاهد تأیید", "Verification evidence")}
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {claims.length > 0 && (
                  <div className="conf-index-box conf-index-box--claim">
                    <h3>
                      <ShieldAlert size={17} aria-hidden="true" /> {t("ادعای برگزارکننده (تأیید مستقل نشده)", "Organizer claims (not independently verified)")}
                    </h3>
                    <ul>
                      {claims.map((row) => (
                        <li key={row.id}>
                          <strong>{confLabel(INDEX_NAMES, row.index_name, en)}</strong>
                          {row.other_index_name ? ` — ${row.other_index_name}` : ""}
                          <span className="muted"> · {confLabel(INDEX_VERIFICATION_STATUSES, row.verification_status, en)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>

          {(conf.organizers_detail?.length ?? 0) > 0 || (conf.sponsors_detail?.length ?? 0) > 0 ? (
            <section className="panel">
              <h2 className="panel-title">
                <Users size={18} aria-hidden="true" /> {t("برگزارکنندگان و حامیان", "Organizers & sponsors")}
              </h2>
              {conf.organizers_detail && conf.organizers_detail.length > 0 && (
                <>
                  <h3 className="panel-subtitle">
                    <Building2 size={17} aria-hidden="true" /> {t("برگزارکنندگان", "Organizers")}
                  </h3>
                  <ul className="conf-entity-list">
                    {conf.organizers_detail.map((org) => (
                      <li key={org.id}>
                        <Link href={`/${lang}/atlas/organizations/${org.id}`}>
                          <bdi>{en ? org.name_en || org.name_fa || org.name : org.name_fa || org.name_en || org.name}</bdi>
                        </Link>
                        {org.official_website && (
                          <a href={org.official_website} target="_blank" rel="noopener noreferrer" className="conf-ext-link">
                            <ExternalLink size={14} aria-hidden="true" /> {t("وب‌سایت", "Website")}
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {conf.sponsors_detail && conf.sponsors_detail.length > 0 && (
                <>
                  <h3 className="panel-subtitle">{t("حامیان", "Sponsors")}</h3>
                  <ul className="conf-entity-list">
                    {conf.sponsors_detail.map((org) => (
                      <li key={org.id}>
                        <Link href={`/${lang}/atlas/organizations/${org.id}`}>
                          <bdi>{en ? org.name_en || org.name_fa || org.name : org.name_fa || org.name_en || org.name}</bdi>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          ) : null}

          <ReportConferenceError conferenceId={conf.id} lang={lang} />
        </div>

        <aside className="stack">
          <section className="panel">
            <h2 className="panel-title">{t("هزینه‌ها", "Fees")}</h2>
            <JsonRows data={conf.fees} labels={FEE_LABELS} lang={lang} en={en} />
            {(!conf.fees || Object.keys(conf.fees).length === 0) && (
              <p className="muted">{t("اطلاعات هزینه ثبت نشده است.|No fee information recorded.")}</p>
            )}
          </section>

          <section className="panel">
            <h2 className="panel-title">{t("اطلاعات تماس", "Contact information")}</h2>
            <JsonRows data={conf.contact_information} labels={CONTACT_LABELS} lang={lang} en={en} />
            {(!conf.contact_information || Object.keys(conf.contact_information).length === 0) && (
              <p className="muted">{t("اطلاعات تماس ثبت نشده است.|No contact information recorded.")}</p>
            )}
          </section>

          {conf.files && conf.files.length > 0 && (
            <section className="panel">
              <h2 className="panel-title">
                <FileText size={18} aria-hidden="true" /> {t("فایل‌ها و پیوست‌ها", "Files & attachments")}
              </h2>
              <ul className="conf-file-list">
                {conf.files.map((file, index) => {
                  const url = safeUrl(file.url);
                  const name =
                    localizedValue(file.name ?? file.title, lang) ||
                    localizedValue(file.name_fa ?? file.name_en, lang) ||
                    `${t("فایل", "File")} ${index + 1}`;
                  return (
                    <li key={`${url}-${index}`}>
                      {url ? (
                        <a href={url} target="_blank" rel="noopener noreferrer">
                          <FileText size={15} aria-hidden="true" /> <bdi>{name}</bdi>
                        </a>
                      ) : (
                        <span className="muted"><bdi>{name}</bdi></span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {(conf.sources_detail?.length ?? 0) > 0 || conf.primary_source_name ? (
            <section className="panel">
              <h2 className="panel-title">{t("منابع", "Sources")}</h2>
              <ul className="conf-file-list">
                {conf.primary_source_name && (
                  <li>
                    <strong>{t("منبع اصلی", "Primary source")}:</strong> <bdi>{conf.primary_source_name}</bdi>
                  </li>
                )}
                {(conf.sources_detail ?? []).map((source) => (
                  <li key={source.id}>
                    {safeUrl(source.base_url) ? (
                      <a href={safeUrl(source.base_url)} target="_blank" rel="noopener noreferrer">
                        <bdi>{source.name}</bdi>
                      </a>
                    ) : (
                      <bdi>{source.name}</bdi>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section className="panel conf-side-cta">
            <h2 className="panel-title">{t("دسترسی سریع", "Quick actions")}</h2>
            <Link className="outline sm" href={`/${lang}/conferences?scope=${conf.scope}`}>
              {t("همایش‌های هم‌دامنه", "Same-scope conferences")}
            </Link>
            {conf.country_iso && (
              <Link className="outline sm" href={`/${lang}/conferences?country=${conf.country_iso}`}>
                {t("همایش‌های این کشور", "Conferences in this country")}
              </Link>
            )}
            {firstDiscipline && (
              <Link className="outline sm" href={`/${lang}/conferences?discipline=${firstDiscipline}`}>
                {t("همایش‌های این رشته", "Conferences in this discipline")}
              </Link>
            )}
            <Link className="outline sm" href={`/${lang}/conferences?collection=open_paper`}>
              {t("همایش‌های با پذیرش باز", "Accepting papers")}
            </Link>
          </section>
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="conf-similar" aria-labelledby="conf-similar-heading">
          <div className="line">
            <h2 id="conf-similar-heading">{t("همایش‌های مشابه", "Similar conferences")}</h2>
            <Link className="more" href={`/${lang}/conferences/${buildQuery(similarParams)}`}>
              {t("مشاهده همه", "View all")} <Arrow size={15} aria-hidden="true" />
            </Link>
          </div>
          <div className="conf-grid conf-grid--compact">
            {similar.map((item) => (
              <ConferenceCard key={item.id} item={item} lang={lang} compact />
            ))}
          </div>
        </section>
      )}
    </PageShell>
  );
}
