import type { Metadata } from "next";
import { LoginPageClient } from "@/components/admin/LoginPageClient";

export const metadata: Metadata = {
  title: "ورود به پنل مدیریت | پژوهش‌نامه اطلس مکانیکال",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
      <LoginPageClient />
    </div>
  );
}
