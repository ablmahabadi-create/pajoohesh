import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { SecurityClient } from "@/components/account/SecurityClient";
import { makeT } from "@/lib/discovery";

interface PageProps {
  params: Promise<{ lang: string }>;
}

export default async function SecurityPage({ params }: PageProps) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);

  return (
    <PageShell lang={lang}>
      <PageHead
        en={en}
        eyebrow={t("میزکار پژوهشی|Research workspace")}
        title={t("امنیت و نشست‌ها|Security and sessions")}
        desc={t("تغییر رمز عبور و مدیریت نشست‌های فعال.|Change your password and manage active sessions.")}
      />
      <WorkspaceShell lang={lang} active="security" gateTitle={t("امنیت|Security")}>
        <SecurityClient lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
