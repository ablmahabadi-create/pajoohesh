"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { api } from "@/lib/api";
import { makeT } from "@/lib/discovery";

/** R08: report an error in a conference record through the real corrections API. */
export function ReportConferenceError({ conferenceId, lang }: { conferenceId: string; lang: string }) {
  const en = lang === "en";
  const t = makeT(en);
  const [open, setOpen] = useState(false);
  const [reportType, setReportType] = useState("wrong_deadline");
  const [field, setField] = useState("");
  const [description, setDescription] = useState("");
  const [evidence, setEvidence] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tracking, setTracking] = useState("");

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const response = await api.submissions.correction({
        conference: conferenceId,
        report_type: reportType,
        field_name: field,
        description,
        evidence_url: evidence,
        submitter_email: email,
        consent,
      });
      setTracking(String((response as { tracking_id?: string }).tracking_id || ""));
      setOpen(false);
    } catch {
      setError(t("ثبت گزارش ممکن نشد؛ اطلاعات را بررسی کنید.|Could not submit the report; check the details."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel conf-report">
      <h2 className="panel-title">
        <Flag size={18} aria-hidden="true" />
        {t("گزارش خطا در اطلاعات همایش", "Report an error in this conference")}
      </h2>
      {tracking ? (
        <p role="status">
          {t("گزارش ثبت شد. کد رهگیری:", "Report received. Tracking code:")}{" "}
          <b className="ltr-inline">{tracking}</b>
        </p>
      ) : !open ? (
        <>
          <p className="muted">
            {t(
              "اگر مهلت، تاریخ، لینک یا اطلاعات این همایش نادرست است، به ما اطلاع دهید. گزارش‌ها در صف بررسی تحریریه قرار می‌گیرند.",
              "If a deadline, date, link or other detail is wrong, tell us. Reports enter the editorial review queue.",
            )}
          </p>
          <button type="button" className="outline sm" onClick={() => setOpen(true)}>
            {t("ثبت گزارش خطا", "Report an error")}
          </button>
        </>
      ) : (
        <form
          className="ws-form"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <label>
            <span>{t("نوع خطا", "Type of error")}</span>
            <select value={reportType} onChange={(e) => setReportType(e.target.value)}>
              <option value="wrong_deadline">{t("مهلت یا تاریخ نادرست", "Wrong deadline or date")}</option>
              <option value="wrong_title">{t("عنوان نادرست", "Wrong title")}</option>
              <option value="wrong_translation">{t("ترجمه نادرست", "Wrong translation")}</option>
              <option value="broken_link">{t("لینک خراب", "Broken link")}</option>
              <option value="incomplete">{t("اطلاعات ناقص", "Incomplete information")}</option>
              <option value="cancelled_call">{t("همایش لغو شده", "Conference cancelled")}</option>
              <option value="other">{t("سایر", "Other")}</option>
            </select>
          </label>
          <label>
            <span>{t("کدام بخش؟ (اختیاری)", "Which field? (optional)")}</span>
            <input value={field} onChange={(e) => setField(e.target.value)} maxLength={120} />
          </label>
          <label>
            <span>{t("توضیح خطا", "Description")}</span>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} required rows={3} />
          </label>
          <label>
            <span>{t("لینک شاهد (اختیاری)", "Evidence URL (optional)")}</span>
            <input type="url" value={evidence} onChange={(e) => setEvidence(e.target.value)} dir="ltr" />
          </label>
          <label>
            <span>{t("رایانامه (اختیاری)", "Email (optional)")}</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} dir="ltr" />
          </label>
          <label className="ws-form-check">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required />
            <span>{t("با ثبت این گزارش موافقم.", "I agree to submit this report.")}</span>
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="conf-inline-actions">
            <button type="submit" className="primary sm" disabled={busy}>
              {busy ? "…" : t("ارسال گزارش", "Submit report")}
            </button>
            <button type="button" className="outline sm" onClick={() => setOpen(false)}>
              {t("انصراف", "Cancel")}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
