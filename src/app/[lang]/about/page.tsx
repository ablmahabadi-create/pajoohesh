import { ContentPage, contentMetadata } from "@/components/ContentPage";

export const metadata = contentMetadata("about");

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  return <ContentPage lang={lang} slug="about" />;
}
