"use client";

import React, { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { adminFetch } from "@/lib/admin-session";
import { usePathname } from 'next/navigation';
import { isoToJalali, jalaliToIso } from "@/lib/admin/jalali";
import styles from "../admin.module.css";

interface AuditLog {
  id: number;
  actor: string;
  action: string;
  created_at: string;
  actor_username?: string;
  path: string;
  method: string;
  status_code: number;
  metadata: unknown;
}

type Filters = { action: string; search: string; from: string; to: string };

function filterParams(filter: Filters): URLSearchParams {
  const params = new URLSearchParams();
  if (filter.action.trim()) params.set("action", filter.action.trim());
  if (filter.search.trim()) params.set("search", filter.search.trim());
  if (filter.from) params.set("created_at__gte", new Date(`${filter.from}T00:00:00`).toISOString());
  if (filter.to) params.set("created_at__lte", new Date(`${filter.to}T23:59:59.999`).toISOString());
  return params;
}

export default function AuditPage() {
  const en = usePathname()?.startsWith('/en/');
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filters>({ action: "", search: "", from: "", to: "" });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [exporting, setExporting] = useState<'csv' | 'json' | null>(null);

  const requestId = useRef(0);
  const fetchLogs = useCallback(async () => {
    const current = ++requestId.current;
    try {
      const params = filterParams(filter);
      params.append("page", page.toString());
      params.append("page_size", "10");

      const res = await adminFetch(`/editorial/audit-logs/?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch logs");
      const data = await res.json();
      if (current !== requestId.current) return;
      setLogs(Array.isArray(data) ? data : (data.results || []));
      const pages = Array.isArray(data) ? 1 : Math.max(1, Math.ceil((data.count || 0) / 10));
      setTotalPages(pages);
      if (page > pages) setPage(pages);
      setError(null);
    } catch {
      if (current === requestId.current) setError(en ? 'Could not load the audit log.' : 'خطا در دریافت لاگ‌ها');
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [page, filter, en]);

  useEffect(() => {
    startTransition(() => { fetchLogs(); });
  }, [fetchLogs]);

  function goToPage(next: number) {
    setLoading(true);
    setPage(next);
  }

  async function exportLogs(format: 'csv' | 'json') {
    setExporting(format);
    setError(null);
    try {
      const params = filterParams(filter);
      params.set("export_format", format);
      const res = await adminFetch(`/editorial/audit-logs/export/?${params.toString()}`);
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `audit_logs.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(link.href);
    } catch {
      setError(en ? 'Could not export the audit log.' : 'خروجی گرفتن از لاگ‌ها ناموفق بود.');
    } finally {
      setExporting(null);
    }
  }

  function updateFilter(patch: Partial<Filters>) {
    setLoading(true);
    setPage(1);
    setFilter(prev => ({ ...prev, ...patch }));
  }

  return (
    <section>
      <header className={styles.pageHeader}><h1>{en ? 'Audit log' : 'تاریخچه فعالیت‌ها'}</h1><p>{en ? 'Filter events and export them as CSV or JSON.' : 'رویدادها را فیلتر کنید و به‌صورت CSV یا JSON خروجی بگیرید.'}</p></header>

      <div className={styles.listToolbar}>
        <input type="text" aria-label={en ? 'Filter by action' : 'فیلتر بر اساس عملیات'} placeholder={en ? 'Filter by action…' : 'فیلتر بر اساس عملیات…'} className={styles.input} value={filter.action} onChange={e => updateFilter({ action: e.target.value })} />
        <input type="search" aria-label={en ? 'Search path or request ID' : 'جستجو در مسیر یا شناسهٔ درخواست'} placeholder={en ? 'Search path or request ID…' : 'جستجو در مسیر یا شناسهٔ درخواست…'} className={styles.input} value={filter.search} onChange={e => updateFilter({ search: e.target.value })} />
        <label className={styles.label} style={{ margin: 0 }}>{en ? 'From' : 'از تاریخ'}<input type="text" inputMode="numeric" placeholder={en ? 'YYYY-MM-DD' : '۱۴۰۳/۰۱/۰۱'} className={styles.input} value={isoToJalali(filter.from)} onChange={e => { const iso = jalaliToIso(e.target.value); if (iso) updateFilter({ from: iso }); }} /></label>
        <label className={styles.label} style={{ margin: 0 }}>{en ? 'To' : 'تا تاریخ'}<input type="text" inputMode="numeric" placeholder={en ? 'YYYY-MM-DD' : '۱۴۰۳/۰۱/۰۱'} className={styles.input} value={isoToJalali(filter.to)} onChange={e => { const iso = jalaliToIso(e.target.value); if (iso) updateFilter({ to: iso }); }} /></label>
      </div>
      <div className={styles.listToolbar}>
        <span>{en ? 'Export current filters:' : 'خروجی با فیلترهای فعلی:'}</span>
        <div className={styles.actions} style={{ margin: 0 }}>
          <button type="button" className={styles.btn} disabled={!!exporting} onClick={() => exportLogs('csv')}>{exporting === 'csv' ? (en ? 'Exporting…' : 'در حال خروجی…') : 'CSV'}</button>
          <button type="button" className={styles.btn} disabled={!!exporting} onClick={() => exportLogs('json')}>{exporting === 'json' ? (en ? 'Exporting…' : 'در حال خروجی…') : 'JSON'}</button>
        </div>
      </div>

      {loading && <div role="status">{en ? 'Loading…' : 'در حال بارگذاری…'}</div>}
      {error && <div className={styles.error} role="alert">{error}</div>}

      {!loading && !error && logs.length === 0 && <div className={styles.emptyState}>{en ? 'No events found.' : 'رویدادی یافت نشد.'}</div>}
      {!loading && logs.length > 0 && (
        <>
        <div className={styles.adminCard}>
          <div className={styles.tableWrap}><table className={styles.table}>
            <thead>
              <tr>
                <th>{en ? 'Time' : 'زمان'}</th>
                <th>{en ? 'Actor' : 'عامل'}</th>
                <th>{en ? 'Action' : 'عملیات'}</th>
                <th>{en ? 'Details' : 'جزئیات'}</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{new Intl.DateTimeFormat(en ? "en-GB" : "fa-IR-u-ca-persian", { dateStyle: "medium", timeStyle: "short" }).format(new Date(log.created_at))}</td>
                  <td>{log.actor_username || log.actor || '—'}</td>
                  <td>{log.action}</td>
                  <td><details><summary dir="ltr">{log.method} {log.path} {log.status_code}</summary><pre dir="ltr">{JSON.stringify(log.metadata,null,2)}</pre></details></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
        <div className={styles.pagination} aria-label={en ? 'Audit pages' : 'صفحه‌بندی لاگ‌ها'}>
          <button className={styles.btn} type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)}>{en ? 'Previous' : 'قبلی'}</button>
          <span>{en ? `Page ${page} of ${totalPages}` : `صفحه ${page} از ${totalPages}`}</span>
          <button className={styles.btn} type="button" disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>{en ? 'Next' : 'بعدی'}</button>
        </div>
        </>
      )}
    </section>
  );
}
