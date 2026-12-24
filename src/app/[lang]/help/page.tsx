import { ContentPage, contentMetadata } from "@/components/ContentPage";

export const metadata = contentMetadata("help");

export default async function HelpPage({ params }: PageProps<"/[lang]/help">) {
  const { lang } = await params;
  return <ContentPage lang={lang} slug="help" />;
}
