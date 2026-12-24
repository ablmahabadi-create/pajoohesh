"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api";
import { makeT } from "@/lib/discovery";
import { FormProgress, OfflineHint, PreviewList, errorMessage, isValidEmail } from "./shared";

const CATEGORIES: Array<[string, string]> = [
  ["general", "پرسش عمومی|General question"],
  ["data", "داده‌ها و اصلاح اطلاعات|Data and corrections"],
  ["technical", "مشکل فنی|Technical problem"],
  ["accessibility", "دسترس‌پذیری|Accessibility"],
  ["other", "سایر|Other"],
];

const STEPS = [
  { fa: "پیام", en: "Message" },
  { fa: "پیش‌نمایش و ارسال", en: "Review & send" },
];

/** R09: support contact form via POST /contact/. */
export function ContactForm({ lang }: { lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [sent, setSent] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("general");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);

  function validate(target: number): Record<string, string> {
    const next: Record<string, string> = {};
    if (target === 0) {
      if (name.trim().length < 2) next.name = t("نام را وارد کنید.|Enter your name.");
      if (!email.trim() || !isValidEmail(email)) next.email = t("نشانی رایانامه معتبر وارد کنید.|Enter a valid email address.");
      if (subject.trim().length < 3) next.subject = t("موضوع را کامل‌تر بنویسید.|Write a longer subject.");
      if (message.trim().length < 10) next.message = t("متن پیام را کامل‌تر بنویسید (حداقل ۱۰ نویسه).|Write a longer message (at least 10 characters).");
    }
    if (target === 1) {
      if (!consent) next.consent = t("برای ارسال، موافقت لازم است.|Consent is required to send.");
      if (!isValidEmail(email)) next.email = t("نشانی رایانامه معتبر نیست.|The email address is not valid.");
    }
    return next;
  }

  function nextStep() {
    const found = validate(0);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setStep(1);
  }

  async function submit() {
    const found = validate(1);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    setSubmitError("");
    try {
      await api.submissions.contact({
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        category,
        message: message.trim(),
        consent: true,
      });
      setSent(true);
    } catch (error) {
      setSubmitError(errorMessage(error, en));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <section className="panel form-success" role="status" aria-live="polite">
        <h2 className="panel-title">
          <CheckCircle2 size={19} aria-hidden="true" />
          {t("پیام شما ثبت شد|Your message was received")}
        </h2>
        <p>
          {t(
            "پیام شما در صف بررسی قرار گرفت. پاسخ از طریق رایانامه‌ای که وارد کردید فرستاده می‌شود؛ زمان پاسخ قطعی اعلام نمی‌شود.|Your message entered the queue. A reply will go to the email address you entered; no fixed response time is promised.",
          )}
        </p>
        <p className="muted">
          {t(
            "اگر موضوع مربوط به یک رکورد مشخص است، می‌توانید از فرم گزارش خطا یا درخواست اصلاح استفاده کنید تا کد رهگیری بگیرید.|If your message is about a specific record, use the error report or correction form to get a tracking code.",
          )}
        </p>
      </section>
    );
  }

  const err = (key: string) =>
    errors[key] ? (
      <span className="field-error" role="alert">
        {errors[key]}
      </span>
    ) : null;
  const categoryLabel = t(CATEGORIES.find(([value]) => value === category)?.[1] || category);

  return (
    <section className="panel form-shell">
      <FormProgress steps={STEPS} current={step} en={en} />

      {step === 0 && (
        <div className="form-grid">
          <label className="form-field">
            <span>{t("نام و نام خانوادگی *|Full name *")}</span>
            <input value={name} onChange={(event) => setName(event.target.value)} maxLength={200} required />
            {err("name")}
          </label>
          <label className="form-field">
            <span>{t("رایانامه *|Email *")}</span>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} dir="ltr" required />
            {err("email")}
          </label>
          <label className="form-field">
            <span>{t("موضوع *|Subject *")}</span>
            <input value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={300} required />
            {err("subject")}
          </label>
          <label className="form-field">
            <span>{t("دسته پیام|Message category")}</span>
            <select value={category} onChange={(event) => setCategory(event.target.value)}>
              {CATEGORIES.map(([value, label]) => (
                <option key={value} value={value}>
                  {t(label)}
                </option>
              ))}
            </select>
          </label>
          <label className="form-field form-field--full">
            <span>{t("متن پیام *|Message *")}</span>
            <textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={5} required />
            {err("message")}
          </label>
        </div>
      )}

      {step === 1 && (
        <div>
          <PreviewList
            en={en}
            rows={[
              [t("نام|Name"), name],
              [t("رایانامه|Email"), email],
              [t("موضوع|Subject"), subject],
              [t("دسته|Category"), categoryLabel],
              [t("پیام|Message"), message],
            ]}
          />
          <label className="form-field form-field--full ws-form-check">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span>
              {t(
                "موافقم پیام من برای پاسخ‌دهی ثبت و بررسی شود. *",
                "I agree that my message is stored and reviewed to answer it. *",
              )}
            </span>
          </label>
          {err("consent")}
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
          <button type="button" className="outline" onClick={() => setStep(0)} disabled={busy}>
            {t("مرحله قبل|Previous")}
          </button>
        )}
        {step === 0 ? (
          <button type="button" className="primary" onClick={nextStep}>
            {t("پیش‌نمایش|Preview")}
          </button>
        ) : (
          <button type="button" className="primary" onClick={() => void submit()} disabled={busy}>
            {busy ? t("در حال ارسال…|Sending…") : t("ارسال پیام|Send message")}
          </button>
        )}
        <span className="muted form-step-count">
          {t("مرحله|Step")} {(step + 1).toLocaleString(en ? "en" : "fa-IR")} / {STEPS.length.toLocaleString(en ? "en" : "fa-IR")}
        </span>
      </div>
    </section>
  );
}
