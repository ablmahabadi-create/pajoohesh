"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { makeT } from "@/lib/discovery";

/** Returns to the previous results URL (with its filters and scroll) or the list. */
export function BackLink({ lang, fallback }: { lang: string; fallback: string }) {
  const router = useRouter();
  const en = lang === "en";
  const t = makeT(en);
  const Icon = en ? ArrowLeft : ArrowRight;
  return (
    <button
      type="button"
      className="outline sm back-link"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push(fallback);
      }}
    >
      <Icon size={15} aria-hidden="true" />
      {t("بازگشت به نتایج|Back to results")}
    </button>
  );
}
