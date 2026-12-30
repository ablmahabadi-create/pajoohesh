"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LayoutGrid, List, Search, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/admin/metronic/ui/button";
import { Badge } from "@/components/admin/metronic/ui/badge";
import { Card } from "@/components/admin/metronic/ui/card";
import { Skeleton } from "@/components/admin/metronic/ui/skeleton";
import { adminFetch } from "@/lib/admin-session";
import styles from "./roles.module.css";

type Role = { id: number; name: string; system: boolean; member_count: number; description: string | null };
type Result = { count: number; next: string | null; previous: string | null; results: Role[] };

export default function RolesPage() {
  const en = usePathname().startsWith("/en/");
  const lang = en ? "en" : "fa";
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"cards" | "table">("cards");
  const [data, setData] = useState<Result>();
  const [dataKey, setDataKey] = useState("");
  const [canView, setCanView] = useState(false);
  const [error, setError] = useState(0);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => { setPage(1); setQuery(search.trim()); }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    adminFetch("/admin/roles/effective/", { signal: controller.signal }).then(async response => {
      if (!response.ok) return;
      const result = await response.json();
      if (!controller.signal.aborted) setCanView(Array.isArray(result.permissions) && result.permissions.includes("gitira_view_role"));
    }).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page) });
    if (query) params.set("search", query);
    adminFetch(`/admin/roles/?${params}`, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw response.status;
      const value: Result = await response.json();
      if (!controller.signal.aborted) { setData(value); setDataKey(`${page}:${query}`); setError(0); }
    }).catch(reason => { if (!controller.signal.aborted) { setData(undefined); setError(typeof reason === "number" ? reason : 500); } });
    return () => controller.abort();
  }, [page, query, retry]);

  function changePage(value: number) { setData(undefined); setError(0); setPage(value); }
  function changeSearch(value: string) { setSearch(value); setError(0); }
  const number = (value: number) => new Intl.NumberFormat(lang).format(value);
  const kind = (role: Role) => role.system ? (en ? "System" : "سیستمی") : (en ? "Other group" : "گروه دیگر");
  const memberText = (role: Role) => `${number(role.member_count)} ${en ? (role.member_count === 1 ? "member" : "members") : "عضو"}`;
  const details = (role: Role) => canView && <Link className={styles.details} aria-label={en ? `View details for ${role.name}` : `مشاهده جزئیات ${role.name}`} href={`/${lang}/admin/roles/${role.id}`}>{en ? "View details" : "مشاهده جزئیات"}<ArrowUpRight size={16} aria-hidden="true" /></Link>;

  return <section className={styles.page}>
    <header className={styles.heading}><div><span className={styles.eyebrow}>{en ? "IDENTITY & ACCESS" : "هویت و دسترسی"}</span><h1>{en ? "Roles" : "نقش‌ها"}</h1><p>{en ? "Review role groups and their membership across your organization." : "گروه‌های نقش و اعضای آن‌ها را در سازمان بررسی کنید."}</p></div><div className={styles.headingIcon}><ShieldCheck size={24} aria-hidden="true" /></div></header>
    <div className={styles.toolbar}>
      <label className={styles.search}><Search size={18} aria-hidden="true" /><span className={styles.srOnly}>{en ? "Search roles" : "جست‌وجوی نقش‌ها"}</span><input type="search" value={search} onChange={event => changeSearch(event.target.value)} placeholder={en ? "Search role names" : "جست‌وجوی نام نقش"} /></label>
      <div className={styles.viewSwitch} role="group" aria-label={en ? "Display view" : "نمای نمایش"}>
        <Button type="button" variant={view === "cards" ? "secondary" : "ghost"} aria-pressed={view === "cards"} aria-label={en ? "Card view" : "نمای کارتی"} onClick={() => setView("cards")}><LayoutGrid size={17} aria-hidden="true" /></Button>
        <Button type="button" variant={view === "table" ? "secondary" : "ghost"} aria-pressed={view === "table"} aria-label={en ? "Table view" : "نمای جدولی"} onClick={() => setView("table")}><List size={17} aria-hidden="true" /></Button>
      </div>
    </div>
    {error && search.trim() === query ? <Card className={styles.message} role="alert"><strong>{error === 403 ? (en ? "Access denied" : "دسترسی مجاز نیست") : (en ? "Unable to load roles" : "بارگذاری نقش‌ها انجام نشد")}</strong><p>{en ? "Please check your access or try again." : "دسترسی خود را بررسی کنید یا دوباره تلاش کنید."}</p><Button variant="outline" onClick={() => { setError(0); setRetry(value => value + 1); }}>{en ? "Try again" : "تلاش دوباره"}</Button></Card> : !data || search.trim() !== query || dataKey !== `${page}:${query}` ? <div className={styles.grid} role="status" aria-label={en ? "Loading roles" : "در حال بارگذاری نقش‌ها"}>{[1, 2, 3].map(item => <Card className={styles.skeletonCard} key={item}><Skeleton className={styles.skeletonLine} /><Skeleton className={styles.skeletonLine} /></Card>)}</div> : <>
      <div className={styles.results}><strong>{en ? "Role directory" : "فهرست نقش‌ها"}</strong><span>{number(data.count)} {query ? (en ? "matching groups" : "گروه منطبق") : (en ? "groups in total" : "گروه در مجموع")}</span></div>
      {!data.results.length ? <Card className={styles.message}><strong>{query ? (en ? "No matching roles" : "نقشی با این جست‌وجو پیدا نشد") : (en ? "No roles found" : "نقشی یافت نشد")}</strong><p>{query ? (en ? "Try another role name." : "نام دیگری را جست‌وجو کنید.") : (en ? "There are no groups to display." : "گروهی برای نمایش وجود ندارد.")}</p>{query && <Button variant="outline" onClick={() => changeSearch("")}>{en ? "Clear search" : "پاک کردن جست‌وجو"}</Button>}</Card> : view === "cards" ? <div className={styles.grid}>{data.results.map(role => <Card className={styles.roleCard} key={role.id}><div className={styles.cardTop}><span className={styles.roleIcon}><ShieldCheck size={20} aria-hidden="true" /></span><Badge variant="outline">{kind(role)}</Badge></div><h2><bdi dir="auto">{role.name}</bdi></h2><p className={styles.description}>{role.description || (en ? "No description provided." : "توضیحی ثبت نشده است.")}</p><div className={styles.cardFooter}><span><Users size={16} aria-hidden="true" />{memberText(role)}</span>{details(role)}</div></Card>)}</div> : <div className={styles.tableWrap}><table className={styles.table}><thead><tr><th scope="col">{en ? "Role" : "نقش"}</th><th scope="col">{en ? "Type" : "نوع"}</th><th scope="col">{en ? "Members" : "اعضا"}</th><th scope="col">{en ? "Details" : "جزئیات"}</th></tr></thead><tbody>{data.results.map(role => <tr key={role.id}><td><strong><bdi dir="auto">{role.name}</bdi></strong><span className={styles.tableDescription}>{role.description || (en ? "No description provided." : "توضیحی ثبت نشده است.")}</span></td><td><Badge variant="outline">{kind(role)}</Badge></td><td>{memberText(role)}</td><td>{details(role)}</td></tr>)}</tbody></table></div>}
      <div className={styles.pagination}><span>{en ? `Page ${number(page)}` : `صفحهٔ ${number(page)}`}</span><Button variant="outline" disabled={!data.previous} onClick={() => changePage(page - 1)}>{en ? "Previous" : "قبلی"}</Button><Button variant="outline" disabled={!data.next} onClick={() => changePage(page + 1)}>{en ? "Next" : "بعدی"}</Button></div>
    </>}
  </section>;
}
