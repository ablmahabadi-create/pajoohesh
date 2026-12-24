import { ContentPage, contentMetadata } from "@/components/ContentPage";

export const metadata = contentMetadata("privacy");

export default async function PrivacyPage({ params }: PageProps<"/[lang]/privacy">) {
  const { lang } = await params;
  return <ContentPage lang={lang} slug="privacy" />;
}
