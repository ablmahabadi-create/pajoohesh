"use client";
import Image from "next/image";
import { useState } from "react";
import {
  BellRing,
  Bookmark,
  CalendarDays,
  Scale,
  SlidersHorizontal,
  X,
  Building2,
  Clock3,
  GraduationCap,
  HeartPulse,
  Atom,
  Leaf,
  Users,
  BookOpen,
  Cpu,
  Library,
  Radio,
  Plus,
  ArrowUpLeft,
} from "lucide-react";
import {
  Item,
  applicants,
  countries,
  day,
  fields,
  flags,
  goals,
  marks,
  orgs,
  parts,
  scopes,
  sets,
  shelves,
  statuses,
  subs,
  unique,
} from "./catalog";
import { useAtlas } from "./state";
import { Arrow, links, NavLink } from "./navigation";
export function Actions({ i }: { i: Item }) {
  const { data, toggle, t } = useAtlas();
  return (
    <div className="actions">
      {(["saved", "compare"] as const).map((key, j) => {
        const active = data[key].includes(i.id),
          Icon = j ? Scale : Bookmark,
          label = t(
            active
              ? j
                ? "حذف از مقایسه|Remove from comparison"
                : "حذف از ذخیره‌ها|Unsave"
              : j
                ? "افزودن به مقایسه|Compare"
                : "ذخیره|Save",
          );
        return (
          <button
            key={key}
            aria-pressed={active}
            title={label}
            aria-label={label}
            onClick={() => toggle(key, i.id)}
          >
            <Icon fill={active && !j ? "currentColor" : "none"} />
          </button>
        );
      })}
    </div>
  );
}
export function Card({ i, detail = false }: { i: Item; detail?: boolean }) {
  const { t, num, visit, en } = useAtlas();
  return (
    <article className="card">
      <div className="line">
        <span className={"badge s" + i.status}>{t(statuses[i.status])}</span>
        <Actions i={i} />
      </div>
      <h3>{t(i.title)}</h3>
      <small>
        <Building2 />
        {t(orgs[i.org])} · {t(countries[i.country])}
      </small>
      <p>{t(i.text)}</p>
      <div className="tags">
        <small>{t(subs[i.sub])}</small>
        <small>{t(goals[i.goal])}</small>
      </div>
      {detail && (
        <>
          <p>
            {i.id} · {t(fields[i.field])} · {t(applicants[i.who])}
          </p>
          <small>
            {t(
              "کشور حامی مشخص است؛ میزبان، محل اجرا و تابعیت مجاز اعلام نشده‌اند. داده آزمایشی و بررسی‌نشده است.|Only sponsor country is specified. Host, project location and eligible nationalities are unknown. Unverified demo data.",
            )}
          </small>
        </>
      )}
      <strong>
        {i.fund
          ? `${num(i.fund)} ${t("دلار آمریکا|USD")}`
          : t("مبلغ اعلام نشده|Funding not specified")}
      </strong>
      <small>
        <CalendarDays />
        {day(i.end, en)}{" "}
        {i.left >= 0 && ` · ${num(i.left)} ${t("روز مانده|days left")}`}
      </small>
      {!detail && (
        <button className="outline" onClick={() => visit(i.id)}>
          {t("مشاهده جزئیات|View details")}
          <Arrow />
        </button>
      )}
    </article>
  );
}
export const options: Record<string, string[]> = {
  country: countries,
  org: orgs,
  goal: goals,
  field: fields,
  sub: subs,
  who: applicants,
  part: parts,
  scope: scopes,
  set: sets,
  status: statuses,
  tab: shelves,
};
export function Showcase() {
  const { t, results, query, run, open, num, data, visit, ready, setDraft } =
      useAtlas(),
    tab = Number(query.tab || 0),
    all = query.all === "1";
  const chips = Object.entries(query).filter(
    ([k, v]) =>
      !["tab", "all"].includes(k) &&
      v &&
      !(v === "0" && ["part", "set", "scope"].includes(k)),
  );
  return (
    <section id="results">
      <div className="line">
        <h2>
          <Library />
          {t(
            chips.length
              ? "نتایج جست‌وجو|Search results"
              : "ویترین فرصت‌های پژوهشی|Research opportunities",
          )}
        </h2>
        <button
          className="more"
          onClick={() => run({ ...query, all: all ? "" : "1" })}
        >
          {t(all ? "نمایش کمتر|Show less" : "مشاهده همه|View all")} (
          {num(results.length)})<Arrow />
        </button>
      </div>
      <div className="tabs">
        {shelves.slice(0, 5).map((s, i) => (
          <button
            aria-pressed={tab === i}
            key={s}
            onClick={() => run({ ...query, tab: String(i), all: "" })}
          >
            {i === 1 && <Clock3 />}
            {t(s)}
          </button>
        ))}
        <select
          aria-label={t("سایر ویترین‌ها|More collections")}
          value={tab >= 5 ? tab : ""}
          onChange={(e) => run({ ...query, tab: e.target.value, all: "" })}
        >
          <option value="">{t("سایر ویترین‌ها|More collections")}</option>
          {shelves.slice(5).map((s, i) => (
            <option value={5 + i} key={s}>
              {t(s)}
            </option>
          ))}
        </select>
      </div>
      <div className="tags">
        <small>{t("داده‌های آزمایشی • بررسی‌نشده|Unverified demo data")}</small>
        {chips.map(([k, v]) => (
          <button key={k} onClick={() => run({ ...query, [k]: "" })}>
            {options[k]?.[+v] ? t(options[k][+v]) : v}
            <X />
          </button>
        ))}
        {(chips.length > 0 || tab !== 0) && (
          <button onClick={() => run({})}>{t("پاک کردن فیلترها|Reset")}</button>
        )}
        <button
          onClick={() => {
            setDraft(query);
            open("advanced");
          }}
        >
          <SlidersHorizontal />
          {t("فیلترها|Filters")}
        </button>
        <button onClick={() => open("create")}>
          <BellRing />
          {t("ذخیره جست‌وجو|Save search")}
        </button>
      </div>
      {tab === 13 && !data.interest && (
        <button className="more" onClick={() => open("profile")}>
          {t(
            "پیشنهادهای عمومی • ثبت علاقه‌مندی|General suggestions · Set interests",
          )}
        </button>
      )}
      <div className="grid" aria-live="polite">
        {!ready && tab > 12
          ? "…"
          : results
              .slice(0, all ? undefined : 3)
              .map((i) => <Card key={i.id} i={i} />)}
        {!results.length && (
          <div className="empty">
            {t("فرصتی با این شرایط یافت نشد.|No matching opportunities.")}
            <button className="more" onClick={() => run({})}>
              {t("همه فرصت‌ها|Browse all")}
            </button>
          </div>
        )}
      </div>
      {!!data.viewed.length && (
        <div className="tags">
          <b>{t("بازدیدهای اخیر|Recently viewed")}</b>
          {data.viewed.slice(0, 3).map((id) => (
            <button key={id} onClick={() => visit(id)}>
              {id}
            </button>
          ))}
          <button onClick={() => open("history")}>{t(links.history)}</button>
        </div>
      )}
    </section>
  );
}
export function Directory() {
  const { t, num, items, en } = useAtlas(),
    [more, set] = useState("");
  return (
    <>
      {(["field", "country", "org"] as const).map((key) => (
        <section key={key} id={key}>
          <div className="line">
            <h2>
              {t(
                key === "org"
                  ? "حامیان و سازمان‌های پژوهشی|Research sponsors and organizations"
                  : links[key],
              )}
            </h2>
            <button
              className="more"
              onClick={() => set(more === key ? "" : key)}
            >
              {t(more === key ? "نمایش کمتر|Show less" : "مشاهده همه|View all")}
              <Arrow />
            </button>
          </div>
          <div className="grid directory">
            {options[key].slice(0, more === key ? undefined : 3).map((x, i) => {
              const list = items.filter((a) => a[key] === i && a.left >= 0),
                Icon =
                  [Cpu, HeartPulse, Atom, BookOpen, Leaf, Users][i] ||
                  GraduationCap;
              return (
                <a key={x} href={`/${en ? "en" : "fa"}/${key}/${i}`}>
                  <span>
                    {key === "country" ? (
                      <Image
                        src={`/${flags[i]}.svg`}
                        width={34}
                        height={26}
                        alt=""
                      />
                    ) : key === "field" ? (
                      <Icon />
                    ) : (
                      marks[i]
                    )}
                  </span>
                  <div>
                    <strong>{t(x)}</strong>
                    <small>
                      {key === "field"
                        ? x
                            .split("|")
                            .reverse()
                            .find((v) => v !== t(x))
                        : key === "org"
                          ? t(countries[i % 6])
                          : `${num(unique(list, "org"))} ${t("حامی|sponsors")}`}{" "}
                      · {num(list.length)} {t("فرصت فعال|active")}
                    </small>
                    {key !== "country" && (
                      <small>
                        {[...new Set(list.map((a) => t(subs[a.sub])))].join(
                          " · ",
                        )}
                      </small>
                    )}
                  </div>
                  <ArrowUpLeft />
                </a>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
export function Calls() {
  const { t, open } = useAtlas();
  return (
    <div className="calls">
      <section>
        <Radio />
        <h2>
          {t(
            "فرصت مناسب شما را از دست ندهید.|Don’t miss the right opportunity.",
          )}
        </h2>
        <p>
          {t(
            "جست‌وجوی فعلی و تنظیمات هشدار را در این مرورگر نگه دارید.|Keep this search and alert settings in your browser.",
          )}
        </p>
        <button className="primary" onClick={() => open("create")}>
          <Plus />
          {t(links.create)}
        </button>
      </section>
      <section>
        <Building2 />
        <h2>
          {t("فراخوان پژوهشی جدیدی می‌شناسید؟|Know of a new research call?")}
        </h2>
        <div className="tags">
          {["submit", "link", "source", "report"].map((id) => (
            <NavLink key={id} id={id} />
          ))}
        </div>
      </section>
    </div>
  );
}
