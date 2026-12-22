import type { Metadata } from "next";
import { SiteShell } from "../../../components/SiteShell";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "ورود | Sign in",
  robots: { index: false, follow: false },
};

export default async function LoginPage({ params }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  const en = lang === "en";
  return (
    <SiteShell lang={lang}>
      <div style={{ display: "grid", placeItems: "center" }}>
        <div className="auth-card">
          <section className="page-head narrow">
            <p className="eyebrow">{en ? "Account" : "حساب کاربری"}</p>
            <h1 style={{ fontSize: "clamp(26px, 3vw, 34px)" }}>
              {en ? "Sign in" : "ورود به حساب"}
            </h1>
            <p>
              {en
                ? "Use your PajouhNama account to access your workspace."
                : "برای دسترسی به میزکار خود وارد حساب پژوه‌نما شوید."}
            </p>
          </section>
          <LoginForm lang={lang} mode="login" />
        </div>
      </div>
    </SiteShell>
  );
}
