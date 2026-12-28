import { notFound } from "next/navigation";
import { DesignPreview } from "./DesignPreview";
import "@/styles/admin/metronic.css";
import "@/styles/admin/theme.css";
import "@/styles/admin/layout.css";

// Development-only component preview for the admin design system.
// It returns 404 in production builds and is not linked from the site.
export default async function AdminDesignPreviewPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { lang } = await params;
  if (lang !== "fa" && lang !== "en") notFound();
  return <DesignPreview lang={lang} />;
}
