"use client";

import { Suspense, useEffect, useState } from "react";
import { rolesSuffix } from "@/components/admin/roles-location";
import Link from "next/link";
import { useParams, usePathname, useSearchParams } from "next/navigation";
import { adminFetch } from "@/lib/admin-session";
import styles from "../roles.module.css";
import RoleMembers from "./RoleMembers";

type Role = { id: number; name: string; system: boolean; member_count: number; effective_roles: string[] };

function DirectoryLink({ lang }: { lang: string }) {
  const params = useSearchParams();
  return <Link href={`/${lang}/admin/roles${rolesSuffix(params)}`}>{lang === "en" ? "All roles" : "همه نقش‌ها"}</Link>;
}

export default function RolePage() {
  const id = String(useParams().id);
  const en = usePathname().startsWith("/en/");
  const lang = en ? "en" : "fa";
  const [state, setState] = useState<{ id: string; data?: Role; error?: number }>();
  const [retry, setRetry] = useState(0);
  const [showMembers, setShowMembers] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    adminFetch(`/admin/roles/${encodeURIComponent(id)}/`, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw response.status;
      const data = await response.json();
      if (!controller.signal.aborted) setState({ id, data });
    }).catch(reason => { if (!controller.signal.aborted) setState({ id, error: typeof reason === "number" ? reason : 500 }); });
    return () => controller.abort();
  }, [id, retry]);
  const current = state?.id === id ? state : undefined;
  const labels: Record<string, [string, string]> = { admin: ["مدیریت", "Administration"], editor: ["ویرایش", "Editing"], reviewer: ["بررسی", "Review"], source_manager: ["مدیریت منابع", "Source management"], support: ["پشتیبانی", "Support"] };
  return <section className={styles.page}>
    <Suspense fallback={null}><DirectoryLink lang={lang} /></Suspense>
    {!current ? <p role="status">{en ? "Loading…" : "در حال بارگذاری…"}</p> : current.error ? <div role="alert">{current.error === 404 ? (en ? "Role not found." : "نقش یافت نشد.") : current.error === 403 ? (en ? "Access denied." : "دسترسی مجاز نیست.") : (en ? "Could not load role." : "بارگذاری نقش انجام نشد.")} <button onClick={() => { setState(undefined); setRetry(value => value + 1); }}>{en ? "Retry" : "تلاش دوباره"}</button></div> : current.data && <>
      <header><h1><bdi dir="auto">{current.data.name}</bdi></h1><p>{current.data.system ? (en ? "System group" : "گروه سیستمی") : (en ? "Other group" : "گروه دیگر")}</p></header>
      <div className={styles.surface}><h2>{en ? "Role summary" : "خلاصه نقش"}</h2><dl><dt>{en ? "Group ID" : "شناسه گروه"}</dt><dd><bdi>{current.data.id}</bdi></dd><dt>{en ? "Members" : "اعضا"}</dt><dd>{new Intl.NumberFormat(lang).format(current.data.member_count)}</dd></dl><h2>{en ? "Effective role classifications" : "دسته‌های نقش مؤثر"}</h2><p>{en ? "These classifications reflect the server's current role checks. They are not an editable permission list." : "این دسته‌ها بررسی نقش در سرور فعلی را نشان می‌دهند و فهرست مجوزهای قابل ویرایش نیستند."}</p>{current.data.effective_roles.length ? <ul>{current.data.effective_roles.map(role => <li key={role}>{labels[role]?.[en ? 1 : 0] ?? role}</li>)}</ul> : <p>{en ? "No classification in the current admin access policy." : "در سیاست دسترسی فعلی مدیریت، دسته‌ای برای این گروه تعریف نشده است."}</p>}</div>
      <section className={styles.surface}><h2>{en ? "Members" : "اعضا"}</h2><button aria-expanded={showMembers} onClick={() => setShowMembers(value => !value)}>{showMembers ? (en ? "Hide members" : "پنهان‌کردن اعضا") : (en ? "Show members" : "نمایش اعضا")}</button>{showMembers && <RoleMembers key={id} id={id} lang={lang} />}</section>
    </>}
  </section>;
}
