import Image from "next/image";
import Link from "next/link";
import { CalendarClock, CalendarDays, MapPin, Mic, Ticket } from "lucide-react";
import type { ConferenceListItem } from "@/lib/api";
import { formatDateDual, deadlineLabel, daysLeft, tehranToday } from "@/lib/format";
import { makeT } from "@/lib/discovery";
import {
  ATTENDANCE_MODES,
  CONFERENCE_EVENT_TYPES,
  CONFERENCE_SCOPES,
  EVENT_STATUSES,
  PAPER_STATUSES,
  REGISTRATION_STATUSES,
  confLabel,
  confLocation,
  confTitle,
} from "@/lib/conferences";

/** R08 poster card used on the conferences list, homepage preview and search. */
export function ConferenceCard({
  item,
  lang,
  view = "grid",
  compact = false,
  today = tehranToday(),
}: {
  item: ConferenceListItem;
  lang: string;
  view?: "grid" | "list";
  compact?: boolean;
  today?: string;
}) {
  const en = lang === "en";
  const t = makeT(en);
  const href = `/${lang}/conferences/${item.id}`;
  const title = confTitle(item, lang);
  const location = confLocation(item, en);
  const paperDays = daysLeft(item.paper_deadline, today);
  const closingLabel = deadlineLabel(paperDays, lang);
  const statusTone =
    item.paper_acceptance_status === "open"
      ? "success"
      : item.paper_acceptance_status === "upcoming"
        ? "info"
        : "neutral";
  const paperDeadline = item.paper_deadline || item.abstract_deadline;

  return (
    <article
      className={`conf-card${view === "list" ? " conf-card--list" : ""}${compact ? " conf-card--compact" : ""}`}
    >
      <Link className="conf-poster" href={href} tabIndex={-1} aria-hidden="true">
        {item.poster_url ? (
          <Image
            src={item.poster_url}
            alt=""
            width={420}
            height={560}
            unoptimized
            className="conf-poster__img"
          />
        ) : (
          <span className="conf-poster__fallback">
            <strong>{item.acronym || item.event_type.slice(0, 2).toUpperCase()}</strong>
            <small>{confLabel(CONFERENCE_EVENT_TYPES, item.event_type, en)}</small>
          </span>
        )}
      </Link>

      <div className="conf-card__body">
        <div className="conf-badges">
          <span className={`badge badge--${item.scope === "international" ? "info" : "neutral"}`}>
            {confLabel(CONFERENCE_SCOPES, item.scope, en)}
          </span>
          <span className="badge badge--neutral">
            {confLabel(ATTENDANCE_MODES, item.attendance_mode, en)}
          </span>
          <span className="badge badge--neutral">
            {confLabel(CONFERENCE_EVENT_TYPES, item.event_type, en)}
          </span>
          {item.is_extended && (
            <span className="badge badge--warning">{t("تمدید مهلت|Deadline extended")}</span>
          )}
        </div>

        <h3 className="conf-card__title">
          <Link href={href}>{title}</Link>
        </h3>
        {(item.acronym || item.round) && (
          <p className="conf-card__sub muted">
            {[item.acronym, item.round].filter(Boolean).join(" · ")}
          </p>
        )}

        <ul className="conf-card__meta">
          {location && (
            <li>
              <MapPin size={14} aria-hidden="true" />
              <bdi>{location}</bdi>
            </li>
          )}
          {item.start_date && (
            <li>
              <CalendarDays size={14} aria-hidden="true" />
              <bdi>
                {formatDateDual(item.start_date, lang)}
                {item.end_date ? ` — ${formatDateDual(item.end_date, lang)}` : ""}
              </bdi>
            </li>
          )}
          {paperDeadline && (
            <li>
              <CalendarClock size={14} aria-hidden="true" />
              <span>
                {t("مهلت مقاله", "Paper deadline")}: <bdi>{formatDateDual(paperDeadline, lang)}</bdi>
              </span>
              {closingLabel && <span className={`deadline-tag is-${paperDays === 0 || (paperDays ?? 1) <= 3 ? "danger" : "warn"}`}>{closingLabel}</span>}
            </li>
          )}
        </ul>

        {!compact && (
          <div className="conf-status-row">
            <span className={`badge badge--${statusTone}`}>
              <Mic size={13} aria-hidden="true" />
              {confLabel(PAPER_STATUSES, item.paper_acceptance_status, en)}
            </span>
            <span
              className={`badge badge--${item.registration_status === "open" ? "info" : "neutral"}`}
            >
              <Ticket size={13} aria-hidden="true" />
              {confLabel(REGISTRATION_STATUSES, item.registration_status, en)}
            </span>
            <span className="badge badge--neutral">
              {confLabel(EVENT_STATUSES, item.event_status, en)}
            </span>
          </div>
        )}

        {!compact && (item.verified_indexes.length > 0 || item.claimed_indexes.length > 0) && (
          <p className="conf-index-line">
            {item.verified_indexes.length > 0 && (
              <span>
                {t("نمایه تأییدشده", "Verified indexing")}:{" "}
                <bdi>{item.verified_indexes.map((name) => confLabel({ scopus: "Scopus", web_of_science: "Web of Science", isc: "ISC", civilica: "Civilica" }, name, en)).join(en ? ", " : "، ")}</bdi>
              </span>
            )}
            {item.claimed_indexes.length > 0 && (
              <span className="muted">
                {t("ادعای برگزارکننده", "Organizer claim")}: <bdi>{item.claimed_indexes.join(", ")}</bdi>
              </span>
            )}
          </p>
        )}

        <div className="conf-card__foot">
          <Link className="outline sm" href={href}>
            {t("مشاهده جزئیات", "View details")}
          </Link>
          {item.website_url && (
            <a
              className="conf-ext-link"
              href={item.website_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("سایت رسمی", "Official site")}
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
