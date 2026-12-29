"use client";

import { useParams } from "next/navigation";
import "../globals.css";
import "../spatial.css";
import "../system.css";
import SpatialEffects from "../SpatialEffects";
import { AuthSession } from "../../components/AuthSession";
import { useEffect } from "react";
import { notFound } from "next/navigation";
export default function Layout({
  children,
}: LayoutProps<"/[lang]">) {
  const params = useParams();
  const lang = typeof params.lang === "string" ? params.lang : "";
  if (!["fa", "en"].includes(lang)) notFound();
  useEffect(() => {
    try {
      document.documentElement.dataset.theme =
        localStorage.getItem("atlas-theme") === "dark" ? "dark" : "light";
    } catch (e) {
      // ignore
    }
  }, []);
  return (
    <html
      lang={lang}
      dir={lang === "fa" ? "rtl" : "ltr"}
      suppressHydrationWarning
    >
      <body>
        <SpatialEffects />
        <AuthSession />
        {children}
      </body>
    </html>
  );
}
