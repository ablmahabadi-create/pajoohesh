# گزارش نصب وابستگی‌های Metronic — مرحله ۰۵

تاریخ: ۲۰۲۶-۱۲-۲۸. محدوده: نصب کنترل‌شده وابستگی‌های مرحله نخست ادغام. هیچ صفحه‌ای بازطراحی نشد، هیچ کامپوننتی منتقل نشد، هیچ CSS یا API تغییر نکرد.

## وضعیت اولیه (پیش از نصب)

- Node.js: `v25.5.0`؛ npm: `11.8.0`؛ Package Manager: npm؛ Lockfile: `package-lock.json`.
- نسخه‌های اصلی پروژه: Next `16.4.6`، React `19.2.6`، React DOM `19.2.6`، TypeScript `5.9.3`، Tailwind CSS `4.1.17`، lucide-react `1.94.0`، eslint-config-next `16.4.6`.
- Scripts واقعی: `dev`، `build`، `start`، `lint`، `typecheck`، `test:browser`.
- `git status` پیش از تغییر: سه فایل مستندات مرحله قبل به‌صورت محلی تغییر یافته بودند (`docs/admin/admin-api-catalog.md`، `docs/admin/admin-permission-matrix.md`، `docs/admin/implementation-status.md`). این تغییرات دست‌نخورده باقی ماندند.
- بکاپ `package.json` و `package-lock.json` پیش از تغییر در مسیر موقت سیستم نگهداری شد.
- خطاهای قبلی (قبل از نصب):
  - `npm run typecheck`: FAIL با دو خطای موجود در `src/app/[lang]/layout.tsx` (خط ۱۴: TS2345؛ خط ۲۵: TS2322).
  - `npm run lint`: PASS با ۶ warning و ۰ error (در `SecurityClient.tsx`، `SettingsClient.tsx`، `FoldersContent.tsx`).
  - `npm run build`: FAIL در مرحله TypeScript با همان دو خطای `src/app/[lang]/layout.tsx`؛ مرحله Compile موفق بود.

## بسته‌های نصب‌شده

همه بسته‌ها با `--save-exact` و بدون `--force` یا `--legacy-peer-deps` نصب شدند. هر نسخه بر اساس `package-lock.json` مرجع 9.4.13 انتخاب شد.

| نام | نسخه | علت نصب | کامپوننت استفاده‌کننده | نوع | وضعیت سازگاری |
| --- | --- | --- | --- | --- | --- |
| `radix-ui` | 1.4.3 | پایه Slot، Label، Separator، Avatar، Tooltip، DropdownMenu، Dialog، AlertDialog، Accordion، ScrollArea، Select، Checkbox، Switch | Button، Badge، Avatar، Label، Tooltip، Dropdown، Dialog، Alert Dialog، Sheet، Accordion Menu، Scroll Area، Breadcrumb، Input، Select، Checkbox، Switch | مستقیم | peer پذیرفته‌شده: React/DOM 16.8 تا 19؛ بدون install script؛ `npm install` بدون هشدار انجام شد |
| `@radix-ui/react-dialog` | 1.1.15 | import مستقیم نوع `DialogProps` در `command.tsx`؛ این نسخه همان وابستگی داخلی `radix-ui@1.4.3` است | Command | مستقیم (deduped با وابستگی `radix-ui`) | همان peer React/DOM؛ نسخه منطبق با `radix-ui` |
| `class-variance-authority` | 0.7.1 | تعریف variantها | Button، Card، Badge، Input، Label، Avatar، Tooltip، Dialog، Sheet، Alert Dialog، Accordion Menu، Select، Checkbox، Switch، Textarea | مستقیم | بدون peer ثبت‌شده؛ به `clsx` وابسته است؛ بدون install script |
| `clsx` | 2.1.1 | ادغام شرطی کلاس‌ها در `lib/utils.ts` (تابع `cn`) | همه کامپوننت‌های بالا و Class Utilities | مستقیم | بدون peer؛ بدون install script |
| `tailwind-merge` | 3.4.0 | ادغام هوشمند کلاس‌های Tailwind در `cn` | Class Utilities و همه کامپوننت‌های بالا | مستقیم | بدون peer؛ سازگاری عملی با Tailwind 4.1.17 هنوز آزموده نشده |
| `cmdk` | 1.1.1 | پایه کامپوننت Command | Command | مستقیم | peer: React/DOM 18 یا 19؛ React 19.2.6 مجاز است؛ بدون install script |
| `sonner` | 2.0.7 | پایه Toast | Toast | مستقیم | peer: React/DOM 18 یا 19؛ بدون install script |

### وابستگی‌های غیرمستقیم

`npm install` در مجموع ۷۹ بسته اضافه کرد: ۷ بسته مستقیم بالا و ۷۲ بسته غیرمستقیم (عمدتاً بسته‌های `@radix-ui/react-*`، `@floating-ui/*`، `aria-hidden`، `react-remove-scroll` و مشابه). همه از وابستگی‌های رسمی همین هفت بسته هستند.

## بسته‌های بررسی و نصب‌نشده

- `next-themes`: نصب نشد. `sonner.tsx` مرجع از `useTheme` آن استفاده می‌کند، اما طبق تصمیم مستندشده در `metronic-integration-readiness.md` تم گیتیرا از `data-admin-theme` استفاده می‌کند و wrapper Toast در مرحله انتقال باید با تم گیتیرا سازگار شود.
- `vaul` (Drawer)، `react-hook-form` و `@hookform/resolvers` و `zod` (Form)، `@tanstack/react-table` (Data Grid)، `date-fns` و `react-day-picker` و `react-aria-components` (Calendar/Date)، `recharts`/`apexcharts`/`react-apexcharts` (Chart)، `@dnd-kit/*` (Kanban)، `react-i18next`/`i18next`، `@remixicon/react`، `tw-animate-css`: در فهرست نیازمندی این مرحله نبودند یا جایگزین موجود دارند (Lucide برای آیکون) و نصب نشدند.
- بسته‌های ممنوع دمو (Prisma، NextAuth، SDKهای S3/ایمیل، faker، leaflet و غیره) نصب نشدند.
- `lucide-react`، `react`، `react-dom`، `next`: از نسخه موجود پروژه استفاده شد و نسخه‌شان تغییر نکرد.

## بررسی پس از نصب

- `npm install`: موفق؛ `added 79 packages, and audited 454 packages`؛ `found 0 vulnerabilities`؛ بدون استفاده از `--force` یا `--legacy-peer-deps`.
- `npm ls --depth=0`: هر هفت بسته در سطح ریشه دیده می‌شوند؛ peer conflict یا `UNMET` وجود ندارد. دو بسته extraneous (`@emnapi/runtime` و `@img/sharp-wasm32`) از قبل از این مرحله وجود داشتند و مربوط به این نصب نیستند.
- بررسی `package-lock.json`: ۰ بسته حذف‌شده، ۰ بسته با نسخه تغییر‌یافته، ۷۹ بسته اضافه‌شده. نسخه‌های قبلی پروژه تغییر نکرده‌اند.
- `package.json`: فقط هفت وابستگی جدید اضافه شد؛ همچنین npm ترتیب `devDependencies` و قالب‌بندی `engines` را دوباره‌چینی کرد (تغییر محتوایی در نسخه‌ها نبود).
- نسخه‌های اصلی پس از نصب: Next `16.4.6`، React `19.2.6`، React DOM `19.2.6`، TypeScript `5.9.3`، Tailwind CSS `4.1.17`، lucide-react `1.94.0` — بدون تغییر.

### نتایج Type Check، Lint و Build

| بررسی | قبل از نصب | بعد از نصب | نتیجه |
| --- | --- | --- | --- |
| `npm run typecheck` | FAIL — ۲ خطا در `src/app/[lang]/layout.tsx` | FAIL — همان ۲ خطا | خطای جدیدی اضافه نشد |
| `npm run lint` | PASS — ۰ error، ۶ warning | PASS — ۰ error، همان ۶ warning | بدون تغییر |
| `npm run build` | FAIL در TypeScript با همان ۲ خطا؛ Compile موفق | FAIL در TypeScript با همان ۲ خطا؛ Compile موفق (۲۶.۵ ثانیه) | خطای جدیدی اضافه نشد؛ build به دلیل خطای قدیمی همچنان ناقص است |

- خطاهای قدیمی: دو خطای TypeScript در `src/app/[lang]/layout.tsx` (خطوط ۱۴ و ۲۵) که از قبل از این مرحله وجود داشتند و به نصب وابستگی مربوط نیستند. این خطاها در این مرحله رفع نشدند.
- خطاهای جدید ناشی از نصب: مشاهده نشد.
- تست مرورگر اجرا نشد؛ هیچ صفحه‌ای تغییر نکرده است.

## تأیید عدم تغییر محدوده‌های دیگر

- Auth، نشست، نقش‌ها، APIها، تنظیمات بک‌اند، `next.config.ts` و فایل‌های CSS تغییری نکردند.
- هیچ صفحه یا کامپوننتی بازطراحی یا منتقل نشد.
- وابستگی اضافه‌شده‌ای مربوط به دموی Metronic (Prisma، NextAuth، دیتابیس، seed، mock) وارد پروژه نشد.
- تغییرات محلی قبلی کاربر در `docs/admin/admin-api-catalog.md` و `docs/admin/admin-permission-matrix.md` حفظ شد.

## فایل‌های تغییریافته یا ایجادشده

- ایجاد: `docs/admin/metronic-installation-report.md`
- تغییر: `package.json`، `package-lock.json`، `docs/admin/implementation-status.md`

## نیازهای مرحله بعد

- در مرحله انتقال کامپوننت‌ها: سازگارکردن `sonner.tsx` با تم گیتیرا (بدون `next-themes`)؛ آزمون هم‌زمانی `tailwind-merge` با Tailwind 4.1.17؛ تنظیم Portalهای Radix داخل محدوده پنل؛ و بررسی مجوز انتشار سورس تجاری که همچنان باز است.
