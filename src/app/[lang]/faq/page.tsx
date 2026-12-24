import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, HelpCircle, MessageCircleQuestion } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { FAQ_ITEMS, pick } from "@/lib/content";
import { tr } from "../../catalog";

export const metadata: Metadata = {
  title: "پرسش‌های متداول | Frequently asked questions",
};

export default async function FaqPage({ params }: PageProps<"/[lang]/faq">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
  return (
    <PageShell lang={lang} crumbs={[{ label: t("پرسش‌های متداول|FAQ") }]}>
      <PageHead
        en={en}
        eyebrow={t("راهنما|Help center")}
        title={t("پرسش‌های متداول|Frequently asked questions")}
        desc={t(
          "پاسخ کوتاه به پرسش‌هایی درباره داده‌ها، همایش‌ها، حساب کاربری و مشارکت.|Short answers about data, conferences, accounts and contribution.",
        )}
      />
      <div className="faq-list">
        {FAQ_ITEMS.map((item) => (
          <details className="panel faq-item" key={item.id}>
            <summary>
              <HelpCircle size={18} aria-hidden="true" />
              <span>{pick(item.q, en)}</span>
              <ChevronDown size={18} aria-hidden="true" className="faq-chevron" />
            </summary>
            <div className="faq-answer">
              {item.a.map((paragraph, index) => (
                <p key={index}>{pick(paragraph, en)}</p>
              ))}
            </div>
          </details>
        ))}
      </div>
      <div className="panel content-cta">
        <h2 className="panel-title">
          <MessageCircleQuestion size={18} aria-hidden="true" />
          {t("پاسخ پرسش خود را پیدا نکردید؟|Did not find your answer?")}
        </h2>
        <p className="muted">
          {t(
            "پرسش خود را از فرم تماس با ما بفرستید یا راهنمای استفاده را بخوانید.|Send your question through the contact form or read the user guide.",
          )}
        </p>
        <div className="chip-wrap">
          <Link className="primary sm" href={`/${lang}/contact`}>
            {t("تماس با ما|Contact us")}
          </Link>
          <Link className="outline sm" href={`/${lang}/help`}>
            {t("راهنمای استفاده|User guide")}
          </Link>
          <Link className="outline sm" href={`/${lang}/methodology`}>
            {t("روش‌شناسی|Methodology")}
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
