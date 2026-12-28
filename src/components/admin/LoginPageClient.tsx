"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { setTokens, fetchStaffIdentity, clearTokens } from "@/lib/admin-session";
import { usePathname } from "next/navigation";
import styles from "@/app/[lang]/admin/admin.module.css";
import { LoginGlobe } from "./LoginGlobe";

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
      // Server-side route reads DEV_LOGIN_USER/DEV_LOGIN_PASSWORD from .env.local;
      // no credentials are stored in this component.
      const res = await fetch("/api/dev-login", {
        method: "POST",
        headers: { "x-dev-login": "1" },
      });
      if (!res.ok) {
        const messages: Record<number, string> = isEnglish
          ? {
              503: "Development login is not configured. Set DEV_LOGIN_USER and DEV_LOGIN_PASSWORD in .env.local and restart the dev server.",
              403: "Development login works only from localhost.",
              401: "The development account username or password is wrong.",
              429: "Too many sign-in attempts. Restart the backend server or wait, then try again.",
              502: "The API server is unreachable.",
            }
          : {
              503: "ورود توسعه تنظیم نشده است. DEV_LOGIN_USER و DEV_LOGIN_PASSWORD را در .env.local بگذارید و سرور توسعه را دوباره اجرا کنید.",
              403: "ورود توسعه فقط از localhost ممکن است.",
              401: "نام کاربری یا رمز حساب توسعه اشتباه است.",
              429: "تلاش‌های ورود بیش از حد مجاز است. سرور بک‌اند را دوباره اجرا کنید یا کمی صبر کنید و دوباره تلاش کنید.",
              502: "ارتباط با سرور API برقرار نشد.",
            };
        throw new Error(messages[res.status] || (isEnglish ? "Dev login failed." : "ورود توسعه ناموفق بود."));
      }
      const data = await res.json();
      setTokens(data.access, data.refresh);
      const identity = await fetchStaffIdentity();
      if (!identity.allowed) {
        clearTokens();
        setError(isEnglish ? "Your account does not have access to the admin panel." : "حساب شما به پنل مدیریت دسترسی ندارد.");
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
      const base = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "/api/v1";
      const res = await fetch(`${base}/auth/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: email, password }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const serverMessage = errData?.error?.details?.username?.[0] || errData?.error?.message || errData?.detail;
        throw new Error(res.status === 400 || res.status === 401
          ? (isEnglish ? "Wrong email or password." : "ایمیل یا رمز عبور اشتباه است.")
          : serverMessage || (isEnglish ? "Unable to sign in." : "ورود ناموفق بود."));
      }

      const data = await res.json();
      setTokens(data.access, data.refresh);
      const identity = await fetchStaffIdentity();
      if (!identity.allowed) {
        clearTokens();
        setError(isEnglish
          ? (identity.status === 403 ? "Your account does not have access to the admin panel." : "Unable to verify admin panel access. Please sign in again.")
          : (identity.status === 403 ? "حساب شما به پنل مدیریت دسترسی ندارد." : "تأیید دسترسی پنل مدیریت ممکن نشد؛ دوباره وارد شوید."));
        return;
      }
      router.push(isEnglish ? "/en/admin" : "/fa/admin");
    } catch (err: any) {
      setError(err.message || (isEnglish ? "Unable to connect to the server." : "خطا در ارتباط با سرور"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.loginShell}>
    <main className={styles.loginFormPanel}>
      <div className={styles.loginBrand} dir="ltr"><span className={styles.loginBrandMark}>G</span><span>gitira<span className={styles.loginBrandDot}>.</span></span></div>
      <div className={styles.loginFormContent}>
      <p className={styles.loginEyebrow}>{isEnglish ? "GITIRA ADMINISTRATION" : "پنل مدیریت گیتیرا"}</p>
      <h1>{isEnglish ? "Welcome back" : "خوش آمدید"}</h1>
      <p className={styles.loginIntro}>{isEnglish ? "Sign in to manage your workspace." : "برای ورود به پنل مدیریت، اطلاعات حساب خود را وارد کنید."}</p>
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
          <div className={styles.password}>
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
              aria-pressed={showPassword}
              aria-label={isEnglish ? (showPassword ? "Hide password" : "Show password") : (showPassword ? "پنهان کردن رمز" : "نمایش رمز")}
            >
              {showPassword ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            </button>
          </div>
        </div>
        {error && <div className={styles.error} role="alert">{error}</div>}
        <button 
          type="submit" 
          className={`${styles.btn} ${styles.btnPrimary}`} 
          disabled={busy}
        >
          {busy ? (isEnglish ? "Signing in…" : "در حال ورود...") : (isEnglish ? "Sign in" : "ورود به سیستم")}
        </button>
      {isDev && (
        <button
          type="button"
          className={`${styles.btn} ${styles.loginDevButton}`}
          onClick={devAdminLogin}
          disabled={busy}
        >
          {isEnglish ? "Dev: sign in as admin" : "توسعه: ورود به‌عنوان مدیر"}
        </button>
      )}
      </form>
      </div>
      <p className={styles.loginFooter}>{isEnglish ? "Gitira · Management panel" : "گیتیرا · پنل مدیریت"}</p>
    </main>
    <aside className={styles.loginVisual} aria-hidden="true">
      <div className={styles.loginVisualTop}><span>GITIRA</span><span>RESEARCH · CONNECTED</span></div>
      <LoginGlobe />
      <div className={styles.loginVisualCopy}>
        <span className={styles.loginVisualRule} />
        <p>{isEnglish ? "A clearer view of research." : "نگاهی روشن‌تر به دنیای پژوهش."}</p>
        <span>{isEnglish ? "A connected space for knowledge and discovery." : "فضایی پیوسته برای دانش و کشف."}</span>
      </div>
    </aside>
    </div>
  );
}
