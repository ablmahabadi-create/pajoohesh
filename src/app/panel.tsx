"use client";
import { useEffect, useState, useRef } from "react";
import { X } from "lucide-react";
import { Filters, day, fields, filter } from "./catalog";
import { useAtlas } from "./state";
import { MobileMenu, Preferences, links, NavLink } from "./navigation";
import { Card, options } from "./discovery";
import Calendar from "./calendar";
import World from "./world";
const notes: Record<string, string> = {
  about:
    "پژوه‌نما ابزاری برای جست‌وجو، مقایسه و پیگیری حمایت‌های پژوهشی است.|PajouhNama helps researchers discover, compare and track funding.",
  contact:
    "در نسخه آزمایشی ارتباط مستقیم فعال نیست. می‌توانید یادداشت تماس خود را محلی ذخیره کنید.|Direct contact is unavailable. Keep a local contact note instead.",
  faq: "چطور اقدام کنم؟ در نسخه واقعی از مسیر منبع رسمی. آیا یادآوری ارسال می‌شود؟ خیر، مهلت‌ها فقط در همین مرورگر دیده می‌شوند.|How do I apply? Through an official call, not this demo. Are reminders sent? No, reminders are shown only in this browser.",
  privacy:
    "پروفایل، فعالیت و یادآورها فقط در حافظه این مرورگر می‌مانند. عبارت جست‌وجو و فیلترها در نشانی صفحه دیده می‌شوند. اطلاعات حساس وارد نکنید.|Profile, activity and reminders stay in this browser. Search terms and filters appear in the URL. Do not enter sensitive information.",
  terms:
    "فقط برای ارزیابی رابط کاربری. از داده‌های آزمایشی برای تصمیم‌گیری استفاده نکنید.|For evaluation only. Do not make decisions based on demo records.",
  access:
    "با Tab حرکت و با Escape پنجره را ببندید. فهرست کشورها به‌جای کره سه‌بعدی قابل استفاده است. تنظیم کاهش حرکت سیستم رعایت می‌شود.|Use Tab to navigate and Escape to close. Use the country list instead of the globe. System reduced motion is respected.",
  sources:
    "منبع داده، کاتالوگ نمونه داخلی است. هیچ منبع رسمی فراخوان متصل نیست. نقشه جغرافیایی از Natural Earth است.|Internal sample catalog. No official funding feeds are connected. Map: Natural Earth.",
  local:
    "حذف پروفایل، تنظیمات، فعالیت، ذخیره‌ها و پیش‌نویس‌ها از همین مرورگر.|Remove this browser’s profile, preferences, history, saves and drafts.",
};
const labels: Record<string, string> = {
  scope: "محدوده|Region",
  set: "مجموعه|Collection",
  part: "جست‌وجو در|Search in",
  goal: "نوع فرصت|Opportunity type",
  field: "رشته|Field",
  sub: "زیررشته|Subfield",
  country: "کشور حامی|Sponsor country",
  org: "حامی|Sponsor",
  who: "متقاضی|Applicant",
  status: "وضعیت|Status",
  min: "حداقل دلار|Minimum USD",
  max: "حداکثر دلار|Maximum USD",
  from: "از تاریخ|From",
  to: "تا تاریخ|Until",
  tab: "ویترین|Collection",
  q: "عبارت|Query",
};
function Advanced() {
  const { draft, run, t } = useAtlas(),
    [f, set] = useState<Filters>(draft);
  function change(k: string, v: string) {
    set({ ...f, [k]: v });
  }
  const invalid =
    (f.from && f.to && f.from > f.to) ||
    (f.min && f.max && Number(f.min) > Number(f.max));
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (!invalid) run({ ...f, all: "1" }, true);
      }}
    >
      <input
        aria-label={t(links.search)}
        placeholder={t(links.search)}
        value={f.q || ""}
        onChange={(e) => change("q", e.target.value)}
      />
      <div className="pair">
        {Object.keys(labels)
          .slice(0, 12)
          .map((k) => (
            <label key={k}>
              {t(labels[k])}
              {options[k] ? (
                <select
                  value={f[k] || ""}
                  onChange={(e) => change(k, e.target.value)}
                >
                  {!["scope", "set", "part"].includes(k) && (
                    <option value="">{t("همه|Any")}</option>
                  )}
                  {options[k].map((v, j) => (
                    <option key={v} value={j}>
                      {t(v)}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  min="0"
                  value={f[k] || ""}
                  onChange={(e) => change(k, e.target.value)}
                />
              )}
            </label>
          ))}
      </div>
      {["from", "to"].map((k) => (
        <Calendar
          key={k}
          label={t(labels[k])}
          value={f[k]}
          onChange={(v) => change(k, v)}
        />
      ))}
      {invalid && <p role="alert">{t("بازه نامعتبر است.|Invalid range.")}</p>}
      <div className="line">
        <button className="primary" disabled={!!invalid}>
          {t("اعمال فیلترها|Apply filters")}
        </button>
        <button type="button" onClick={() => set({})}>
          {t("پاک کردن|Reset")}
        </button>
      </div>
    </form>
  );
}
function Watches() {
  const { data, items, panel, update, t, open, num, run, query, today, en } =
      useAtlas(),
    [name, set] = useState(query.q || ""),
    [event, change] = useState("0"),
    [period, schedule] = useState("0"),
    events = [
      "فرصت‌های جدید|New calls",
      "تمدید مهلت|Extensions",
      "مهلت نزدیک|Closing soon",
    ],
    periods = ["روزانه|Daily", "هفتگی|Weekly", "ماهانه|Monthly"];
  function summary(f: Filters) {
    return (
      Object.entries(f)
        .filter(([k]) => labels[k])
        .map(
          ([k, v]) =>
            `${t(labels[k])}: ${options[k]?.[+v] ? t(options[k][+v]) : v}`,
        )
        .join(" • ") || t("همه فرصت‌ها|All opportunities")
    );
  }
  return (
    <>
      <p>
        {t(
          "دیده‌بان آزمایشی است؛ تنظیمات فقط محلی‌اند و هشداری ارسال نمی‌شود.|Demo watchlist. Preferences stay local; no alerts are sent.",
        )}
      </p>
      {panel === "create" ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            update({
              watches: [
                { name, query, event, period, created: today },
                ...data.watches,
              ],
            });
            open("watch");
          }}
        >
          <label>
            {t("نام جست‌وجو|Search name")}
            <input
              required
              pattern=".*\S.*"
              value={name}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <select
            aria-label={t("تغییرات|Changes")}
            value={event}
            onChange={(e) => change(e.target.value)}
          >
            {events.map((x, i) => (
              <option key={x} value={i}>
                {t(x)}
              </option>
            ))}
          </select>
          <select
            aria-label={t("تناوب|Frequency")}
            value={period}
            onChange={(e) => schedule(e.target.value)}
          >
            {periods.map((x, i) => (
              <option key={x} value={i}>
                {t(x)}
              </option>
            ))}
          </select>
          <small>
            {summary(query)} · {t(events[+event])} · {t(periods[+period])}
          </small>
          <button className="primary">{t("ذخیره محلی|Save locally")}</button>
        </form>
      ) : (
        <>
          {data.watches.map((w, i) => {
            const matches = filter(
              items,
              w.query,
              data.saved,
              data.interest,
            ).filter(
              (v) =>
                w.event === "0" ||
                (w.event === "1" ? v.extended : v.left >= 0 && v.left <= 14),
            );
            return (
              <div className="stack box" key={i}>
                <strong>{w.name}</strong>
                <small>{summary(w.query)}</small>
                <small>
                  {t(events[+w.event])} · {t(periods[+w.period])} ·{" "}
                  {day(w.created, en)} · {num(matches.length)}{" "}
                  {t("مورد فعلی|current matches")}
                </small>
                <div className="line">
                  <button onClick={() => run(w.query)}>
                    {t("اجرای مجدد|Run again")}
                  </button>
                  <button
                    onClick={() =>
                      update({
                        watches: data.watches.filter((_, j) => i !== j),
                      })
                    }
                  >
                    {t("حذف|Delete")}
                  </button>
                </div>
              </div>
            );
          })}
          <button className="primary" onClick={() => open("create")}>
            {t(links.create)}
          </button>
        </>
      )}
    </>
  );
}
export default function Panel() {
  const {
      panel,
      open,
      data,
      update,
      items,
      t,
      visit,
      alerts,
      today,
      reset,
      run,
      en,
      toast,
    } = useAtlas(),
    ref = useRef<HTMLDialogElement>(null),
    item = items.find((i) => i.id === panel),
    [value, set] = useState(""),
    [date, pick] = useState(""),
    [confirm, ask] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const empty = <p>{t("هنوز موردی ثبت نشده است.|Nothing here yet.")}</p>,
    local = t(
      "فقط در همین مرورگر ذخیره می‌شود؛ ارسال یا انتشار انجام نمی‌شود.|Saved in this browser only. Nothing is sent or published.",
    ),
    save = t("ذخیره محلی|Save locally"),
    remove = t("حذف|Remove");
  const row = (id: string) => {
    const v = items.find((i) => i.id === id);
    return v ? (
      <button className="row" key={id} onClick={() => visit(id)}>
        {t(v.title)}
        <small>{day(v.end, en)}</small>
      </button>
    ) : null;
  };
  const folder = (name: string, ids: string[]) => {
    const has = ids.includes(panel);
    return (
      <div key={name} className="box">
        <div className="line">
          <b>{name}</b>
          {item ? (
            <button
              onClick={() =>
                update({
                  folders: {
                    ...data.folders,
                    [name]: has
                      ? ids.filter((id) => id !== panel)
                      : [panel, ...ids],
                  },
                })
              }
            >
              {has ? remove : t("افزودن|Add")}
            </button>
          ) : (
            <button
              onClick={() =>
                update({
                  folders: Object.fromEntries(
                    Object.entries(data.folders).filter(([n]) => n !== name),
                  ),
                })
              }
            >
              {remove}
            </button>
          )}
        </div>
        {!item && ids.map(row)}
      </div>
    );
  };
  const form = ["submit", "report", "source", "link", "contact"].includes(
    panel,
  );
  return (
    <dialog
      ref={ref}
      className={panel === "compare" ? "wide" : ""}
      aria-labelledby="dialog-title"
      onCancel={() => open("")}
      onClick={(e) => {
        if (e.target === ref.current) open("");
      }}
    >
      <div className="stack content">
        <div className="line">
          <h2 id="dialog-title">{item ? item.id : t(links[panel] || "")}</h2>
          <button aria-label={t("بستن|Close")} onClick={() => open("")}>
            <X />
          </button>
        </div>
        {panel === "menu" && <MobileMenu />}
        {panel === "advanced" && <Advanced />}
        {panel === "globe" && <World />}
        {["create", "searches", "watch"].includes(panel) && <Watches />}
        {item && (
          <>
            <Card i={item} detail />
            <Calendar
              label={t("یادآوری محلی|Local reminder")}
              value={data.reminders[panel]}
              onChange={(v) => {
                update({ reminders: { ...data.reminders, [panel]: v } });
                toast(save);
              }}
            />
            <NavLink id="report" />
          </>
        )}
        {(item || panel === "folder") && (
          <>
            <h3>{t(links.folder)}</h3>
            {Object.entries(data.folders).map(([n, ids]) => folder(n, ids))}
            <form
              className="line"
              onSubmit={(e) => {
                e.preventDefault();
                if (value.trim() && !Object.hasOwn(data.folders, value)) {
                  update({
                    folders: { ...data.folders, [value]: item ? [panel] : [] },
                  });
                  set("");
                }
              }}
            >
              <input
                required
                placeholder={t("پوشه جدید|New folder")}
                aria-label={t("پوشه جدید|New folder")}
                value={value}
                onChange={(e) => set(e.target.value)}
              />
              <button className="primary">{t("ساخت|Create")}</button>
            </form>
          </>
        )}
        {panel === "compare" &&
          (!data.compare.length ? (
            empty
          ) : (
            <div className="comparison">
              {data.compare.map((id) => (
                <Card key={id} i={items.find((i) => i.id === id)!} detail />
              ))}
            </div>
          ))}
        {panel === "alerts" && (
          <>
            {alerts.length ? alerts.map((i) => row(i.id)) : empty}
            <button
              onClick={() => {
                update({ read: today });
                open("");
              }}
            >
              {t("علامت‌گذاری به‌عنوان خوانده‌شده|Mark as read")}
            </button>
          </>
        )}
        {["planner", "calendar"].includes(panel) && (
          <>
            <Calendar
              label={t("انتخاب روز|Choose day")}
              value={date}
              onChange={pick}
            />
            <p>
              {t(
                "مهلت فرصت‌های ذخیره‌شده و یادآوری‌ها|Saved deadlines and reminders",
              )}
            </p>
            {!data.saved.length &&
              !Object.values(data.reminders).some(Boolean) &&
              empty}
            {items
              .filter((i) => data.saved.includes(i.id) || data.reminders[i.id])
              .filter(
                (i) => !date || date === i.end || date === data.reminders[i.id],
              )
              .sort((a, b) => a.left - b.left)
              .map((i) => (
                <div key={i.id}>
                  {row(i.id)}
                  {data.reminders[i.id] && (
                    <small>
                      {t("یادآوری|Reminder")}: {day(data.reminders[i.id], en)}
                    </small>
                  )}
                </div>
              ))}
            <button
              onClick={() => run({ tab: "1", from: date, to: date, all: "1" })}
            >
              {t("مشاهده مهلت‌های عمومی|Browse all deadlines")}
            </button>
          </>
        )}
        {panel === "history" && (
          <>
            <h3>{t("جست‌وجوهای اخیر|Recent searches")}</h3>
            {data.recent.map((x) => (
              <button key={x} onClick={() => run({ q: x })}>
                {x}
              </button>
            ))}
            <h3>{t("بازدیدهای اخیر|Recently viewed")}</h3>
            {data.viewed.map(row)}
            <button onClick={() => update({ viewed: [], recent: [] })}>
              {t("پاک کردن تاریخچه|Clear history")}
            </button>
          </>
        )}
        {["profile", "settings"].includes(panel) && (
          <>
            <p>{local}</p>
            <label>
              {t("نام نمایشی|Display name")}
              <input
                value={data.name}
                onChange={(e) => update({ name: e.target.value })}
              />
            </label>
            <label>
              {t("علاقه‌مندی|Research interest")}
              <select
                value={data.interest}
                onChange={(e) => update({ interest: e.target.value })}
              >
                <option value="">{t("عمومی|General")}</option>
                {fields.map((x, i) => (
                  <option key={x} value={i}>
                    {t(x)}
                  </option>
                ))}
              </select>
            </label>
            <div className="tools">
              <Preferences />
            </div>
            <button className="primary" onClick={() => run({ tab: "13" })}>
              {t("پیشنهاد برای من|For me")}
            </button>
            <NavLink id="local" />
            <NavLink id="watch" />
          </>
        )}
        {notes[panel] && <p>{t(notes[panel])}</p>}
        {panel === "sources" && (
          <>
            <a href="https://www.naturalearthdata.com/">Natural Earth</a>
            <NavLink id="method" close={() => open("")} />
            <NavLink id="report" />
          </>
        )}
        {form && (
          <>
            <p>{local}</p>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                update({
                  drafts: [
                    `${t(links[panel])}: ${form.get("text")} ${form.get("url") || ""}`,
                    ...data.drafts,
                  ],
                });
                e.currentTarget.reset();
                toast(t("پیش‌نویس محلی ذخیره شد|Local draft saved"));
              }}
            >
              <textarea
                aria-label={t("شرح|Description")}
                required
                name="text"
                placeholder={t("عنوان و توضیحات|Title and description")}
              />
              {panel !== "contact" && (
                <input
                  type="url"
                  name="url"
                  required={["source", "link"].includes(panel)}
                  placeholder="https://"
                  aria-label={t("پیوند منبع|Source URL")}
                />
              )}
              <button className="primary">{save}</button>
            </form>
          </>
        )}
        {(form || panel === "local") &&
          data.drafts.map((d, i) => (
            <div className="line box" key={i}>
              {d}
              <button
                onClick={() =>
                  update({ drafts: data.drafts.filter((_, j) => j !== i) })
                }
              >
                {remove}
              </button>
            </div>
          ))}
        {panel === "local" && (
          <button
            className="primary"
            onClick={() => {
              if (confirm) {
                reset();
              } else ask(true);
            }}
          >
            {t(
              confirm
                ? "تأیید حذف|Confirm deletion"
                : "حذف همه داده‌های محلی|Erase local data",
            )}
          </button>
        )}
      </div>
    </dialog>
  );
}
