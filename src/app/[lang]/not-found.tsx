import { lang } from "next/root-params";

// Rendered for URLs that match the [lang] layout but no page. The language
// itself is a root parameter, so the message can stay monolingual.
export default async function NotFound() {
  const en = (await lang()) === "en";
  return (
    <main className="wrap lost-page">
      <section aria-labelledby="lost-title">
        <p className="lost-code" aria-hidden="true">
          404
        </p>
        <h1 id="lost-title">
          {en
            ? "This page was not found in PajouhNama."
            : "این صفحه در پژوه‌نما یافت نشد."}
        </h1>
        <p>
          {en
            ? "The address may be mistyped or the page may have moved. You can search the opportunities instead."
            : "ممکن است نشانی اشتباه وارد شده باشد یا صفحه جابه‌جا شده باشد. می‌توانید جست‌وجوی فرصت‌ها را ادامه دهید."}
        </p>
        <div className="tags">
          <a className="primary" href={`/${en ? "en" : "fa"}`}>
            {en ? "Homepage" : "صفحه اصلی"}
          </a>
          <a className="outline" href={`/${en ? "en" : "fa"}#results`}>
            {en ? "Browse opportunities" : "فهرست فرصت‌ها"}
          </a>
          <a className="outline" href={`/${en ? "en" : "fa"}#country`}>
            {en ? "Countries" : "کشورها"}
          </a>
          <a className="outline" href={`/${en ? "en" : "fa"}#guide`}>
            {en ? "Guide" : "راهنما"}
          </a>
        </div>
      </section>
    </main>
  );
}
