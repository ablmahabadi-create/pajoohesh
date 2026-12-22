"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import { LogIn, Lock } from "lucide-react";
import { tr } from "@/app/catalog";

function useSignedIn() {
  return useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return Boolean(sessionStorage.getItem("pajouhnama-refresh"));
      } catch {
        return false;
      }
    },
    () => false,
  );
}

/**
 * Workspace sections are gated behind an account until the workspace API
 * wiring phase. This renders the honest state for each section: a sign-in
 * invitation when signed out, and a "not synced yet" note when signed in.
 */
export function WorkspaceGate({
  lang,
  title,
  desc,
  children,
}: {
  lang: string;
  title: string;
  desc?: string;
  children?: ReactNode;
}) {
  const en = lang === "en";
  const t = tr(en);
  const signedIn = useSignedIn();
  return (
    <section className="notice gate">
      <strong>
        <Lock size={16} aria-hidden="true" />
        {title}
      </strong>
      {desc && <p>{desc}</p>}
      {signedIn ? (
        <p className="muted">
          {t(
            "اتصال نهایی این بخش به حساب کاربری در فاز میزکار پژوهشگر فعال می‌شود؛ داده‌های آزمایشی محلی در همین مرورگر باقی می‌مانند.|This section connects to your account in the researcher-workspace phase; local demo data stays in this browser.",
          )}
        </p>
      ) : (
        <div className="actions">
          <Link className="primary" href={`/${lang}/login`}>
            <LogIn size={16} aria-hidden="true" />
            {t("ورود به حساب|Sign in")}
          </Link>
          <Link className="outline" href={`/${lang}/login?mode=register`}>
            {t("ساخت حساب|Create account")}
          </Link>
        </div>
      )}
      {children}
    </section>
  );
}
