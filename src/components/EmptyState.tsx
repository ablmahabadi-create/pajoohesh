import Link from "next/link";
import { Compass } from "lucide-react";
import { tr } from "@/app/catalog";

/**
 * Shared empty-state block: an honest "nothing here yet" message with one
 * clear next action. Used across workspace and list pages.
 */
export function EmptyState({
  lang,
  title,
  description,
  resetUrl,
  resetText,
}: {
  lang: string;
  title: string;
  description?: string;
  resetUrl?: string;
  resetText?: string;
}) {
  const en = lang === "en";
  const t = tr(en);
  return (
    <section className="notice empty" role="status">
      <strong>
        <Compass size={17} aria-hidden="true" /> {title}
      </strong>
      {description && <p>{description}</p>}
      {resetUrl && resetText && (
        <div className="actions">
          <Link className="outline" href={resetUrl}>
            {resetText}
          </Link>
        </div>
      )}
    </section>
  );
}
