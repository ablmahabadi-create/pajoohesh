"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { setTokens, checkAdminAccess, clearTokens } from "@/lib/admin-session";
import { usePathname } from "next/navigation";
import styles from "@/app/[lang]/admin/admin.module.css";

export function LoginPageClient() {
  const router = useRouter();
  const pathname = usePathname();
  const isEnglish = pathname?.startsWith("/en/");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isDev = process.env.NODE_ENV === "development";

  async function devAdminLogin() {
    setBusy(true);
    setError(null);
    try {
      const base = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const res = await fetch(`${base}/auth/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: "admin", password: "Str0ng-Passw0rd!x" }),
      });
      if (!res.ok) throw new Error(isEnglish ? "Dev login failed." : "ورود توسعه ناموفق بود.");
      const data = await res.json();
      setTokens(data.access, data.refresh);
      const access = await checkAdminAccess();
      if (!access.allowed) {
        clearTokens();
        setError(isEnglish ? "Admin access not available." : "دسترسی مدیر موجود نیست.");
        return;
      }
      router.push(isEnglish ? "/en/admin" : "/fa/admin");
    } catch (err: any) {
      setError(err.message || (isEnglish ? "Dev login failed." : "ورود توسعه ناموفق بود."));
    } finally {
      setBusy(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);

    try {
      const base = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
      const res = await fetch(`${base}/auth/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail || "نام کاربری یا رمز عبور اشتباه است");
      }

      const data = await res.json();
      setTokens(data.access, data.refresh);
      const access = await checkAdminAccess();
      if (!access.allowed) {
        clearTokens();
        setError(isEnglish
          ? (access.status === 403 ? "Your account does not have administrator access." : "Unable to verify administrator access. Please sign in again.")
          : (access.status === 403 ? "حساب شما دسترسی مدیر ندارد." : "تأیید دسترسی مدیر ممکن نشد؛ دوباره وارد شوید."));
        return;
      }
      router.push(isEnglish ? "/en/admin" : "/fa/admin");
    } catch (err: any) {
      setError(err.message || (isEnglish ? "Unable to connect to the server." : "خطا در ارتباط با سرر"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.adminCard} style={{ width: "100%", maxWidth: "400px" }}>
      <h2 style={{ marginBottom: "1.5rem", textAlign: "center" }}>{isEnglish ? "Administrator sign in" : "ورود مدیران"}</h2>
      <form onSubmit={handleSubmit}>
        <div className={styles.formGroup}>
          <label className={styles.label} htmlFor="admin-email">{isEnglish ? "Email" : "ایمیل"}</label>
          <input 
            id="admin-email"
            type="email" 
            autoComplete="username"
            className={styles.input} 
            value={email} 
            onChange={(e) => setEmail(e.target.value)} 
            required
          />
        </div>
        <div className={styles.formGroup}>
          <label className={styles.label} htmlFor="admin-password">{isEnglish ? "Password" : "رمز عبور"}</label>
          <div style={{ position: "relative" }}>
            <input 
              id="admin-password"
              type={showPassword ? "text" : "password"} 
              autoComplete="current-password"
              className={styles.input} 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer" }}
              aria-label={isEnglish ? (showPassword ? "Hide password" : "Show password") : (showPassword ? "پنهان کردنرمز" : "نمایشرمز")}
            >
              {showPassword ? "🙈" : "👁️"}
            </button>
          </div>
        </div>
        {error && <div className={styles.error} role="alert">{error}</div>}
        <button 
          type="submit" 
          className={`${styles.btn} ${styles.btnPrimary}`} 
          style={{ width: "100%", marginTop: "1rem" }}
          disabled={busy}
        >
          {busy ? (isEnglish ? "Signing in…" : "در حال ورود...") : (isEnglish ? "Sign in" : "ورود به سیستم")}
        </button>
      {isDev && (
        <button
          type="button"
          className={`${styles.btn} ${styles.btnPrimary}`}
          style={{ width: "100%", marginTop: "0.75rem" }}
          onClick={devAdminLogin}
          disabled={busy}
        >
          {isEnglish ? "Dev: sign in as admin" : "توسعه: ورود به‌عنوان مدیر"}
        </button>
      )}
      </form>
    </div>
  );
}