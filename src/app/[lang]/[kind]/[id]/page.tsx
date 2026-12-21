import { notFound } from "next/navigation";
import Image from "next/image";
import {
  catalog,
  day,
  fields,
  orgs,
  marks,
  countries,
  flags,
  subs,
  tr,
  unique,
} from "../../../catalog";
const sets = { country: countries, field: fields, org: orgs };
export const metadata = { robots: { index: false, follow: false } };
export const dynamicParams = false;
export function generateStaticParams() {
  return (Object.keys(sets) as Array<keyof typeof sets>).flatMap((kind) =>
    sets[kind].flatMap((_, id) =>
      ["fa", "en"].map((lang) => ({ lang, kind, id: String(id) })),
    ),
  );
}
export default async function Detail({
  params,
}: PageProps<"/[lang]/[kind]/[id]">) {
  const { kind, id, lang } = await params,
    en = lang === "en",
    t = tr(en);
  if (
    (kind !== "country" && kind !== "field" && kind !== "org") ||
    !/^\d$/.test(id) ||
    !sets[kind][+id]
  )
    notFound();
  const title = sets[kind][+id],
    link = `/${lang}?${kind}=${id}&all=1`,
    items = catalog(
      new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Tehran" }),
    ).filter((i) => i[kind] === +id && i.left >= 0);
  return (
    <main className="wrap">
      <section>
        <a className="more" href={`/${lang}#${kind}`}>
          {t("بازگشت به پژوه‌نما|Back to PajouhNama")}
        </a>
        <h1>
          {kind === "country" && (
            <Image src={`/${flags[+id]}.svg`} width={48} height={36} alt="" />
          )}{" "}
          {t(title)}
        </h1>
        <p>
          {title.split("|")[en ? 0 : 1]}{" "}
          {kind === "org" &&
            `· ${marks[+id]} · ${t("دانشگاه|University")} · ${t(countries[+id % 6])}`}
        </p>
        <p>
          {items.length.toLocaleString(lang)} {t("فرصت فعال|open calls")} ·{" "}
          {unique(items, "org").toLocaleString(lang)} {t("حامی|sponsors")} ·{" "}
          {t(
            "داده‌های آزمایشی • کشور، محل حامی است نه الزام تابعیت متقاضی.|Demo data • Country denotes sponsor location, not applicant nationality.",
          )}
        </p>
        <div className="tags">
          {[...new Set(items.map((i) => i.sub))].map((s) => (
            <a className="outline" key={s} href={`${link}&sub=${s}#results`}>
              {t(subs[s])}
            </a>
          ))}
        </div>
        <a className="primary" href={link + "#results"}>
          {t("مشاهده همه فرصت‌ها|See all opportunities")}
        </a>
      </section>
      <div className="grid">
        {items.map((i) => (
          <article className="card" key={i.id}>
            <h2>{t(i.title)}</h2>
            <small>
              {t(orgs[i.org])} · {day(i.end, en)}
            </small>
            <p>{t(i.text)}</p>
            <a className="outline" href={`/${lang}?q=${i.id}#results`}>
              {t("بررسی فرصت|Review opportunity")}
            </a>
          </article>
        ))}
      </div>
    </main>
  );
}
