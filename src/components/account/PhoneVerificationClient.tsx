"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { ensureAccessToken } from "@/lib/auth-session";

export function PhoneVerificationClient({ lang }: { lang: string }) {
  const en = lang === "en";
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function request() {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await ensureAccessToken();
      const data = await api.auth.otpRequest({
        channel: "sms",
        purpose: "verify_phone",
        identifier: phone.trim(),
      });
      setSent(true);
      setMessage(data.detail || (en ? "A verification code was sent." : "کد تأیید ارسال شد."));
    } catch (err) {
      setError(err instanceof Error ? err.message : en ? "Could not send code." : "ارسال کد ممکن نشد.");
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await ensureAccessToken();
      const data = await api.auth.otpVerify({
        channel: "sms",
        purpose: "verify_phone",
        identifier: phone.trim(),
        code: code.trim(),
      });
      setMessage(data.detail || (en ? "Phone verified." : "تلفن تأیید شد."));
      setSent(false);
      setCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : en ? "Verification failed." : "تأیید ناموفق بود.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="panel">
      <h3>{en ? "Phone verification" : "تأیید تلفن"}</h3>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="form-success" role="status">{message}</p>}
      <label>
        {en ? "Phone number" : "شماره تلفن"}
        <input value={phone} onChange={(e) => setPhone(e.target.value)} disabled={sent} />
      </label>
      {sent && (
        <label>
          {en ? "Verification code" : "کد تأیید"}
          <input value={code} onChange={(e) => setCode(e.target.value)} />
        </label>
      )}
      <div className="actions">
        {!sent ? (
          <button className="primary" type="button" onClick={request} disabled={busy}>
            {busy ? (en ? "Please wait…" : "لطفاً صبر کنید…") : (en ? "Send code" : "ارسال کد")}
          </button>
        ) : (
          <button className="primary" type="button" onClick={verify} disabled={busy}>
            {busy ? (en ? "Please wait…" : "لطفاً صبر کنید…") : (en ? "Verify code" : "تأیید کد")}
          </button>
        )}
      </div>
    </div>
  );
}
