import type { ReactNode } from "react";
import { Atlas } from "../app/state";
import { Header, Footer } from "../app/navigation";
import { Breadcrumb, type Crumb } from "./Breadcrumb";
import { tehranToday } from "@/lib/format";

/**
 * Shared chrome for every internal page: the same Atlas provider, Header and
 * Footer as the homepage, plus a breadcrumb trail. This is what makes the
 * internal pages belong to the same product as the vitrine homepage.
 */
export function PageShell({
  lang,
  crumbs = [],
  children,
}: {
  lang: string;
  crumbs?: Crumb[];
  children: ReactNode;
}) {
  const en = lang === "en";
  return (
    <Atlas en={en} today={tehranToday()}>
      <a className="skip" href="#main">
        {en ? "Skip to content" : "پرش به محتوا"}
      </a>
      <Header />
      <main id="main" className="page-main wrap">
        {crumbs.length > 0 && <Breadcrumb lang={lang} items={crumbs} />}
        {children}
      </main>
      <Footer />
    </Atlas>
  );
}

/** Standard internal-page heading block: eyebrow, title, description, actions. */
export function PageHead({
  en,
  eyebrow,
  title,
  desc,
  actions,
}: {
  en: boolean;
  eyebrow: string;
  title: string;
  desc?: string;
  actions?: ReactNode;
}) {
  return (
    <section className="page-head">
      <p className="page-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {desc && <p>{desc}</p>}
      {actions && <div className="chip-wrap">{actions}</div>}
    </section>
  );
}
