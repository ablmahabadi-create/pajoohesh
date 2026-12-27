import styles from "../admin.module.css";
import type { Metadata } from "next";
import { LoginPageClient } from "@/components/admin/LoginPageClient";

export const metadata: Metadata = {
  title: "ورود به پنل مدیریت | پژوه‌نما",
  robots: { index: false, follow: false },
};

export default function AdminLoginPage() {
  return (
    <div className={styles.login}>
      <LoginPageClient />
    </div>
  );
}
