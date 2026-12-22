import { Library } from "lucide-react";
import { localizeTitle, type OpportunityListItem, type Paginated } from "@/lib/api";
import { serverFetch } from "@/lib/server-api";
import { tr } from "./catalog";
import { Arrow } from "./navigation";

export function Conferences({ lang, preview = false }: { lang: string; preview?: boolean }) {
  const t = tr(lang === "en");
  return (
    <section>
      <div className="line">
        <h2>{t("همایش‌های آینده|Upcoming conferences")}</h2>
        {preview && <a className="more" href={`/${lang}/conferences`}>
          {t("مشاهده همه|View all")} <Arrow />
        </a>}
      </div>
      <p>{t("هنوز همایشی منتشر نشده است.|No conferences have been published yet.")}</p>
    </section>
  );
}

export async function Previews({ lang }: { lang: string }) {
  const t = tr(lang === "en");
  const result = await serverFetch<Paginated<OpportunityListItem>>(
    "/opportunities/?page_size=3&ordering=-publication_date", { revalidate: 60 },
  );
  const records = result.ok ? result.data.results.slice(0, 3) : [];
  return (
    <>
      <section>
        <div className="line">
          <h2><Library />{t("فرصت‌های پژوهشی منتخب|Featured opportunities")}</h2>
          <a className="more" href={`/${lang}/opportunities`}>{t("مشاهده همه|View all")} <Arrow /></a>
        </div>
        <div className="grid">
          {records.map(item => (
            <article className="card" key={item.id}>
              <h3><a href={`/${lang}/opportunities/${item.id}/${item.slug || "detail"}`}>
                {localizeTitle(item, lang)}
              </a></h3>
              {item.program_name && <p>{item.program_name}</p>}
            </article>
          ))}
        </div>
        {!records.length && <p>{t(result.ok
          ? "هنوز فرصتی منتشر نشده است.|No opportunities published yet."
          : "دریافت فرصت‌ها فعلاً ممکن نیست.|Opportunities are temporarily unavailable.")}</p>}
      </section>
      <Conferences lang={lang} preview />
    </>
  );
}
