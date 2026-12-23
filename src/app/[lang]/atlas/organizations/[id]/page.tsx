import { notFound } from "next/navigation";
import { PageShell, PageHead } from "@/components/PageShell";
import { serverFetch } from "@/lib/server-api";
import { Organization, localizedName } from "@/lib/api";
import { tr } from "../../../../catalog";

interface PageProps {
  params: Promise<{ lang: string; id: string }>;
}

export default async function OrganizationDetailPage({ params }: PageProps) {
  const { lang, id } = await params;
  const en = lang === "en";
  const t = tr(en);

  const res = await serverFetch<Organization>(`/organizations/${id}/`);
  if (!res.ok || !res.data) {
    notFound();
  }
  const org = res.data;
  const name = localizedName(org, lang);

  return (
    <PageShell lang={lang}>
      <div className="wrap academic-grid-bg" style={{ padding: "32px 0 64px" }}>
        <PageHead
          en={en}
          eyebrow={t("سازمان‌ها و دانشگاه‌های همکار|Partner Organizations & Universities")}
          title={name}
          desc={org.organization_type ? `${t("نوع نهاد:|Type:")} ${org.organization_type}` : undefined}
        />
        <div style={{ marginTop: "32px" }}>
          <div className="editorial-card" style={{ padding: "32px" }}>
            <h2 style={{ fontSize: "20px", fontWeight: 700, color: "var(--navy-deep)", marginBottom: "16px" }}>
              {t("درباره سازمان و برنامه‌های حمایتی|About Organization & Grants")}
            </h2>
            <p style={{ lineHeight: 1.8, color: "var(--ink)" }}>
              {t(
                "این نهاد در اطلس پژوهش‌نامه مکانیک به‌عنوان یکی از مراکز حامی و تأمین‌کننده گرنت‌ها و اولویت‌های تحقیقاتی ثبت گردیده است.|This institution is indexed in Pajouhnama Mechanical Atlas as an active funder and provider of research priorities."
              )}
            </p>
            {org.official_website && (
              <div style={{ marginTop: "24px" }}>
                <a
                  href={org.official_website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn"
                  style={{
                    display: "inline-block",
                    background: "var(--navy-deep)",
                    color: "#fff",
                    fontWeight: 600,
                    borderRadius: "8px",
                    padding: "10px 20px",
                    textDecoration: "none"
                  }}
                >
                  {t("پورتال رسمی سازمان|Official Portal")}
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
