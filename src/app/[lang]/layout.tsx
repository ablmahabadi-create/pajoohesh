"use client";

import React from "react";
import "../globals.css";
import "../spatial.css";
import SpatialEffects from "../SpatialEffects";
import { AuthSession } from "../../components/AuthSession";
import { useEffect } from "react";
import { notFound } from "next/navigation";
export default function Layout({
  children,
  params,
}: LayoutProps<"/[lang]">) {
  const lang = React.use(params).lang;
  if (!["fa", "en"].includes(lang)) notFound();
  useEffect(() => {
    try {
      document.documentElement.dataset.theme =
        localStorage.getItem("atlas-theme") || "system";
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
