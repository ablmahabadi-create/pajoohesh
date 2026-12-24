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

const ERROR_TYPES: Array<[string, string]> = [
  ["wrong_title", "عنوان نادرست|Wrong title"],
  ["wrong_translation", "ترجمه نادرست|Wrong translation"],
  ["wrong_amount", "مبلغ نادرست|Wrong amount"],
  ["wrong_currency", "ارز نادرست|Wrong currency"],
  ["wrong_deadline", "مهلت یا تاریخ نادرست|Wrong deadline or date"],
  ["undeclared_extension", "تمدید اعلام‌نشده|Undeclared extension"],
  ["closed_call", "فراخوان بسته شده|Call is closed"],
  ["cancelled_call", "فراخوان یا همایش لغو شده|Call or conference cancelled"],
  ["broken_link", "لینک خراب|Broken link"],
  ["wrong_eligibility", "شرایط نادرست|Wrong eligibility"],
  ["wrong_geography", "اطلاعات جغرافیایی نادرست|Wrong geography"],
  ["duplicate", "رکورد تکراری|Duplicate record"],
  ["invalid_source", "منبع نامعتبر|Invalid source"],
  ["incomplete", "اطلاعات ناقص|Incomplete information"],
  ["copyright", "مشکل حق نشر|Copyright issue"],
  ["other", "سایر|Other"],
];

const CORRECTION_TYPES: Array<[string, string]> = [
  ["correction_request", "درخواست اصلاح اطلاعات|Request an information correction"],
  ["incomplete", "تکمیل اطلاعات ناقص|Add missing information"],
  ["deletion_request", "درخواست حذف رکورد|Request removal of a record"],
  ["other", "سایر|Other"],
];

const STEPS = [
  { fa: "مورد و نوع", en: "Target & type" },
  { fa: "جزئیات", en: "Details" },
  { fa: "فرستنده", en: "Sender" },
  { fa: "پیش‌نمایش", en: "Review" },
];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** R09: error report or correction request via POST /corrections/ (optional opportunity or conference target). */
export function CorrectionForm({
  lang,
  mode,
  initialTargetType = "",
  initialTargetId = "",
}: {
  lang: string;
  mode: "error" | "correction";
  initialTargetType?: "opportunity" | "conference" | "";
  initialTargetId?: string;
}) {
  const en = lang === "en";
  const t = makeT(en);
  const types = mode === "error" ? ERROR_TYPES : CORRECTION_TYPES;
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [tracking, setTracking] = useState("");

  const [targetType, setTargetType] = useState<"opportunity" | "conference" | "">(initialTargetType);
  const [targetId, setTargetId] = useState(initialTargetId);
  const [reportType, setReportType] = useState(types[0][0]);
  const [fieldName, setFieldName] = useState("");
  const [currentValue, setCurrentValue] = useState("");
  const [suggestedValue, setSuggestedValue] = useState("");
  const [description, setDescription] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);

  function validate(target: number): Record<string, string> {
    const next: Record<string, string> = {};
    if (target === 0) {
      if (!types.some(([value]) => value === reportType)) {
        next.reportType = t("نوع گزارش را انتخاب کنید.|Choose a report type.");
      }
      if (targetType && !UUID_RE.test(targetId.trim())) {
        next.targetId = t(
          "شناسه رکورد باید یک UUID معتبر باشد. اگر شناسه را ندارید، گزینه «بدون رکورد خاص» را انتخاب کنید.|The record ID must be a valid UUID. If you do not have it, choose “no specific record”.",
        );
      }
    }
    if (target === 1) {
      if (description.trim().length < 10 && suggestedValue.trim().length < 3) {
        next.description = t(
          "توضیح خطا یا مقدار پیشنهادی را کامل‌تر بنویسید (حداقل ۱۰ نویسه برای توضیح).|Write a longer description or suggested value (at least 10 characters for the description).",
        );
      }
    }
    if (target === 2) {
      if (!isValidEmail(email)) next.email = t("نشانی رایانامه معتبر نیست.|The email address is not valid.");
      if (!consent) next.consent = t("برای ارسال، موافقت لازم است.|Consent is required to submit.");
    }
    if (target === 3) {
      if (!isValidHttpUrl(evidenceUrl)) next.evidenceUrl = t("نشانی شاهد باید با http یا https شروع شود.|The evidence link must start with http or https.");
      if (!consent) next.consent = t("برای ارسال، موافقت لازم است.|Consent is required to submit.");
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
    const found = validate(3);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setBusy(true);
    setSubmitError("");
    try {
      const body: Record<string, unknown> = {
        report_type: reportType,
        field_name: fieldName.trim(),
        current_value: currentValue.trim(),
        suggested_value: suggestedValue.trim(),
        description: description.trim(),
        evidence_url: evidenceUrl.trim(),
        submitter_name: name.trim(),
        submitter_email: email.trim(),
      };
      if (targetType && UUID_RE.test(targetId.trim())) {
        body[targetType] = targetId.trim();
      }
      const response = await api.submissions.correction(body);
      setTracking(String(response.tracking_id || ""));
    } catch (error) {
      setSubmitError(errorMessage(error, en));
    } finally {
      setBusy(false);
    }
  }

  if (tracking) {
    return (
      <TrackingResult
        trackingId={tracking}
        lang={lang}
        title={
          mode === "error"
            ? t("گزارش خطا ثبت شد|Error report received")
            : t("درخواست اصلاح ثبت شد|Correction request received")
        }
      >
        <p>
          {t(
            "گزارش شما در صف بررسی تحریریه قرار گرفت. نتیجه بررسی در وضعیت عمومی همین کد دیده می‌شود.|Your report entered the editorial review queue. The review outcome appears in the public status of this code.",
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

  const typeLabel = t(types.find(([value]) => value === reportType)?.[1] || reportType);
  const targetLabel = targetType
    ? `${targetType === "opportunity" ? t("فرصت پژوهشی", "Research opportunity") : t("همایش", "Conference")} · ${targetId}`
    : t("بدون رکورد خاص", "No specific record");

  return (
    <section className="panel form-shell">
      <FormProgress steps={STEPS} current={step} en={en} />

      {step === 0 && (
        <div className="form-grid">
          <label className="form-field">
            <span>{t("این گزارش درباره چیست؟|What is this report about?")}</span>
            <select
              value={targetType}
              onChange={(event) => setTargetType(event.target.value as "opportunity" | "conference" | "")}
            >
              <option value="">{t("بدون رکورد خاص (عمومی)|No specific record (general)")}</option>
              <option value="opportunity">{t("یک فرصت پژوهشی|A research opportunity")}</option>
              <option value="conference">{t("یک همایش|A conference")}</option>
            </select>
          </label>
          {targetType && (
            <label className="form-field">
              <span>{t("شناسه رکورد (UUID)|Record ID (UUID)")}</span>
              <input
                value={targetId}
                onChange={(event) => setTargetId(event.target.value)}
                dir="ltr"
                placeholder="00000000-0000-0000-0000-000000000000"
              />
              {err("targetId")}
            </label>
          )}
          <label className="form-field form-field--full">
            <span>{mode === "error" ? t("نوع خطا *|Type of error *") : t("نوع درخواست *|Request type *")}</span>
            <select value={reportType} onChange={(event) => setReportType(event.target.value)}>
              {types.map(([value, label]) => (
                <option key={value} value={value}>
                  {t(label)}
                </option>
              ))}
            </select>
            {err("reportType")}
          </label>
        </div>
      )}

      {step === 1 && (
        <div className="form-grid">
          <label className="form-field">
            <span>{t("کدام بخش یا فیلد؟ (اختیاری)|Which field? (optional)")}</span>
            <input value={fieldName} onChange={(event) => setFieldName(event.target.value)} maxLength={120} />
          </label>
          <label className="form-field">
            <span>{t("مقدار فعلی (اختیاری)|Current value (optional)")}</span>
            <input value={currentValue} onChange={(event) => setCurrentValue(event.target.value)} />
          </label>
          <label className="form-field form-field--full">
            <span>{t("مقدار پیشنهادی یا اصلاح‌شده (اختیاری)|Suggested or corrected value (optional)")}</span>
            <textarea value={suggestedValue} onChange={(event) => setSuggestedValue(event.target.value)} rows={2} />
          </label>
          <label className="form-field form-field--full">
            <span>{t("توضیح *|Description *")}</span>
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={4} required />
            {err("description")}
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
          <label className="form-field form-field--full ws-form-check">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span>
              {t(
                "تأیید می‌کنم این گزارش را صادقانه ثبت می‌کنم و با بررسی تحریریه موافقم. *",
                "I confirm this report is accurate and agree to editorial review. *",
              )}
            </span>
          </label>
          {err("consent")}
        </div>
      )}

      {step === 3 && (
        <div>
          <PreviewList
            en={en}
            rows={[
              [t("مورد گزارش|Target"), targetLabel],
              [t("نوع گزارش|Report type"), typeLabel],
              [t("بخش یا فیلد|Field"), fieldName],
              [t("مقدار فعلی|Current value"), currentValue],
              [t("مقدار پیشنهادی|Suggested value"), suggestedValue],
              [t("توضیح|Description"), description],
              [t("نام فرستنده|Sender name"), name],
              [t("رایانامه فرستنده|Sender email"), email],
            ]}
          />
          <label className="form-field form-field--full">
            <span>{t("نشانی شاهد (اختیاری)|Evidence URL (optional)")}</span>
            <input type="url" value={evidenceUrl} onChange={(event) => setEvidenceUrl(event.target.value)} dir="ltr" placeholder="https://" />
          </label>
          {err("evidenceUrl")}
          {err("email")}
          {err("consent")}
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
            {busy ? t("در حال ارسال…|Sending…") : t("ارسال گزارش|Submit report")}
          </button>
        )}
        <span className="muted form-step-count">
          {t("مرحله|Step")} {(step + 1).toLocaleString(en ? "en" : "fa-IR")} / {STEPS.length.toLocaleString(en ? "en" : "fa-IR")}
        </span>
      </div>
    </section>
  );
}
