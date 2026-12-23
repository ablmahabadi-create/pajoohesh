import { notFound, redirect } from "next/navigation";

// Legacy demo detail routes now point to the real atlas pages.
const TARGETS: Record<string, string> = {
  country: "/atlas/countries",
  field: "/atlas/disciplines",
  org: "/atlas/organizations",
};

export default async function LegacyDetail({
  params,
}: PageProps<"/[lang]/[kind]/[id]">) {
  const { lang, kind } = await params;
  const target = TARGETS[kind];
  if (!target) notFound();
  redirect(`/${lang}${target}`);
}
