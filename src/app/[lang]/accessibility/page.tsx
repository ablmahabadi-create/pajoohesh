import { ContentPage, contentMetadata } from "@/components/ContentPage";

export const metadata = contentMetadata("accessibility");

export default async function AccessibilityPage({ params }: PageProps<"/[lang]/accessibility">) {
  const { lang } = await params;
  return <ContentPage lang={lang} slug="accessibility" />;
}
