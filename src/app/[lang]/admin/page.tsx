"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { adminFetch, isAuthenticated, verifySession, checkAdminAccess } from "@/lib/admin-session";
import styles from "./admin.module.css";

export default function AdminDashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [counts, setCounts] = useState({ users: 0, audit: 0 });

  useEffect(() => {
    const initAdmin = async () => {
      try {
        if (!isAuthenticated()) {
          router.push("/fa/admin/login");
          return;
        }

        const sessionValid = await verifySession();
        if (!sessionValid) {
          router.push("/fa/admin/login");
          return;
        }

        const adminCheck = await checkAdminAccess();
        if (!adminCheck.allowed) {
          if (adminCheck.status === 403) {
            setError("شما اجازه دسترسی به این بخش را ندارید.");
          } else if (adminCheck.status === 401) {
            router.push("/fa/admin/login");
          }
          return;
        }

        // Fetch real counts
        const usersRes = await adminFetch("/admin/users/?page_size=1");
        const usersData = await usersRes.json();
        
        const auditRes = await adminFetch("/editorial/audit-logs/?page_size=1");
        const auditData = await auditRes.json();

        setCounts({
          users: usersData.count || (Array.isArray(usersData) ? usersData.length : 0),
          audit: auditData.count || (Array.isArray(auditData) ? auditData.length : 0),
        });

      } catch (err) {
        setError("خطا در بارگذاری اطلاعات");
      } finally {
        setLoading(false);
      }
    };

    initAdmin();
  }, [router]);

  if (loading) return <div className={styles.adminMain}>در حال بارگذاری...</div>;
  if (error && error.includes("اجازه")) return <div className={styles.adminMain}><div className={styles.error}>{error}</div></div>;

  return (
    <main className={styles.adminMain}>
      <h1>داشبورد مدیریت</h1>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", marginTop: "2rem" }}>
        <div className={styles.adminCard}>
          <h3>کاربران</h3>
          <p style={{ fontSize: "2rem", color: "#f59e0b" }}>{counts.users}</p>
          <Link href="/fa/admin/users" className={styles.adminNavLink}>مشاهده همه &larr;</Link>
        </div>
        <div className={styles.adminCard}>
          <h3>رویدادهای سیستم</h3>
          <p style={{ fontSize: "2rem", color: "#f59e0b" }}>{counts.audit}</p>
          <Link href="/fa/admin/audit" className={styles.adminNavLink}>مشاهده لاگ &larr;</Link>
        </div>
      </div>
      {error && <div className={styles.error}>{error}</div>}
    </main>
  );
}
