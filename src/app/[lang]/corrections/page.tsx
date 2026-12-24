import type { Metadata } from "next";
import Link from "next/link";
import { Flag, PenLine } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { CorrectionForm } from "@/components/forms/CorrectionForm";
import { TrackingLookup } from "@/components/forms/shared";
import { tr } from "../../catalog";

export const metadata: Metadata = {
  title: "گزارش خطا و درخواست اصلاح | Report an error",
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function CorrectionsPage({
  params,
  searchParams,
}: PageProps<"/[lang]/corrections">) {
  const { lang } = await params;
  const query = await searchParams;
  const en = lang === "en";
  const t = tr(en);
  const mode = query.mode === "correction" ? "correction" : "error";

  const opportunityId = typeof query.opportunity === "string" ? query.opportunity.trim() : "";
  const conferenceId = typeof query.conference === "string" ? query.conference.trim() : "";
  let initialTargetType: "opportunity" | "conference" | "" = "";
  let initialTargetId = "";
  if (opportunityId && UUID_RE.test(opportunityId)) {
    initialTargetType = "opportunity";
    initialTargetId = opportunityId;
  } else if (conferenceId && UUID_RE.test(conferenceId)) {
    initialTargetType = "conference";
    initialTargetId = conferenceId;
  }

  const title =
    mode === "error"
      ? t("گزارش خطا|Report an error")
      : t("درخواست اصلاح|Request a correction");

  return (
    <PageShell
      lang={lang}
      crumbs={[
        { label: t("مشارکت|Participate"), href: `/${lang}/submit` },
        { label: title },
      ]}
    >
      <PageHead
        en={en}
        eyebrow={t("کیفیت داده|Data quality")}
        title={title}
        desc={
          mode === "error"
            ? t(
                "اگر مهلت، مبلغ، لینک یا اطلاعات یک رکورد نادرست است، گزارش دهید تا تحریریه بررسی کند.|If a deadline, amount, link or other detail is wrong, report it for editorial review.",
              )
            : t(
                "اگر می‌خواهید اطلاعاتی اصلاح یا تکمیل شود یا حذف رکوردی را درخواست کنید، این فرم را پر کنید.|Use this form to request a change, addition or removal of a record.",
              )
        }
        actions={
          <>
            <Link
              className={mode === "error" ? "primary" : "outline"}
              href={`/${lang}/corrections${opportunityId || conferenceId ? `?${new URLSearchParams({ ...(opportunityId ? { opportunity: opportunityId } : { conference: conferenceId }) })}` : ""}`}
            >
              <Flag size={16} aria-hidden="true" /> {t("گزارش خطا|Report an error")}
            </Link>
            <Link
              className={mode === "correction" ? "primary" : "outline"}
              href={`/${lang}/corrections?mode=correction${opportunityId ? `&opportunity=${opportunityId}` : conferenceId ? `&conference=${conferenceId}` : ""}`}
            >
              <PenLine size={16} aria-hidden="true" /> {t("درخواست اصلاح|Request a correction")}
            </Link>
          </>
        }
      />

      <div className="notice" role="note">
        <strong className="notice-title">{t("تفاوت دو گزینه|The two options")}</strong>
        <p>
          {t(
            "«گزارش خطا» برای اطلاعات نادرست موجود است. «درخواست اصلاح» برای تغییر، تکمیل یا حذف اطلاعات است. هر دو در یک صف بررسی می‌شوند و نتیجه در وضعیت کد رهگیری دیده می‌شود.|An error report is for wrong existing information. A correction request is for changes, additions or removals. Both go to the same review queue and the outcome appears in the tracking status.",
          )}
        </p>
        <p className="muted">
          {t(
            "اگر شناسه رکورد را ندارید، گزینه «بدون رکورد خاص» را انتخاب کنید و نشانی صفحه را در توضیح بنویسید.|If you do not have the record ID, choose “no specific record” and put the page address in the description.",
          )}
        </p>
      </div>

      <CorrectionForm
        key={`${mode}-${initialTargetType}-${initialTargetId}`}
        lang={lang}
        mode={mode}
        initialTargetType={initialTargetType}
        initialTargetId={initialTargetId}
      />

      <div className="form-side-links">
        <Link className="outline sm" href={`/${lang}/conferences`}>
          {t("فهرست همایش‌ها|Conferences")}
        </Link>
        <Link className="outline sm" href={`/${lang}/opportunities`}>
          {t("فهرست فرصت‌ها|Opportunities")}
        </Link>
        <Link className="outline sm" href={`/${lang}/sources`}>
          {t("منابع اطلاعاتی|Data sources")}
        </Link>
      </div>

      <TrackingLookup kind="correction" lang={lang} />
    </PageShell>
  );
}
