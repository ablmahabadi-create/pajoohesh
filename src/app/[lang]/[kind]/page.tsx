import { notFound, redirect } from "next/navigation";
import { Search, ClipboardCheck, BookMarked, ExternalLink } from "lucide-react";
import { Atlas } from "../../state";
import { Header, Finder, Footer } from "../../navigation";
import { Showcase, Calls } from "../../discovery";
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
  if (!["search", "guide"].includes(kind)) notFound();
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
        <div className="wrap">
          {kind === "search" && <Showcase />}
          {kind === "search" && <Calls />}
          {kind === "guide" && (<>
          <section id="guide">
            <h2>{t("پژوه‌نما چگونه کار می‌کند؟|How does PajouhNama work?")}</h2>
            <div className="steps">
              {[Search, ClipboardCheck, BookMarked, ExternalLink].map(
                (Icon, i) => (
                  <div key={i}>
                    <Icon />
                    {t(
                      [
                        "فرصت مناسب را جست‌وجو کنید.|Find an opportunity.",
                        "شرایط و مدارک را بررسی کنید.|Check the requirements.",
                        "فرصت‌ها را مقایسه و ذخیره کنید.|Compare and save.",
                        "از طریق مرجع رسمی اقدام کنید.|Apply at the official source.",
                      ][i],
                    )}
                  </div>
                ),
              )}
            </div>
          </section>
          <section id="method">
            <h2>
              {t(
                "اطلاعات پژوه‌نما چگونه گردآوری می‌شوند؟|How is information collected?",
              )}
            </h2>
            <p>
              {t(
                "این نسخه یک کاتالوگ آزمایشی است. فرصت‌ها، مبالغ و مهلت‌ها برای تمرین جست‌وجو نوشته شده‌اند. سازمان‌ها شریک رسمی نیستند. هیچ فراخوانی از منبع زنده دریافت یا تأیید نشده و تاریخ بررسی رسمی در دسترس نیست. پوشش کامل نیست؛ ملاک نهایی تصمیم‌گیری، متن فراخوان در مرجع رسمی است.|This limited demo uses illustrative records, amounts and deadlines. Organizations are not partners. No calls have been collected or verified against live sources, and no official review date is available. Always rely on the original official call.",
              )}
            </p>
          </section>
          </>)}
        </div>
      </main>
      <Footer />
    </Atlas>
  );
}
