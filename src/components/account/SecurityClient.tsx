"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { ensureAccessToken } from "@/lib/auth-session";
import { clearAuthSession, signOutAll } from "@/lib/auth-session";

type Session = {
  id: string;
  created_at: string;
  expires_at: string;
  revoked: boolean;
  is_current: boolean;
};

export function SecurityClient({ lang }: { lang: string }) {
  const en = lang === "en";
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);

  async function loadSessions() {
    setSessionsLoading(true);
    try {
      await ensureAccessToken();
      const data = await api.auth.sessions();
      setSessions(data.results ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : en ? "Could not load sessions." : "بارگذاری نشست‌ها ممکن نشد.");
    } finally {
      setSessionsLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadSessions();
    })();
    return () => {
      active = false;
    };
  }, []);

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await ensureAccessToken();
      await api.auth.changePassword(currentPassword, newPassword);
      setMessage(en ? "Password changed. Please sign in again." : "رمز عبور تغییر کرد؛ دوباره وارد شوید.");
      setCurrentPassword("");
      setNewPassword("");
      clearAuthSession();
      window.location.href = `/${lang}/login`;
    } catch (err) {
      setError(err instanceof Error ? err.message : en ? "Could not change password." : "تغییر رمز ممکن نشد.");
    } finally {
      setSaving(false);
    }
  }

  async function revoke(jti: string) {
    try {
      await ensureAccessToken();
      await api.auth.revokeSession(jti);
      await loadSessions();
    } catch (err) {
      setError(err instanceof Error ? err.message : en ? "Could not revoke session." : "لغو نشست ممکن نشد.");
    }
  }

  async function logoutAll() {
    await signOutAll();
    window.location.href = `/${lang}/login`;
  }

  return (
    <div className="panel-stack">
      <form className="panel" onSubmit={changePassword}>
        <h3>{en ? "Change password" : "تغییر رمز عبور"}</h3>
        {error && <p className="form-error" role="alert">{error}</p>}
        {message && <p className="form-success" role="status">{message}</p>}
        <label>
          {en ? "Current password" : "رمز فعلی"}
          <input
            type={showPassword ? "text" : "password"}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </label>
        <label>
          {en ? "New password" : "رمز جدید"}
          <input
            type={showPassword ? "text" : "password"}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            minLength={10}
            autoComplete="new-password"
          />
        </label>
        <label className="check-row">
          <input type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} />
          <span>{en ? "Show passwords" : "نمایش رمزها"}</span>
        </label>
        <button className="primary" type="submit" disabled={saving}>
          {saving ? (en ? "Saving…" : "در حال ذخیره…") : (en ? "Change password" : "تغییر رمز")}
        </button>
      </form>

      <div className="panel">
        <h3>{en ? "Active sessions" : "نشست‌های فعال"}</h3>
        {sessionsLoading ? (
          <p className="muted">{en ? "Loading sessions…" : "در حال بارگذاری نشست‌ها…"}</p>
        ) : sessions.length === 0 ? (
          <p className="muted">{en ? "No active sessions." : "نشست فعالی نیست."}</p>
        ) : (
          <ul className="panel-stack">
            {sessions.map((session) => (
              <li key={session.id} className="card">
                <div>
                  <strong>{session.is_current ? (en ? "Current session" : "نشست فعلی") : (en ? "Session" : "نشست")}</strong>
                </div>
                <div className="muted">{en ? "Expires" : "انقضا"}: {session.expires_at}</div>
                {!session.is_current && !session.revoked && (
                  <button className="outline" type="button" onClick={() => revoke(session.id)}>
                    {en ? "Revoke" : "لغو"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        <button className="outline" type="button" onClick={logoutAll}>
          {en ? "Sign out all devices" : "خروج از همه دستگاه‌ها"}
        </button>
      </div>
    </div>
  );
}
