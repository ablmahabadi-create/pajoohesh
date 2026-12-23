"use client";

import React, { useCallback, useEffect, startTransition, useState } from "react";
import Link from "next/link";
import { adminFetch } from "@/lib/admin-session";
import styles from "../admin.module.css";

interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  is_active: boolean;
  roles: string[];
}

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchUsers = useCallback(async (pageNum: number, searchTerm: string) => {
    try {
      const query = new URLSearchParams({
        page: pageNum.toString(),
        page_size: "10",
        search: searchTerm,
      });
      const res = await adminFetch(`/admin/users/?${query.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch users");
      const data = await res.json();

      const results = Array.isArray(data) ? data : (data.results || []);
      setUsers(results);
      const pages = Array.isArray(data) ? 1 : Math.max(1, Math.ceil((data.count || 0) / 10));
      setTotalPages(pages);
      if (pageNum > pages) setPage(pages);
      setError(null);
    } catch (err) {
      setError("خطا در دریافت لیست کاربران");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    startTransition(() => {
      fetchUsers(page, search);
    });
  }, [page, search, fetchUsers]);

  return (
    <main className={styles.adminMain}>
      <div className={styles.listToolbar}>
        <h1>کاربران</h1>
        <input 
          type="text" 
          placeholder="جستجو..." 
          className={styles.input} 
          style={{ width: "auto" }}
          aria-label="جستجوی کاربران"
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      
      {loading && <div>در حال بارگذاری...</div>}
      {error && <div className={styles.error}>{error}</div>}
      
      {!loading && !error && users.length === 0 && <div className={styles.emptyState}>کاربری یافت نشد.</div>}
      {!loading && !error && users.length > 0 && (
        <>
          <div className={styles.adminCard}>
            <div className={styles.tableWrap}><table className={styles.table}>
              <thead>
                <tr>
                  <th>نام کاربری</th>
                  <th>ایمیل</th>
                  <th>نقش‌ها</th>
                  <th>وضعیت</th>
                  <th>عملیات</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.first_name} {user.last_name}</td>
                    <td>{user.email}</td>
                    <td>{user.roles.join(", ")}</td>
                    <td>{user.is_active ? "فعال" : "غیرفعال"}</td>
                    <td>
                      <Link href={`/fa/admin/users/${user.id}`}>
                        <button className={styles.btn}>جزئیات</button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div></div>
          
          <div className={styles.pagination} aria-label="صفحه‌بندی کاربران">
            <button 
              disabled={page === 1} 
              onClick={() => setPage(p => p - 1)}
              className={styles.btn}
            >
              قبلی
            </button>
            <span style={{ padding: "0.5rem" }}>صفحه {page} از {totalPages}</span>
            <button 
              disabled={page >= totalPages} 
              onClick={() => setPage(p => p + 1)}
              className={styles.btn}
            >
              بعدی
            </button>
          </div>
        </>
      )}
    </main>
  );
}
