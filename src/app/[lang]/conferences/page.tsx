import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, Search, Telescope } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { tr } from "../../catalog";

export const metadata: Metadata = {
  title: "همایش‌ها | Conferences",
};

const SCOPES = [
  { value: "", fa: "همه همایش‌ها", en: "All conferences" },
  { value: "national", fa: "همایش‌های ملی", en: "National conferences" },
  { value: "international", fa: "همایش‌های بین‌المللی", en: "International conferences" },
];

export default async function ConferencesPage({
  params,
  searchParams,
}: PageProps<"/[lang]/conferences">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const t = tr(en);
  const str = (key: string) =>
    typeof query[key] === "string" ? (query[key] as string) : "";
  const scope = SCOPES.some((s) => s.value === str("scope")) ? str("scope") : "";
  const accepting = str("accepting") === "papers";

  return (
    <PageShell lang={lang} crumbs={[{ label: t("همایش‌ها|Conferences") }]}>
      <PageHead
        en={en}
        eyebrow={t("کاوش|Discovery")}
        title={t("همایش‌ها|Conferences")}
        desc={t(
          "همایش‌های علمی ملی و بین‌المللی، مهلت پذیرش مقاله و تقویم رویدادها.|National and international scientific conferences, paper submission deadlines and the events calendar.",
        )}
        actions={
          <Link className="outline" href={`/${lang}/conferences/calendar`}>
            <CalendarDays size={16} />
            {t("تقویم همایش‌ها|Conferences calendar")}
          </Link>
        }
      />

      <form className="filter-bar" method="get" role="search">
        <div className="filter-field">
          <label htmlFor="scope">{t("دامنه|Scope")}</label>
          <select id="scope" name="scope" defaultValue={scope}>
            {SCOPES.map((option) => (
              <option key={option.value} value={option.value}>
                {en ? option.en : option.fa}
              </option>
            ))}
          </select>
        </div>
        <div className="filter-field">
          <label htmlFor="accepting">{t("پذیرش مقاله|Paper acceptance")}</label>
          <select id="accepting" name="accepting" defaultValue={accepting ? "papers" : ""}>
            <option value="">{t("همه|All")}</option>
            <option value="papers">{t("در حال پذیرش مقاله|Accepting papers")}</option>
          </select>
        </div>
        <button className="primary" type="submit">
          <Search size={17} />
          {t("اعمال|Apply")}
        </button>
      </form>

      <div className="notice" role="status">
        <strong>
          <Telescope size={17} /> {t("هنوز همایشی منتشر نشده است|No conferences published yet")}
        </strong>
        <p>
          {t(
            "ماژول همایش‌ها در فاز بعدی توسعه بک‌اند فعال می‌شود؛ از همان زمان، فهرست کامل، فیلترها و تقویم به داده واقعی وصل می‌شوند.|The conferences module ships with the upcoming backend phase; the list, filters and calendar then connect to live data.",
          )}
        </p>
        <p>
          {t(
            "تا آن زمان می‌توانید فرصت‌های پژوهشی و نیازها را دنبال کنید:|Until then, follow opportunities and research needs:",
          )}
        </p>
        <div className="actions">
          <Link className="outline" href={`/${lang}/opportunities`}>
            {t("فرصت‌های پژوهشی|Opportunities")}
          </Link>
          <Link className="outline" href={`/${lang}/needs`}>
            {t("نیازهای پژوهشی|Research needs")}
          </Link>
          <Link className="outline" href={`/${lang}/submit`}>
            {t("ثبت فراخوان|Add a call")}
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
