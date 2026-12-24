"use client";

import Link from "next/link";
import { type ReactNode } from "react";
import { LogIn, Lock } from "lucide-react";
import { tr } from "@/app/catalog";
import { useSignedIn } from "@/lib/auth-session";

/**
 * Gate used by legacy workspace shells: a sign-in invitation when signed out.
 * Signed-in users are handled by the real workspace pages under /workspace.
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
            "برای استفاده از این بخش وارد حساب کاربری خود شوید.|Sign in to use this section.",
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
