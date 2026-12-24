import { ContentPage, contentMetadata } from "@/components/ContentPage";

export const metadata = contentMetadata("methodology");

export default async function MethodologyPage({ params }: PageProps<"/[lang]/methodology">) {
  const { lang } = await params;
  return <ContentPage lang={lang} slug="methodology" />;
}
