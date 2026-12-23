"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { ensureAccessToken } from "@/lib/auth-session";

export function VerifyEmailClient({ lang }: { lang: string }) {
  const en = lang === "en";
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const uid = searchParams.get("uid");
    const token = searchParams.get("token");
    if (!uid || !token) {
      const frame = setTimeout(() => {
        setStatus("error");
        setMessage(en ? "Verification link is incomplete." : "پیوند تأیید ناقص است.");
      }, 0);
      return () => clearTimeout(frame);
    }
    let active = true;
    (async () => {
      try {
        const data = await api.auth.verifyEmail({ uid, token });
        if (active) {
          setStatus("success");
          setMessage(data.detail || (en ? "Email verified." : "ایمیل تأیید شد."));
        }
      } catch (err) {
        if (active) {
          setStatus("error");
          setMessage(err instanceof Error ? err.message : en ? "Verification failed." : "تأیید ناموفق بود.");
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [en, searchParams]);

  async function resend() {
    try {
      await ensureAccessToken();
      const data = await api.auth.verifyEmailResend?.() ?? { detail: "" };
      setMessage(data.detail || (en ? "Verification email sent." : "ایمیل تأیید ارسال شد."));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : en ? "Could not resend verification." : "ارسال مجدد ممکن نشد.");
    }
  }

  return (
    <div className="panel">
      <p role={status === "error" ? "alert" : "status"}>{message || (status === "loading" ? (en ? "Verifying…" : "در حال تأیید…") : "")}</p>
      <button className="outline" type="button" onClick={resend}>
        {en ? "Resend verification email" : "ارسال مجدد ایمیل تأیید"}
      </button>
    </div>
  );
}
