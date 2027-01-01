"use client";

import { Atlas } from "@/app/state";
import { Footer, Header } from "@/app/navigation";

export function SiteShell({ lang, children }: { lang: string; children: React.ReactNode }) {
  return (
    <Atlas en={lang === "en"} today={new Date().toISOString()}>
      <Header />
      <main id="main" className="wrap page-main">
        {children}
      </main>
      <Footer />
    </Atlas>
  );
}