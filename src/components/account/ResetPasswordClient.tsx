"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";

export function ResetPasswordClient({ lang }: { lang: string }) {
  const en = lang === "en";
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const uid = searchParams.get("uid");
    const token = searchParams.get("token");
    if (!uid || !token) {
      setError(en ? "Reset link is incomplete." : "پیوند بازیابی ناقص است.");
      return;
    }
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const data = await api.auth.passwordResetConfirm({ uid, token, new_password: password });
      setMessage(data.detail || (en ? "Password updated." : "رمز عبور به‌روز شد."));
      setTimeout(() => router.push(`/${lang}/login`), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : en ? "Could not reset password." : "بازیابی رمز ممکن نشد.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="panel" onSubmit={submit}>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="form-success" role="status">{message}</p>}
      <label>
        {en ? "New password" : "رمز عبور جدید"}
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={10}
          autoComplete="new-password"
        />
      </label>
      <button className="primary" type="submit" disabled={busy}>
        {busy ? (en ? "Saving…" : "در حال ذخیره…") : (en ? "Set new password" : "تعیین رمز جدید")}
      </button>
    </form>
  );
}
