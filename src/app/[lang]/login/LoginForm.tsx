"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, ApiError, setAccessToken } from "@/lib/api";
import { storeRefreshToken } from "@/lib/auth-session";

export type LoginMode = "login" | "otp" | "register" | "reset";

function normalizeMode(value: string | string[] | undefined): LoginMode {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "otp" || raw === "register" || raw === "reset" ? raw : "login";
}

export function LoginForm({
  lang,
  mode: rawMode = "login",
}: {
  lang: string;
  mode?: LoginMode;
}) {
  const mode = normalizeMode(rawMode);
  const en = lang === "en";
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [password, setPassword] = useState("");
  const [channel, setChannel] = useState<"email" | "sms">("email");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isDev = process.env.NODE_ENV === "development";

  async function devUserLogin() {
    setError("");
    setMessage("");
    setBusy(true);
    try {
      // Server-side route reads DEV_USER_LOGIN_USER/DEV_USER_LOGIN_PASSWORD from
      // .env.local; no credentials are stored in this component.
      const res = await fetch("/api/dev-login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-dev-login": "1",
          "origin": "http://localhost:3000",
          "host": "localhost:3000",
        },
      });
      if (!res.ok) {
        const messages: Record<number, string> = en
          ? {
              503: "Development login is not configured. Set DEV_USER_LOGIN_USER and DEV_USER_LOGIN_PASSWORD in .env.local and restart the dev server.",
              403: "Development login works only from localhost.",
              401: "The development account username or password is wrong.",
              429: "Too many sign-in attempts. Restart the backend server or wait, then try again.",
              502: "The API server is unreachable.",
            }
          : {
              503: "ورود توسعه تنظیم نشده است. DEV_USER_LOGIN_USER و DEV_USER_LOGIN_PASSWORD را در .env.local بگذارید و سرور توسعه را دوباره اجرا کنید.",
              403: "ورود توسعه فقط از localhost ممکن است.",
              401: "نام کاربری یا رمز حساب توسعه اشتباه است.",
              429: "تلاش‌های ورود بیش از حد مجاز است. سرور بک‌اند را دوباره اجرا کنید یا کمی صبر کنید و دوباره تلاش کنید.",
              502: "ارتباط با سرور API برقرار نشد.",
            };
        throw new Error(messages[res.status] || (en ? "Dev login failed." : "ورود توسعه ناموفق بود."));
      }
      const data = await res.json();
      setAccessToken(data.access);
      storeRefreshToken(data.refresh || null);
      router.push(`/${lang}`);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? en
            ? "Unable to connect to the server."
            : "ارتباط با سرور برقرار نشد."
          : err instanceof Error
            ? err.message
            : en
              ? "Dev login failed."
              : "ورود توسعه ناموفق بود.",
      );
    } finally {
      setBusy(false);
    }
  }

  function storeSession(data: { access: string; refresh?: string }) {
    setAccessToken(data.access);
    // Persist the refresh token so signed-in state survives reloads; the
    // access token itself stays in memory only.
    storeRefreshToken(data.refresh || null);
    router.push(`/${lang}`);
  }

  function errorText(err: unknown, fallback: string) {
    return err instanceof ApiError ? err.message : fallback;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setMessage("");
    setBusy(true);
    try {
      if (mode === "login") {
        // Use email if it contains @, otherwise treat as username
        const loginIdentifier = email.trim().includes("@") 
          ? email.trim() 
          : username.trim();
        const data = await api.auth.login(loginIdentifier, password);
        storeSession(data);
      } else if (mode === "register") {
        await api.auth.register({
          username: username.trim(),
          email: email.trim(),
          password,
          first_name: firstName.trim() || undefined,
          last_name: lastName.trim() || undefined,
        });
        const data = await api.auth.login(email.trim(), password);
        storeSession(data);
      } else if (mode === "reset") {
        const data = await api.auth.passwordReset(email.trim());
        setMessage(
          data.detail ||
            (en
              ? "If the account exists, a reset link has been sent."
              : "اگر حساب وجود داشته باشد، پیوند بازیابی ارسال شد."),
        );
      } else if (mode === "otp") {
        if (!otpSent) {
          if (channel === "sms" && !/^\+?[0-9]{10,15}$/.test(email.trim())) {
            throw new ApiError(
              en
                ? "Enter a valid phone number."
                : "شماره تلفن معتبر وارد کنید.",
              400,
              "VALIDATION_ERROR",
            );
          }
          const data = await api.auth.otpRequest({
            channel,
            purpose: "login",
            identifier: email.trim(),
          });
          setOtpSent(true);
          setMessage(
            data.detail ||
              (en
                ? "A verification code was sent."
                : "کد تأیید ارسال شد."),
          );
        } else {
          const data = await api.auth.otpVerify({
            channel,
            purpose: "login",
            identifier: email.trim(),
            code: otpCode.trim(),
          });
          storeSession(data);
        }
      }
    } catch (err) {
      setError(
        errorText(
          err,
          en ? "Request failed." : "درخواست ناموفق بود.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      {mode === "register" && (
        <>
          <div>
            <label htmlFor="username">{en ? "Username" : "نام کاربری"}</label>
            <input
              id="username"
              name="username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="first-name">
              {en ? "First name (optional)" : "نام (اختیاری)"}
            </label>
            <input
              id="first-name"
              name="first_name"
              type="text"
              autoComplete="given-name"
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="last-name">
              {en ? "Last name (optional)" : "نام خانوادگی (اختیاری)"}
            </label>
            <input
              id="last-name"
              name="last_name"
              type="text"
              autoComplete="family-name"
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
            />
          </div>
        </>
      )}

      {mode === "otp" && (
        <div>
          <label htmlFor="channel">{en ? "Channel" : "روش دریافت کد"}</label>
          <select
            id="channel"
            name="channel"
            value={channel}
            onChange={(event) => {
              setChannel(event.target.value === "sms" ? "sms" : "email");
              setOtpSent(false);
            }}
          >
            <option value="email">{en ? "Email" : "ایمیل"}</option>
            <option value="sms">{en ? "SMS" : "پیامک"}</option>
          </select>
        </div>
      )}

      <div>
        <label htmlFor="email">
          {mode === "otp" && channel === "sms"
            ? en
              ? "Phone number"
              : "شماره تلفن"
            : mode === "otp"
              ? en
                ? "Email address"
                : "ایمیل"
              : en
                ? "Email"
                : "ایمیل"}
        </label>
        <input
          id="email"
          name="email"
          type={mode === "otp" && channel === "sms" ? "tel" : "email"}
          autoComplete="email"
          required
          readOnly={mode === "otp" && otpSent}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>

      {(mode === "login" || mode === "register") && (
        <div>
          <label htmlFor="password">{en ? "Password" : "رمز عبور"}</label>
          <div style={{ position: "relative" }}>
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              required
              minLength={mode === "register" ? 10 : undefined}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer" }}
              aria-label={en ? (showPassword ? "Hide password" : "Show password") : (showPassword ? "پنهان کردن رمز" : "نمایش رمز")}
            >
              {showPassword ? "🙈" : "👁️"}
            </button>
          </div>
        </div>
      )}

      {mode === "otp" && otpSent && (
        <div>
          <label htmlFor="otp-code">{en ? "Verification code" : "کد تأیید"}</label>
          <input
            id="otp-code"
            name="otp_code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            value={otpCode}
            onChange={(event) => setOtpCode(event.target.value)}
          />
        </div>
      )}

      {message && (
        <p className="form-success" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <button className="primary" type="submit" disabled={busy}>
        {busy
          ? en
            ? "Please wait…"
            : "لطفاً صبر کنید…"
          : mode === "login"
            ? en
              ? "Sign in"
              : "ورود"
            : mode === "register"
              ? en
                ? "Create account"
                : "ساخت حساب"
              : mode === "reset"
                ? en
                  ? "Send reset link"
                  : "ارسال پیوند بازیابی"
                : otpSent
                  ? en
                    ? "Verify code"
                    : "تأیید کد"
                  : en
                    ? "Send code"
                    : "ارسال کد"}
      </button>

      {isDev && (
        <button type="button" className="outline" onClick={devUserLogin} disabled={busy}>
          {en ? "Dev: sign in as user (testuser)" : "توسعه: ورود به‌عنوان کاربر (testuser)"}
        </button>
      )}

      <nav className="auth-links" aria-label={en ? "Account options" : "گزینه‌های حساب"}>
        {mode !== "login" && (
          <Link href={`/${lang}/login`}>{en ? "Sign in with password" : "ورود با رمز عبور"}</Link>
        )}
        {mode !== "register" && (
          <Link href={`/${lang}/login?mode=register`}>
            {en ? "Create account" : "ساخت حساب"}
          </Link>
        )}
        {mode !== "otp" && (
          <Link href={`/${lang}/login?mode=otp`}>
            {en ? "Sign in with a code" : "ورود با کد یک‌بارمصرف"}
          </Link>
        )}
        {mode !== "reset" && (
          <Link href={`/${lang}/login?mode=reset`}>
            {en ? "Reset password" : "بازیابی رمز عبور"}
          </Link>
        )}
      </nav>
    </form>
  );
}
