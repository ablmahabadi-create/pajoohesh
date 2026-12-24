"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { makeT } from "@/lib/discovery";
import {
  FormProgress,
  OfflineHint,
  PreviewList,
  TrackingResult,
  errorMessage,
  isValidEmail,
  isValidHttpUrl,
  splitList,
} from "./shared";

const STEPS = [
  { fa: "اطلاعات پایه", en: "Basics" },
  { fa: "سازمان و زمان", en: "Organization & dates" },
  { fa: "فرستنده", en: "Sender" },
  { fa: "پیش‌نمایش", en: "Review" },
];

type Errors = Record<string, string>;

/** R09: suggest a research opportunity through POST /submissions/opportunity-suggestions/. */
export function OpportunitySuggestionForm({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [tracking, setTracking] = useState("");

  const [title, setTitle] = useState("");
  const [originalTitle, setOriginalTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [mainObjective, setMainObjective] = useState("");
  const [keywords, setKeywords] = useState("");
  const [organizations, setOrganizations] = useState("");
  const [countries, setCountries] = useState("");
  const [deadline, setDeadline] = useState("");
  const [officialUrl, setOfficialUrl] = useState("");
  const [applicationUrl, setApplicationUrl] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);

  function validate(target: number): Errors {
    const next: Errors = {};
    if (target === 0) {
      if (title.trim().length < 3) next.title = t("عنوان را کامل‌تر بنویسید (حداقل ۳ نویسه).|Write a longer title (at least 3 characters).");
      if (summary.trim().length < 10) next.summary = t("خلاصه را کامل‌تر بنویسید (حداقل ۱۰ نویسه).|Write a longer summary (at least 10 characters).");
    }
    if (target === 1) {
      if (!isValidHttpUrl(officialUrl)) next.officialUrl = t("نشانی وب باید با http یا https شروع شود.|The web address must start with http or https.");
      if (!isValidHttpUrl(applicationUrl)) next.applicationUrl = t("نشانی وب باید با http یا https شروع شود.|The web address must start with http or https.");
    }
    if (target === 2) {
      if (!isValidEmail(email)) next.email = t("نشانی رایانامه معتبر نیست.|The email address is not valid.");
      if (!consent) next.consent = t("برای ارسال، موافقت لازم است.|Consent is required to submit.");
    }
    if (target === 3) {
      if (!isValidHttpUrl(evidenceUrl)) next.evidenceUrl = t("نشانی شاهد باید با http یا https شروع شود.|The evidence link must start with http or https.");
      if (!consent) next.consent = t("برای ارسال، موافقت لازم است.|Consent is required to submit.");
    }
    return next;
  }

  function nextStep() {
    const found = validate(step);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setStep((value) => Math.min(STEPS.length - 1, value + 1));
  }

  async function submit() {
    const found = validate(3);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    setSubmitError("");
    try {
      const response = await api.submissions.suggest({
        title: title.trim(),
        original_title: originalTitle.trim(),
        summary: summary.trim(),
        main_objective: mainObjective.trim(),
        organization_names: splitList(organizations),
        country_codes: splitList(countries).map((item) => item.toUpperCase()),
        keywords: splitList(keywords),
        deadline: deadline ? new Date(deadline).toISOString() : null,
        official_url: officialUrl.trim(),
        application_url: applicationUrl.trim(),
        evidence_url: evidenceUrl.trim(),
        notes: notes.trim(),
        submitter_name: name.trim(),
        submitter_email: email.trim(),
        consent: true,
      });
      setTracking(String(response.tracking_id || ""));
    } catch (error) {
      setSubmitError(errorMessage(error, en));
    } finally {
      setBusy(false);
    }
  }

  if (tracking) {
    return (
      <TrackingResult trackingId={tracking} lang={lang} title={t("پیشنهاد فرصت پژوهشی ثبت شد|Opportunity suggestion received")}>
        <p>
          {t(
            "پیشنهاد شما برای بررسی تحریریه ثبت شد و بدون بررسی منتشر نمی‌شود.|Your suggestion was recorded for editorial review and is not published without review.",
          )}
        </p>
      </TrackingResult>
    );
  }

  const err = (key: string) =>
    errors[key] ? (
      <span className="field-error" role="alert">
        {errors[key]}
      </span>
    ) : null;

  return (
    <section className="panel form-shell">
      <FormProgress steps={STEPS} current={step} en={en} />

      {step === 0 && (
        <div className="form-grid">
          <label className="form-field form-field--full">
            <span>{t("عنوان فرصت *|Opportunity title *")}</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={400} required />
            {err("title")}
          </label>
          <label className="form-field">
            <span>{t("عنوان اصلی (اگر انگلیسی است)|Original title (if not Persian)")}</span>
            <input value={originalTitle} onChange={(event) => setOriginalTitle(event.target.value)} maxLength={400} dir="ltr" />
          </label>
          <label className="form-field">
            <span>{t("کلیدواژه‌ها (با ویرگول جدا کنید)|Keywords (comma separated)")}</span>
            <input value={keywords} onChange={(event) => setKeywords(event.target.value)} />
          </label>
          <label className="form-field form-field--full">
            <span>{t("خلاصه *|Summary *")}</span>
            <textarea value={summary} onChange={(event) => setSummary(event.target.value)} rows={4} required />
            {err("summary")}
          </label>
          <label className="form-field form-field--full">
            <span>{t("هدف اصلی|Main objective")}</span>
            <textarea value={mainObjective} onChange={(event) => setMainObjective(event.target.value)} rows={3} />
          </label>
        </div>
      )}

      {step === 1 && (
        <div className="form-grid">
          <label className="form-field">
            <span>{t("سازمان‌های برگزارکننده (با ویرگول)|Organizations (comma separated)")}</span>
            <input value={organizations} onChange={(event) => setOrganizations(event.target.value)} />
          </label>
          <label className="form-field">
            <span>{t("کد کشورها (مثلاً IR, DE)|Country codes (e.g. IR, DE)")}</span>
            <input value={countries} onChange={(event) => setCountries(event.target.value)} dir="ltr" />
          </label>
          <label className="form-field">
            <span>{t("مهلت (به وقت محلی شما)|Deadline (your local time)")}</span>
            <input type="datetime-local" value={deadline} onChange={(event) => setDeadline(event.target.value)} dir="ltr" />
          </label>
          <label className="form-field">
            <span>{t("نشانی رسمی فراخوان|Official call URL")}</span>
            <input type="url" value={officialUrl} onChange={(event) => setOfficialUrl(event.target.value)} dir="ltr" placeholder="https://" />
            {err("officialUrl")}
          </label>
          <label className="form-field">
            <span>{t("نشانی درخواست|Application URL")}</span>
            <input type="url" value={applicationUrl} onChange={(event) => setApplicationUrl(event.target.value)} dir="ltr" placeholder="https://" />
            {err("applicationUrl")}
          </label>
        </div>
      )}

      {step === 2 && (
        <div className="form-grid">
          <label className="form-field">
            <span>{t("نام شما (اختیاری)|Your name (optional)")}</span>
            <input value={name} onChange={(event) => setName(event.target.value)} maxLength={200} />
          </label>
          <label className="form-field">
            <span>{t("رایانامه (اختیاری)|Email (optional)")}</span>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} dir="ltr" />
            {err("email")}
          </label>
          <label className="form-field form-field--full">
            <span>{t("یادداشت برای تحریریه (اختیاری)|Notes for editors (optional)")}</span>
            <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} />
          </label>
          <label className="form-field form-field--full ws-form-check">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span>
              {t(
                "تأیید می‌کنم اطلاعات را صادقانه وارد کرده‌ام و با بررسی تحریریه موافقم. *",
                "I confirm this information is accurate and agree to editorial review. *",
              )}
            </span>
          </label>
          {err("consent")}
        </div>
      )}

      {step === 3 && (
        <div>
          {err("evidenceUrl")}
          <PreviewList
            en={en}
            rows={[
              [t("عنوان|Title"), title],
              [t("خلاصه|Summary"), summary],
              [t("هدف اصلی|Main objective"), mainObjective],
              [t("سازمان‌ها|Organizations"), organizations],
              [t("کشورها|Countries"), countries],
              [t("کلیدواژه‌ها|Keywords"), keywords],
              [t("مهلت|Deadline"), deadline ? deadline.replace("T", " ") : ""],
              [t("نشانی رسمی|Official URL"), officialUrl],
              [t("نشانی درخواست|Application URL"), applicationUrl],
              [t("یادداشت|Notes"), notes],
              [t("نام فرستنده|Sender name"), name],
              [t("رایانامه فرستنده|Sender email"), email],
            ]}
          />
          <label className="form-field form-field--full">
            <span>{t("نشانی شاهد (اختیاری)|Evidence URL (optional)")}</span>
            <input type="url" value={evidenceUrl} onChange={(event) => setEvidenceUrl(event.target.value)} dir="ltr" placeholder="https://" />
          </label>
          {submitError && (
            <p className="form-error" role="alert">
              {submitError}
            </p>
          )}
          <OfflineHint en={en} />
        </div>
      )}

      <div className="form-actions">
        {step > 0 && (
          <button type="button" className="outline" onClick={() => setStep((value) => value - 1)} disabled={busy}>
            {t("مرحله قبل|Previous")}
          </button>
        )}
        {step < STEPS.length - 1 ? (
          <button type="button" className="primary" onClick={nextStep}>
            {t("مرحله بعد|Next")}
          </button>
        ) : (
          <button type="button" className="primary" onClick={() => void submit()} disabled={busy}>
            {busy ? t("در حال ارسال…|Sending…") : t("ارسال پیشنهاد|Submit suggestion")}
          </button>
        )}
        <span className="muted form-step-count">
          {t("مرحله|Step")} {(step + 1).toLocaleString(en ? "en" : "fa-IR")} / {STEPS.length.toLocaleString(en ? "en" : "fa-IR")}
        </span>
      </div>
    </section>
  );
}
