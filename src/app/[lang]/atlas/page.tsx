import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Globe2,
  GraduationCap,
  Landmark,
  MapPin,
  Search,
  Telescope,
} from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { Atlas } from "../../state";
import World from "../../world";
import { tr } from "../../catalog";
import { listCount, type Country, type Discipline, type Organization, type ResearchProgram } from "@/lib/api";
import { serverFetch } from "@/lib/server-api";

export const metadata: Metadata = {
  title: "کاوش علمی | Research atlas",
};

export default async function AtlasPage({ params }: PageProps<"/[lang]/atlas">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
  const Arrow = en ? ArrowRight : ArrowLeft;

  const [countriesRes, disciplinesRes, orgsRes, programsRes, conferencesRes] = await Promise.all([
    serverFetch<Country[] | { count: number }>("/countries/?page_size=1", { revalidate: 600 }),
    serverFetch<Discipline[] | { count: number }>("/disciplines/?page_size=1", { revalidate: 600 }),
    serverFetch<{ count: number }>("/organizations/?page_size=1", { revalidate: 600 }),
    serverFetch<{ count: number }>("/programs/?page_size=1", { revalidate: 600 }),
    serverFetch<{ count: number }>("/conferences/?page_size=1", { revalidate: 600 }),
  ]);
  // /countries and /disciplines return plain arrays; the rest are paginated.
  const count = (data: unknown) =>
    Array.isArray(data) ? data.length : data && typeof data === "object" && "count" in data ? (data as { count: number }).count : 0;
  const sections = [
    {
      href: `/${lang}/atlas/countries`,
      Icon: MapPin,
      label: t("کشورها|Countries"),
      desc: t("کشورهای دارای فرصت و حامی پژوهشی|Countries with opportunities and sponsors"),
      value: countriesRes.ok ? count(countriesRes.data) : null,
    },
    {
      href: `/${lang}/atlas/organizations`,
      Icon: Building2,
      label: t("سازمان‌ها و حامیان|Organizations & sponsors"),
      desc: t("بنیادها، دانشگاه‌ها و نهادهای حامی پژوهش|Foundations, universities and research sponsors"),
      value: orgsRes.ok ? count(orgsRes.data) : null,
    },
    {
      href: `/${lang}/atlas/disciplines`,
      Icon: GraduationCap,
      label: t("رشته‌های علمی|Disciplines"),
      desc: t("درخت رشته‌ها برای محدودکردن جست‌وجو|The discipline tree used to narrow searches"),
      value: disciplinesRes.ok ? count(disciplinesRes.data) : null,
    },
    {
      href: `/${lang}/atlas/programs`,
      Icon: Landmark,
      label: t("برنامه‌های حمایتی|Support programs"),
      desc: t("برنامه‌های چندساله حمایت پژوهشی|Multi-year research support programs"),
      value: programsRes.ok ? count(programsRes.data) : null,
    },
    {
      href: `/${lang}/conferences`,
      Icon: Telescope,
      label: t("همایش‌های علمی|Scientific conferences"),
      desc: t("همایش‌های ملی و بین‌المللی با مهلت‌ها و تقویم|National and international conferences with deadlines and calendar"),
      value: conferencesRes.ok ? count(conferencesRes.data) : null,
    },
  ];

  return (
    <PageShell lang={lang} crumbs={[{ label: t("کاوش علمی|Research atlas") }]}>
      <PageHead
        en={en}
        eyebrow={t("کاوش|Discovery")}
        title={t("اطلس پژوهش جهان|World research atlas")}
        desc={t(
          "نقشه حمایت‌های پژوهشی: کشورها، سازمان‌ها، رشته‌ها و برنامه‌های حمایتی را کاوش کنید.|The map of research support: explore countries, organizations, disciplines and support programs.",
        )}
        actions={
          <>
            <Link className="primary" href={`/${lang}#home`}>
              <Globe2 size={17} />
              {t("کره سه‌بعدی|3D globe")}
            </Link>
            <Link className="outline" href={`/${lang}/opportunities`}>
              <Search size={17} />
              {t("جست‌وجوی فرصت‌ها|Search opportunities")}
            </Link>
          </>
        }
      />

      <section className="panel" aria-label={t("کره تعاملی|Interactive globe")}>
        <Atlas en={en} today={new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tehran" })}>
          <World />
        </Atlas>
      </section>

      <div className="grid atlas-grid">
        {sections.map(({ href, Icon, label, desc, value }) => (
          <Link className="card atlas-card" key={href} href={href}>
            <span className="badge">
              <Icon size={15} aria-hidden="true" />
              {value === null ? t("در دسترس نیست|Unavailable") : value.toLocaleString(en ? "en" : "fa-IR")}
            </span>
            <h2>{label}</h2>
            <p>{desc}</p>
            <span className="more">
              {t("مشاهده|View")} <Arrow size={16} />
            </span>
          </Link>
        ))}
      </div>
    </PageShell>
  );
}
