# گزارش استقلال از Metronic — مرحله ۰۸-B2

تاریخ: ۲۹ دسامبر ۲۰۲۶. این گزارش وضعیت استقلال را در پایان **08-B2** ثبت می‌کند. آزمون واقعی محیط مستقل (بدون ZIP، مرجع، مسیر موقت و کش) در **08-C** انجام می‌شود و تا آن زمان نتیجه‌های اجرایی «آزمون‌نشده» هستند. آزمون واقعی محیط مستقل (بدون ZIP، مرجع، مسیر موقت و کش) در **08-C** انجام می‌شود و تا آن زمان نتیجه‌های اجرایی «آزمون‌نشده» هستند.

## ۱. وضعیت‌های این زیرمرحله

```text
METRONIC_SOURCE_DEPENDENCY: NONE
METRONIC_UI_COVERAGE: PARTIAL
INDEPENDENT_BUILD: NOT_TESTED
INDEPENDENT_RUNTIME: NOT_TESTED
LICENSE_STATUS: PENDING
ZIP_REMOVAL_READY: NO
```

به‌روزرسانی در 08-B2: ۲۲ فایل منتقل‌شده و آزمون شده‌اند. ۵ وابستگی نصب شده‌اند. typecheck → ۰ خطا، lint → ۰ error ۱۱ warning، build → Compiled successfully. Design Preview با DataGrid تعاملی تکمیل شد. جزئیات در `metronic-integration-validation.md`.

توضیح دقیق هر وضعیت:

- **METRONIC_SOURCE_DEPENDENCY: NONE** — بر پایه **اسکن ایستای** سورس فعلی، تنظیمات و اسکریپت‌ها. آزمون اجرایی/شبکه‌ای (Asset URLها، importهای پویا، build مستقل) انجام نشده و در 08-C می‌شود. اگر در 08-B وابستگی جدیدی اضافه شود، اسکن تکرار می‌شود.
- **METRONIC_UI_COVERAGE: PARTIAL** — ۲۶ جزء A موجود؛ ۱۹+ فایل برنامه‌ریزی‌شده در 08-B هنوز منتقل نشده‌اند؛ چند قابلیت نیازمند توسعه اختصاصی‌اند (بخش باقی‌مانده‌ها).
- **INDEPENDENT_BUILD: NOT_TESTED** — آزمون ساخت در محیط مستقل انجام نشده. در وضعیت فعلی پروژه، `npm run typecheck` و `npm run build` به‌دلیل **۲ خطای قدیمی خارج از محدوده** در `src/app/[lang]/layout.tsx` (خط ۱۴: TS2345، خط ۲۵: TS2322) FAIL هستند؛ Compile بیلد موفق است. این خطاها پنهان یا رفع نمی‌شوند.
- **INDEPENDENT_RUNTIME: NOT_TESTED** — اجرای محیط مستقل بدون ZIP/مرجع/کش انجام نشده است.
- **LICENSE_STATUS: PENDING** — هیچ‌یک از چهار آرشیو فایل `LICENSE` ندارد؛ تأیید مالک لازم است (بخش ۳).
- **ZIP_REMOVAL_READY: NO** — انتقال 08-B انجام نشده، استقلال در 08-C اثبات نشده، مجوز باز است و بیلد مستقل سبز نیست.

## ۲. اسکن ایستای انجام‌شده در 08-A

دامنه: `src/`، `package.json`، `next.config.ts`، `tsconfig.json`، `postcss.config.mjs`، `scripts/`، `.gitignore`، `.dockerignore` و مستندات (برای تفکیک ارجاع تاریخی از وابستگی اجرایی).

| الگو/منبع | نتیجه در سورس اجرایی و تنظیمات |
| --- | --- |
| `gitira-design-reference` | یافت نشد |
| نام پوشه/بسته‌های `react-demos`، `react-concepts`، `react-starter-kit`، `html-starter-kit` | یافت نشد |
| نام چهار فایل ZIP Metronic | فقط در `.gitignore` و `.dockerignore` (الگوهای مستثنا‌سازی)؛ در سورس/تنظیمات/اسکریپت‌ها یافت نشد |
| مسیرهای مطلق Windows/Linux (`E:\`، `C:\`، `/Users/`، …) | یافت نشد |
| مسیر موقت استخراج (`phase08-audit`، `%TEMP%`) | در پروژه یافت نشد؛ فقط در پوشه موقت سیستم خارج از پروژه |
| aliasهای قالب (`@/components/ui/`، `@/lib/utils`، `@/hooks/`، `@/providers/`، `@/config/`) | در سورس پروژه یافت نشد (همه به `@/components/admin/metronic/...` و `@/lib/admin/utils` نگاشت شده‌اند) |
| وابستگی‌های ممنوع قالب (`next-auth`، `prisma`، `@aws-sdk`، `motion`، `framer-motion`، `@remixicon`، `apexcharts`، `vaul`، `next-themes`، `react-aria-components` و…) در `src/` | یافت نشد؛ تنها ارجاع، توضیح متنی در کامنت `sonner.tsx` درباره حذف `next-themes` است |
| `file-upload.tsx` صفر بایت یا placeholder | در پروژه یافت نشد (جزء هنوز منتقل نشده) |
| کتابخانه‌های `package.json` فعلی | فقط بسته‌های مصوب مراحل ۰۵/۰۶ + بسته‌های اصلی پروژه؛ هیچ وابستگی Metronic جدیدی در 08-A اضافه نشد |
| ZIPها در Git/Docker | `.gitignore` و `.dockerignore` از قبل هر چهار ZIP را مستثنا می‌کنند؛ نیازی به تغییر نبود |

نکته: اجزای ۲۶گانه موجود در `src/components/admin/metronic/ui/` نسخه اقتباس‌شده‌ای از سورس تجاری Metronic هستند که با اجازه مراحل ۰۶/۰۷ در خود مخزن پروژه زندگی می‌کنند. این «سورس اقتباس‌شده محصول» است، نه وابستگی اجرایی به ZIP یا مسیر مرجع؛ اما وضعیت مجوز نگهداری آن در مخزن همچنان PENDING است.

## ۳. وضعیت مجوز

- هیچ‌یک از چهار آرشیو `LICENSE` ندارد. بسته HTML فقط `SUPPORT-SUBSCRIPTION.txt` (توضیح ابزار Composer) و `CHANGELOG.md` دارد که مجوز انتشار نیست.
- وجود ZIP در ریشه یا پوشه مرجع، مجوز انتشار/انتقال سورس تجاری را اثبات نمی‌کند.
- تفکیک لازم: «استفاده در محصول نهایی» با «انتشار مجدد سورس قالب در مخزن عمومی» متفاوت است. عمومی/خصوصی بودن مخزن بدون شواهد قطعی اعلام نمی‌شود؛ مالک باید تأیید کند.
- تصمیم‌های موردنیاز مالک در `metronic-remaining-gaps.md` فهرست شده است. تا تعیین‌تکلیف، سورس تجاری در فایل مستندات عمومی، `public`، آرشیو جایگزین یا پشتیبان قابل انتشار قرار نمی‌گیرد.

## ۴. وضعیت baseline پروژه (ثبت‌شده، بدون تغییر)

| بررسی | نتیجه در 08-A | توضیح |
| --- | --- | --- |
| `npm run typecheck` | FAIL (exit 2) | ۲ خطای قدیمی `src/app/[lang]/layout.tsx(14,30) TS2345` و `(25,7) TS2322`؛ صفر خطای جدید |
| `npm run lint` | PASS (exit 0) | ۰ error، ۶ warning قدیمی (SecurityClient، SettingsClient، FoldersContent) |
| `npm run build` | BLOCKED (TypeScript) | Compile موفق؛ توقف در همان ۲ خطای قدیمی (نتیجه اجرای مرحله ۰۵/۰۷؛ در 08-A بیلد دوباره اجرا نشد) |
| تغییرات ثبت‌نشده کاربر | حفظ شد | `M src/app/[lang]/layout.tsx`، `M src/app/[lang]/workspace/layout.tsx`، `?? src/app/system.css` — دست‌نخورده |
| تغییرات 08-A | فقط مستندات `docs/admin/` | هیچ فایل اجرایی، CSS، manifest، lockfile یا ZIP تغییر نکرد |

## ۵. آزمون‌های لازم برای اثبات استقلال (08-C)

1. تهیه کپی موقت از پروژه در مسیر خارج از پوشه اصلی، **بدون** چهار ZIP، **بدون** `../gitira-design-reference` در دسترس، بدون پوشه `phase08-audit`، بدون `.next`، `node_modules` و کش‌های قبلی.
2. نصب وابستگی‌ها فقط با مجوز قبلی مالک (`npm ci` از lockfile) در محیط موقت.
3. `npm run typecheck`، `npm run lint`، `npm run build`؛ انتظار: صفر خطای جدید؛ رفع ۲ خطای قدیمی نیازمند تصمیم مالک است وگرنه نتیجه BLOCKED ثبت می‌شود.
4. اجرا با `npm run start`/`next start` و آزمون مسیرهای عمومی، ورود، Workspace، پوسته مدیریت و مسیر `admin-design-preview` (باید در production 404 باشد)؛ بررسی Assetها، پورتال‌ها، RTL/LTR و تم.
5. اسکن مجدد همه الگوهای ممنوع در کپی مستقل و بررسی شبکه (بدون درخواست به مسیرهای مرجع/خارجی).
6. فایل‌های ZIP اصلی مالک حذف یا جابه‌جا نمی‌شوند.

## ۶. شرایط اعلام `ZIP_REMOVAL_READY: YES`

فقط پس از: تأیید مجوز، اجرای 08-B، موفقیت آزمون‌های واقعی 08-C (شامل بیلد مستقل و اجرای مستقل PASS)، نبود وابستگی ضروری حل‌نشده و نبود ابهام مجوز. در 08-A هیچ‌یک از این شروط برقرار نیست.
