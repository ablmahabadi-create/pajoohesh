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
} from "./shared";

export type RecordKind = "research_need" | "conference" | "source";

const COPY: Record<
  RecordKind,
  {
    title: { fa: string; en: string };
    desc: { fa: string; en: string };
    details: { fa: string; en: string };
    detailsHint: { fa: string; en: string };
    urlLabel: { fa: string; en: string };
    success: { fa: string; en: string };
  }
> = {
  research_need: {
    title: { fa: "عنوان نیاز پژوهشی *", en: "Research need title *" },
    desc: { fa: "شرح نیاز پژوهشی *", en: "Description of the need *" },
    details: { fa: "جزئیات پیشنهادی", en: "Suggested details" },
    detailsHint: {
      fa: "سازمان اعلام‌کننده، مسئله پژوهشی، خروجی مورد انتظار و هر نکته دیگر.",
      en: "Announcing organization, research problem, expected output and any other note.",
    },
    urlLabel: { fa: "نشانی صفحه رسمی نیاز", en: "Official page URL for the need" },
    success: { fa: "پیشنهاد نیاز پژوهشی ثبت شد", en: "Research need suggestion received" },
  },
  conference: {
    title: { fa: "عنوان همایش *", en: "Conference title *" },
    desc: { fa: "معرفی کوتاه همایش *", en: "Short introduction *" },
    details: { fa: "جزئیات پیشنهادی", en: "Suggested details" },
    detailsHint: {
      fa: "تاریخ برگزاری، مهلت مقاله، محل یا آنلاین بودن، برگزارکننده و محورهای علمی.",
      en: "Dates, paper deadline, venue or online mode, organizers and scientific topics.",
    },
    urlLabel: { fa: "نشانی سایت رسمی همایش", en: "Official conference website" },
    success: { fa: "پیشنهاد همایش ثبت شد", en: "Conference suggestion received" },
  },
  source: {
    title: { fa: "نام منبع *", en: "Source name *" },
    desc: { fa: "توضیح منبع *", en: "Source description *" },
    details: { fa: "دسته داده، محدودیت‌ها و نکات", en: "Data category, limitations and notes" },
    detailsHint: {
      fa: "این منبع چه داده‌ای دارد، هر چند وقت به‌روز می‌شود و آیا اجازه استفاده عمومی دارد.",
      en: "What data it holds, how often it updates and whether public reuse is allowed.",
    },
    urlLabel: { fa: "نشانی وب منبع", en: "Source website URL" },
    success: { fa: "پیشنهاد منبع ثبت شد", en: "Source suggestion received" },
  },
};

const STEPS = [
  { fa: "اطلاعات اصلی", en: "Main details" },
  { fa: "شاهد و فرستنده", en: "Evidence & sender" },
  { fa: "پیش‌نمایش", en: "Review" },
];

/** R09: suggest a research need, conference or source via POST /submissions/record-suggestions/. */
export function RecordSuggestionForm({ lang, kind }: { lang: string; kind: RecordKind }) {
  const en = lang === "en";
  const t = makeT(en);
  const copy = COPY[kind];
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [tracking, setTracking] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [details, setDetails] = useState("");
  const [url, setUrl] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);

  function validate(target: number): Record<string, string> {
    const next: Record<string, string> = {};
    if (target === 0) {
      if (title.trim().length < 3) next.title = t("عنوان را کامل‌تر بنویسید (حداقل ۳ نویسه).|Write a longer title (at least 3 characters).");
      if (description.trim().length < 10) next.description = t("توضیح را کامل‌تر بنویسید (حداقل ۱۰ نویسه).|Write a longer description (at least 10 characters).");
    }
    if (target === 1) {
      if (!isValidHttpUrl(url)) next.url = t("نشانی وب باید با http یا https شروع شود.|The web address must start with http or https.");
      if (!isValidHttpUrl(evidenceUrl)) next.evidenceUrl = t("نشانی شاهد باید با http یا https شروع شود.|The evidence link must start with http or https.");
      if (!isValidEmail(email)) next.email = t("نشانی رایانامه معتبر نیست.|The email address is not valid.");
    }
    if (target === 2) {
      if (!consent) next.consent = t("برای ارسال، موافقت لازم است.|Consent is required to submit.");
      if (!isValidHttpUrl(url)) next.url = t("نشانی وب باید با http یا https شروع شود.|The web address must start with http or https.");
      if (!isValidHttpUrl(evidenceUrl)) next.evidenceUrl = t("نشانی شاهد باید با http یا https شروع شود.|The evidence link must start with http or https.");
      if (!isValidEmail(email)) next.email = t("نشانی رایانامه معتبر نیست.|The email address is not valid.");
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
    const found = validate(2);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    setSubmitError("");
    try {
      const response = await api.submissions.suggestRecord({
        kind,
        title: title.trim(),
        description: description.trim(),
        details: details.trim(),
        url: url.trim(),
        evidence_url: evidenceUrl.trim(),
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
      <TrackingResult trackingId={tracking} lang={lang} title={t(copy.success.fa, copy.success.en)}>
        <p>
          {t(
            "پیشنهاد شما ثبت شد و در صف بررسی تحریریه قرار گرفت. انتشار بدون بررسی انجام نمی‌شود.|Your suggestion was recorded and entered the editorial review queue. Nothing is published without review.",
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
            <span>{t(copy.title.fa, copy.title.en)}</span>
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={400} required />
            {err("title")}
          </label>
          <label className="form-field form-field--full">
            <span>{t(copy.desc.fa, copy.desc.en)}</span>
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={4} required />
            {err("description")}
          </label>
          <label className="form-field form-field--full">
            <span>{t(copy.details.fa, copy.details.en)}</span>
            <textarea value={details} onChange={(event) => setDetails(event.target.value)} rows={4} />
            <span className="muted form-hint">{t(copy.detailsHint.fa, copy.detailsHint.en)}</span>
          </label>
        </div>
      )}

      {step === 1 && (
        <div className="form-grid">
          <label className="form-field form-field--full">
            <span>{t(copy.urlLabel.fa, copy.urlLabel.en)}</span>
            <input type="url" value={url} onChange={(event) => setUrl(event.target.value)} dir="ltr" placeholder="https://" />
            {err("url")}
          </label>
          <label className="form-field form-field--full">
            <span>{t("نشانی شاهد یا منبع (اختیاری)|Evidence or source URL (optional)")}</span>
            <input type="url" value={evidenceUrl} onChange={(event) => setEvidenceUrl(event.target.value)} dir="ltr" placeholder="https://" />
            {err("evidenceUrl")}
          </label>
          <label className="form-field">
            <span>{t("نام شما (اختیاری)|Your name (optional)")}</span>
            <input value={name} onChange={(event) => setName(event.target.value)} maxLength={200} />
          </label>
          <label className="form-field">
            <span>{t("رایانامه (اختیاری)|Email (optional)")}</span>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} dir="ltr" />
            {err("email")}
          </label>
        </div>
      )}

      {step === 2 && (
        <div>
          <PreviewList
            en={en}
            rows={[
              [t("عنوان|Title"), title],
              [t("توضیح|Description"), description],
              [t("جزئیات|Details"), details],
              [t("نشانی وب|URL"), url],
              [t("نشانی شاهد|Evidence URL"), evidenceUrl],
              [t("نام فرستنده|Sender name"), name],
              [t("رایانامه فرستنده|Sender email"), email],
            ]}
          />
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
          {err("url")}
          {err("evidenceUrl")}
          {err("email")}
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
