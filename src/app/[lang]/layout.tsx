import "../globals.css";
import "../spatial.css";
import "../daybreak.css";
import "../mechanical.css";
import SpatialEffects from "../SpatialEffects";
import { AuthSession } from "../../components/AuthSession";
import { notFound } from "next/navigation";
export default async function Layout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!["fa", "en"].includes(lang)) notFound();
  return (
    <html
      lang={lang}
      dir={lang === "fa" ? "rtl" : "ltr"}
      suppressHydrationWarning
    >
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{document.documentElement.dataset.theme=localStorage.getItem('atlas-theme')||'system'}catch{}`,
          }}
        />
        <SpatialEffects />
        <AuthSession />
        {children}
      </body>
    </html>
  );
}
