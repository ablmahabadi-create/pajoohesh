"use client";

import React, { useCallback, useEffect, startTransition, useState } from "react";
import { usePathname } from "next/navigation";
import { adminFetch } from "@/lib/admin-session";
import styles from "../admin.module.css";

type Session = { id: string; created_at: string; expires_at: string; revoked: boolean; is_current: boolean };
export default function AdminSessionsPage() {
  const en = (usePathname() || "").startsWith("/en/");
  const [rows, setRows] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(async () => {
    try {
      const res = await adminFetch("/auth/sessions/");
      if (!res.ok) throw new Error();
      const body = await res.json();
      setRows(Array.isArray(body.results) ? body.results : []);
      setError("");
    }
    catch { setError(en ? "Could not load sessions." : "بارگذاری نشست‌ها انجام نشد."); }
    finally { setLoading(false); }
  }, [en]);
  useEffect(() => { startTransition(() => { void load(); }); }, [load]);
  const revoke = async (id: string) => {
    setBusy(id); setError(""); setNotice("");
    try { const res = await adminFetch(`/auth/sessions/${encodeURIComponent(id)}/`, { method: "DELETE" }); if (!res.ok) throw new Error(); setNotice(en ? "Session revoked." : "نشست باطل شد."); await load(); }
    catch { setError(en ? "Could not revoke this session." : "ابطال این نشست انجام نشد."); }
    finally { setBusy(null); }
  };
  const date = (value: string) =>
    new Intl.DateTimeFormat(en ? "en-GB" : "fa-IR-u-ca-persian", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  return <section data-admin-sessions-page>
    <header className={styles.pageHeader}><h1>{en ? "Active sessions" : "نشست‌های فعال"}</h1><p>{en ? "Review and revoke sessions associated with your account." : "نشست‌های حساب خود را بررسی و در صورت نیاز باطل کنید."}</p></header>
    {error && <div className={styles.error} role="alert">{error}</div>}{notice && <div className={styles.success} role="status">{notice}</div>}
    {loading ? <div className={styles.loadingContainer} role="status">{en ? "Loading…" : "در حال بارگذاری…"}</div> : rows.length === 0 ? <div className={styles.emptyState}>{en ? "No sessions found." : "نشستی یافت نشد."}</div> :
      <div className={styles.adminCard}><div className={styles.tableWrap}><table className={styles.table}><thead><tr><th>{en ? "Created" : "ایجاد"}</th><th>{en ? "Expires" : "انقضا"}</th><th>{en ? "Status" : "وضعیت"}</th><th>{en ? "Action" : "عملیات"}</th></tr></thead><tbody>
        {rows.map(row => <tr key={row.id}><td>{date(row.created_at)}</td><td>{date(row.expires_at)}</td><td>{row.revoked ? (en ? "Revoked" : "باطل‌شده") : row.is_current ? (en ? "Current session" : "نشست جاری") : (en ? "Active" : "فعال")}</td><td>{!row.revoked && !row.is_current && <button className={`${styles.btn} ${styles.btnDanger}`} type="button" disabled={busy === row.id} onClick={() => void revoke(row.id)}>{busy === row.id ? (en ? "Revoking…" : "در حال ابطال…") : (en ? "Revoke" : "ابطال نشست")}</button>}</td></tr>)}
      </tbody></table></div></div>}
  </section>;
}
