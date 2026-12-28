"use client";

import React, { FormEvent, startTransition, useCallback, useEffect, useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { adminFetch, ALLOWED_ROLES } from "@/lib/admin-session";
import { setAdminPageTitle } from "@/components/admin/metronic/layout/AdminLayoutProvider";
import styles from "../../admin.module.css";

type ManagedUser = {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  roles: string[];
  is_active: boolean;
};

function errorText(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(errorText).filter(Boolean).join(" ");
  if (value && typeof value === "object") return Object.entries(value).map(([key, item]) => `${key}: ${errorText(item)}`).join(" — ");
  return "";
}

function userDisplayName(user: ManagedUser): string {
  return [user.first_name, user.last_name].filter((part) => part.trim()).join(" ").trim() || user.username;
}

export default function UserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname() || "";
  const en = pathname.startsWith("/en/");
  const userId = params.id;

  const [user, setUser] = useState<ManagedUser | null>(null);
  const [profile, setProfile] = useState({ first_name: "", last_name: "", email: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const loadUser = useCallback(async () => {
    try {
      const res = await adminFetch(`/admin/users/${userId}/`);
      if (!res.ok) throw new Error(String(res.status));
      const data: ManagedUser = await res.json();
      setUser(data);
      setProfile({ first_name: data.first_name || "", last_name: data.last_name || "", email: data.email || "" });
      setAdminPageTitle(pathname, userDisplayName(data));
    } catch {
      setMessage({ type: "error", text: en ? "Could not load this user." : "خطا در دریافت اطلاعات کاربر" });
    } finally {
      setLoading(false);
    }
  }, [userId, en, pathname]);

  useEffect(() => {
    startTransition(() => { loadUser(); });
  }, [loadUser]);

  async function readError(res: Response, fallback: string) {
    const body = await res.json().catch(() => null);
    return errorText(body?.error?.details ?? body?.detail ?? body?.error?.message ?? body ?? "") || fallback;
  }

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await adminFetch(`/admin/users/${userId}/`, { method: "PATCH", body: JSON.stringify(profile) });
      if (!res.ok) {
        setMessage({ type: "error", text: await readError(res, en ? "Could not save the profile." : "خطا در ذخیرهٔ اطلاعات کاربر") });
        return;
      }
      const data: ManagedUser = await res.json();
      setUser(data);
      setProfile({ first_name: data.first_name || "", last_name: data.last_name || "", email: data.email || "" });
      setAdminPageTitle(pathname, userDisplayName(data));
      setMessage({ type: "success", text: en ? "Profile saved." : "اطلاعات کاربر ذخیره شد." });
    } catch {
      setMessage({ type: "error", text: en ? "Could not reach the server." : "ارتباط با سرور برقرار نشد." });
    } finally {
      setSaving(false);
    }
  }

  async function handleRoleChange(newRoles: string[]) {
    setSaving(true);
    setMessage(null);
    try {
      const res = await adminFetch(`/admin/users/${userId}/roles/`, { method: "POST", body: JSON.stringify({ roles: newRoles }) });
      if (!res.ok) {
        setMessage({ type: "error", text: await readError(res, en ? "Could not update roles." : "خطا در تغییر نقش‌ها") });
        return;
      }
      const data: ManagedUser = await res.json();
      setUser(data);
      setMessage({ type: "success", text: en ? "Roles updated." : "نقش‌ها بروزرسانی شد." });
    } catch {
      setMessage({ type: "error", text: en ? "Could not reach the server." : "ارتباط با سرور برقرار نشد." });
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusToggle() {
    if (!user) return;
    const action = user.is_active ? "deactivate" : "activate";
    setSaving(true);
    setMessage(null);
    try {
      const res = await adminFetch(`/admin/users/${userId}/${action}/`, { method: "POST" });
      if (!res.ok) {
        setMessage({ type: "error", text: await readError(res, en ? "Could not change the status." : "خطا در تغییر وضعیت") });
        return;
      }
      const data: ManagedUser = await res.json();
      setUser(data);
      setMessage({ type: "success", text: en ? "Status updated." : "وضعیت کاربر تغییر کرد." });
    } catch {
      setMessage({ type: "error", text: en ? "Could not reach the server." : "ارتباط با سرور برقرار نشد." });
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p role="status">{en ? "Loading…" : "در حال بارگذاری…"}</p>;
  if (!user) return <section><p className={styles.error} role="alert">{message?.text ?? (en ? "User not found." : "کاربر یافت نشد.")}</p><button type="button" className={styles.btn} onClick={() => router.back()}>{en ? "Back" : "بازگشت"}</button></section>;

  return (
    <section>
      <header className={styles.pageHeader}>
        <h1>{user.first_name || user.username} {user.last_name}</h1>
        <p><bdi>{user.username}</bdi> · {user.is_active ? (en ? "Active" : "فعال") : (en ? "Inactive" : "غیرفعال")}</p>
      </header>
      <button type="button" onClick={() => router.back()} className={styles.btn}>
        &rarr; {en ? "Back" : "بازگشت"}
      </button>

      {message && <div role={message.type === "error" ? "alert" : "status"} className={message.type === "success" ? styles.success : styles.error}>{message.text}</div>}

      <form className={styles.adminCard} onSubmit={saveProfile}>
        <h2>{en ? "Account details" : "اطلاعات حساب"}</h2>
        <label className={styles.label}>{en ? "First name" : "نام"}<input className={styles.input} value={profile.first_name} onChange={e => setProfile({ ...profile, first_name: e.target.value })} disabled={saving} /></label>
        <label className={styles.label}>{en ? "Last name" : "نام خانوادگی"}<input className={styles.input} value={profile.last_name} onChange={e => setProfile({ ...profile, last_name: e.target.value })} disabled={saving} /></label>
        <label className={styles.label}>{en ? "Email" : "ایمیل"}<input className={styles.input} dir="ltr" type="email" value={profile.email} onChange={e => setProfile({ ...profile, email: e.target.value })} disabled={saving} /></label>
        <div className={styles.listToolbar}><button type="submit" className={`${styles.btn} ${styles.btnPrimary}`} disabled={saving}>{saving ? (en ? "Saving…" : "در حال ذخیره…") : (en ? "Save details" : "ذخیرهٔ اطلاعات")}</button></div>
      </form>

      <div className={styles.adminCard}>
        <h2>{en ? "Roles" : "نقش‌ها"}</h2>
        <div className={styles.actions}>
          {ALLOWED_ROLES.map(role => (
            <label key={role} style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
              <input type="checkbox" checked={user.roles.includes(role)} onChange={e => handleRoleChange(e.target.checked ? [...user.roles, role] : user.roles.filter((r: string) => r !== role))} disabled={saving} />
              {role}
            </label>
          ))}
        </div>
        <p>{en ? "Only a Super Admin can grant or change Super Admin and Admin roles." : "دادن یا تغییر نقش‌های Super Admin و Admin فقط با Super Admin است."}</p>
      </div>

      <div className={styles.adminCard}>
        <h2>{en ? "Account status" : "وضعیت حساب"}</h2>
        <button type="button" onClick={handleStatusToggle} disabled={saving} className={`${styles.btn} ${user.is_active ? styles.btnDanger : styles.btnPrimary}`}>
          {user.is_active ? (en ? "Deactivate" : "غیرفعال‌سازی") : (en ? "Activate" : "فعال‌سازی")}
        </button>
      </div>
    </section>
  );
}
