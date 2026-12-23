import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { OpportunityExplorer } from "@/components/discovery/opportunity-explorer";
import { tr } from "../../../catalog";

export const metadata: Metadata = {
  title: "جست‌وجوی پیشرفته | Advanced search",
};

export default async function AdvancedSearchPage({
  params,
  searchParams,
}: PageProps<"/[lang]/opportunities/advanced">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const t = tr(en);

  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("فرصت‌های پژوهشی|Opportunities"), href: `/${lang}/opportunities` },
        { label: t("جست‌وجوی پیشرفته|Advanced search") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("کشف|Discovery")}
        title={t("جست‌وجوی پیشرفته|Advanced search")}
        desc={t(
          "فیلترهای کامل فرصت‌ها: نوع، وضعیت، کشور، سازمان، رشته، مقطع، مخاطب، نوع حمایت، بودجه، ارز، تاریخ انتشار، مهلت و اعتبار داده. هر تغییر در نشانی صفحه ثبت می‌شود.|The full filter set for opportunities: type, status, country, organization, field, degree, applicant, support type, funding, currency, publication date, deadline and data validity. Every change is written to the URL.",
        )}
        actions={
          <>
            <Link className="outline" href={`/${lang}/opportunities`}>
              {t("جست‌وجوی ساده|Simple search")}
            </Link>
            <Link className="outline" href={`/${lang}/search`}>
              <Search size={16} aria-hidden="true" />
              {t("جست‌وجوی دوزبانه|Bilingual search")}
            </Link>
          </>
        }
      />
      <OpportunityExplorer lang={lang} rawQuery={query} base="/opportunities/advanced" full />
    </PageShell>
  );
}
