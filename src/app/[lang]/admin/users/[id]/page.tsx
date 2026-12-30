"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { Copy } from "lucide-react";
import { adminFetch, ALLOWED_ROLES } from "@/lib/admin-session";
import { useAdminAccess } from "@/components/admin/AdminAccessContext";
import styles from "./profile.module.css";

type ManagedUser = { id: number; username: string; email: string; first_name: string; last_name: string; roles: string[]; is_active: boolean; is_superuser: boolean; email_verified: boolean; date_joined: string | null; last_login: string | null };
type Profile = { first_name: string; last_name: string; email: string };
type Tab = "details" | "access" | "security" | "activity";
type Notice = { type: "success" | "error"; text: string };

function errorText(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(errorText).filter(Boolean).join(" ");
  if (value && typeof value === "object") return Object.entries(value).map(([key, item]) => `${key}: ${errorText(item)}`).join(" — ");
  return "";
}

export default function UserDetailPage() {
  const params = useParams();
  const en = (usePathname() || "").startsWith("/en/");
  const id = String(params.id);
  return <UserDetail key={id} id={id} en={en} />;
}

function UserDetail({ id, en }: { id: string; en: boolean }) {
  const access = useAdminAccess();
  const [user, setUser] = useState<ManagedUser | null>(null);
  const [profile, setProfile] = useState<Profile>({ first_name: "", last_name: "", email: "" });
  const [identity, setIdentity] = useState<string | null | undefined>(undefined);
  const [review, setReview] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Profile, string>>>({});
  const [uncertain, setUncertain] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "forbidden" | "missing" | "error">("loading");
  const [retry, setRetry] = useState(0);
  const [tab, setTab] = useState<Tab>("details");
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let current = true;
    async function load() {
      try {
        const identityRequest = adminFetch("/auth/me/", { signal: controller.signal }).then(async response => { if (!response.ok) return null; const data = await response.json(); return typeof data.id === "number" || (typeof data.id === "string" && data.id.length > 0) ? String(data.id) : null; }).catch(() => null);
        const response = await adminFetch(`/admin/users/${encodeURIComponent(id)}/`, { signal: controller.signal });
        if (!current) return;
        if (!response.ok) { setStatus(response.status === 403 ? "forbidden" : response.status === 404 ? "missing" : "error"); return; }
        const data: ManagedUser = await response.json();
        if (!current) return;
        setUser(data);
        setProfile({ first_name: data.first_name || "", last_name: data.last_name || "", email: data.email || "" });
        setStatus("ready");
        const currentIdentity = await identityRequest;
        if (current) setIdentity(currentIdentity);
      } catch { if (current) setStatus("error"); }
    }
    void load();
    return () => { current = false; controller.abort(); };
  }, [id, retry]);

  const privileged = access.isSuperuser || access.roles.includes("Super Admin");
  const canEdit = !uncertain && access.caps.isAdmin && typeof identity === "string" && user !== null && identity !== String(user.id) && (privileged || (!user.is_superuser && !user.roles.some(role => role === "Super Admin" || role === "Admin")));

  async function change(path: string, init: RequestInit, success: string, verify: (value: ManagedUser) => boolean, profileChange = false) {
    if (busy.current || !canEdit) return;
    busy.current = true; setSaving(true); setNotice(null);
    try {
      const response = await adminFetch(`/admin/users/${encodeURIComponent(id)}/${path}`, init);
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        if (profileChange) {
          const details = body?.error?.details ?? body;
          if (details && typeof details === "object") {
            const fieldErrors: Partial<Record<keyof Profile, string>> = {};
            for (const field of ["first_name", "last_name", "email"] as const) if (details[field]) fieldErrors[field] = errorText(details[field]);
            setErrors(fieldErrors);
          }
        }
        setNotice({ type: "error", text: errorText(body?.error?.details ?? body?.detail ?? body?.error?.message ?? body ?? "") || (en ? "The change could not be saved." : "تغییر ذخیره نشد.") });
        return;
      }
      const refreshed = await adminFetch(`/admin/users/${encodeURIComponent(id)}/`);
      if (!refreshed.ok) { setUncertain(true); setNotice({ type: "error", text: en ? "The change was submitted, but could not be verified. Reload before trying again." : "تغییر ارسال شد، اما بازخوانی برای تأیید انجام نشد. پیش از تلاش دوباره صفحه را بازخوانی کنید." }); return; }
      const data: ManagedUser = await refreshed.json();
      setUser(data);
      if (!verify(data)) { setNotice({ type: "error", text: en ? "The server returned different values. Review before trying again." : "مقادیر بازخوانی‌شده با درخواست متفاوت است. پیش از تلاش دوباره بررسی کنید." }); return; }
      if (profileChange) { setProfile({ first_name: data.first_name || "", last_name: data.last_name || "", email: data.email || "" }); setReview(false); }
      setNotice({ type: "success", text: success });
    } catch { setUncertain(true); setNotice({ type: "error", text: en ? "The request or verification failed. Reload before retrying to check whether the change was applied." : "درخواست یا بازخوانی ناموفق بود. پیش از تلاش دوباره، نتیجه را با بازخوانی بررسی کنید." }); }
    finally { busy.current = false; setSaving(false); }
  }

  function saveProfile(event: FormEvent) {
    event.preventDefault();
    const nextErrors: Partial<Record<keyof Profile, string>> = {};
    if (profile.first_name.length > 150) nextErrors.first_name = en ? "Maximum 150 characters." : "حداکثر ۱۵۰ نویسه.";
    if (profile.last_name.length > 150) nextErrors.last_name = en ? "Maximum 150 characters." : "حداکثر ۱۵۰ نویسه.";
    const emailInput = document.getElementById("profile-email") as HTMLInputElement | null;
    if (emailInput?.validity.typeMismatch) nextErrors.email = en ? "Enter a valid email." : "ایمیل معتبر وارد کنید.";
    if (profile.email.length > 254) nextErrors.email = en ? "Maximum 254 characters." : "حداکثر ۲۵۴ نویسه.";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    if (!review) { setReview(true); return; }
    void change("", { method: "PATCH", body: JSON.stringify(profile) }, en ? "Details saved and verified." : "اطلاعات ذخیره و بازخوانی شد.", data => (Object.keys(profile) as (keyof Profile)[]).every(key => (data[key] || "") === profile[key]), true);
  }

  function changeRole(role: string, checked: boolean) {
    if (!user || saving || !canEdit || (!privileged && (role === "Admin" || role === "Super Admin")) || !window.confirm(en ? `${checked ? "Add" : "Remove"} ${role} ${checked ? "to" : "from"} ${user.username}? This changes account access.` : `${checked ? "افزودن" : "حذف"} نقش ${role} برای ${user.username}؟ دسترسی این حساب تغییر می‌کند.`)) return;
    const roles = checked ? [...user.roles, role] : user.roles.filter(item => item !== role);
    void change("roles/", { method: "POST", body: JSON.stringify({ roles }) }, en ? "Roles updated and verified." : "نقش‌ها تغییر کرد و بازخوانی شد.", data => roles.length === data.roles.length && roles.every(item => data.roles.includes(item)));
  }

  function changeStatus() {
    if (!user || saving || !canEdit || !window.confirm(user.is_active ? (en ? `Deactivate ${user.username}? This prevents account access.` : `حساب ${user.username} غیرفعال شود؟ دسترسی به حساب قطع می‌شود.`) : (en ? `Activate ${user.username}? This restores account access.` : `حساب ${user.username} فعال شود؟ دسترسی به حساب بازمی‌گردد.`))) return;
    const nextStatus = !user.is_active;
    void change(user.is_active ? "deactivate/" : "activate/", { method: "POST" }, en ? "Status updated and verified." : "وضعیت تغییر کرد و بازخوانی شد.", data => data.is_active === nextStatus);
  }

  function date(value: string | null) {
    if (!value || Number.isNaN(Date.parse(value))) return en ? "Not available" : "در دسترس نیست";
    return new Intl.DateTimeFormat(en ? "en-US" : "fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  }

  const back = <Link className={styles.back} href={`/${en ? "en" : "fa"}/admin/users`}>{en ? "← Users" : "→ کاربران"}</Link>;
  if (status === "loading") return <section className={styles.state} role="status">{en ? "Loading user…" : "در حال دریافت پرونده…"}</section>;
  if (status !== "ready" || !user) return <section className={styles.state}>{back}<p role="alert">{status === "forbidden" ? (en ? "You do not have access to this user." : "دسترسی به این پرونده ندارید.") : status === "missing" ? (en ? "User not found." : "کاربر پیدا نشد.") : (en ? "Could not load this user." : "دریافت پرونده ممکن نشد.")}</p>{status === "error" && <button type="button" onClick={() => { setStatus("loading"); setRetry(value => value + 1); }}>{en ? "Try again" : "تلاش دوباره"}</button>}</section>;

  const name = [user.first_name, user.last_name].filter(part => part?.trim()).join(" ") || user.username;
  const fields: { key: keyof Profile; label: string }[] = [{ key: "first_name", label: en ? "First name" : "نام" }, { key: "last_name", label: en ? "Last name" : "نام خانوادگی" }, { key: "email", label: en ? "Email" : "ایمیل" }];
  const changed = fields.filter(field => profile[field.key] !== (user[field.key] || ""));
  const tabs: { key: Tab; label: string }[] = [{ key: "details", label: en ? "Details" : "اطلاعات" }, { key: "access", label: en ? "Access" : "دسترسی" }, { key: "security", label: en ? "Security" : "امنیت" }, { key: "activity", label: en ? "Activity" : "فعالیت" }];
  return <section className={styles.page}>
    {back}
    <header className={styles.header}><div><p className={styles.eyebrow}>{en ? "User profile" : "پرونده کاربر"}</p><h1 dir="auto">{name}</h1><div className={styles.meta}><span className={styles.badge}>{user.is_active ? (en ? "Active" : "فعال") : (en ? "Inactive" : "غیرفعال")}</span><span>{user.roles.length ? user.roles.join("، ") : (en ? "No roles" : "بدون نقش")}</span></div></div><div className={styles.identifier}><span>{en ? "User ID" : "شناسه کاربر"}</span><bdi>{user.id}</bdi><button type="button" onClick={() => { void navigator.clipboard.writeText(String(user.id)).then(() => setNotice({ type: "success", text: en ? "ID copied." : "شناسه کپی شد." })).catch(() => setNotice({ type: "error", text: en ? "Could not copy ID." : "کپی شناسه ممکن نشد." })); }} aria-label={en ? "Copy user ID" : "کپی شناسه کاربر"}><Copy size={16} aria-hidden /></button></div></header>
    {notice && <p className={styles.notice} role={notice.type === "error" ? "alert" : "status"}>{notice.text}</p>}
    <div className={styles.columns}><aside className={styles.panel}><h2>{en ? "Identity summary" : "خلاصه هویت"}</h2><dl className={styles.facts}><div><dt>{en ? "Username" : "نام کاربری"}</dt><dd><bdi>{user.username}</bdi></dd></div><div><dt>{en ? "Email" : "ایمیل"}</dt><dd><bdi>{user.email || "—"}</bdi></dd></div><div><dt>{en ? "Joined" : "تاریخ عضویت"}</dt><dd>{date(user.date_joined)}</dd></div></dl></aside>
    <div className={styles.panel}><nav className={styles.tabs} aria-label={en ? "User profile sections" : "بخش‌های پرونده کاربر"}>{tabs.map(item => <button type="button" key={item.key} aria-pressed={tab === item.key} onClick={() => setTab(item.key)}>{item.label}</button>)}</nav>
    {tab === "details" && <form noValidate onSubmit={saveProfile} className={styles.form}><div><h2>{en ? "Account details" : "اطلاعات حساب"}</h2><p>{en ? "Edit the user’s contact and identity details." : "اطلاعات هویتی و ارتباطی کاربر را ویرایش کنید."}</p></div>{!canEdit && <p role="status">{identity === undefined ? (en ? "Verifying editing access…" : "در حال بررسی دسترسی ویرایش…") : identity === null ? (en ? "Could not verify your identity; editing is unavailable." : "هویت مدیر تأیید نشد؛ ویرایش در دسترس نیست.") : (en ? "This account cannot currently be edited." : "ویرایش این حساب در حال حاضر ممکن نیست.")}</p>}<div className={styles.fields}>{fields.map(field => <label key={field.key}>{field.label}<input id={`profile-${field.key}`} dir={field.key === "email" ? "ltr" : undefined} type={field.key === "email" ? "email" : "text"} value={profile[field.key]} aria-invalid={!!errors[field.key]} aria-describedby={errors[field.key] ? `${field.key}-error` : undefined} onChange={event => { setProfile({ ...profile, [field.key]: event.target.value }); setReview(false); setErrors({ ...errors, [field.key]: undefined }); }} disabled={saving || !canEdit} />{errors[field.key] && <span id={`${field.key}-error`} className={styles.fieldError} role="alert">{errors[field.key]}</span>}</label>)}</div>{review && changed.length > 0 && <div className={styles.review}><h3>{en ? "Review changes" : "مرور تغییرات"}</h3>{changed.map(field => <div key={field.key}><strong>{field.label}</strong><p><bdi>{user[field.key] || "—"}</bdi> → <bdi>{profile[field.key] || "—"}</bdi></p></div>)}</div>}<div className={styles.saveBar}><span>{changed.length ? (en ? "Unsaved changes" : "تغییرات ذخیره‌نشده") : (en ? "No changes" : "بدون تغییر")}</span><div><button type="button" disabled={saving || !changed.length} onClick={() => { setProfile({ first_name: user.first_name || "", last_name: user.last_name || "", email: user.email || "" }); setReview(false); setErrors({}); }}>{en ? "Cancel" : "لغو تغییرات"}</button><button className={styles.primary} disabled={saving || !canEdit || !changed.length} type="submit">{saving ? (en ? "Saving…" : "در حال ذخیره…") : review ? (en ? "Confirm and save" : "تأیید و ذخیره") : (en ? "Review changes" : "مرور تغییرات")}</button></div></div></form>}
    {tab === "access" && <div className={styles.section}><h2>{en ? "Roles and access" : "نقش‌ها و دسترسی"}</h2><p>{en ? "Changes require confirmation and are checked by the server." : "تغییر نقش با تأیید شما انجام و در سرور بررسی می‌شود."}</p>{!canEdit && <p role="status">{en ? "Editing is unavailable for this account or your identity could not be verified." : "ویرایش این حساب مجاز نیست یا هویت مدیر تأیید نشده است."}</p>}<div className={styles.roles}>{ALLOWED_ROLES.map(role => <label key={role}><input type="checkbox" checked={user.roles.includes(role)} onChange={event => changeRole(role, event.target.checked)} disabled={saving || !canEdit || (!privileged && (role === "Admin" || role === "Super Admin"))} /><bdi>{role}</bdi></label>)}</div><p>{en ? "Only a Super Admin can grant or change Super Admin and Admin roles." : "دادن یا تغییر نقش‌های Super Admin و Admin فقط با Super Admin است."}</p><div className={styles.sensitive}><h3>{en ? "Account status" : "وضعیت حساب"}</h3><p>{en ? "This changes the user’s ability to access the account." : "این اقدام دسترسی کاربر به حساب را تغییر می‌دهد."}</p><button type="button" disabled={saving || !canEdit} onClick={changeStatus}>{user.is_active ? (en ? "Deactivate account" : "غیرفعال‌سازی حساب") : (en ? "Activate account" : "فعال‌سازی حساب")}</button></div></div>}
    {tab === "security" && <div className={styles.section}><h2>{en ? "Security" : "امنیت"}</h2><dl className={styles.facts}><div><dt>{en ? "Email verification" : "تأیید ایمیل"}</dt><dd>{user.email_verified ? (en ? "Verified" : "تأیید شده") : (en ? "Not verified" : "تأیید نشده")}</dd></div><div><dt>{en ? "Last sign-in" : "آخرین ورود"}</dt><dd>{date(user.last_login)}</dd></div></dl><p>{en ? "Session details for this user are not available here." : "اطلاعات نشست‌های این کاربر در این بخش در دسترس نیست."}</p></div>}
    {tab === "activity" && <div className={styles.section}><h2>{en ? "Activity history" : "تاریخچه فعالیت"}</h2><p>{en ? "A user-specific history cannot be loaded without placing the user ID in the audit query URL." : "دریافت تاریخچه این کاربر نیازمند درج شناسه در نشانی درخواست ممیزی است."}</p></div>}
    </div></div>
  </section>;
}
