import type { Metadata } from "next";
import { SiteShell } from "../../../components/SiteShell";
import { LoginForm, type LoginMode } from "./LoginForm";

export const metadata: Metadata = {
  title: "ورود | Sign in",
  robots: { index: false, follow: false },
};

const COPY: Record<LoginMode, { fa: [string, string]; en: [string, string] }> = {
  login: {
    fa: ["ورود به حساب", "برای دسترسی به میزکار خود وارد حساب پژوه‌نما شوید."],
    en: ["Sign in", "Use your PajouhNama account to access your workspace."],
  },
  register: {
    fa: ["ساخت حساب", "با ثبت‌نام، ذخیره‌ها و میزکار شخصی خود را فعال کنید."],
    en: ["Create account", "Create an account to save opportunities and use your workspace."],
  },
  otp: {
    fa: ["ورود با کد یک‌بارمصرف", "کد تأیید را از طریق ایمیل یا پیامک دریافت کنید."],
    en: ["Sign in with a one-time code", "Receive a verification code by email or SMS."],
  },
  reset: {
    fa: ["بازیابی رمز عبور", "نشانی ایمیل خود را وارد کنید تا پیوند بازیابی ارسال شود."],
    en: ["Reset password", "Enter your email address to receive a reset link."],
  },
};

export default async function LoginPage({
  params,
  searchParams,
}: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const rawMode = Array.isArray(query.mode) ? query.mode[0] : query.mode;
  const mode: LoginMode =
    rawMode === "otp" || rawMode === "register" || rawMode === "reset"
      ? rawMode
      : "login";
  const [title, desc] = en ? COPY[mode].en : COPY[mode].fa;

  return (
    <SiteShell lang={lang}>
      <div style={{ display: "grid", placeItems: "center" }}>
        <div className="auth-card">
          <section className="page-head narrow">
            <p className="eyebrow">{en ? "Account" : "حساب کاربری"}</p>
            <h1 style={{ fontSize: "clamp(26px, 3vw, 34px)" }}>{title}</h1>
            <p>{desc}</p>
          </section>
          <LoginForm lang={lang} mode={mode} />
        </div>
      </div>
    </SiteShell>
  );
}
