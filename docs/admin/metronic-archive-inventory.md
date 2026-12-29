# موجودی آرشیوهای Metronic — مرحله ۰۸-A

تاریخ بررسی: ۲۹ دسامبر ۲۰۲۶. این سند فقط نتیجه بررسی واقعی آرشیوهای موجود در ریشه پروژه (`E:\project\PajouhNama`) است. هیچ فایل ZIP تغییر، جابه‌جا یا حذف نشد و هیچ اسکریپت، نصب یا دستور داخل قالب اجرا نشد.

## روش بررسی

- فایل‌های ZIP ریشه پروژه با SHA-256 هش شدند و با نسخه‌های `../gitira-design-reference/archives/` مقایسه شدند: هر چهار هش یکسان است.
- سالم‌بودن هر چهار آرشیو با آزمون CRC (`zipfile.testzip`) بررسی شد: هر چهار **OK**.
- بررسی ساختار و importها روی استخراج امن در پوشه موقت سیستم (`%TEMP%\phase08-audit`) انجام شد؛ فقط شاخه `typescript/nextjs` بسته‌های React (بدون `public/`، `node_modules/`، `.next/`، `prisma/` و lockfile) و `src` بسته HTML. این مسیر خارج از پروژه و وارد Git یا Docker build context نمی‌شود.
- بررسی امنیتی آرشیوها: **۰** مسیر absolute/خارج از ریشه (`..`)، **۰** symlink، **۰** آرشیو رمزگذاری‌شده، **۰** ZIP تودرتو.
- بررسی مسیرهای استخراج: هیچ مسیری خارج از مقصد موقت نوشته نشد؛ هیچ `package.json` قالب نصب یا اجرا نشد.
- `.gitignore` و `.dockerignore` هر چهار ZIP ریشه را از قبل مستثنا کرده‌اند؛ نیازی به تغییر آن‌ها نیست.
- فایل `PajouhNama-before-phase02.zip` در `.backup/` یک نسخه پشتیبان پروژه است، نه آرشیو Metronic، و در این شمارش نیست.

## آرشیوهای شناسایی‌شده

| آرشیو (ریشه پروژه) | حجم | SHA-256 (کوتاه) | ورودی / فایل / پوشه | حجم بازشده | نسخه بسته‌ها | سلامت |
| --- | --- | --- | --- | --- | --- | --- |
| `metronic-tailwind-react-demos.zip` | ۱۲۶٬۰۲۰٬۹۹۳ بایت (~۱۲۰٫۲ مگابایت) | `8ca4e17b…7b38e180d` | ۹٬۲۸۷ / ۸٬۰۲۱ / ۱٬۲۶۶ | ~۱۹۲٫۷ مگابایت | Metronic 9.4.13 | CRC: OK |
| `metronic-tailwind-react-concepts.zip` | ۱۴۹٬۶۸۰٬۹۲۲ بایت (~۱۴۲٫۷ مگابایت) | `a8e20097…f5f248d4f3` | ۷٬۸۴۶ / ۷٬۲۷۱ / ۵۷۵ | ~۱۷۹٫۳ مگابایت | Metronic 9.4.13 | CRC: OK |
| `metronic-tailwind-react-starter-kit.zip` | ۱۱۲٬۵۹۸٬۱۵۹ بایت (~۱۰۷٫۴ مگابایت) | `2e749d6e…27816325` | ۸٬۵۱۴ / ۷٬۸۴۰ / ۶۷۴ | ~۱۳۸٫۰ مگابایت | Metronic 9.4.13 | CRC: OK |
| `metronic-tailwind-html-starter-kit.zip` | ۲۹٬۵۴۷٬۴۰۸ بایت (~۲۸٫۲ مگابایت) | `dbb9cd8b…126fe2c59` | ۱٬۲۷۲ / ۱٬۱۱۶ / ۱۵۶ | ~۵۸٫۹ مگابایت | Metronic 9.4.13 (HTML) | CRC: OK |

> آرشیو `metronic-admin-html-template-main-9.5.1.zip` یا هر ZIP دیگری با نسخه 9.5.x در ریشه یا پوشه مرجع یافت نشد. نسخه واقعی هر چهار بسته **9.4.13** است (از `package.json` خود بسته‌ها، نه از نام فایل یا مستندات).

## نسخه‌های واقعی ثبت‌شده در manifest

| بسته | نام manifest | Next.js | React | Tailwind | TypeScript | سایر نسخه‌های شاخص |
| --- | --- | --- | --- | --- | --- | --- |
| React Demos | `metronic-nextjs` 9.4.13 | 16.1.6 | ^19.2.1 | ^4.1.17 | ^5.8.3 | `@tanstack/react-table` ^8.21.3، `react-hook-form` ^7.58.0، `zod` ^3.25.67، `recharts` 2.15.1، `apexcharts` 4.7.0، `date-fns` ^4.1.0، `react-day-picker` ^9.7.0، `vaul` ^1.1.2، `next-themes` ^0.4.6، `next-auth` ^4.24.11، `prisma` ^6.19.2 |
| React Concepts | `metronic-react-concepts` 9.4.13 | 16.1.6 | ^19.2.1 | ^4.1.17 | ^5.9.2 | `react-hook-form` ^7.62.0، `zod` ^4.1.3، `react-day-picker` ^9.9.0 |
| React Starter Kit | `metronic-react-starter-kit` 9.4.13 | 16.1.6 | ^19.2.1 | ^4.1.17 | ^5.9.3 | `react-hook-form` ^7.68.0، `zod` ^4.1.13 |
| HTML Starter Kit | `metronic-tailwind-html` 9.4.13 | — | — | ^4.1.10 | ^5.8.3 | `apexcharts` ^4.7.0 |

هر سه بسته React دو شاخه `typescript/` و `javascript/` دارند و هر شاخه دو نسخه `nextjs/` و `vite/`. بررسی این مرحله بر `typescript/nextjs` تمرکز دارد؛ `javascript/*` و `vite/*` از نظر ساختار تکراری‌اند و در انتقال استفاده نمی‌شوند.

## ساختار داخلی (`typescript/nextjs`)

### React Demos — ۱٬۹۸۵ فایل

| بخش | تعداد | توضیح |
| --- | --- | --- |
| `components/ui` | ۷۸ | ۷۷ فایل غیرخالی + `file-upload.tsx` صفر بایت |
| `components/common` | ۹ | container، content، content-loader، screen-loader، toolbar، confirm-dismiss-dialog، icons، coming-soon-toast، recaptcha-popover |
| `components/keenicons` | ۴۰ | فونت و CSS چهار سبک KeenIcons (outline/filled/duotone/solid) |
| `components/examples` | ۲ | نمونه i18n |
| `app/components/partials` | ۱۳۳ | activities، cards، common، dialogs، dropdown-menu، mega-menu، navbar، topbar/notifications |
| `app/components/layouts` | ۱۰۰ | ده Layout (`demo1` تا `demo10`) + registry |
| `hooks` | ۱۱ | `use-file-upload`، `use-copy-to-clipboard`، `use-mobile`، `use-scroll-position`، `use-viewport`، `use-slider-input`، `use-mounted`، `use-body-class`، `use-menu`، `use-recaptcha-v2`، `useTranslation` |
| `lib` | ۱۲ | `utils`، `helpers`، `dom`، `storage`، `demo-id` + `api`، `db`، `prisma`، `s3-client`، `s3-upload`، `recaptcha`، `post-auth-redirect` |
| `providers` | ۷ | auth، i18n، modules، query، settings، theme، tooltips (وابسته به قالب) |
| `config` | ۴ | `general.config`، `menu.config`، `settings.config`، `types` |
| `types` | ۲ | `next-auth.d.ts`، `nodemailer.d.ts` |
| `css` | ۸ | `styles.css`، `config.reui.css`، `demos/demo1.css` و component CSSها |
| `i18n` | ۸ | پیام‌ها و config ترجمه قالب |
| `services` / `prisma` | ۲ / ۸ | سرویس‌ها و اسکیمای دمو (ممنوع برای انتقال) |
| `public` | ۹۷۹ | `media/app` ۲۱، `avatars` ۴۰، `banners` ۲، `brand-logos` ۱۴۷، `file-types` ۳۳، `flags` ۲۶۱ (+ پوشه تکراری `flags copy` ۲۶۱)، `illustrations` ۵۶، `images` ۱۰۴، `products` ۳۵، `store` ۱۶، `ui` ۲، `favicon.ico` ۱ |
| صفحات `app/**/page.tsx` | ۱۰۵ | دموهای محافظت‌شده و احراز هویت؛ همه نمونه و وابسته به داده ساختگی/NextAuth/Prisma |

### React Concepts — ۱٬۴۸۸ فایل

| بخش | تعداد | توضیح |
| --- | --- | --- |
| `components/ui` | ۹۶ | ۷۸ نام مشترک با Demos (۷۶ فایل با تفاوت عمدتاً قالب‌بندی/چیدمان import؛ ۲ فایل کاملاً یکسان) + ۱۸ فایل اختصاصی: `rating.tsx` و ۱۷ فایل زیر `ui/calendar/` |
| `components/layouts` | ۱۵۹ | `ai` ۲۰، `calendar` ۱۱، `crm` ۲۲، `mail` ۳۱، `real-estate` ۱۷، `store-inventory` ۳۹، `todo` ۱۹ |
| `components` (ریشه) | ۲ | `avatar-group.tsx`، `screen-loader.tsx` |
| `hooks` | ۸ | همان hookهای عمومی قالب (بدون `use-file-upload`) |
| `lib` / `styles` | ۲ / ۳ | `helpers`، `utils`؛ `globals.css`، `config.metronic.css`، `demo1.css` |
| `public` | ۹۴۰ | دارایی‌های نمونه |
| ماژول‌های `app` | ۲۶۵ فایل، ۵۱ صفحه | `ai` ۲۰، `calendar` ۲، `crm` ۶۹، `mail` ۵، `real-estate` ۲۲، `store-inventory` ۱۰۰، `todo` ۴۳، `api/health` ۱، root ۲ |
| mock / services | ۳۱+ فایل | `app/*/mock/*` و `app/todo/services/*` — داده و سرویس ساختگی، ممنوع برای انتقال |

### React Starter Kit — ۱٬۷۹۴ فایل

| بخش | تعداد | توضیح |
| --- | --- | --- |
| `components/ui` | ۷۷ | **همه ۷۷ فایل بایت‌به‌بایت با Demos یکسان‌اند** (زیرمجموعه Demos؛ `skeleton-with-pattern.tsx` را ندارد) |
| `components/layouts` | ۵۷۷ | ۲۷+ layout جایگزین (`layout-1` تا `layout-30` و configهای آن‌ها)؛ برای Gitira لازم نیست |
| `hooks` / `lib` / `styles` | ۸ / ۳ / ۸ | عمومی و تکراری |
| `config` | ۳۲ | config چیدمان‌ها و منوهای نمونه |
| `public` | ۹۹۳ | دارایی‌های نمونه |
| صفحات | ۴۰ | نمونه |

### HTML Starter Kit — ۱٬۱۱۶ فایل

| بخش | تعداد | توضیح |
| --- | --- | --- |
| `src` | ۹۲ | `core` (کامپوننت‌های JS: menu، dropzone، date-picker، sortable، color-picker)، `css` (شامل `datatables-net.css`، `fullcalendar.css`، `dropzone.css`)، `vendors/keenicons` (چهار سبک فونت)، `app` (اسکریپت دموها) |
| `dist/html` | ۱۸ | ۱۸ صفحه HTML خروجی نمونه |
| `dist/assets` | ۹۹۴ | دارایی‌های خروجی (تصاویر، فونت، JS/CSS) |
| ریشه | چند فایل | `package.json`، `CHANGELOG.md`، `SUPPORT-SUBSCRIPTION.txt`، configها |

برای Gitira فقط **مرجع بصری/رفتاری** (مثلاً الگوی dropzone، date-picker، sortable، datatable) استفاده می‌شود؛ هیچ JS/CSS/asset آن منتقل نمی‌شود.

## فایل‌های صفر بایت (ناقص)

| آرشیو | فایل‌های صفر بایت |
| --- | --- |
| Demos (۷) | `typescript/nextjs/components/ui/file-upload.tsx`، `typescript/vite/src/components/ui/file-upload.tsx`، `javascript/nextjs/components/ui/file-upload.jsx`، `javascript/vite/src/components/ui/file-upload.jsx`، `public/media/ui/empty-avatar.svg` (دو نسخه TS/JS)، `javascript/nextjs/types/nodemailer.d.js` |
| Concepts (۱۱) | `typescript/nextjs/components/ui/file-upload.tsx`، `typescript/vite/src/components/ui/file-upload.tsx`، `javascript/*/components/ui/file-upload.jsx` (دو نسخه)، `typescript/vite/src/types.ts`، `typescript/vite/src/crm/types/file.ts`، `typescript/nextjs/app/crm/types/file.ts` (و معادل JS)، `public/media/ui/empty-avatar.svg` (دو نسخه) |
| Starter (۶) | `typescript/nextjs/components/ui/file-upload.tsx`، `typescript/vite/src/components/ui/file-upload.tsx`، `javascript/*/components/ui/file-upload.jsx` (دو نسخه)، `public/media/ui/empty-avatar.svg` (دو نسخه) |
| HTML (۰) | — |

نتیجه: **هیچ نسخه سالمی از `components/ui/file-upload.tsx` در هیچ آرشیوی وجود ندارد.** این جزء برای Gitira باید مستقل پیاده‌سازی شود (بر پایه hook واقعی `hooks/use-file-upload.ts`).

## مجوز و فایل‌های حقوقی

- در هیچ‌یک از چهار آرشیو فایل `LICENSE` / `LICENSE.md` یافت نشد.
- فقط بسته HTML دارای `SUPPORT-SUBSCRIPTION.txt` و `CHANGELOG.md` است. محتوای `SUPPORT-SUBSCRIPTION.txt` صرفاً توضیح `dist/html` و ابزار Metronic Composer است و **اعطای مجوز انتشار یا انتقال سورس محسوب نمی‌شود**.
- `README.md` بسته‌های React به `docs.keenthemes.com/metronic-nextjs` و ReUI ارجاع می‌دهد و نصب با `--force` و Prisma را پیشنهاد می‌کند (اجرای آن‌ها در Gitira ممنوع است).
- نتیجه: وضعیت مجوز **PENDING** است. تأیید مالک درباره دامنه استفاده در محصول، نگهداری در مخزن (عمومی/خصوصی) و انتشار سورخ اقتباسی لازم است. تا آن زمان هیچ سورس تجاری به مخزن عمومی، مستندات عمومی یا پشتیبان قابل انتشار اضافه نمی‌شود.

## انطباق با تصمیم‌های قبلی

- نسخه ثبت‌شده قبلی (`9.4.13`) و مسیرهای مرجع با آرشیوهای ریشه یکسان است؛ هش هر چهار آرشیو با `../gitira-design-reference/archives/` برابر است.
- شمارش پیشین «۷۸ فایل UI» برای Demos درست بود؛ Concepts **۹۶** و Starter **۷۷** (تکراری کامل Demos) دارد. در مجموع **۹۶ فایل UI یکتا** (شامل یک فایل خراب) در سه بسته React وجود دارد.
- هیچ وابستگی یا فایل جدیدی در این زیرمرحله وارد پروژه نشد.
