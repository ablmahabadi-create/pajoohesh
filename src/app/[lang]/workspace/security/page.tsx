import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { SecurityClient } from "@/components/account/SecurityClient";
import { tr } from "../../../catalog";

interface PageProps {
  params: Promise<{ lang: string }>;
}

export default async function SecurityPage({ params }: PageProps) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);

  return (
    <PageShell lang={lang}>
      <PageHead
        en={en}
        eyebrow={t("میز کار پژوهشی|Research Workspace")}
        title={t("امنیت و نشست‌ها|Security and sessions")}
        desc={t("تغییر رمز عبور و مدیریت نشست‌های فعال.|Change your password and manage active sessions.")}
      />
      <WorkspaceGate lang={lang} title={t("امنیت|Security")}>
        <SecurityClient lang={lang} />
      </WorkspaceGate>
    </PageShell>
  );
}
