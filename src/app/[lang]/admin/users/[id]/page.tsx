"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { adminFetch, ALLOWED_ROLES } from "@/lib/admin-session";
import styles from "../../admin.module.css";

export default function UserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.id;
  
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{type: "success" | "error", text: string} | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await adminFetch(`/admin/users/${userId}/`);
        if (!res.ok) throw new Error("User not found");
        const data = await res.json();
        setUser(data);
      } catch (err) {
        setMessage({ type: "error", text: "خطا در دریافت اطلاعات کاربر" });
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [userId]);

  const handleRoleChange = async (newRoles: string[]) => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await adminFetch(`/admin/users/${userId}/roles/`, {
        method: "POST",
        body: JSON.stringify({ roles: newRoles }),
      });
      if (!res.ok) throw new Error("Failed to update roles");
      setUser({ ...user, roles: newRoles });
      setMessage({ type: "success", text: "نقش‌ها با موفقیت بروزرسانی شد" });
    } catch (err) {
      setMessage({ type: "error", text: "خطا در تغییر نقش‌ها" });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusToggle = async () => {
    const action = user.is_active ? "deactivate" : "activate";
    setSaving(true);
    try {
      const res = await adminFetch(`/admin/users/${userId}/${action}/`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to change status");
      setUser({ ...user, is_active: !user.is_active });
      setMessage({ type: "success", text: `وضعیت کاربر با موفقیت تغییر کرد` });
    } catch (err) {
      setMessage({ type: "error", text: "خطا در تغییر وضعیت" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className={styles.adminMain}>در حال بارگذاری...</div>;
  if (!user) return <div className={styles.adminMain}>کاربر یافت نشد</div>;

  return (
    <main className={styles.adminMain}>
      <button onClick={() => router.back()} className={styles.btn} style={{ marginBottom: "1rem" }}>
        &rarr; بازگشت
      </button>
      
      <div className={styles.adminCard}>
        <h2>{user.first_name} {user.last_name}</h2>
        <p>ایمیل: {user.email}</p>
        
        <div style={{ marginTop: "2rem" }}>
          <h3>نقش‌ها</h3>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {ALLOWED_ROLES.map(role => (
              <label key={role} style={{ display: "flex", alignItems: "center", gap: "0.25rem" }}>
                <input 
                  type="checkbox" 
                  checked={user.roles.includes(role)}
                  onChange={(e) => {
                    const newRoles = e.target.checked 
                      ? [...user.roles, role]
                      : user.roles.filter((r: string) => r !== role);
                    handleRoleChange(newRoles);
                  }}
                  disabled={saving}
                />
                {role}
              </label>
            ))}
          </div>
        </div>

        <div style={{ marginTop: "2rem" }}>
          <button 
            onClick={handleStatusToggle}
            disabled={saving}
            className={`${styles.btn} ${user.is_active ? styles.btnDanger : styles.btnPrimary}`}
          >
            {user.is_active ? "غیرفعالسازی" : "فعالسازی"}
          </button>
        </div>

        {message && (
          <div className={message.type === "success" ? styles.success : styles.error}>
            {message.text}
          </div>
        )}
      </div>
    </main>
  );
}
