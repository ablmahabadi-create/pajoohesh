"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2, AlertCircle, CheckCircle, XCircle } from "lucide-react";
import { useAtlas } from "@/app/[lang]/state";
import { useParams, usePathname, useSearchParams } from "react-router-dom";
import { Suspense } from "react";
import { useEffect } from "react";

export function OpportunityDetailPage() {
  const params = useParams<{ id: string; slug: string }>();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { t, num, data, visit, ready, setDraft } = useAtlas();
  const navigate = useNavigate();

  // Fetch opportunity detail from API or atlas state
  useEffect(() => {
    const found = data.find((d: any) => d.id === params.id);
    if (found) {
      // Set the detail state
    }
  }, [params.id]);

  // Render list items conditionally
  const renderConditional = (
    conditions: any[],
    renderItem: (condition: any, i: number) => React.ReactNode,
    notFoundMsg: string
  ) => {
    if (data[0] && data[0].eligibility_conditions?.length > 0) {
      return data[0].eligibility_conditions.map(renderItem);
    }
    return <p>{t(notFoundMsg)}</p>;
  };

  const renderSupportTypes = () => {
    if (data[0] && data[0].support_types?.length > 0) {
      return data[0].support_types.map((st: any) => (
        <li key={st} className="flex items-start">
          <CheckCircle className="w-3 h-3 mt-1 text-primary" />
          <span className="text-muted-foreground">{t(st)}</span>
        </li>
      ));
    }
    return <p className="text-sm text-muted-foreground">{t("نوعSupportType not specified|Financial support type not specified")}</p>;
  };

  const renderDocuments = () => {
    if (data[0] && data[0].document_list?.length > 0) {
      return data[0].document_list.map((doc: any, i: number) => (
        <a
          key={i}
          href={doc.url || "#"}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 text-sm hover:text-primary transition-colors"
        >
          <FileText className="w-4 h-4" />
          <span>{t(doc.title || "document")}</span>
        </a>
      ));
    }
    return <p className="text-sm text-muted-foreground">{t("No documents|No documents")}</p>;
  };

  const renderSimilar = () => {
    if (data[0] && data[0].related_programs?.length > 0) {
      return data[0].related_programs.map((rel: any, i: number) => (
        <div key={i} className="group hover:translate-y-1 transition-transform">
          <h3 className="text-sm">{t(rel.title || "related")}</h3>
          <p className="text-xs text-muted-foreground line-clamp-2">
            {t(rel.summary || "No description")}
          </p>
        </div>
      ));
    }
    return <p className="text-sm text-muted-foreground">{t("No similar opportunities|No similar opportunities")}</p>;
  };

  return (
    <Suspense fallback>
      <div className="min-h-screen bg-background p-4 md:p-6">
        <div className="max-w-4xl mx-auto">
          {/* Breadcrumb */}
          <nav className="bg-background/50 rounded-border p-4 mb-6">
            <ol className="flex items-center space-x-1">
              <li>
                <a href="/fa/" className="hover:text-foreground transition-colors">
                  <Home className="w-4 h-4" />
                  {t("خانه|Home")}
                </a>
              </li>
              <li>
                <span className="text-sm text-muted-foreground">
                  {t("فرصت‌های پژوهشی|Research opportunities")}
                </span>
              </li>
              <li>
                <span className="text-sm text-muted-foreground" aria-current="page">
                  {t("جزئیات فرصت|Opportunity detail")}
                </span>
              </li>
            </ol>
          </nav>

          {/* Loading state */}
          {ready && !data.length && (
            <div className="empty-state py-12 text-center">
              <Loader2 className="w-16 h-16 mx-auto mb-4 animate-spin opacity-50" />
              <p>{t("در حال بارگذاری|Loading...")}</p>
            </div>
          )}

          {/* Opportunity Detail */}
          {ready && data.length > 0 && (
            <div className="prose max-w-none">
              {/* Opportunity Header */}
              <header className="mb-8">
                <h1 className="text-3xl md:text-4xl font-bold leading-tight tracking-tight">
                  {data[0].original_title || data[0].title}
                </h1>
                <p className="mt-2 text-lg text-muted-foreground">
                  {data[0].original_language === "en"
                    ? data[0].localized_titles?.en || data[0].title
                    : data[0].localized_titles?.fa || data[0].title}
                </p>
              </header>

              {/* Organization and Logo */}
              <div className="mt-6 flex items-start gap-4">
                {data[0].organizations?.length && (
                  <div className="w-16 h-16 rounded-full bg-border flex items-center justify-center">
                    {data[0].organizations[0].logo && (
                      <img
                        src={data[0].organizations[0].logo}
                        alt={data[0].organizations[0].name}
                        className="w-8 h-8 rounded-lg"
                      />
                    )}
                    {data[0].organizations[0].name && (
                      <span className="truncate line-clamp-2 w-full">
                        {t(data[0].organizations[0].name)}
                      </span>
                    )}
                  </div>
                  <div className="flex-1">
                    <h2 className="text-xl font-medium">
                      {t(data[0].organizations?.[0]?.name || "نامشخص|Unknown")}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {t(data[0].organizations?.[0]?.country || "نامشخص|Unknown")}
                    </p>
                  </div>
                </div>
              </header>

              {/* Key Information Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                <div>
                  <p className="text-xs text-muted-foreground">{t("تاریخ انتشار|Published")}</p>
                  <p className="mt-1">{data[0].publication_date && day(data[0].publication_date, true)}</p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">{t("مهلت درخواست|Deadline")}</p>
                  <p className="mt-1">
                    {data[0].next_required_deadline && day(data[0].next_required_deadline, true)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">{t("بودجه|Budget")}</p>
                  <p className="mt-1">
                    {data[0].funding_mechanism &&
                      `${num(data[0].minimum_amount || 0)} - ${num(data[0].maximum_amount || 0)} ${tr("دلار آمریکا|USD")}`}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-muted-foreground">{t("مدت支持|Duration")}</p>
                  <p className="mt-1">
                    {data[0].funding_duration || tr("تحدد لاحقًا|To be determined")}
                  </p>
                </div>
              </div>

              {/* Introduction */}
              <section className="mt-8">
                <h2 className="text-xl font-semibold border-b border-border pb-3 mb-4">
                  {t("معرفی|Introduction")}
                </h2>
                <p className="text-muted-foreground line-clamp-4">
                  {data[0].summary || tr("مقدمه‌ای ارائه نشده|No introduction provided")}
                </p>
              </section>

              {/* Applicant Conditions */}
              <section className="mt-8">
                <h2 className="text-xl font-semibold border-b border-border pb-3 mb-4">
                  {t("شرایط متقاضی|Applicant conditions")}
                </h2>
                <ul className="space-y-3">
                  {data[0] &&
                    data[0].eligibility_conditions?.length > 0 && (
                    data[0].eligibility_conditions.map((condition: any, i: number) => (
                      <li key={i} className="flex items-start">
                        <Shield className="w-4 h-4 mt-1" />
                        <span className="text-muted-foreground">
                          {condition.criterion_title ||
                            tr("شرطjeless|Unspecified condition")}
                        </span>
                      </li>
                    ))}
                  )}

                  {data[0] &&
                    data[0].eligibility_conditions?.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      {t("شرایط متقاضی مشخص نشده|Applicant conditions not specified")}
                    </p>
                  )}

                {/* Scientific Fields */}
                <section className="mt-8">
                  <h2 className="text-xl font-semibold border-b border-border pb-3 mb-4">
                    {t("حوزه‌های علمی|Scientific fields")}
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {data[0] &&
                      data[0].disciplines?.length > 0 && (
                      data[0].disciplines.map((disc: any) => (
                        <span
                          key={disc.id}
                          className="inline-flex items-center rounded-full px-2 py-1 text-xs font-medium"
                        >
                          {t(disc.name_en || disc.name_fa)}
                        </span>
                      ))}
                    )}

                {/* Financial Support */}
                <section className="mt-8">
                  <h2 className="text-xl font-semibold border-b border-border pb-3 mb-4">
                    {t("حمایت مالی|Financial support")}
                  </h2>
                  <ul className="space-y-3">
                    {data[0] &&
                      data[0].support_types?.length > 0 && (
                      data[0].support_types.map((st: any) => (
                        <li key={st} className="flex items-start">
                          <CheckCircle className="w-3 h-3 mt-1 text-primary" />
                          <span className="text-muted-foreground">{t(st)}</span>
                        </li>
                      ))}
                    )}

                    {data[0] &&
                      data[0].support_types?.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      {t("نوعSupportType not specified|Financial support type not specified")}
                    </p>
                  )}

                {/* Documents */}
                <section className="mt-8">
                  <h2 className="text-xl font-semibold border-b border-border pb-3 mb-4">
                    {t("مستندات|Documents")}
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    {data[0] &&
                      data[0].document_list?.length > 0 && (
                      data[0].document_list.map((doc: any, i: number) => (
                        <a
                          key={i}
                          href={doc.url || "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 text-sm hover:text-primary transition-colors"
                        >
                          <FileText className="w-4 h-4" />
                          <span>{t(doc.title || "document")}</span>
                        </a>
                      ))}
                    )}

                    {data[0] &&
                      data[0].document_list?.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      {t("No documents|No documents")}
                    </p>
                  )}

                {/* Similar Opportunities */}
                <section className="mt-8">
                  <h2 className="text-xl font-semibold border-b border-border pb-3 mb-4">
                    {t("فرصت‌های مشابه|Similar opportunities")}
                  </h2>
                  <div className="grid grid-cols-2 gap-4">
                    {data[0] &&
                      data[0].related_programs?.length > 0 && (
                      data[0].related_programs.map((rel: any, i: number) => (
                        <div key={i} className="group hover:translate-y-1 transition-transform">
                          <h3 className="text-sm">{t(rel.title || "related")}</h3>
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {t(rel.summary || "No description")}
                          </p>
                        </div>
                      ))}
                    )}

                    {data[0] &&
                      data[0].related_programs?.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      {t("No similar opportunities|No similar opportunities")}
                    </p>
                  )}

                </section>
              </div>
            </div>
          )}

          {/* Error state */}
          {!ready && (
            <div className="empty-state py-12 text-center">
              <AlertCircle className="w-16 h-16 mx-auto mb-4 text-error" />
              <h2>{t("Error loading opportunity|خطا در بارگذاری|Error loading opportunity")}</h2>
              <p>{t("Please try again later|لطفاً دوباره تلاش کنید|Please try again later")}</p>
              <button onClick={() => window.history.back()} className="mt-4 btn">
                {t("Go back|بازگشت|Go back")}
              </button>
            </div>
          )}
        </div>
      </div>
    </Suspense>
  );
}