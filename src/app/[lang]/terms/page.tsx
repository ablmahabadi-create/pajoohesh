import { ContentPage, contentMetadata } from "@/components/ContentPage";

export const metadata = contentMetadata("terms");

export default async function TermsPage({ params }: PageProps<"/[lang]/terms">) {
  const { lang } = await params;
  return <ContentPage lang={lang} slug="terms" />;
}
