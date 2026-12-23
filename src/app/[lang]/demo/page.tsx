import { redirect } from "next/navigation";

// The old mock showcase route is retired: production pages use real API data.
export default async function Page({ params }: PageProps<"/[lang]/demo">) {
  const { lang } = await params;
  redirect(`/${lang}`);
}
