import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { makeT } from "@/lib/discovery";
import { pageUrl, type DiscoveryQuery } from "@/lib/search-params";

/** Numbered pagination that preserves every active filter in the URL. */
export function DiscoveryPagination({
  lang,
  base,
  query,
  page,
  totalPages,
}: {
  lang: string;
  base: string;
  query: DiscoveryQuery;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;
  const en = lang === "en";
  const t = makeT(en);
  const Prev = en ? ArrowLeft : ArrowRight;
  const Next = en ? ArrowRight : ArrowLeft;
  const pages = new Set<number>([1, totalPages, page - 1, page, page + 1]);
  const list = Array.from(pages)
    .filter((value) => value >= 1 && value <= totalPages)
    .sort((a, b) => a - b);

  const href = (target: number) => pageUrl(lang, base, { ...query, page: target });

  return (
    <nav className="pager" aria-label={t("صفحه‌بندی|Pagination")}>
      {page > 1 ? (
        <Link className="outline" href={href(page - 1)} rel="prev">
          <Prev size={16} aria-hidden="true" />
          {t("قبلی|Previous")}
        </Link>
      ) : (
        <span className="outline is-disabled" aria-disabled="true">
          <Prev size={16} aria-hidden="true" />
          {t("قبلی|Previous")}
        </span>
      )}
      <span className="pager-numbers">
        {list.map((value, index) => {
          const gap = index > 0 && value - list[index - 1] > 1;
          return (
            <span key={value} className="pager-item">
              {gap && <span aria-hidden="true">…</span>}
              <Link
                className={`pager-num${value === page ? " is-current" : ""}`}
                href={href(value)}
                aria-current={value === page ? "page" : undefined}
                aria-label={`${t("صفحه", "Page")} ${value.toLocaleString(en ? "en" : "fa-IR")}`}
              >
                {value.toLocaleString(en ? "en" : "fa-IR")}
              </Link>
            </span>
          );
        })}
      </span>
      {page < totalPages ? (
        <Link className="outline" href={href(page + 1)} rel="next">
          {t("بعدی|Next")}
          <Next size={16} aria-hidden="true" />
        </Link>
      ) : (
        <span className="outline is-disabled" aria-disabled="true">
          {t("بعدی|Next")}
          <Next size={16} aria-hidden="true" />
        </span>
      )}
    </nav>
  );
}
