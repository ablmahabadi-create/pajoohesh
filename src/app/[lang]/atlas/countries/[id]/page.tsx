import { notFound } from "next/navigation";
import { PageShell, PageHead } from "@/components/PageShell";
import { serverFetch } from "@/lib/server-api";
import { Country, localizedName } from "@/lib/api";
import { tr } from "../../../../catalog";

interface PageProps {
  params: Promise<{ lang: string; id: string }>;
}

export default async function CountryDetailPage({ params }: PageProps) {
  const { lang, id } = await params;
  const en = lang === "en";
  const t = tr(en);

  const res = await serverFetch<Country>(`/countries/${id}/`);
  if (!res.ok || !res.data) {
    notFound();
  }
  const country = res.data;
  const name = localizedName(country, lang);

  return (
    <PageShell lang={lang}>
      <div className="wrap academic-grid-bg" style={{ padding: "32px 0 64px" }}>
        <PageHead
          en={en}
          eyebrow={t("اطلس جغرافیا و دیپلماسی علمی|Scientific Atlas & Diplomacy")}
          title={name}
          desc={country.iso_code ? `${t("کد بین‌المللی ISO:|ISO Code:")} ${country.iso_code}` : undefined}
        />
        <div style={{ marginTop: "32px" }}>
          <div className="editorial-card" style={{ padding: "32px" }}>
            <h2 style={{ fontSize: "20px", fontWeight: 700, color: "var(--navy-deep)", marginBottom: "16px" }}>
              {t("پروفایل همکاری‌های علمی و پژوهشی|Research & Scientific Profile")}
            </h2>
            <p style={{ lineHeight: 1.8, color: "var(--ink)" }}>
              {t(
                "اطلاعات همکاری‌های دوجانبه، سازمان‌های حمایتی فعال و گرنت‌های پژوهشی مشترک مرتبط با این کشور در اطلس گردآوری شده است.|Bilateral research collaborations, active support organizations, and collaborative grant schemes for this country are indexed in the atlas."
              )}
            </p>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
