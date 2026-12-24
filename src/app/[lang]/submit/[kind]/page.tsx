import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PageShell, PageHead } from "@/components/PageShell";
import { OpportunitySuggestionForm } from "@/components/forms/OpportunitySuggestionForm";
import { RecordSuggestionForm, type RecordKind } from "@/components/forms/RecordSuggestionForm";
import { TrackingLookup } from "@/components/forms/shared";
import { tr } from "../../../catalog";

const KINDS = ["opportunity", "need", "conference", "source"] as const;
type SubmitKind = (typeof KINDS)[number];

const RECORD_KIND: Record<Exclude<SubmitKind, "opportunity">, RecordKind> = {
  need: "research_need",
  conference: "conference",
  source: "source",
};

const COPY: Record<
  SubmitKind,
  { title: string; desc: string; notice: string }
> = {
  opportunity: {
    title: "معرفی فرصت پژوهشی|Suggest a research opportunity",
    desc: "مشخصات فرصت را در چند مرحله وارد کنید. پیش از ارسال، پیش‌نمایش را ببینید و در صورت نیاز ویرایش کنید.|Enter the opportunity details in a few steps. Review the preview before sending and edit if needed.",
    notice: "فرصت‌های تکراری یا بدون نشانی رسمی ممکن است در بررسی رد شوند.|Duplicate opportunities or entries without an official link may be rejected in review.",
  },
  need: {
    title: "معرفی نیاز پژوهشی|Suggest a research need",
    desc: "نیاز پژوهشی اعلام‌شده سازمان را با شرح مسئله و منبع معرفی کنید.|Describe a research need announced by an organization, with the problem and source.",
    notice: "نیاز پژوهشی باید به یک سازمان یا نهاد مشخص قابل انتساب باشد.|A research need should be attributable to a specific organization or body.",
  },
  conference: {
    title: "معرفی همایش علمی|Suggest a conference",
    desc: "همایش، کارگاه یا سمپوزیوم علمی را با تاریخ‌ها، محل و سایت رسمی معرفی کنید.|Suggest a conference, workshop or symposium with dates, venue and official website.",
    notice: "اطلاعات نمایه‌ها فقط با شاهد مستقل تأیید می‌شود؛ ادعای برگزارکننده جدا ثبت می‌شود.|Indexing is verified only with independent evidence; organizer claims are recorded separately.",
  },
  source: {
    title: "پیشنهاد منبع اطلاعاتی|Suggest a data source",
    desc: "منبع عمومی معتبری را که داده‌های پژوهشی منتشر می‌کند معرفی کنید.|Suggest a reliable public source that publishes research data.",
    notice: "منبع پیشنهادی پیش از نمایش عمومی از نظر دسترسی و شرایط استفاده بررسی می‌شود.|A suggested source is checked for access and reuse conditions before public display.",
  },
};

export function generateStaticParams() {
  return KINDS.map((kind) => ({ kind }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[lang]/submit/[kind]">): Promise<Metadata> {
  const { kind } = await params;
  if (!KINDS.includes(kind as SubmitKind)) return { title: "PajouhNama" };
  return { title: `${COPY[kind as SubmitKind].title} | PajouhNama` };
}

export default async function SubmitKindPage({ params }: PageProps<"/[lang]/submit/[kind]">) {
  const { lang, kind } = await params;
  if (!KINDS.includes(kind as SubmitKind)) notFound();
  const validKind = kind as SubmitKind;
  const en = lang === "en";
  const t = tr(en);
  const copy = COPY[validKind];

  let form: ReactNode;
  let trackingKind: "suggestion" | "record" = "record";
  if (validKind === "opportunity") {
    form = <OpportunitySuggestionForm lang={lang} />;
    trackingKind = "suggestion";
  } else {
    form = <RecordSuggestionForm lang={lang} kind={RECORD_KIND[validKind]} />;
  }

  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("مشارکت|Participate"), href: `/${lang}/submit` },
        { label: t(copy.title) },
      ]}
    >
      <PageHead en={en} eyebrow={t("مشارکت|Participate")} title={t(copy.title)} desc={t(copy.desc)} />

      <div className="notice" role="note">
        <strong className="notice-title">{t("پیش از شروع|Before you start")}</strong>
        <p>{t(copy.notice)}</p>
        <p className="muted">
          {t(
            "اطلاعات را از منبع رسمی بررسی کنید و نشانی آن را در فرم بنویسید. فیلدهای ستاره‌دار الزامی‌اند.|Check the information on the official source and add its link in the form. Fields marked with a star are required.",
          )}
        </p>
      </div>

      {form}

      <div className="form-side-links">
        <Link className="outline sm" href={`/${lang}/submit`}>
          {t("همه فرم‌های مشارکت|All contribution forms")}
        </Link>
        <Link className="outline sm" href={`/${lang}/corrections`}>
          {t("گزارش خطا یا درخواست اصلاح|Report an error or request a correction")}
        </Link>
        <Link className="outline sm" href={`/${lang}/contact`}>
          {t("تماس با ما|Contact us")}
        </Link>
      </div>

      <TrackingLookup kind={trackingKind} lang={lang} />
    </PageShell>
  );
}
