"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { ensureAccessToken } from "@/lib/auth-session";
import { clearAuthSession, signOut, signOutAll } from "@/lib/auth-session";

export function SettingsClient({ lang }: { lang: string }) {
  const en = lang === "en";
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    language: "fa",
    notification_language: "fa",
    calendar_type: "jalali",
    timezone: "Asia/Tehran",
    theme: "system",
    history_enabled: true,
    notification_preferences: "{}",
    privacy_settings: "{}",
  });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        await ensureAccessToken();
        const preferences = await api.me.preferences();
        if (!active) return;
        setForm({
          language: String(preferences.language ?? "fa"),
          notification_language: String(preferences.notification_language ?? "fa"),
          calendar_type: String(preferences.calendar_type ?? "jalali"),
          timezone: String(preferences.timezone ?? "Asia/Tehran"),
          theme: String(preferences.theme ?? "system"),
          history_enabled: Boolean(preferences.history_enabled ?? true),
          notification_preferences: JSON.stringify(preferences.notification_preferences ?? {}, null, 2),
          privacy_settings: JSON.stringify(preferences.privacy_settings ?? {}, null, 2),
        });
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : en ? "Could not load settings." : "بارگذاری تنظیمات ممکن نشد.");
          clearAuthSession();
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [en]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await ensureAccessToken();
      let notificationPreferences: Record<string, unknown> = {};
      let privacySettings: Record<string, unknown> = {};
      try {
        notificationPreferences = JSON.parse(form.notification_preferences || "{}");
      } catch {
        throw new Error(en ? "Notification preferences must be valid JSON." : "ترجیحات اعلان باید JSON معتبر باشد.");
      }
      try {
        privacySettings = JSON.parse(form.privacy_settings || "{}");
      } catch {
        throw new Error(en ? "Privacy settings must be valid JSON." : "تنظیمات حریم خصوصی باید JSON معتبر باشد.");
      }
      await api.me.updatePreferences({
        language: form.language,
        notification_language: form.notification_language,
        calendar_type: form.calendar_type,
        timezone: form.timezone,
        theme: form.theme,
        history_enabled: form.history_enabled,
        notification_preferences: notificationPreferences,
        privacy_settings: privacySettings,
      });
      setMessage(en ? "Settings saved." : "تنظیمات ذخیره شد.");
    } catch (err) {
      setError(err instanceof Error ? err.message : en ? "Could not save settings." : "ذخیره تنظیمات ممکن نشد.");
    } finally {
      setSaving(false);
    }
  }

  async function logout() {
    if (busy) return;
    setBusy(true);
    await signOut();
    window.location.href = `/${lang}/login`;
  }

  async function logoutAll() {
    if (busy) return;
    setBusy(true);
    await signOutAll();
    window.location.href = `/${lang}/login`;
  }

  if (loading) {
    return <p className="muted">{en ? "Loading settings…" : "در حال بارگذاری تنظیمات…"}</p>;
  }

  return (
    <div className="panel-stack">
      <form className="panel" onSubmit={save}>
        {error && <p className="form-error" role="alert">{error}</p>}
        {message && <p className="form-success" role="status">{message}</p>}
        <label>
          {en ? "Language" : "زبان"}
          <select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })}>
            <option value="fa">فارسی</option>
            <option value="en">English</option>
          </select>
        </label>
        <label>
          {en ? "Notification language" : "زبان اعلان‌ها"}
          <select value={form.notification_language} onChange={(e) => setForm({ ...form, notification_language: e.target.value })}>
            <option value="fa">فارسی</option>
            <option value="en">English</option>
          </select>
        </label>
        <label>
          {en ? "Calendar type" : "نوع تقویم"}
          <select value={form.calendar_type} onChange={(e) => setForm({ ...form, calendar_type: e.target.value })}>
            <option value="jalali">جلالی</option>
            <option value="gregorian">میلادی</option>
          </select>
        </label>
        <label>
          {en ? "Timezone" : "منطقه زمانی"}
          <input value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} />
        </label>
        <label>
          {en ? "Theme" : "پوسته"}
          <select value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })}>
            <option value="system">{en ? "System" : "سامانه"}</option>
            <option value="light">{en ? "Light" : "روشن"}</option>
            <option value="dark">{en ? "Dark" : "تیره"}</option>
          </select>
        </label>
        <label className="check-row">
          <input
            type="checkbox"
            checked={form.history_enabled}
            onChange={(e) => setForm({ ...form, history_enabled: e.target.checked })}
          />
          <span>{en ? "Enable history" : "فعال‌سازی تاریخچه"}</span>
        </label>
        <label>
          {en ? "Notification preferences (JSON)" : "ترجیحات اعلان (JSON)"}
          <textarea value={form.notification_preferences} onChange={(e) => setForm({ ...form, notification_preferences: e.target.value })} />
        </label>
        <label>
          {en ? "Privacy settings (JSON)" : "تنظیمات حریم خصوصی (JSON)"}
          <textarea value={form.privacy_settings} onChange={(e) => setForm({ ...form, privacy_settings: e.target.value })} />
        </label>
        <button className="primary" type="submit" disabled={saving}>
          {saving ? (en ? "Saving…" : "در حال ذخیره…") : (en ? "Save settings" : "ذخیره تنظیمات")}
        </button>
      </form>

      <div className="panel">
        <h3>{en ? "Session" : "نشست"}</h3>
        <div className="actions">
          <button className="outline" type="button" onClick={logout} disabled={busy}>
            {busy ? (en ? "Please wait…" : "لطفاً صبر کنید…") : (en ? "Sign out" : "خروج")}
          </button>
          <button className="outline" type="button" onClick={logoutAll} disabled={busy}>
            {en ? "Sign out all devices" : "خروج از همه دستگاه‌ها"}
          </button>
        </div>
      </div>
    </div>
  );
}
