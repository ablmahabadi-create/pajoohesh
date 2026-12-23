"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CircleAlert, RotateCw, ShieldCheck } from "lucide-react";
import { api, type Country, type EligibilityResponse } from "@/lib/api";
import { ensureAccessToken, readRefreshToken } from "@/lib/auth-session";
import { formatDateTime } from "@/lib/format";
import {
  ACADEMIC_DEGREES,
  APPLICANT_TYPES,
  CAREER_STAGES,
  ELIGIBILITY_REASONS,
  ELIGIBILITY_RESULTS,
  OVERALL_RESULTS,
  label,
} from "@/lib/labels";
import { makeT, optionsFrom, valueText } from "@/lib/discovery";

type TriState = "" | "yes" | "no";

function splitList(value: string): string[] {
  return value
    .split(/[,،]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function boolValue(value: TriState): boolean | undefined {
  if (value === "yes") return true;
  if (value === "no") return false;
  return undefined;
}

function resultTone(result: string): string {
  if (result === "compatible" || result === "compatible_with_checked_criteria") return "success";
  if (result === "mismatch") return "danger";
  return "warning";
}

/**
 * Eligibility check backed by POST /eligibility/check/ (rule-based engine).
 * The UI never computes or guesses a verdict itself: every result shown comes
 * from the API response, including the non-definitive overall note.
 */
export function EligibilityChecker({
  opportunityId,
  lang,
  countries,
}: {
  opportunityId: string;
  lang: string;
  countries: Country[];
}) {
  const en = lang === "en";
  const t = makeT(en);
  const [applicantType, setApplicantType] = useState("");
  const [academicDegree, setAcademicDegree] = useState("");
  const [careerStage, setCareerStage] = useState("");
  const [nationality, setNationality] = useState("");
  const [residence, setResidence] = useState("");
  const [executionCountry, setExecutionCountry] = useState("");
  const [expertise, setExpertise] = useState("");
  const [languages, setLanguages] = useState("");
  const [host, setHost] = useState<TriState>("");
  const [partner, setPartner] = useState<TriState>("");
  const [capacity, setCapacity] = useState<TriState>("");
  const [coFunding, setCoFunding] = useState<TriState>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<EligibilityResponse | null>(null);

  function context(): Record<string, unknown> {
    const payload: Record<string, unknown> = {};
    if (applicantType) payload.applicant_type = applicantType;
    if (academicDegree) payload.academic_degree = academicDegree;
    if (careerStage) payload.career_stage = careerStage;
    if (nationality) payload.nationality = nationality;
    if (residence) payload.residence_country = residence;
    if (executionCountry) payload.execution_country = executionCountry;
    if (expertise.trim()) payload.expertise = splitList(expertise);
    if (languages.trim()) payload.languages = splitList(languages);
    if (boolValue(host) !== undefined) payload.has_university_host = boolValue(host);
    if (boolValue(partner) !== undefined) payload.has_research_partner = boolValue(partner);
    if (boolValue(capacity) !== undefined) {
      payload.institutional_application_capacity = boolValue(capacity);
    }
    if (boolValue(coFunding) !== undefined) payload.co_funding_capacity = boolValue(coFunding);
    return payload;
  }

  async function run(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (readRefreshToken()) await ensureAccessToken();
      const data = await api.eligibility.check(opportunityId, context());
      setResult(data);
    } catch (err) {
      const status = (err as { status?: number }).status;
      setResult(null);
      setError(
        status === 0
          ? t(
              "ارتباط با سامانه برقرار نشد. اجرا بودن API را بررسی کنید و دوباره تلاش کنید.",
              "Could not reach the service. Check that the API is running and try again.",
            )
          : t(
              "دریافت نتیجه از موتور واجد شرایط بودن ممکن نشد.",
              "Could not get a result from the eligibility engine.",
            ),
      );
    } finally {
      setLoading(false);
    }
  }

  const triOptions: Array<{ value: TriState; label: string }> = [
    { value: "", label: t("اعلام نشده", "Not stated") },
    { value: "yes", label: t("دارم / بله", "Yes") },
    { value: "no", label: t("ندارم / خیر", "No") },
  ];

  return (
    <section
      id="eligibility-check"
      className="panel eligibility-panel"
      aria-labelledby="eligibility-check-title"
    >
      <h2 className="panel-title" id="eligibility-check-title">
        <ShieldCheck size={20} aria-hidden="true" />
        {t("بررسی شرایط متقاضی", "Check your eligibility")}
      </h2>
      <p className="muted">
        {t(
          "اطلاعات خود را وارد کنید تا موتور قواعد پژوه‌نما هر شرط اعلام‌شده را جداگانه ارزیابی کند. این نتیجه تضمین واجد شرایط بودن نیست؛ تصمیم نهایی با سازمان تأمین‌کننده است.",
          "Enter your details so the PajouhNama rules engine can evaluate each announced criterion. This is not a guarantee of eligibility; the final decision rests with the funding organisation.",
        )}
      </p>
      <form className="eligibility-form" onSubmit={run}>
        <div className="eligibility-grid">
          <div className="filter-field">
            <label htmlFor="elig-applicant">{t("نوع متقاضی", "Applicant type")}</label>
            <select
              id="elig-applicant"
              value={applicantType}
              onChange={(event) => setApplicantType(event.target.value)}
            >
              <option value="">{t("اعلام نشده", "Not stated")}</option>
              {optionsFrom(APPLICANT_TYPES, en).map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="elig-degree">{t("مقطع تحصیلی", "Academic degree")}</label>
            <select
              id="elig-degree"
              value={academicDegree}
              onChange={(event) => setAcademicDegree(event.target.value)}
            >
              <option value="">{t("اعلام نشده", "Not stated")}</option>
              {optionsFrom(ACADEMIC_DEGREES, en).map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="elig-career">{t("مرحله شغلی", "Career stage")}</label>
            <select
              id="elig-career"
              value={careerStage}
              onChange={(event) => setCareerStage(event.target.value)}
            >
              <option value="">{t("اعلام نشده", "Not stated")}</option>
              {optionsFrom(CAREER_STAGES, en).map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="elig-nationality">{t("تابعیت", "Nationality")}</label>
            <select
              id="elig-nationality"
              value={nationality}
              onChange={(event) => setNationality(event.target.value)}
            >
              <option value="">{t("اعلام نشده", "Not stated")}</option>
              {countries.map((country) => (
                <option key={country.iso_code} value={country.iso_code}>
                  {en ? country.name_en : country.name_fa}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="elig-residence">{t("کشور اقامت", "Country of residence")}</label>
            <select
              id="elig-residence"
              value={residence}
              onChange={(event) => setResidence(event.target.value)}
            >
              <option value="">{t("اعلام نشده", "Not stated")}</option>
              {countries.map((country) => (
                <option key={country.iso_code} value={country.iso_code}>
                  {en ? country.name_en : country.name_fa}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="elig-execution">{t("کشور اجرا", "Execution country")}</label>
            <select
              id="elig-execution"
              value={executionCountry}
              onChange={(event) => setExecutionCountry(event.target.value)}
            >
              <option value="">{t("اعلام نشده", "Not stated")}</option>
              {countries.map((country) => (
                <option key={country.iso_code} value={country.iso_code}>
                  {en ? country.name_en : country.name_fa}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="elig-expertise">
              {t("تخصص‌ها (با ویرگول جدا کنید)", "Expertise (comma separated)")}
            </label>
            <input
              id="elig-expertise"
              type="text"
              value={expertise}
              placeholder={t("مثلاً: هوش مصنوعی، علوم داده", "e.g. Artificial Intelligence, Data Science")}
              onChange={(event) => setExpertise(event.target.value)}
            />
          </div>
          <div className="filter-field">
            <label htmlFor="elig-languages">
              {t("زبان‌ها (با ویرگول جدا کنید)", "Languages (comma separated)")}
            </label>
            <input
              id="elig-languages"
              type="text"
              value={languages}
              placeholder={t("مثلاً: fa, en", "e.g. fa, en")}
              onChange={(event) => setLanguages(event.target.value)}
            />
          </div>
          <div className="filter-field">
            <label htmlFor="elig-host">{t("میزبان دانشگاهی دارم؟", "University host available?")}</label>
            <select
              id="elig-host"
              value={host}
              onChange={(event) => setHost(event.target.value as TriState)}
            >
              {triOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="elig-partner">{t("شریک پژوهشی دارم؟", "Research partner available?")}</label>
            <select
              id="elig-partner"
              value={partner}
              onChange={(event) => setPartner(event.target.value as TriState)}
            >
              {triOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="elig-capacity">
              {t("امکان درخواست نهادی دارم؟", "Institutional application capacity?")}
            </label>
            <select
              id="elig-capacity"
              value={capacity}
              onChange={(event) => setCapacity(event.target.value as TriState)}
            >
              {triOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="elig-cofunding">
              {t("توان تأمین مالی مشترک دارم؟", "Co-funding capacity?")}
            </label>
            <select
              id="elig-cofunding"
              value={coFunding}
              onChange={(event) => setCoFunding(event.target.value as TriState)}
            >
              {triOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="eligibility-actions">
          <button className="primary" type="submit" disabled={loading}>
            <ShieldCheck size={17} aria-hidden="true" />
            {loading
              ? t("در حال ارزیابی…", "Checking…")
              : t("ارزیابی شرایط", "Check eligibility")}
          </button>
          {result && (
            <span className="muted" role="status">
              {t("آخرین ارزیابی", "Last check")}: {formatDateTime(result.generated_at, lang)}
            </span>
          )}
        </div>
      </form>

      {error && (
        <div className="notice notice--error" role="alert">
          <strong className="notice-title">
            <CircleAlert size={17} aria-hidden="true" />
            {t("ارزیابی انجام نشد", "The check did not run")}
          </strong>
          <p>{error}</p>
          <button className="outline sm" type="button" onClick={() => run()} disabled={loading}>
            <RotateCw size={15} aria-hidden="true" />
            {t("تلاش دوباره", "Try again")}
          </button>
        </div>
      )}

      {result && (
        <div className="eligibility-result" aria-live="polite">
          <div className={`eligibility-result__overall is-${resultTone(result.overall_result)}`}>
            <small>{t("نتیجه کلی (بر اساس API)", "Overall result (from the API)")}</small>
            <strong>
              <span className={`badge badge--${resultTone(result.overall_result)}`}>
                {label(ELIGIBILITY_RESULTS, result.overall_result, en)}
              </span>
            </strong>
            <p>
              {OVERALL_RESULTS[result.overall_result]
                ? makeT(en)(OVERALL_RESULTS[result.overall_result])
                : result.overall_note || ""}
            </p>
            <p className="muted">
              {t(
                "این خروجی مستقیماً از موتور قواعد API است و حکم قطعی واجد شرایط بودن نیست.",
                "This output comes directly from the API rules engine and is not a definitive eligibility verdict.",
              )}
            </p>
          </div>
          {(result.criteria?.length ?? 0) > 0 && (
            <ul className="criteria-result-list">
              {result.criteria!.map((criterion) => (
                <li key={criterion.criterion_id} className="criteria-result">
                  <div className="criteria-result__head">
                    <strong dir="auto">{criterion.criterion_title || criterion.criterion_id}</strong>
                    <span className={`badge badge--${resultTone(criterion.result)}`}>
                      {label(ELIGIBILITY_RESULTS, criterion.result, en)}
                    </span>
                  </div>
                  {criterion.reason && (
                    <p>
                      {ELIGIBILITY_REASONS[criterion.reason]
                        ? makeT(en)(ELIGIBILITY_REASONS[criterion.reason])
                        : criterion.reason}
                    </p>
                  )}
                  <div className="criteria-result__values">
                    {valueText(criterion.required_value, en) && (
                      <small>
                        {t("شرط اعلام‌شده", "Announced requirement")}:{" "}
                        <bdi>{valueText(criterion.required_value, en)}</bdi>
                      </small>
                    )}
                    {valueText(criterion.user_value, en) && (
                      <small>
                        {t("مقدار شما", "Your value")}:{" "}
                        <bdi>{valueText(criterion.user_value, en)}</bdi>
                      </small>
                    )}
                    <small>
                      {criterion.mandatory
                        ? t("شرط الزامی", "Mandatory criterion")
                        : t("شرط غیرالزامی", "Optional criterion")}
                    </small>
                  </div>
                  {criterion.clarification_question && (
                    <p className="muted">{criterion.clarification_question}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="muted">
            {t(
              "برای ثبت‌نام یا ارسال درخواست، فقط از لینک رسمی سازمان استفاده کنید.",
              "For registration or submission, use only the organisation's official link.",
            )}{" "}
            <Link href={`/${lang}/workspace`}>
              {t("ذخیره در میزکار", "Workspace")}
            </Link>
          </p>
        </div>
      )}
    </section>
  );
}
