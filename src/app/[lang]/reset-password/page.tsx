import { PageShell, PageHead } from "@/components/PageShell";
import { ResetPasswordClient } from "@/components/account/ResetPasswordClient";
import { tr } from "../../catalog";

interface PageProps {
  params: Promise<{ lang: string }>;
}

export default async function ResetPasswordPage({ params }: PageProps) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);

  return (
    <PageShell lang={lang}>
      <PageHead
        en={en}
        eyebrow={t("حساب کاربری|Account")}
        title={t("تعیین رمز جدید|Set new password")}
        desc={t("رمز عبور جدید خود را تعیین کنید.|Set your new password.")}
      />
      <ResetPasswordClient lang={lang} />
    </PageShell>
  );
}
