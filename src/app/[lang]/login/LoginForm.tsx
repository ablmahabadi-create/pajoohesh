"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { api, ApiError, setAccessToken } from "@/lib/api";
import { storeRefreshToken } from "@/lib/auth-session";

export function LoginForm({
  lang,
  mode = "login",
}: {
  lang: string;
  mode?: "login" | "otp" | "register" | "reset";
}) {
  void mode;
  const en = lang === "en";
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await api.auth.login(email.trim(), password);
      setAccessToken(data.access);
      // Persist the refresh token so signed-in state survives reloads; the
      // access token itself stays in memory only.
      storeRefreshToken(data.refresh || null);
      router.push(`/${lang}`);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : en
            ? "Sign in failed."
            : "ورود ناموفق بود.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth-form" onSubmit={submit} noValidate>
      <div>
        <label htmlFor="email">{en ? "Email" : "ایمیل"}</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div>
        <label htmlFor="password">{en ? "Password" : "رمز عبور"}</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button className="primary" type="submit" disabled={busy}>
        {busy
          ? en
            ? "Signing in…"
            : "در حال ورود…"
          : en
            ? "Sign in"
            : "ورود"}
      </button>
    </form>
  );
}
