# مانیفست انتقال Metronic — مرحله ۰۸-A (برنامه 08-B)

تاریخ: ۲۹ دسامبر ۲۰۲۶. **وضعیت: 08-B انجام شد.** تمام ۲۲ فایل برنامه‌ریزی‌شده منتقل و آزمون شده‌اند. ۵ وابستگی نصب شده‌اند. جزئیات در `metronic-integration-validation.md`. منشأ همه فایل‌های UI: `metronic-tailwind-react-demos.zip` → `metronic-tailwind-react-demos/typescript/nextjs/` نسخه 9.4.13؛ نسخه Concepts همان اجزا از نظر رفتاری یکسان دیده شد (تفاوت عمدتاً قالب‌بندی).

## اصول انتقال

- ساختار موجود `src/components/admin/metronic/ui/` و `layout/` حفظ می‌شود؛ خانواده‌های جدید در پوشه‌های پیشنهادی بخش ۱۶ ساخته می‌شوند. هیچ فایل موجود جابه‌جا نمی‌شود.
- aliasها: `@/lib/utils` → `@/lib/admin/utils`؛ `@/components/ui/*` → مسیر جدید در `src/components/admin/metronic/*`. هیچ importی از `@/components/ui`، `@/hooks`، `@/providers` یا `@/config` قالب باقی نمی‌ماند.
- هر فایل تعاملی که از context/hook/state استفاده می‌کند `'use client'` می‌گیرد (در منبع برخی فایل‌ها بدون این دستورند چون فقط از والد Client import می‌شوند).
- CSS سراسری قالب، `next-themes`، `next-auth`، Prisma، S3، `motion`، `@remixicon/react` و دارایی‌های نمونه وارد نمی‌شوند.
- متن‌های انگلیسی ثابت (صفحه‌بندی، خالی، انتخاب ردیف، فیلتر) در 08-B دوزبانه/قابل‌تنظیم می‌شوند و در پیش‌نمایش fa/en آزموده می‌شوند.
- هیچ barrel export سنگین ساخته نمی‌شود؛ import مستقیم فایل‌هاست.
- فایل‌های موجود پروژه (۲۶ UI، ۱۳ Layout، `AdminShell`, `navigation.ts`, `portal.ts`, `utils.ts`, `styles/admin/*`) دست‌نخورده می‌مانند مگر رفع اشکال واقعی که در گزارش 08-B ثبت می‌شود.

## فایل‌های مورد انتقال (۲۲ فایل)

### الف) اجزای B — اکنون لازم

| # | منبع (نسبت به `react-demos/typescript/nextjs/`) | مقصد پیشنهادی | علت | وابستگی جدید | تغییرات لازم |
| --- | --- | --- | --- | --- | --- |
| 1 | `components/ui/accordion.tsx` | `src/components/admin/metronic/ui/accordion.tsx` | بخش‌های بازشو | — | importها؛ `'use client'` در صورت نیاز |
| 2 | `components/ui/collapsible.tsx` | `.../ui/collapsible.tsx` | جمع‌شونده‌ها | — | import + `'use client'` |
| 3 | `components/ui/kbd.tsx` | `.../ui/kbd.tsx` | نمایش میان‌بر | — | import |
| 4 | `components/ui/pagination.tsx` | `.../ui/pagination.tsx` | صفحه‌بندی ساده | — | import؛ متن `sr-only` دوزبانه |
| 5 | `components/ui/radio-group.tsx` | `.../ui/radio-group.tsx` | انتخاب تک‌گزینه‌ای | — | import + `'use client'` |
| 6 | `components/ui/slider.tsx` | `.../ui/slider.tsx` | فیلتر بازه عددی | — | import + `'use client'` |
| 7 | `components/ui/stepper.tsx` | `.../ui/stepper.tsx` | wizard ورود گروهی/فرم | — | import؛ بازبینی وابستگی `useEffect` (lint) |
| 8 | `components/ui/table.tsx` | `.../ui/table.tsx` | جدول ساده | — | import |
| 9 | `components/ui/toggle.tsx` | `.../ui/toggle.tsx` | دکمه وضعیت | — | import + `'use client'` |
| 10 | `components/ui/toggle-group.tsx` | `.../ui/toggle-group.tsx` | گروه انتخاب نمایش/فیلتر | — | import؛ مسیر `./toggle` |
| 11 | `components/ui/form.tsx` | `src/components/admin/metronic/forms/form.tsx` | پایه فرم‌ها | `react-hook-form@7.68.0`، `@radix-ui/react-slot@1.2.3` | import؛ مسیر Label؛ `'use client'` (موجود) |
| 12 | `components/ui/data-grid.tsx` | `src/components/admin/metronic/data-grid/data-grid.tsx` | هسته جدول مدیریتی | `@tanstack/react-table@8.21.3` | import؛ `'use client'` (موجود) |
| 13 | `components/ui/data-grid-table.tsx` | `.../data-grid/data-grid-table.tsx` | جدول/skeleton/انتخاب/گسترش | همان | import؛ `'use client'`؛ مسیر checkbox/data-grid؛ بررسی/اصلاح RTL برای pinning |
| 14 | `components/ui/data-grid-column-header.tsx` | `.../data-grid/data-grid-column-header.tsx` | مرتب‌سازی/منوی ستون | همان | import؛ `'use client'`؛ مسیر button/dropdown/data-grid؛ بررسی جهت آیکون‌ها |
| 15 | `components/ui/data-grid-column-filter.tsx` | `.../data-grid/data-grid-column-filter.tsx` | فیلتر faceted | همان | import؛ `'use client'`؛ بومی‌سازی متن‌ها |
| 16 | `components/ui/data-grid-column-visibility.tsx` | `.../data-grid/data-grid-column-visibility.tsx` | نمایش/مخفی‌سازی ستون | همان | import؛ `'use client'` |
| 17 | `components/ui/data-grid-pagination.tsx` | `.../data-grid/data-grid-pagination.tsx` | صفحه‌بندی/اندازه صفحه | همان | import؛ `'use client'`؛ برچسب‌های دوزبانه |

### ب) اجزای C — پایه ماژول‌های آینده

| # | منبع | مقصد پیشنهادی | علت | وابستگی جدید | تغییرات لازم |
| --- | --- | --- | --- | --- | --- |
| 18 | `components/ui/chart.tsx` | `src/components/admin/metronic/charts/chart.tsx` | پایه نمودار (تنها کتابخانه: Recharts) | `recharts@2.15.1` | import؛ تغییر `THEMES.dark` از `.dark` به `[data-admin-theme="dark"]` (تم Gitira)؛ `'use client'` (موجود)؛ فقط import سطح صفحه/پیش‌نمایش |
| 19 | `components/ui/calendar.tsx` | `src/components/admin/metronic/calendar/calendar.tsx` | پایه انتخاب تاریخ میلادی | `react-day-picker@9.12.0` | import (button/ui)؛ `'use client'` (موجود)؛ بررسی سازگاری classNames با 9.12؛ جلالی ندارد |

### ج) Hooks — اکنون/نزدیک

| # | منبع | مقصد پیشنهادی | علت | وابستگی | تغییرات |
| --- | --- | --- | --- | --- | --- |
| 20 | `hooks/use-file-upload.ts` | `src/hooks/admin/use-file-upload.ts` | منطق واقعی آپلود/درگ‌ودراپ برای ورود گروهی و پیوست‌ها | — | import/نوع‌ها؛ پیام‌های خطا در 08-B به شکل قابل ترجمه؛ `'use client'` (موجود) |
| 21 | `hooks/use-copy-to-clipboard.ts` | `src/hooks/admin/use-copy-to-clipboard.ts` | دکمه کپی (شناسه، لینک) | — | حفظ رفتار؛ `'use client'` (موجود) |

### د) بازسازی مستقل (E) — چون منبع خراب است

| # | منبع الگو | مقصد | توضیح |
| --- | --- | --- | --- |
| 22 | `components/ui/file-upload.tsx` (**صفر بایت**) + `hooks/use-file-upload.ts` + `app/(protected)/account/home/settings-plain/components/files-upload.tsx` | `src/components/admin/metronic/forms/file-upload.tsx` | **کپی نمی‌شود**؛ کامپوننت تازه و مستقل نوشته می‌شود: ناحیه کشیدن/رهاکردن با دکمه و input پنهان، فهرست فایل‌ها با آیکون Lucide و اندازه/حذف/پاک‌کردن، خطاهای اعتبارسنجی با `Alert`، پشتیبانی چندفایل/حداکثر حجم/پسوند، `aria-live`، بدون آواتار یا پیشرفت ساختگی و بدون اتصال شبکه/S3. |

**جمع: ۱۹ فایل انتقالی (۱۷ UI + ۲ C) + ۲ hook + ۱ کامپوننت بازسازی‌شده = ۲۲ فایل.**

## تغییرات در فایل‌های موجود (محدود)

| فایل | تغییر پیشنهادی در 08-B |
| --- | --- |
| `src/app/[lang]/admin-design-preview/DesignPreview.tsx` | افزودن نمایش همه اجزای جدید با داده مصنوعی (فقط پیش‌نمایش): جدول با مرتب‌سازی/صفحه‌بندی/فیلتر/انتخاب/مخفی‌سازی ستون، فرم با اعتبارسنجی، RadioGroup، Toggle، Slider، Accordion، Collapsible، Stepper، Table/Pagination، Kbd، FileUpload، Calendar، Chart. حفظ محافظ `NODE_ENV === "production"` در `page.tsx`. |
| `src/styles/admin/metronic.css` / `tokens.css` / `theme.css` | فقط در صورت نیاز واقعی کشف‌شده در آزمون (مثلاً توکن یا selector لازم)؛ همه تغییرات محدود به `[data-gitira-admin]`. `@source "../../components/admin/metronic"` پوشه‌های جدید `data-grid/forms/charts/calendar` را خودکار پوشش می‌دهد. |
| `package.json` / `package-lock.json` | فقط پس از تأیید مالک، نصب دقیق ۵ بسته بخش بعد. |

صفحات داخلی مدیریت و `AdminShell` در 08-B **بازطراحی نمی‌شوند**؛ استفاده از اجزای جدید در صفحات، مرحله‌های بعدی است.

## وابستگی‌های پیشنهادی برای نصب در 08-B (نیازمند تأیید مالک)

| بسته | نسخه پیشنهادی دقیق | نسخه در Demos lock | مجوز | Peer | علت | وابسته به |
| --- | --- | --- | --- | --- | --- | --- |
| `@tanstack/react-table` | 8.21.3 | 8.21.3 | MIT | react, react-dom >=16.8 | هسته Data Grid (اولویت اول) | ۶ فایل data-grid |
| `react-hook-form` | 7.68.0 | 7.68.0 | MIT | react ^16.8–^19 | Form و اعتبارسنجی | `form.tsx` |
| `@radix-ui/react-slot` | 1.2.3 | 1.2.3 | MIT | react ^16.8–^19 | import مستقیم `form.tsx`؛ **از قبل به‌صورت غیرمستقیم در lock پروژه با همین نسخه موجود است**؛ افزودن به‌عنوان direct بدون دانلود/تغییر نسخه | `form.tsx` |
| `recharts` | 2.15.1 | 2.15.1 | MIT | react, react-dom ^16–^19 | تنها کتابخانه نمودار انتخاب‌شده | `chart.tsx` |
| `react-day-picker` | 9.12.0 | 9.12.0 | MIT | react >=16.8، node >=18 | پایه تقویم میلادی | `calendar.tsx` |

دستور پیشنهادی پس از تأیید (بدون `--force`/`--legacy-peer-deps`):

```bash
npm install --save-exact @tanstack/react-table@8.21.3 react-hook-form@7.68.0 @radix-ui/react-slot@1.2.3 recharts@2.15.1 react-day-picker@9.12.0
```

پیش از اجرا، `package.json` و `package-lock.json` نسخه پشتیبان موقت می‌گیرند؛ سپس diff lock بررسی و نسخه‌های Next/React/TypeScript/Tailwind Lucide کنترل می‌شوند، `npm ls` بررسی می‌شود و هیچ تغییر نسخه موجود پذیرفته نمی‌شود.

## وابستگی‌های نصب‌نشده (تصمیم جداگانه/بعدی)

| بسته / نسخه Demos | تصمیم | دلیل |
| --- | --- | --- |
| `@hookform/resolvers@5.2.2`, `zod` (Demos: 3.25.76؛ پروژه: 4.6.7 فقط dev transitive از `eslint-plugin-react-hooks`) | DEFER — نیازمند تصمیم مالک | فرم‌ها با قوانین خود react-hook-form قابل اعتبارسنجی‌اند؛ نصب zod/@hookform/resolvers مستقیم نیاز به بررسی سازگاری zod 4 و تأیید جدا دارد. |
| `date-fns@4.1.0` | DEFER | فقط برای الگوی تقویم رویداد؛ adapter جلالی بعداً می‌تواند از `jalaali-js` موجود استفاده کند. |
| `@dnd-kit/core@6.3.1`, `@dnd-kit/sortable@10.0.0`, `@dnd-kit/modifiers@9.0.0`, `@dnd-kit/utilities@3.2.2` | DEFER | فقط برای Kanban/مرتب‌سازی کشیدنی/DataGrid DnD؛ فعلاً الگو. |
| `react-aria-components@1.13.0` (Apache-2.0) | REJECT (فعلاً) | سنگین، هم‌پوشان با Radio/Slider/Calendar، بدون جلالی. |
| `vaul@1.1.2` | REJECT | Sheet موجود کشوی موبایل را پوشش می‌دهد. |
| `@headless-tree/core@1.5.1` | DEFER | فقط برای Tree آینده (سازمان/رشته). |
| `input-otp@1.4.2` | REJECT | Gitira جریان OTP ندارد. |
| `@remixicon/react@4.7.0` | REJECT | استاندارد Gitira Lucide است. |
| `@tanstack/react-query@5.90.12` | DEFER | `adminFetch` موجود کافی است؛ در صورت نیاز به cache سمت کلاینت تصمیم جدا. |
| `react-resizable-panels@3.0.6` | DEFER | فقط الگوی پنل قابل تغییر اندازه. |
| `embla-carousel-react@8.6.0` | REJECT | نیاز مدیریتی ندارد. |
| `motion` (manifest دموها) | REJECT | انیمیشن‌های تزئینی؛ با CSS محدود مدیریت انجام می‌شود. |
| `apexcharts@4.7.0` + `react-apexcharts@1.7.0` | REJECT | جلوگیری از دو کتابخانه نمودار؛ Recharts انتخاب شد (chart.tsx و ۹ فایل Concepts از Recharts، ۵ صفحه Demos از ApexCharts استفاده می‌کنند). |
| `next-themes@0.4.6` | REJECT | تم Gitira روی `data-admin-theme` است و در `sonner.tsx` جایگزین شده. |
| `tw-animate-css@1.4.0` | REJECT | انیمیشن‌های لازم در `src/styles/admin/metronic.css` هست. |
| `next-auth`, `@auth/core`, `@auth/prisma-adapter`, `@next-auth/prisma-adapter`, `prisma`, `@prisma/client`, `@aws-sdk/client-s3`, `bcrypt`, `nodemailer`, `@faker-js/faker`, `i18next`, `react-i18next`, `next-i18next`, `i18next-browser-languagedetector`, `leaflet`, `react-leaflet`, `react-wrap-balancer`, `react-aspect-ratio`, `@tanstack/react-query-devtools`, `@ianvs/prettier-plugin-sort-imports` | REJECT | وابستگی‌های دمو/قالب یا ممنوع طبق قواعد Gitira. |

## فایل‌هایی که نباید منتقل شوند (خلاصه)

- ۵۹ فایل UI دیگر Demos (۲۴ F + ۸ D + ۱ خراب E + ۲۶ A موجود) و ۱۸ فایل اختصاصی Concepts.
- کل `app/(protected)` و `app/(auth)` و pages دمو (۱۰۵ صفحه Demos، ۵۱ صفحه Concepts، ۴۰ صفحه Starter)، Layoutهای demo2–10، همه partialها (۱۳۳)، providerها، configها، mock/serviceها، prisma، public/media، KeenIcons، CSS و i18n قالب.
- هیچ asset تصویری/آواتار/پرچم/لوگو منتقل نمی‌شود.

## برنامه آزمون 08-B

1. `npm run typecheck` (انتظار: همان ۲ خطای قدیمی `src/app/[lang]/layout.tsx`؛ صفر خطای جدید)، `npm run lint` (۰ error؛ بررسی نبود warning جدید)، `npm run build` (Compile موفق؛ توقف در همان ۲ خطای قدیمی — صادقانه ثبت شود).
2. آزمون مرورگری واقعی در `/[lang]/admin-design-preview` (فقط dev) با داده مصنوعی: fa/en، RTL/LTR، روشن/تیره، عرض‌های 360/390/768/1024/1280/1440/1920، بدون سرریز افقی.
3. DataGrid: مرتب‌سازی، صفحه‌بندی و اندازه صفحه، فیلتر faceted، انتخاب تک/همه ردیف، مخفی‌سازی ستون، جابه‌جایی ستون (منو)، pinning در RTL/LTR، skeleton، حالت خالی، اسکرول افقی داخل جدول، sticky header، کیبورد.
4. Form: تعامل واقعی، نمایش خطا، aria-invalid و پیام.
5. Calendar: انتخاب تاریخ، ناوبری ماه، RTL، سلکتور تم تیره.
6. Chart: رندر، Tooltip، Legend، تم تیره، تغییر اندازه (Resize)، RTL.
7. FileUpload: انتخاب فایل، drag، خطای حجم/نوع، حذف، پاک‌کردن، aria-live.
8. پورتال‌ها (Dialog/Dropdown/Select/Tooltip/Command/DropdownMenu داخل DataGrid) و کشوی موبایل؛ Escape/Focus.
9. کنترل عدم تغییر سایت عمومی `/fa`، صفحه ورود، Workspace و پوسته (اجرای مجدد `qa/admin/phase07/shell-check.mjs` در صورت امکان با توکن تازه).
10. تصاویر در `qa/admin/phase08/` (خارج از Git؛ بدون توکن/اطلاعات حساس).

## پس از 08-B

توقف برای تأیید مالک؛ سپس 08-C (اثبات استقلال در محیط موقت جدا بدون ZIP/مرجع/کش) اجرا می‌شود. `metronic-independence-report.md` در 08-C تکمیل خواهد شد.
