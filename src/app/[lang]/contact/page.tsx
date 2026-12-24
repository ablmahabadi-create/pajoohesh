import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MessageSquareText, ShieldCheck } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { ContactForm } from "@/components/forms/ContactForm";
import { tr } from "../../catalog";

export const metadata: Metadata = {
  title: "تماس با ما | Contact us",
};

export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("درباره پژوه‌نما|About"), href: `/${lang}/about` },
        { label: t("تماس با ما|Contact us") },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("پشتیبانی|Support")}
        title={t("تماس با ما|Contact us")}
        desc={t(
          "پیام خود را از فرم زیر بفرستید. در این نسخه شماره تلفن، نشانی پستی یا رایانامه عمومی منتشر نشده است؛ پیام‌ها از همین فرم ثبت می‌شوند.|Send your message with the form below. No public phone number, postal address or email address is published in this version; messages are submitted through this form.",
        )}
        actions={
          <>
            <Link className="outline" href={`/${lang}/faq`}>
              {t("پرسش‌های متداول|FAQ")}
            </Link>
            <Link className="outline" href={`/${lang}/corrections`}>
              {t("گزارش خطای رکورد|Report a record error")}
            </Link>
          </>
        }
      />

      <div className="contact-layout">
        <ContactForm lang={lang} />

        <aside className="stack">
          <section className="panel">
            <h2 className="panel-title">
              <MessageSquareText size={18} aria-hidden="true" />
              {t("برای چه موضوعی بنویسیم؟|What to write about")}
            </h2>
            <ul className="content-list">
              <li>{t("پرسش درباره کارکرد سامانه یا حساب کاربری|Questions about how the platform or your account works")}</li>
              <li>{t("مشکل فنی در نمایش صفحه یا فرم‌ها|Technical problems with pages or forms")}</li>
              <li>{t("گزارش مشکل دسترس‌پذیری|Reporting an accessibility problem")}</li>
              <li>{t("پرسش درباره منابع و روش گردآوری داده‌ها|Questions about sources and data collection")}</li>
            </ul>
          </section>

          <section className="panel">
            <h2 className="panel-title">
              <ShieldCheck size={18} aria-hidden="true" />
              {t("برای گزارش خطای یک رکورد|For a record error")}
            </h2>
            <p className="muted">
              {t(
                "اگر خطا درباره یک فرصت یا همایش مشخص است، فرم گزارش خطا بهتر است؛ چون کد رهگیری می‌گیرید و نتیجه بررسی را می‌بینید.|For an error in a specific opportunity or conference, use the error report form; it gives you a tracking code and shows the review outcome.",
              )}
            </p>
            <div className="chip-wrap">
              <Link className="outline sm" href={`/${lang}/corrections`}>
                {t("گزارش خطا و درخواست اصلاح|Error report and correction")}
              </Link>
              <Link className="outline sm" href={`/${lang}/submit`}>
                {t("معرفی رکورد جدید|Suggest a new record")}
              </Link>
            </div>
          </section>

          <section className="panel">
            <h2 className="panel-title">
              <Mail size={18} aria-hidden="true" />
              {t("حریم خصوصی پیام|Message privacy")}
            </h2>
            <p className="muted">
              {t(
                "نام و رایانامه شما فقط برای پاسخ به همین پیام استفاده می‌شود. متن پیش‌نویس سیاست حریم خصوصی را در صفحه مربوط بخوانید.|Your name and email are used only to answer this message. Read the draft privacy policy on its page.",
              )}
            </p>
            <Link className="outline sm" href={`/${lang}/privacy`}>
              {t("سیاست حریم خصوصی (پیش‌نویس)|Privacy policy (draft)")}
            </Link>
          </section>
        </aside>
      </div>
    </PageShell>
  );
}
