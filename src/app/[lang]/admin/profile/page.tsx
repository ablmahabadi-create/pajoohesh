"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminFetch } from "@/lib/admin-session";
import { useAdminAccess } from "@/components/admin/AdminAccessContext";
import { adminHref, getAdminNavGroups } from "@/config/admin/navigation";
import styles from "../admin.module.css";
import accessStyles from "./access.module.css";

type Profile = { id?: number; username?: string; email?: string; first_name?: string; last_name?: string; date_joined?: string; profile?: Record<string, unknown> };
export default function AdminProfilePage() {
  const en = (usePathname() || "").startsWith("/en/");
  const lang = en ? "en" : "fa";
  const { roles, isSuperuser, caps } = useAdminAccess();
  const groups = getAdminNavGroups(caps);
  const [data, setData] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    adminFetch("/auth/me/").then(async res => {
      if (!res.ok) throw new Error();
      return res.json();
    }).then(value => { if (active) setData(value); }).catch(() => { if (active) setError(en ? "Could not load your profile." : "بارگذاری پروفایل انجام نشد."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [en]);
  const label = (key: string) => en ? key : ({ Username: "نام کاربری", Email: "ایمیل", Name: "نام", "Joined": "تاریخ عضویت", "Phone": "تلفن" } as Record<string,string>)[key] || key;
  const phone = data?.profile?.phone_number;
  return <section data-admin-profile-page>
    <header className={styles.pageHeader}><h1>{en ? "Administrator profile" : "پروفایل مدیر"}</h1><p>{en ? "Account information for the signed-in administrator." : "اطلاعات حساب مدیر واردشده."}</p></header>
    {loading && <div className={styles.loadingContainer} role="status">{en ? "Loading…" : "در حال بارگذاری…"}</div>}
    {error && <div className={styles.error} role="alert">{error}</div>}
    {!loading && data && <div className={styles.adminCard}>
      <dl className={styles.profileList}>
        <div><dt>{label("Username")}</dt><dd>{data.username || "—"}</dd></div>
        <div><dt>{label("Email")}</dt><dd>{data.email || "—"}</dd></div>
        <div><dt>{label("Name")}</dt><dd>{[data.first_name, data.last_name].filter(Boolean).join(" ") || "—"}</dd></div>
        <div><dt>{label("Phone")}</dt><dd>{phone ? String(phone) : "—"}</dd></div>
        <div><dt>{label("Joined")}</dt><dd>{data.date_joined ? new Date(data.date_joined).toLocaleDateString(en ? "en" : "fa-IR") : "—"}</dd></div>
      </dl>
    </div>}
    <section className={accessStyles.section} aria-labelledby="my-access-heading">
      <div className={accessStyles.heading}>
        <h2 id="my-access-heading">{en ? "My roles and admin navigation" : "نقش‌ها و بخش‌های مدیریت من"}</h2>
        <p>{en ? "Based on your current session. The server checks permission for each action." : "بر اساس نشست فعلی شما؛ مجوز هر عملیات در سرور بررسی می‌شود."}</p>
      </div>
      <div className={accessStyles.columns}>
        <div>
          <h3>{en ? "Assigned roles" : "نقش‌های اختصاص‌یافته"}</h3>
          {roles.length ? <ul className={accessStyles.roles}>{roles.map((role) => <li key={role}><bdi dir="auto">{role}</bdi></li>)}</ul> : <p>{en ? "No roles are listed for this account." : "نقشی برای این حساب فهرست نشده است."}</p>}
          {isSuperuser && <p>{en ? "This account is a superuser." : "این حساب ابرکاربر است."}</p>}
        </div>
        <div>
          <h3>{en ? "Available admin sections" : "بخش‌های قابل مشاهده در مدیریت"}</h3>
          <p>{en ? "These links reflect the current admin navigation, not a complete list of permissions." : "این پیوندها منوی فعلی مدیریت را نشان می‌دهند و فهرست کامل مجوزها نیستند."}</p>
          <div className={accessStyles.groups}>
            {groups.map((group) => <div key={group.id} className={accessStyles.group}>
              <h4>{group[lang]}</h4>
              <ul>{group.pages.map((page) => <li key={page.path}><Link href={adminHref(lang, page.path)}>{page[lang]}</Link></li>)}</ul>
            </div>)}
          </div>
        </div>
      </div>
    </section>
  </section>;
}
