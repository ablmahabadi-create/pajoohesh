import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceGate } from "@/components/workspace-gate";
import { ProfileClient } from "@/components/account/ProfileClient";
import { PhoneVerificationClient } from "@/components/account/PhoneVerificationClient";
import { tr } from "../../../catalog";

interface PageProps {
  params: Promise<{ lang: string }>;
}

export default async function ProfilePage({ params }: PageProps) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);

  return (
    <PageShell lang={lang}>
      <PageHead
        en={en}
        eyebrow={t("میز کار پژوهشی|Research Workspace")}
        title={t("پروفایل پژوهشگر|Researcher profile")}
        desc={t("مشخصات علمی و ترجیحات پژوهشی خود را مدیریت کنید.|Manage your academic details and research preferences.")}
      />
      <WorkspaceGate lang={lang} title={t("پروفایل|Profile")}>
        <ProfileClient lang={lang} />
        <PhoneVerificationClient lang={lang} />
      </WorkspaceGate>
    </PageShell>
  );
}
