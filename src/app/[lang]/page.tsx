import type { Metadata } from "next";
import { headers } from "next/headers";
import { Search, ClipboardCheck, BookMarked, ExternalLink } from "lucide-react";
import { Atlas } from "../state";
import { Header, Finder, Globe, Goals, Footer } from "../navigation";
import { Previews } from "../previews";
import { catalog, tr, unique } from "../catalog";
const name = "پژوه‌نما | جست‌وجوی فرصت‌های پژوهشی";
const desc =
  "فرصت‌های پژوهشی ایران و جهان را کشف کنید، شرایط را مقایسه کنید و مهلت‌ها را از دست ندهید.|Explore research opportunities in Iran and around the world, compare requirements and never miss a deadline.";
export async function generateMetadata({
  params,
}: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params,
    en = lang === "en",
    h = await headers(),
    title = en ? "PajouhNama | Research opportunities" : name,
    description = tr(en)(desc);
  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_SITE_URL ||
        `${h.get("x-forwarded-proto") === "https" ? "https" : "http"}://${h.get("host") || "localhost"}`,
    ),
    title,
    description,
    robots: { index: false, follow: false },
    alternates: { canonical: `/${lang}`, languages: { fa: "/fa", en: "/en" } },
    openGraph: {
      title,
      description,
      locale: en ? "en_US" : "fa_IR",
      images: ["/earth.webp"],
    },
    twitter: { card: "summary", title, description, images: ["/earth.webp"] },
  };
}
export default async function Page({ params }: PageProps<"/[lang]">) {
  const { lang } = await params,
    en = lang === "en",
    t = tr(en),
    now = new Date(),
    today = now.toLocaleDateString("sv-SE", { timeZone: "Asia/Tehran" }),
    items = catalog(today),
    active = items.filter((i) => i.left >= 0);
  return (
    <Atlas en={en} today={today}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: t("پژوه‌نما|PajouhNama"),
            inLanguage: lang,
            description: t(desc),
          }),
        }}
      />
      <a className="skip" href="#main">
        {t("پرش به محتوا|Skip to content")}
      </a>
      <Header />
      <main id="main">
        <section className="hero" id="home">
          <div className="sky" />
          <div className="wrap intro">
            <div className="pitch">
              <div className="eyebrow">
                <i />
                {t("اطلس فرصت‌های پژوهشی|Research opportunity atlas")}
              </div>
              <h1>
                {en ? (
                  <>
                    Find <em>Funding and Projects</em>
                    <br />
                    for Your Research
                  </>
                ) : (
                  <>
                    برای پژوهشتان
                    <br />
                    <em>فرصت</em> پیدا کنید.
                  </>
                )}
              </h1>
              <p>{t('موضوع یا نام دانشگاه را جست‌وجو کنید، یا روی کره کشوری را برای بررسی فرصت‌ها انتخاب کنید.|Search by topic or university, or select a country on the globe to explore its opportunities.')}</p>
              <Finder />
            </div>
            <Globe />
          </div>
          <svg
            className="curve"
            aria-hidden="true"
            preserveAspectRatio="none"
            viewBox="0 0 1440 48"
          >
            <path d="M0 1 Q720 85 1440 1 V50 H0Z" />
          </svg>
        </section>
        <div className="wrap">
          <Goals />
          <Previews lang={lang} />
        </div>
      </main>
      <Footer />
    </Atlas>
  );
}
