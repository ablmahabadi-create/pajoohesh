import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { Search } from "lucide-react";
import { Atlas } from "../../state";
import { Header, Finder, Footer } from "../../navigation";
import { flags, goals, tr } from "../../catalog";
import { legacyRedirects } from "../../routes";

export default async function Section({ params, searchParams }: PageProps<"/[lang]/[kind]">) {
  const { lang, kind } = await params;
  const en = lang === "en";
  const t = tr(en);
  if (kind === "search" && process.env.NODE_ENV === "production") {
    const { q, goal, tab, set, country, all } = await searchParams;
    const term = typeof q === "string" && q.trim() ? q :
      typeof goal === "string" && goals[Number(goal)] ? t(goals[Number(goal)]) : "";
    const path = tab === "10" || set === "2" ? "needs" : "opportunities";
    const filters = new URLSearchParams();
    if (term) filters.set("q", term);
    if (typeof country === "string" && flags[Number(country)])
      filters.set("country", flags[Number(country)].toUpperCase());
    if (all || tab || filters.size) redirect(`/${lang}/${path}?${filters}`);
  }
  // Panels and directories that gained real multi-page routes in Phase 2.
  const moved = legacyRedirects[kind];
  if (moved) redirect(`/${lang}${moved === "/" ? "" : moved}`);
  if (kind !== "search") notFound();
  const now = new Date();
  const today = now.toLocaleDateString("sv-SE", { timeZone: "Asia/Tehran" });
  return (
    <Atlas en={en} today={today}>
      <a className="skip" href="#main">{t("پرش به محتوا|Skip to content")}</a>
      <Header />
      <main id="main">
        {kind === "search" && (
          <div className="hero"><div className="wrap pitch"><Finder /></div></div>
        )}
      </main>
      <Footer />
    </Atlas>
  );
}
