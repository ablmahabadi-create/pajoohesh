import Link from "next/link";
import { ChevronLeft, ChevronRight, House } from "lucide-react";
import { tr } from "@/app/catalog";

export type Crumb = { label: string; href?: string };

/**
 * Breadcrumb trail for internal pages. `href`s are language-relative;
 * the first crumb (home) is added automatically when omitted.
 */
export function Breadcrumb({
  lang,
  items,
}: {
  lang: string;
  items: Crumb[];
}) {
  const en = lang === "en";
  const t = tr(en);
  const Sep = en ? ChevronRight : ChevronLeft;
  const crumbs: Crumb[] = [{ label: t("خانه|Home"), href: `/${lang}` }, ...items];
  return (
    <nav className="crumbs" aria-label={t("مسیر صفحه|Breadcrumb")}>
      <ol>
        {crumbs.map((item, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={`${item.label}-${i}`}>
              {i > 0 && <Sep size={14} aria-hidden="true" />}
              {item.href && !last ? (
                <Link href={item.href}>
                  {i === 0 && <House size={14} aria-hidden="true" />}
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined}>
                  {i === 0 && <House size={14} aria-hidden="true" />}
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
