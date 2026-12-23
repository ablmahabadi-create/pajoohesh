"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import World from "./world";
import { useAtlas } from "./state";

/** Modal wrapper for the country explorer opened from the hero globe. */
export default function GlobeDialog() {
  const { t, open } = useAtlas();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="wide"
      aria-labelledby="globe-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        open("");
      }}
      onClick={(event) => {
        if (event.target === ref.current) open("");
      }}
    >
      <div className="stack content">
        <div className="line">
          <h2 id="globe-dialog-title">
            {t("کاوش سه‌بعدی جهان پژوهش|Explore the world in 3D")}
          </h2>
          <button
            type="button"
            aria-label={t("بستن|Close")}
            onClick={() => open("")}
          >
            <X />
          </button>
        </div>
        <World />
      </div>
    </dialog>
  );
}
