import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Database, FilePlus2, Flag, Lightbulb, PenLine, Telescope } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { tr } from "../../catalog";

export const metadata: Metadata = {
  title: "مشارکت و معرفی رکورد | Contribute a record",
};

const FORMS = [
  {
    href: "/submit/opportunity",
    Icon: FilePlus2,
    title: "معرفی فرصت پژوهشی|Suggest a research opportunity",
    desc: "فراخوان، گرنت، فلوشیپ یا فرصت مطالعاتی تازه را با نشانی منبع معرفی کنید.|Suggest a new call, grant, fellowship or study visit with its source link.",
    meta: "۴ مرحله + پیش‌نمایش|4 steps + preview",
  },
  {
    href: "/submit/need",
    Icon: Lightbulb,
    title: "معرفی نیاز پژوهشی|Suggest a research need",
    desc: "نیاز پژوهشی اعلام‌شده یک سازمان را که در سامانه نیست ثبت کنید.|Submit a research need announced by an organization that is missing here.",
    meta: "۳ مرحله + پیش‌نمایش|3 steps + preview",
  },
  {
    href: "/submit/conference",
    Icon: Telescope,
    title: "معرفی همایش علمی|Suggest a conference",
    desc: "همایش ملی یا بین‌المللی، حضوری یا آنلاین، همراه با تاریخ‌ها و سایت رسمی.|A national or international conference, in person or online, with dates and official site.",
    meta: "۳ مرحله + پیش‌نمایش|3 steps + preview",
  },
  {
    href: "/submit/source",
    Icon: Database,
    title: "پیشنهاد منبع اطلاعاتی|Suggest a data source",
    desc: "منبع عمومی معتبری که داده‌های پژوهشی منتشر می‌کند را معرفی کنید.|Suggest a reliable public source that publishes research data.",
    meta: "۳ مرحله + پیش‌نمایش|3 steps + preview",
  },
  {
    href: "/corrections",
    Icon: Flag,
    title: "گزارش خطا یا درخواست اصلاح|Report an error or request a correction",
    desc: "اطلاعات نادرست را گزارش دهید یا اصلاح اطلاعات یک رکورد را درخواست کنید.|Report wrong information or request a correction to a record.",
    meta: "۴ مرحله + پیش‌نمایش|4 steps + preview",
  },
];

export default async function SubmitHubPage({ params }: PageProps<"/[lang]/submit">) {
  const { lang } = await params;
  const en = lang === "en";
  const t = tr(en);
  const Arrow = en ? ArrowRight : ArrowLeft;
  return (
    <PageShell
      lang={lang}
      crumbs={[{ label: t("مشارکت|Participate"), href: `/${lang}/submit` }, { label: t("معرفی رکورد|Suggest a record") }]}
    >
      <PageHead
        en={en}
        eyebrow={t("مشارکت|Participate")}
        title={t("معرفی فرصت، نیاز، همایش یا منبع|Suggest an opportunity, need, conference or source")}
        desc={t(
          "هر پیشنهاد پس از ارسال کد رهگیری می‌گیرد و در صف بررسی تحریریه قرار می‌گیرد. هیچ پیشنهادی بدون بررسی منتشر نمی‌شود.|Each suggestion gets a tracking code and enters the editorial review queue. Nothing is published without review.",
        )}
        actions={
          <>
            <Link className="outline" href={`/${lang}/methodology`}>
              {t("روش‌شناسی|Methodology")}
            </Link>
            <Link className="outline" href={`/${lang}/help`}>
              {t("راهنمای استفاده|User guide")}
            </Link>
          </>
        }
      />

      <div className="grid submit-grid">
        {FORMS.map(({ href, Icon, title, desc, meta }) => (
          <Link className="card atlas-card submit-card" key={href} href={`/${lang}${href}`}>
            <span className="badge badge--neutral">
              <Icon size={15} aria-hidden="true" />
              {t(meta)}
            </span>
            <h2>{t(title)}</h2>
            <p>{t(desc)}</p>
            <span className="more">
              {t("شروع فرم|Open form")} <Arrow size={16} aria-hidden="true" />
            </span>
          </Link>
        ))}
      </div>

      <section className="panel content-cta">
        <h2 className="panel-title">
          <PenLine size={18} aria-hidden="true" />
          {t("پس از ارسال چه می‌شود؟|What happens after you submit?")}
        </h2>
        <ol className="content-list">
          <li>
            {t("کد رهگیری را دریافت و نگه می‌دارید.|You receive a tracking code and keep it.")}
          </li>
          <li>
            {t("تحریریه اطلاعات را با منبع و شاهد بررسی می‌کند و ممکن است برای شفاف‌سازی با شما تماس بگیرد.|Editors check the information against the source and evidence and may contact you for clarification.")}
          </li>
          <li>
            {t("اگر پیشنهاد تأیید شود، به‌صورت رکورد منتشرشده در بخش مربوط نمایش داده می‌شود.|If the suggestion is approved, it appears as a published record in the matching section.")}
          </li>
        </ol>
        <div className="chip-wrap">
          <Link className="outline sm" href={`/${lang}/submit/opportunity`}>
            {t("پیگیری پیشنهاد فرصت|Track an opportunity suggestion")} <Arrow size={15} aria-hidden="true" />
          </Link>
          <Link className="outline sm" href={`/${lang}/corrections`}>
            {t("پیگیری گزارش خطا|Track an error report")} <Arrow size={15} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </PageShell>
  );
}
