import type { Metadata } from "next";
import Link from "next/link";
import { Filter, Search } from "lucide-react";
import { Suspense } from "react";
import { PageShell, PageHead } from "@/components/PageShell";
import { OpportunityExplorer } from "@/components/discovery/opportunity-explorer";
import { DiscoverySkeleton } from "@/components/discovery/discovery-skeleton";
import { tr } from "../../catalog";

export const metadata: Metadata = {
  title: "فرصت‌های پژوهشی | Research opportunities",
};

export default async function OpportunitiesPage({
  params,
  searchParams,
}: PageProps<"/[lang]/opportunities">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const t = tr(en);

  return (
    <PageShell lang={lang} crumbs={[{ label: t("فرصت‌های پژوهشی|Opportunities") }]}>
      <PageHead
        en={en}
        eyebrow={t("کشف|Discovery")}
        title={t("فرصت‌های پژوهشی|Research opportunities")}
        desc={t(
          "گرنت‌ها، فراخوان‌ها، فلوشیپ‌ها و فرصت‌های مطالعاتی منتشرشده را جست‌وجو کنید و با نوع، کشور، رشته، بودجه و مهلت محدودشان کنید. همه فیلترها در نشانی صفحه ذخیره می‌شوند.|Search published grants, calls, fellowships and study visits, and narrow them by type, country, field, funding and deadline. Every filter lives in the page URL.",
        )}
        actions={
          <>
            <Link className="outline" href={`/${lang}/opportunities/advanced`}>
              <Filter size={16} aria-hidden="true" />
              {t("جست‌وجوی پیشرفته|Advanced search")}
            </Link>
            <Link className="outline" href={`/${lang}/search`}>
              <Search size={16} aria-hidden="true" />
              {t("جست‌وجوی دوزبانه|Bilingual search")}
            </Link>
          </>
        }
      />
      <Suspense fallback={<DiscoverySkeleton rows={6} />}>
        <OpportunityExplorer lang={lang} rawQuery={query} base="/opportunities" full={false} />
      </Suspense>
    </PageShell>
  );
}
