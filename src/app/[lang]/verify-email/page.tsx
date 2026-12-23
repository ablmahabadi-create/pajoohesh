import { PageShell, PageHead } from "@/components/PageShell";
import { VerifyEmailClient } from "@/components/account/VerifyEmailClient";
import { tr } from "../../catalog";

interface PageProps {
  params: Promise<{ lang: string }>;
}

export default async function VerifyEmailPage({ params }: PageProps) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);

  return (
    <PageShell lang={lang}>
      <PageHead
        en={en}
        eyebrow={t("حساب کاربری|Account")}
        title={t("تأیید ایمیل|Email verification")}
        desc={t("تأیید نشانی ایمیل حساب شما.|Verify your account email address.")}
      />
      <VerifyEmailClient lang={lang} />
    </PageShell>
  );
}
