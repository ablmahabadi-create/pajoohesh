import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { CONTENT_PAGES, DRAFT_NOTICE, pick, type ContentDoc } from "@/lib/content";

export type ContentSlug = keyof typeof CONTENT_PAGES;

export function contentMetadata(slug: ContentSlug): Metadata {
  const doc = CONTENT_PAGES[slug];
  return { title: `${doc.title.fa} | ${doc.title.en}` };
}

/** Readable shared layout for informational pages: intro, sticky table of contents and prose. */
export function ContentPage({
  lang,
  slug,
  crumbs,
}: {
  lang: string;
  slug: ContentSlug;
  crumbs?: Array<{ label: string; href?: string }>;
}) {
  const doc: ContentDoc = CONTENT_PAGES[slug];
  const en = lang === "en";
  const Arrow = en ? ArrowRight : ArrowLeft;
  return (
    <PageShell
      lang={lang}
      crumbs={[{ label: pick(doc.title, en), href: `/${lang}/${slug}` }, ...(crumbs ?? [])]}
    >
      <PageHead
        en={en}
        eyebrow={pick(doc.eyebrow, en)}
        title={pick(doc.title, en)}
        desc={pick(doc.desc, en)}
      />

      {doc.draft && (
        <div className="notice notice--warning content-draft" role="note">
          <strong className="notice-title">
            <AlertTriangle size={17} aria-hidden="true" />
            {en ? "Draft text — not legally reviewed" : "متن پیش‌نویس — بازبینی حقوقی‌نشده"}
          </strong>
          <p>{pick(DRAFT_NOTICE, en)}</p>
        </div>
      )}

      <div className="content-shell">
        <nav className="content-toc" aria-label={en ? "On this page" : "در این صفحه"}>
          <strong>
            <BookOpen size={16} aria-hidden="true" /> {en ? "On this page" : "در این صفحه"}
          </strong>
          <ol>
            {doc.sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{pick(section.heading, en)}</a>
              </li>
            ))}
          </ol>
          <Link className="outline sm" href={`/${lang}/contact`}>
            {en ? "Contact us" : "تماس با ما"} <Arrow size={15} aria-hidden="true" />
          </Link>
        </nav>

        <article className="content-body">
          {doc.sections.map((section) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-heading`}>
              <h2 id={`${section.id}-heading`}>{pick(section.heading, en)}</h2>
              {section.paragraphs?.map((paragraph, index) => (
                <p key={index}>{pick(paragraph, en)}</p>
              ))}
              {section.bullets && section.bullets.length > 0 && (
                <ul>
                  {section.bullets.map((bullet, index) => (
                    <li key={index}>{pick(bullet, en)}</li>
                  ))}
                </ul>
              )}
              {section.note && (
                <p className="content-note">
                  <AlertTriangle size={15} aria-hidden="true" /> {pick(section.note, en)}
                </p>
              )}
            </section>
          ))}
        </article>
      </div>
    </PageShell>
  );
}
