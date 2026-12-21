"use client";
import { useParams } from "next/navigation";
export default function ErrorView({ reset }: { reset: () => void }) {
  const en = useParams().lang === "en";
  return (
    <main className="wrap">
      <section role="alert">
        <h1>{en ? "Unable to display this page" : "نمایش صفحه ممکن نشد"}</h1>
        <button className="primary" onClick={reset}>
          {en ? "Retry" : "تلاش دوباره"}
        </button>
      </section>
    </main>
  );
}
