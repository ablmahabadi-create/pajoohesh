"use client";

import { useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";
import { makeT } from "@/lib/discovery";

/** Retry button that re-runs the server fetch for the current URL. */
export function RetryButton({ en }: { en: boolean }) {
  const router = useRouter();
  const t = makeT(en);
  return (
    <button type="button" className="primary" onClick={() => router.refresh()}>
      <RotateCw size={16} aria-hidden="true" />
      {t("تلاش دوباره|Try again")}
    </button>
  );
}
