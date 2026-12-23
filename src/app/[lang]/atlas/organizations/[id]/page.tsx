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
      <PageHead
        en={en}
        eyebrow={t("سازمان‌ها و دانشگاه‌های همکار|Partner Organizations & Universities")}
        title={name}
        desc={
          org.organization_type
            ? `${t("نوع نهاد:|Type:")} ${org.organization_type}`
            : undefined
        }
      />
      <section className="panel">
        <h2 className="panel-title">
          {t("درباره سازمان و برنامه‌های حمایتی|About Organization & Grants")}
        </h2>
        <p>
          {t(
            "این نهاد در اطلس پژوهش‌نامه مکانیک به‌عنوان یکی از مراکز حامی و تأمین‌کننده گرنت‌ها و اولویت‌های تحقیقاتی ثبت گردیده است.|This institution is indexed in Pajouhnama Mechanical Atlas as an active funder and provider of research priorities.",
          )}
        </p>
        {org.official_website && (
          <a
            href={org.official_website}
            target="_blank"
            rel="noopener noreferrer"
            className="primary"
            style={{ marginTop: "var(--space-5)" }}
          >
            {t("پورتال رسمی سازمان|Official Portal")}
          </a>
        )}
      </section>
    </PageShell>
  );
}
