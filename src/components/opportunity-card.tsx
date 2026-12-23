import Link from "next/link";
import { Building2, CalendarClock, MapPin } from "lucide-react";
import {
  localizeTitle,
  type OpportunityListItem,
} from "@/lib/api";
import { formatDate } from "@/lib/format";
import { label, ACCEPTANCE_STATUSES, RECORD_TYPES } from "@/lib/labels";
import { tr } from "@/app/catalog";

/** Shared opportunity card for the list and advanced-search pages. */
export function OpportunityCard({
  item,
  lang,
}: {
  item: OpportunityListItem;
  lang: string;
}) {
  const en = lang === "en";
  const t = tr(en);
  return (
    <article className="card">
      <div className="line">
        <span className="badge">
          {label(RECORD_TYPES, item.record_type, en)}
          {item.opportunity_type
            ? ` · ${label(ACCEPTANCE_STATUSES, item.derived_acceptance_status || item.acceptance_status, en)}`
            : ""}
        </span>
      </div>
      <h3>
        <Link href={`/${lang}/opportunities/${item.id}/${item.slug || "detail"}`}>
          {localizeTitle(item, lang)}
        </Link>
      </h3>
      {item.summary && <p className="clamp-3">{item.summary}</p>}
      <div className="tags">
        {item.organization_names?.slice(0, 2).map((org) => (
          <small key={org.id}>
            <Building2 size={14} />
            {en ? org.name : org.name_fa || org.name}
          </small>
        ))}
        {item.country_names?.slice(0, 2).map((c) => (
          <small key={c.iso_code}>
            <MapPin size={14} />
            {en ? c.name_en : c.name_fa}
          </small>
        ))}
        <small>
          <CalendarClock size={14} />
          {t("مهلت|Deadline")}: <b>{formatDate(item.next_deadline, lang)}</b>
        </small>
      </div>
      <Link
        className="outline"
        href={`/${lang}/opportunities/${item.id}/${item.slug || "detail"}`}
      >
        {t("مشاهده جزئیات|View details")}
      </Link>
    </article>
  );
}
