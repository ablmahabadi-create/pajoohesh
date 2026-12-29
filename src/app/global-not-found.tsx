import "./globals.css";
import type { Metadata } from "next";

/*
 * This page renders a standalone document outside the [lang] router tree, so
 * next/link (which needs the router context) is unavailable here. Plain <a>
 * is intentional; the navigation lint rule cannot see that.
 */
/* eslint-disable @next/next/no-html-link-for-pages */

export const metadata: Metadata = {
  title: "صفحه پیدا نشد | Page not found",
  description:
    "نشانی موردنظر در گیتیرا موجود نیست.|The requested address does not exist in Gitira.",
};

// Unmatched URLs never reach the [lang] layout, so this page carries its own
// minimal document. Language is picked client-side from the URL prefix.
export default function GlobalNotFound() {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{document.documentElement.dataset.theme=localStorage.getItem('atlas-theme')==='dark'?'dark':'light'}catch{}
if(location.pathname.split('/')[1]==='en'){document.documentElement.lang='en';document.documentElement.dir='ltr'}`,
          }}
        />
        <main className="lost" data-fa="on" data-en="off">
          <div className="wrap lost-card">
            <svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true">
              <path d="M3 12Q14 13 22 22V43Q14 35 3 34Z" fill="#00a38e" />
              <path d="M9 6Q21 9 25 17L19 16L9 11Z" fill="#13c7af" />
              <path d="M45 12Q34 13 26 22V43Q34 35 45 34Z" fill="currentColor" />
              <path
                d="M8 22L19 29L34 14"
                fill="none"
                stroke="white"
                strokeWidth="2.2"
              />
              <circle cx="8" cy="22" r="3" fill="white" />
              <circle cx="34" cy="10" r="5" fill="#00a38e" />
            </svg>
            <p className="lost-code" aria-hidden="true">
              404
            </p>
            <h1 data-fa>این نشانی در گیتیرا یافت نشد.</h1>
            <p className="lost-note" data-fa>
              ممکن است صفحه جابه‌جا شده باشد یا نشانی اشتباه وارد شده باشد. از
              دکمه‌های زیر به صفحه اصلی یا فهرست فرصت‌ها بروید.
            </p>
            <h1 data-en>This address was not found in Gitira.</h1>
            <p className="lost-note" data-en>
              The page may have moved or the address may be mistyped. Use the
              buttons below to reach the homepage or the opportunities list.
            </p>
            <div className="lost-actions">
              <a className="primary" href="/fa" data-fa>
                صفحه اصلی
              </a>
              <a className="outline" href="/fa#results" data-fa>
                فهرست فرصت‌ها
              </a>
              <a className="primary" href="/en" data-en>
                Homepage
              </a>
              <a className="outline" href="/en#results" data-en>
                Browse opportunities
              </a>
            </div>
          </div>
        </main>
        <script
          dangerouslySetInnerHTML={{
            __html: `document.querySelectorAll('.lost').forEach(function(m){
  var en=document.documentElement.lang==='en';
  m.dataset.fa=en?'off':'on';m.dataset.en=en?'on':'off';
});`,
          }}
        />
      </body>
    </html>
  );
}
