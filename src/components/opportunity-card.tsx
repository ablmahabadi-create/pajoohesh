import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarClock,
  GraduationCap,
  MapPin,
  Wallet,
} from "lucide-react";
import { localizeTitle, type OpportunityListItem } from "@/lib/api";
import { formatAmount, formatDateDual, tehranToday } from "@/lib/format";
import {
  ACCEPTANCE_STATUSES,
  OPPORTUNITY_TYPES,
  deadlineInfo,
  label,
  makeT,
  statusTone,
} from "@/lib/discovery";
import { OpportunityActions } from "./opportunity-actions";

/**
 * R04 opportunity card. Reading priority: organization → title → type →
 * country → discipline → amount → deadline + days left → status. Only one
 * status badge is shown; secondary actions use icon buttons with tooltips.
 */
export function OpportunityCard({
  item,
  lang,
  view = "grid",
}: {
  item: OpportunityListItem;
  lang: string;
  view?: "grid" | "list";
}) {
  const en = lang === "en";
  const t = makeT(en);
  const Arrow = en ? ArrowRight : ArrowLeft;
  const today = tehranToday();
  const title = localizeTitle(item, lang);
  const href = `/${lang}/opportunities/${item.id}/${item.slug || "detail"}`;
  const organizations = item.organization_names ?? [];
  const primaryOrg = organizations[0];
  const orgName = primaryOrg
    ? en
      ? primaryOrg.name
      : primaryOrg.name_fa || primaryOrg.name
    : null;
  const countries = (item.country_names ?? [])
    .slice(0, 2)
    .map((country) => (en ? country.name_en : country.name_fa))
    .join(en ? ", " : "، ");
  const disciplines = (item.discipline_names ?? [])
    .slice(0, 2)
    .map((discipline) => (en ? discipline.name_en : discipline.name_fa))
    .join(en ? ", " : "، ");
  const amount = formatAmount(
    lang,
    item.currency,
    item.minimum_amount,
    item.maximum_amount,
    item.fixed_amount,
  );
  const status = item.derived_acceptance_status || item.acceptance_status || "";
  const deadline = deadlineInfo(item.next_deadline, today, lang);
  const statusLabel = status ? label(ACCEPTANCE_STATUSES, status, en) : "";
  const typeLabel = item.opportunity_type
    ? label(OPPORTUNITY_TYPES, item.opportunity_type, en)
    : "";

  return (
    <article className={`opp-card${view === "list" ? " opp-card--list" : ""}`}>
      <div className="opp-card__top">
        <span className="opp-card__org">
          <Building2 size={15} aria-hidden="true" />
          {orgName ? (
            <bdi>{orgName}</bdi>
          ) : (
            <span className="muted">{t("سازمان اعلام نشده|Organization not stated")}</span>
          )}
        </span>
        {status && (
          <span className={`badge badge--${statusTone(deadline.expired ? "closed" : status)}`}>
            {deadline.expired && status === "open"
              ? t("مهلت گذشته|Expired")
              : statusLabel}
          </span>
        )}
      </div>

      <h3 className="opp-card__title">
        <Link href={href} data-detail-link>
          {title}
        </Link>
      </h3>

      <ul className="opp-card__meta">
        {typeLabel && (
          <li>
            <span className="sr-only">{t("نوع فرصت", "Opportunity type")}: </span>
            {typeLabel}
          </li>
        )}
        {countries && (
          <li>
            <MapPin size={14} aria-hidden="true" />
            <span className="sr-only">{t("کشور", "Country")}: </span>
            {countries}
          </li>
        )}
        {disciplines && (
          <li>
            <GraduationCap size={15} aria-hidden="true" />
            <span className="sr-only">{t("حوزه علمی", "Discipline")}: </span>
            {disciplines}
          </li>
        )}
      </ul>

      {view === "list" && item.summary && <p className="clamp-3 opp-card__summary">{item.summary}</p>}

      <dl className="opp-card__facts">
        <div>
          <dt>
            <Wallet size={15} aria-hidden="true" />
            {t("مبلغ حمایت", "Funding")}
          </dt>
          <dd>
            {amount ? <bdi>{amount}</bdi> : <span className="muted">{t("اعلام نشده", "Not stated")}</span>}
          </dd>
        </div>
        <div>
          <dt>
            <CalendarClock size={15} aria-hidden="true" />
            {t("مهلت", "Deadline")}
          </dt>
          <dd>
            {item.next_deadline ? (
              <>
                <span>{formatDateDual(item.next_deadline, lang)}</span>
                {deadline.label && (
                  <span className={`deadline-tag is-${deadline.tone}`}>{deadline.label}</span>
                )}
              </>
            ) : (
              <span className="muted">{t("مهلت ثبت نشده", "No deadline recorded")}</span>
            )}
          </dd>
        </div>
      </dl>

      {(item.support_types?.length ?? 0) > 0 && view === "list" && (
        <p className="opp-card__support">
          {t("نوع حمایت", "Support types")}:{" "}
          {item.support_types!.slice(0, 3).join(en ? ", " : "، ")}
        </p>
      )}

      <div className="opp-card__foot">
        <OpportunityActions lang={lang} id={item.id} href={href} title={title} variant="card" />
        <Link className="outline sm opp-card__details" href={href} data-detail-link>
          {t("مشاهده جزئیات", "View details")}
          <Arrow size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
