"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { adminFetch } from "@/lib/admin-session";
import styles from "../roles.module.css";

type Member = { id: number; username: string; first_name: string; last_name: string; is_active: boolean };
type Members = { count: number; next: string | null; previous: string | null; results: Member[] };

export default function RoleMembers({ id, lang }: { id: string; lang: "fa" | "en" }) {
  const en = lang === "en";
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Members>();
  const [error, setError] = useState(0);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    adminFetch(`/admin/roles/${encodeURIComponent(id)}/members/?page=${page}`, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw response.status;
      const value = await response.json();
      if (!controller.signal.aborted) setData(value);
    }).catch(reason => { if (!controller.signal.aborted) setError(typeof reason === "number" ? reason : 500); });
    return () => controller.abort();
  }, [id, page, retry]);
  function changePage(next: number) { setData(undefined); setError(0); setPage(next); }
  if (error) return <div role="alert">{error === 403 ? (en ? "Access denied." : "دسترسی مجاز نیست.") : (en ? "Could not load members." : "بارگذاری اعضا انجام نشد.")} <button onClick={() => { setError(0); setRetry(value => value + 1); }}>{en ? "Retry" : "تلاش دوباره"}</button></div>;
  if (!data) return <p role="status">{en ? "Loading members…" : "در حال بارگذاری اعضا…"}</p>;
  return <div>
    {!data.results.length ? <p>{en ? "This role has no members." : "این نقش عضوی ندارد."}</p> : <ul className={styles.list}>{data.results.map(member => <li key={member.id}><Link href={`/${lang}/admin/users/${member.id}`}><bdi dir="auto">{[member.first_name, member.last_name].filter(Boolean).join(" ") || member.username}</bdi><span>{member.is_active ? (en ? "Active" : "فعال") : (en ? "Inactive" : "غیرفعال")}</span></Link></li>)}</ul>}
    <div className={styles.pagination}><span>{en ? "Total members:" : "تعداد کل اعضا:"} {new Intl.NumberFormat(lang).format(data.count)}</span><button disabled={!data.previous} onClick={() => changePage(page - 1)}>{en ? "Previous" : "قبلی"}</button><button disabled={!data.next} onClick={() => changePage(page + 1)}>{en ? "Next" : "بعدی"}</button></div>
  </div>;
}
