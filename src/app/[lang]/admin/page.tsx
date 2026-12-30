"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ClipboardList, Inbox, UploadCloud, Users } from "lucide-react";
import { useAdminAccess } from "@/components/admin/AdminAccessContext";
import { adminFetch } from "@/lib/admin-session";
import styles from "./dashboard.module.css";

type Row = { id: string | number; original_title?: string; title?: string; title_fa?: string; title_en?: string; status?: string; publication_status?: string; review_status?: string; created_at?: string; action?: string; actor_username?: string; error_rows?: number };
type List = { results: Row[]; count?: number };
type Source = { state: "loading" | "ready" | "error" | "denied"; data?: List };

function useSource(path: string | null) {
  const [result, setResult] = useState<Source>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!path) return;
    let current = true;
    adminFetch(path).then(async (response) => {
      if (!response.ok) throw response.status;
      const data: unknown = await response.json();
      if (!data || typeof data !== "object" || !Array.isArray((data as List).results)) throw new Error("Invalid response");
      if (current) setResult({ state: "ready", data: data as List });
    }).catch((error: unknown) => {
      if (current) setResult({ state: error === 403 ? "denied" : "error" });
    });
    return () => { current = false; };
  }, [path, attempt]);
  return { ...result, retry: () => { setResult({ state: "loading" }); setAttempt((value) => value + 1); } };
}

function SourceMessage({ source, en }: { source: ReturnType<typeof useSource>; en: boolean }) {
  if (source.state === "loading") return <p role="status">{en ? "Loading…" : "در حال بارگذاری…"}</p>;
  if (source.state === "denied") return <p role="status">{en ? "You do not have access to this source." : "به این منبع دسترسی ندارید."}</p>;
  if (source.state === "error") return <div role="alert"><p>{en ? "Could not load this section." : "دریافت این بخش ناموفق بود."}</p><button className={styles.retry} type="button" onClick={source.retry}>{en ? "Try again" : "تلاش دوباره"}</button></div>;
  return null;
}

function date(value: string | undefined, en: boolean) {
  if (!value || Number.isNaN(Date.parse(value))) return "—";
  return new Intl.DateTimeFormat(en ? "en-GB" : "fa-IR", { dateStyle: "medium" }).format(new Date(value));
}

export default function Dashboard() {
  const en = usePathname()?.startsWith("/en/") ?? false;
  const lang = en ? "en" : "fa";
  const { caps } = useAdminAccess();
  const queue = useSource(caps.canReview ? "/editorial/opportunities/?queue=all&page_size=5" : null);
  const inbox = useSource(caps.canAccessInbox ? "/editorial/submissions/?page_size=5" : null);
  const imports = useSource(caps.canUseImports ? "/editorial/import/batches/" : null);
  const audit = useSource(caps.isAdmin ? "/editorial/audit-logs/?page_size=5" : null);
  const users = useSource(caps.isAdmin ? "/admin/users/?page_size=1" : null);
  const number = (value: number) => new Intl.NumberFormat(en ? "en" : "fa").format(value);
  const text = (fa: string, english: string) => en ? english : fa;
  const metrics = [
    ...(caps.canReview ? [{ label: text("صف فرصت‌ها", "Opportunity queue"), detail: text("پیش‌نویس‌ها و نسخه‌ها", "Drafts and revisions"), source: queue, path: "queue", icon: ClipboardList }] : []),
    ...(caps.canAccessInbox ? [{ label: text("پیشنهادهای فرصت", "Opportunity suggestions"), detail: text("همه وضعیت‌ها", "All statuses"), source: inbox, path: "inbox", icon: Inbox }] : []),
    ...(caps.isAdmin ? [{ label: text("کاربران", "Users"), detail: text("همه حساب‌ها", "All accounts"), source: users, path: "users", icon: Users }, { label: text("رویدادهای ثبت‌شده", "Recorded events"), detail: text("همه فعالیت‌ها", "All activity"), source: audit, path: "audit", icon: ClipboardList }] : []),
  ];
  const errors = imports.data?.results.filter((item) => typeof item.error_rows === "number" && item.error_rows > 0) ?? [];

  return <section className={styles.dashboard}>
    <p className={styles.intro}>{text("صف‌های جاری و ورودی‌های تازه را بررسی کنید و به کارهای مدیریت برسید.", "Review current queues and new submissions, then continue with administrative work.")}</p>
    <div className={styles.metrics}>
      {metrics.map(({ label, detail, source, path, icon: Icon }) => <Link href={`/${lang}/admin/${path}`} className={styles.metric} key={path}>
        <span className={styles.metricTop}><Icon size={19} aria-hidden /><ArrowUpRight size={16} aria-hidden /></span>
        <span>{label}</span><strong>{source.state === "loading" ? "…" : typeof source.data?.count === "number" ? number(source.data.count) : "—"}</strong><small>{detail}</small>
      </Link>)}
    </div>
    {caps.isAdmin && (users.state === "error" || users.state === "denied") && <div className={styles.panel}><strong>{text("آمار کاربران", "User count")}</strong><SourceMessage source={users} en={en} /></div>}
    <div className={styles.columns}>
      {caps.canReview && <section className={styles.panel}>
        <div className={styles.panelHeader}><div><h2>{text("صف بررسی فرصت‌ها", "Opportunity review queue")}</h2><p>{text("جدیدترین موارد صف؛ پیش‌نویس‌ها و نسخه‌ها", "Newest queue items; drafts and revisions")}</p></div><Link href={`/${lang}/admin/queue`}>{text("مشاهده صف", "View queue")}</Link></div>
        <SourceMessage source={queue} en={en} />
        {queue.state === "ready" && (queue.data?.results.length ? <div className={styles.tableWrap}><table><thead><tr><th>{text("فرصت", "Opportunity")}</th><th>{text("وضعیت", "Status")}</th></tr></thead><tbody>{queue.data.results.map((row) => <tr key={row.id}><td><span dir="auto">{row.original_title || row.title_fa || row.title_en || row.title || String(row.id)}</span><small dir="ltr">{String(row.id)}</small></td><td dir="auto">{[row.publication_status, row.review_status].filter(Boolean).join(" · ") || "—"}</td></tr>)}</tbody></table></div> : <p>{text("صف فرصت‌ها خالی است.", "The opportunity queue is empty.")}</p>)}
      </section>}
      {caps.isAdmin && <section className={styles.panel}>
        <div className={styles.panelHeader}><div><h2>{text("فعالیت اخیر", "Recent activity")}</h2><p>{text("آخرین رویدادهای ثبت‌شده", "Latest recorded events")}</p></div><Link href={`/${lang}/admin/audit`}>{text("همه فعالیت‌ها", "View log")}</Link></div>
        <SourceMessage source={audit} en={en} />
        {audit.state === "ready" && (audit.data?.results.length ? <ul className={styles.activity}>{audit.data.results.map((row) => <li key={row.id}><strong dir="auto">{row.action || "—"}</strong><span dir="auto">{row.actor_username || "—"} · {date(row.created_at, en)}</span></li>)}</ul> : <p>{text("فعالیتی ثبت نشده است.", "No activity recorded.")}</p>)}
      </section>}
    </div>
    <div className={styles.columns}>
      {caps.canAccessInbox && <section className={styles.panel}>
        <div className={styles.panelHeader}><div><h2>{text("پیشنهادهای تازه فرصت", "Recent opportunity suggestions")}</h2><p>{text("آخرین ورودی‌ها، در همه وضعیت‌ها", "Latest submissions, all statuses")}</p></div><Link href={`/${lang}/admin/inbox`}>{text("باز کردن صندوق", "Open inbox")}</Link></div>
        <SourceMessage source={inbox} en={en} />
        {inbox.state === "ready" && (inbox.data?.results.length ? <ul className={styles.activity}>{inbox.data.results.map((row) => <li key={row.id}><strong dir="auto">{row.original_title || row.title || String(row.id)}</strong><span dir="auto">{row.status || "—"} · {date(row.created_at, en)}</span></li>)}</ul> : <p>{text("پیشنهادی ثبت نشده است.", "No suggestions submitted.")}</p>)}
      </section>}
      {caps.canUseImports && <section className={styles.panel}>
        <div className={styles.panelHeader}><div><h2>{text("خطاهای ورود داده", "Import errors")}</h2><p>{text("در میان حداکثر ۱۰۰ دستهٔ اخیر فرصت‌ها", "Among the latest 100 opportunity batches")}</p></div><Link href={`/${lang}/admin/imports`}>{text("ورود داده", "Imports")}</Link></div>
        <SourceMessage source={imports} en={en} />
        {imports.state === "ready" && (errors.length ? <ul className={styles.activity}>{errors.slice(0, 5).map((row) => <li key={row.id}><strong dir="ltr">{String(row.id)}</strong><span>{number(row.error_rows ?? 0)} {text("ردیف خطادار", "rows with errors")} · {date(row.created_at, en)}</span></li>)}</ul> : <p>{text("در دسته‌های دریافت‌شده خطایی ثبت نشده است.", "No errors in the batches returned.")}</p>)}
      </section>}
    </div>
    <section className={styles.shortcuts}><h2>{text("دسترسی سریع", "Quick access")}</h2><div>{caps.canAccessContent && <Link href={`/${lang}/admin/content`}>{text("مدیریت محتوا", "Manage content")} <ArrowUpRight size={16} /></Link>}{caps.canUseImports && <Link href={`/${lang}/admin/imports`}><UploadCloud size={16} /> {text("ورود گروهی", "Bulk import")}</Link>}{caps.canReview && <Link href={`/${lang}/admin/queue`}>{text("صف تحریریه", "Editorial queue")} <ArrowUpRight size={16} /></Link>}</div></section>
  </section>;
}
