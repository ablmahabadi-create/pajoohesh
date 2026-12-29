# مسیرهای مرجع Metronic برای گیتیرا

این فایل صرفاً محل منابع مرجع را ثبت می‌کند. هیچ‌یک از بسته‌ها نصب یا اجرا نشده و سورس قالب وارد کد محصول نشده است.

## ریشه‌ها

- پروژه اصلی: `E:\project\PajouhNama`
- پوشه مستقل مرجع: `E:\project\gitira-design-reference`؛ نسبت به ریشه پروژه: `../gitira-design-reference/`
- نسخه‌های سالم ZIP: `../gitira-design-reference/archives/`
- مستندات انتخاب‌شده: `../gitira-design-reference/metronic/documentation/`
- پوشه گزارش مرجع: `../gitira-design-reference/reports/`

مسیرهای نسبی بالا نسبت به ریشه پروژه هستند و در صورتی معتبرند که دو پوشه پروژه و مرجع در کنار هم باقی بمانند.

## بسته‌های استخراج‌شده

| آرشیو | وضعیت | مسیر نسبت به ریشه پروژه | نسخه بسته |
| --- | --- | --- | --- |
| `metronic-tailwind-react-demos.zip` | React، TypeScript و Next.js استخراج شد | `../gitira-design-reference/metronic/react-demos/nextjs/` | 9.4.13 |
| `metronic-tailwind-react-concepts.zip` | React، TypeScript و Next.js استخراج شد | `../gitira-design-reference/metronic/react-concepts/nextjs/` | 9.4.13 |
| `metronic-tailwind-react-starter-kit.zip` | React، TypeScript و Next.js استخراج شد | `../gitira-design-reference/metronic/react-starter-kit/nextjs/` | 9.4.13 |
| `metronic-tailwind-html-starter-kit.zip` | بسته HTML استخراج شد؛ `dist/html` حفظ شده است | `../gitira-design-reference/metronic/html-starter-kit/` | 9.4.13 |

در هر سه بسته React فایل `package.json` مستقیماً در پوشه `nextjs` قرار دارد و نسخه واقعی Next.js در آن `16.1.6` است. نسخه پروژه گیتیرا `16.4.6` است؛ پیش از استفاده از نمونه‌ها، تفاوت نسخه‌ها و وابستگی‌ها باید بررسی شود.

فایل‌های ZIP دیگری با نام `metronic-admin-html-template-main-9.5.1.zip` و `zip_contents.txt` در ریشه پروژه یافت نشدند. هیچ ZIP تودرتویی در چهار آرشیو شناسایی نشد.

## مستندات و پیشنهاد استفاده

راهنماهای `README.md` هر بسته در محل استخراج آن و نسخه‌هایی از آن‌ها در پوشه `metronic/documentation/` موجود است. فایل‌های `documentation.html` به منابع خارجی اشاره می‌کنند و مستندات کامل آفلاین نیستند؛ هیچ پیوندی دانلود یا اجرا نشده است. راهنمای React به Next.js 15.3.x اشاره می‌کند، اما نسخه ثبت‌شده در `package.json` برابر 16.1.6 است؛ برای تشخیص نسخه بسته به فایل `package.json` اتکا شده است.

مرجع پیشنهادی برای بررسی ساختار و ظاهر پنل، `react-demos/nextjs` است؛ `react-starter-kit/nextjs` برای بررسی ساختار اولیه و `react-concepts/nextjs` برای ایده‌های تکمیلی در دسترس‌اند. این منابع به‌تنهایی مجوز افزودن وابستگی، تغییر احراز هویت یا کپی‌کردن کد به پروژه را ایجاد نمی‌کنند.

## محافظت از پروژه

- چهار ZIP اصلی در ریشه پروژه حفظ و با الگوی اختصاصی از Git و زمینه ساخت Docker ریشه مستثنا شدند.
- پوشه مرجع خارج از پروژه است و در نتیجه در بررسی TypeScript و ESLint، اسکن Tailwind و ساخت برنامه پروژه قرار ندارد.
- از نسخه‌های React فقط شاخه TypeScript و Next.js استخراج شد. پوشه‌های وابستگی، خروجی ساخت React و Git، فایل‌های محیطی، کلیدها و `.npmrc` استخراج نشدند.
- هر نسخه کپی‌شده ZIP با SHA-256 با فایل اصلی مقایسه شد. محتوای قالب نصب یا اجرا نشد.

## به‌روزرسانی مرحله ۰۸-A (۲۰۲۶-۱۲-۲۹)

- منبع ممیزی 08-A، چهار ZIP ریشه پروژه است (نسخه 9.4.13 هر چهار؛ CRC سالم؛ SHA-256 یکسان با `../gitira-design-reference/archives/`؛ بدون ZIP تودرتو/رمز/مسیر ناامن/symlink). پوشه مرجع خارجی فقط برای مقایسه هش استفاده شد.
- استخراج امن ممیزی در پوشه موقت سیستم (`C:\Users\royan\AppData\Local\Temp\phase08-audit\src\{demos,concepts,starter,html}`) و اسکریپت‌ها/لاگ‌ها در همان پوشه موقت است؛ هیچ‌کدام داخل پروژه، Git یا Docker build context نیستند. `public/`، `node_modules/`، `.next/`، `prisma/` و lockfileهای قالب استخراج نشدند و هیچ اسکریپت/نصب قالب اجرا نشد.
- `.gitignore` و `.dockerignore` از قبل هر چهار ZIP را مستثنا می‌کنند؛ نیازی به تغییر نبود. هیچ فایل ZIP تغییر، جابه‌جا یا حذف نشد.
- در هیچ آرشیوی `LICENSE` وجود ندارد؛ `SUPPORT-SUBSCRIPTION.txt` و `CHANGELOG.md` فقط در بسته HTML هستند و مجوز محسوب نمی‌شوند → `LICENSE_STATUS: PENDING`.
- اسناد مرتبط: `metronic-archive-inventory.md`، `metronic-extraction-manifest.md`، `metronic-independence-report.md`، `metronic-remaining-gaps.md`.
