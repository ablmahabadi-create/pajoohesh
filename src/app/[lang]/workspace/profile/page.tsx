import { PageShell, PageHead } from "@/components/PageShell";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { ProfileClient } from "@/components/account/ProfileClient";
import { PhoneVerificationClient } from "@/components/account/PhoneVerificationClient";
import { makeT } from "@/lib/discovery";

interface PageProps {
  params: Promise<{ lang: string }>;
}

export default async function ProfilePage({ params }: PageProps) {
  const { lang } = await params;
  const en = lang === "en";
  const t = makeT(en);

  return (
    <PageShell lang={lang}>
      <PageHead
        en={en}
        eyebrow={t("میزکار پژوهشی|Research workspace")}
        title={t("پروفایل پژوهشگر|Researcher profile")}
        desc={t("مشخصات علمی و ترجیحات پژوهشی خود را مدیریت کنید.|Manage your academic details and research preferences.")}
      />
      <WorkspaceShell lang={lang} active="profile" gateTitle={t("پروفایل|Profile")}>
        <ProfileClient lang={lang} />
        <PhoneVerificationClient lang={lang} />
      </WorkspaceShell>
    </PageShell>
  );
}
