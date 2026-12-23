"use client";

import React, { useCallback, useEffect, startTransition, useState } from "react";
import { adminFetch } from "@/lib/admin-session";
import styles from "../admin.module.css";

interface AuditLog {
  id: number;
  actor: string;
  action: string;
  timestamp: string;
  details: any;
}

export default function AuditPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState({ action: "", search: "" });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchLogs = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filter.action) params.append("action", filter.action);
      if (filter.search) params.append("search", filter.search);
      params.append("page", page.toString());
      params.append("page_size", "10");

      const res = await adminFetch(`/editorial/audit-logs/?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch logs");
      const data = await res.json();
      setLogs(Array.isArray(data) ? data : (data.results || []));
      const pages = Array.isArray(data) ? 1 : Math.max(1, Math.ceil((data.count || 0) / 10));
      setTotalPages(pages);
      if (page > pages) setPage(pages);
      setError(null);
    } catch (err) {
      setError("خطا در دریافت لاگ‌ها");
    } finally {
      setLoading(false);
    }
  }, [page, filter]);

  useEffect(() => {
    startTransition(() => {
      fetchLogs();
    });
  }, [fetchLogs]);

  return (
    <main className={styles.adminMain}>
      <h1>تاریخچه فعالیت‌ها (Audit Logs)</h1>
      
      <div className={styles.listToolbar}>
        <input 
          type="text" 
          placeholder="فیلتر بر اساس عملیات..." 
          className={styles.input}
          value={filter.action}
          onChange={e => { setPage(1); setFilter({...filter, action: e.target.value}); }}
        />
      </div>

      {loading && <div>در حال بارگذاری...</div>}
      {error && <div className={styles.error}>{error}</div>}

      {!loading && logs.length === 0 && <div className={styles.emptyState}>رویدادی یافت نشد.</div>}
      {!loading && logs.length > 0 && (
        <>
        <div className={styles.adminCard}>
          <div className={styles.tableWrap}><table className={styles.table}>
            <thead>
              <tr>
                <th>زمان</th>
                <th>عامل</th>
                <th>عملیات</th>
                <th>جزئیات</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id}>
                  <td>{new Date(log.timestamp).toLocaleString("fa-IR")}</td>
                  <td>{log.actor}</td>
                  <td>{log.action}</td>
                  <td>{JSON.stringify(log.details)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>
        <div className={styles.pagination} aria-label="صفحه‌بندی لاگ‌ها">
          <button className={styles.btn} type="button" disabled={page <= 1} onClick={() => setPage(value => value - 1)}>قبلی</button>
          <span>صفحه {page} از {totalPages}</span>
          <button className={styles.btn} type="button" disabled={page >= totalPages} onClick={() => setPage(value => value + 1)}>بعدی</button>
        </div>
        </>
      )}
    </main>
  );
}
