"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { adminFetch } from "@/lib/admin-session";
import styles from "../admin.module.css";

type Profile = { id?: number; username?: string; email?: string; first_name?: string; last_name?: string; date_joined?: string; profile?: Record<string, unknown> };
export default function AdminProfilePage() {
  const en = (usePathname() || "").startsWith("/en/");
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
  </section>;
}
