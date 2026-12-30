"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminFetch } from "@/lib/admin-session";
import styles from "./roles.module.css";

type Role = { id: number; name: string; system: boolean; member_count: number; effective_roles: string[] };
type Result = { count: number; next: string | null; previous: string | null; results: Role[] };

export default function RolesPage() {
  const en = usePathname().startsWith("/en/");
  const lang = en ? "en" : "fa";
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Result>();
  const [error, setError] = useState(0);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    adminFetch(`/admin/roles/?page=${page}`, { signal: controller.signal }).then(async (response) => {
      if (!response.ok) throw response.status;
      const value = await response.json();
      if (!controller.signal.aborted) setData(value);
    }).catch((reason) => { if (!controller.signal.aborted) setError(typeof reason === "number" ? reason : 500); });
    return () => controller.abort();
  }, [page, retry]);
  function changePage(value: number) { setData(undefined); setError(0); setPage(value); }
  return <section className={styles.page}>
    <header><h1>{en ? "Roles" : "نقش‌ها"}</h1><p>{en ? "Groups and their effective role classifications in the current access policy." : "گروه‌ها و جایگاه مؤثر آن‌ها در سیاست دسترسی فعلی."}</p></header>
    {error ? <div role="alert">{error === 403 ? (en ? "Access denied." : "دسترسی مجاز نیست.") : (en ? "Could not load roles." : "بارگذاری نقش‌ها انجام نشد.")} <button onClick={() => { setError(0); setRetry(value => value + 1); }}>{en ? "Retry" : "تلاش دوباره"}</button></div> : !data ? <p role="status">{en ? "Loading…" : "در حال بارگذاری…"}</p> : <div className={styles.surface}>
      {!data.results.length ? <p>{en ? "No roles found." : "نقشی یافت نشد."}</p> : <ul className={styles.list}>{data.results.map(role => <li key={role.id}><Link href={`/${lang}/admin/roles/${role.id}`}><bdi dir="auto">{role.name}</bdi><span>{role.system ? (en ? "System" : "سیستمی") : (en ? "Other group" : "گروه دیگر")}</span><span>{new Intl.NumberFormat(lang).format(role.member_count)} {en ? "members" : "عضو"}</span></Link></li>)}</ul>}
      <div className={styles.pagination}><span>{en ? "Total groups:" : "تعداد کل گروه‌ها:"} {new Intl.NumberFormat(lang).format(data.count)}</span><button disabled={!data.previous} onClick={() => changePage(page - 1)}>{en ? "Previous" : "قبلی"}</button><button disabled={!data.next} onClick={() => changePage(page + 1)}>{en ? "Next" : "بعدی"}</button></div>
    </div>}
  </section>;
}
