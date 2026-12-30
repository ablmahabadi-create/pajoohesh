"use client";

import { FormEvent, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdminAccess } from "@/components/admin/AdminAccessContext";
import { adminFetch, ALLOWED_ROLES } from "@/lib/admin-session";
import styles from "./new.module.css";

type Draft = { username: string; email: string; first_name: string; last_name: string; role: string };
type Errors = Partial<Record<keyof Draft | "password", string>>;

function message(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(message).filter(Boolean).join(" ");
  return "";
}

export default function CreateUserPage() {
  const en = (usePathname() || "").startsWith("/en/");
  const { caps, roles, isSuperuser } = useAdminAccess();
  const privileged = isSuperuser || roles.includes("Super Admin");
  const permittedRoles = ALLOWED_ROLES.filter(role => privileged || (role !== "Admin" && role !== "Super Admin"));
  const password = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [created, setCreated] = useState<number | null>(null);
  const usersHref = `/${en ? "en" : "fa"}/admin/users`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!caps.isAdmin || busy.current || uncertain || created !== null) return;
    const form = new FormData(event.currentTarget);
    const values: Draft = { username: String(form.get("username") || "").trim(), email: String(form.get("email") || "").trim(), first_name: String(form.get("first_name") || ""), last_name: String(form.get("last_name") || ""), role: String(form.get("role") || "") };
    if (values.role && !permittedRoles.includes(values.role)) { setError(en ? "This role is not available to you." : "این نقش برای شما مجاز نیست."); return; }
    if (!draft) { setErrors({}); setError(""); setDraft(values); return; }
    busy.current = true; setSaving(true); setError(""); setErrors({});
    try {
      const response = await adminFetch("/admin/users/", { method: "POST", body: JSON.stringify({ username: values.username, email: values.email, first_name: values.first_name, last_name: values.last_name, roles: values.role ? [values.role] : [], password: password.current?.value || "" }) });
      if (password.current) password.current.value = "";
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status >= 500) { setUncertain(true); setError(en ? "The result is unknown. Check the directory before retrying." : "نتیجه درخواست مشخص نیست. پیش از تلاش دوباره فهرست کاربران را بررسی کنید."); return; }
        const details = body?.error?.details ?? body;
        const next: Errors = {};
        if (details && typeof details === "object") for (const field of ["username", "email", "first_name", "last_name", "roles"] as const) if (details[field]) next[field === "roles" ? "role" : field] = message(details[field]);
        if (details?.password) next.password = en ? "The password did not meet the server’s requirements. Enter another password." : "گذرواژه معیارهای سرور را ندارد؛ گذرواژه دیگری وارد کنید.";
        setErrors(next); setDraft(null); setError(en ? "User creation failed. Review the fields and try again." : "ایجاد کاربر ناموفق بود. فیلدها را بررسی و دوباره تلاش کنید."); return;
      }
      if (typeof body?.id !== "number") { setUncertain(true); setError(en ? "The request succeeded but the new account could not be identified. Check the directory before retrying." : "درخواست موفق بود اما شناسه حساب دریافت نشد. پیش از تلاش دوباره فهرست کاربران را بررسی کنید."); return; }
      setCreated(body.id); setDraft(null);
    } catch {
      if (password.current) password.current.value = "";
      setUncertain(true); setError(en ? "The result is unknown. Check the directory before retrying." : "نتیجه درخواست مشخص نیست. پیش از تلاش دوباره فهرست کاربران را بررسی کنید.");
    } finally { busy.current = false; setSaving(false); }
  }

  if (!caps.isAdmin) return <section className={styles.panel}><p role="alert">{en ? "You do not have access to create users." : "دسترسی ایجاد کاربر ندارید."}</p></section>;
  return <section className={styles.page}><Link href={usersHref} className={styles.back}>{en ? "← Users" : "→ کاربران"}</Link><div className={styles.panel}><h1>{en ? "Create user" : "ایجاد کاربر"}</h1><p className={styles.muted}>{en ? "Create an account directly. No invitation email is sent." : "حساب به‌صورت مستقیم ساخته می‌شود؛ ایمیل دعوت ارسال نمی‌شود."}</p>
    {created !== null ? <div role="status" className={styles.success}><p>{en ? "The user was created." : "کاربر ساخته شد."}</p><Link href={`${usersHref}/${created}`}>{en ? "Open user profile" : "مشاهده پرونده کاربر"}</Link></div> : <form onSubmit={submit} onChange={() => { if (!uncertain && !saving) { setDraft(null); setErrors({}); setError(""); } }} className={styles.form}>
      <div><h2>{en ? "Identity" : "اطلاعات هویتی"}</h2><p className={styles.muted}>{en ? "Username and password are required." : "نام کاربری و گذرواژه الزامی است."}</p></div>
      <div className={styles.fields}><label>{en ? "Username" : "نام کاربری"}<input name="username" dir="ltr" required maxLength={150} autoComplete="off" aria-invalid={!!errors.username} aria-describedby={errors.username ? "username-error" : undefined} />{errors.username && <span role="alert" id="username-error">{errors.username}</span>}</label><label>{en ? "Email" : "ایمیل"}<input name="email" dir="ltr" type="email" maxLength={254} autoComplete="off" aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} />{errors.email && <span role="alert" id="email-error">{errors.email}</span>}</label><label>{en ? "First name" : "نام"}<input name="first_name" maxLength={150} aria-invalid={!!errors.first_name} />{errors.first_name && <span role="alert">{errors.first_name}</span>}</label><label>{en ? "Last name" : "نام خانوادگی"}<input name="last_name" maxLength={150} aria-invalid={!!errors.last_name} />{errors.last_name && <span role="alert">{errors.last_name}</span>}</label><label>{en ? "Initial password" : "گذرواژه اولیه"}<input ref={password} dir="ltr" type="password" required autoComplete="new-password" aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} />{errors.password && <span role="alert" id="password-error">{errors.password}</span>}</label></div>
      <div><h2>{en ? "Access" : "دسترسی"}</h2><p className={styles.muted}>{en ? "Start with no role or select one required role." : "بدون نقش شروع کنید یا یک نقش موردنیاز انتخاب کنید."}</p></div><label className={styles.role}>{en ? "Initial role" : "نقش اولیه"}<select name="role" defaultValue="" aria-invalid={!!errors.role}><option value="">{en ? "No role" : "بدون نقش"}</option>{permittedRoles.map(role => <option value={role} key={role}>{role}</option>)}</select>{errors.role && <span role="alert">{errors.role}</span>}</label>
      {draft && <div className={styles.review}><h2>{en ? "Review before creation" : "مرور پیش از ایجاد"}</h2><dl><div><dt>{en ? "Username" : "نام کاربری"}</dt><dd><bdi>{draft.username}</bdi></dd></div><div><dt>{en ? "Email" : "ایمیل"}</dt><dd><bdi>{draft.email || "—"}</bdi></dd></div><div><dt>{en ? "Name" : "نام"}</dt><dd><bdi>{[draft.first_name, draft.last_name].filter(Boolean).join(" ") || "—"}</bdi></dd></div><div><dt>{en ? "Role" : "نقش"}</dt><dd><bdi>{draft.role || (en ? "No role" : "بدون نقش")}</bdi></dd></div></dl><p>{en ? "Confirm to create this account. No invitation will be sent." : "با تأیید، حساب ساخته می‌شود. دعوت‌نامه‌ای ارسال نخواهد شد."}</p></div>}
      {error && <p role="alert" className={styles.error}>{error}</p>}<div className={styles.actions}><Link href={usersHref}>{en ? "Cancel" : "انصراف"}</Link><button type="submit" disabled={saving || uncertain}>{saving ? (en ? "Creating…" : "در حال ایجاد…") : draft ? (en ? "Confirm and create" : "تأیید و ایجاد") : (en ? "Review" : "مرور اطلاعات")}</button></div>
    </form>}</div></section>;
}
