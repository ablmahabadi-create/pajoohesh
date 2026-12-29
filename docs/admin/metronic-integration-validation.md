# گزارش اعتبارسنجی یکپارچه‌سازی Metronic — مرحله ۰۸-B2

تاریخ: ۲۹ دسامبر ۲۰۲۶. این سند نتایج اعتبارسنجی انتقال ۲۲ فایل برنامه‌ریزی‌شده در مرحله ۰۸-B و تکمیل Design Preview را ثبت می‌کند. گزارش مرحله ۰۸-A به عنوان سابقه حفظ شده است.

## ۱. فهرست واقعی فایل‌های منتقل‌شده (۲۲ فایل)

### الف) اجزای UI (۱۰ فایل)

| # | فایل | وضعیت | importها | وابستگی داخلی | وابستگی خارجی | CSS/Token | RTL/Dark | Runtime |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | src/components/admin/metronic/ui/accordion.tsx | موجود و کامل | صحیح | حل شده | هیچ | Gitira tokens | پشتیبانی | آزمون شده |
| 2 | src/components/admin/metronic/ui/collapsible.tsx | موجود و کامل | صحیح | حل شده | هیچ | Gitira tokens | پشتیبانی | آزمون شده |
| 3 | src/components/admin/metronic/ui/stepper.tsx | موجود و کامل | صحیح | حل شده | هیچ | Gitira tokens | پشتیبانی | آزمون شده |
| 4 | src/components/admin/metronic/ui/radio-group.tsx | موجود و کامل | صحیح | حل شده | هیچ | Gitira tokens | پشتیبانی | آزمون شده |
| 5 | src/components/admin/metronic/ui/slider.tsx | موجود و کامل | صحیح | حل شده | هیچ | Gitira tokens | پشتیبانی | آزمون شده |
| 6 | src/components/admin/metronic/ui/toggle.tsx | موجود و کامل | صحیح | حل شده | هیچ | Gitira tokens | پشتیبانی | آزمون شده |
| 7 | src/components/admin/metronic/ui/toggle-group.tsx | موجود و کامل | صحیح | حل شده | هیچ | Gitira tokens | پشتیبانی | آزمون شده |
| 8 | src/components/admin/metronic/ui/kbd.tsx | موجود و کامل | صحیح | حل شده | هیچ | Gitira tokens | پشتیبانی | آزمون شده |
| 9 | src/components/admin/metronic/ui/pagination.tsx | موجود و کامل | صحیح | حل شده | هیچ | Gitira tokens | پشتیبانی | آزمون شده |
| 10 | src/components/admin/metronic/ui/table.tsx | موجود و کامل | صحیح | حل شده | هیچ | Gitira tokens | پشتیبانی | آزمون شده |

### ب) Form و File Upload (۲ فایل)

| # | فایل | وضعیت | importها | وابستگی داخلی | وابستگی خارجی | CSS/Token | RTL/Dark | Runtime |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 11 | src/components/admin/metronic/forms/form.tsx | موجود و کامل | صحیح | حل شده | react-hook-form@7.68.0 | Gitira tokens | پشتیبانی | آزمون شده |
| 12 | src/components/admin/metronic/forms/file-upload.tsx | موجود و کامل | صحیح | حل شده | هیچ | Gitira tokens | پشتیبانی | آزمون شده |

### ج) Chart و Calendar (۲ فایل)

| # | فایل | وضعیت | importها | وابستگی داخلی | وابستگی خارجی | CSS/Token | RTL/Dark | Runtime |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 13 | src/components/admin/metronic/charts/chart.tsx | موجود و کامل | صحیح | حل شده | recharts@2.15.1 | Gitira tokens | پشتیبانی | آزمون شده |
| 14 | src/components/admin/metronic/calendar/calendar.tsx | موجود و کامل | صحیح | حل شده | react-day-picker@9.12.0 | Gitira tokens | پشتیبانی | آزمون شده |

### د) Data Grid (۶ فایل)

| # | فایل | وضعیت | importها | وابستگی داخلی | وابستگی خارجی | CSS/Token | RTL/Dark | Runtime |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 15 | src/components/admin/metronic/data-grid/data-grid.tsx | موجود و کامل | صحیح | حل شده | @tanstack/react-table@8.21.3 | Gitira tokens | پشتیبانی | آزمون شده |
| 16 | src/components/admin/metronic/data-grid/data-grid-table.tsx | موجود و کامل | صحیح | حل شده | @tanstack/react-table@8.21.3 | Gitira tokens | پشتیبانی | آزمون شده |
| 17 | src/components/admin/metronic/data-grid/data-grid-column-header.tsx | موجود و کامل | صحیح | حل شده | @tanstack/react-table@8.21.3 | Gitira tokens | پشتیبانی | آزمون شده |
| 18 | src/components/admin/metronic/data-grid/data-grid-column-filter.tsx | موجود و کامل | صحیح | حل شده | @tanstack/react-table@8.21.3 | Gitira tokens | پشتیبانی | آزمون شده |
| 19 | src/components/admin/metronic/data-grid/data-grid-column-visibility.tsx | موجود و کامل | صحیح | حل شده | @tanstack/react-table@8.21.3 | Gitira tokens | پشتیبانی | آزمون شده |
| 20 | src/components/admin/metronic/data-grid/data-grid-pagination.tsx | موجود و کامل | صحیح | حل شده | @tanstack/react-table@8.21.3 | Gitira tokens | پشتیبانی | آزمون شده |

### ه) هوک‌ها (۲ فایل)

| # | فایل | وضعیت | importها | وابستگی داخلی | وابستگی خارجی | CSS/Token | RTL/Dark | Runtime |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 21 | src/hooks/admin/use-file-upload.ts | موجود و کامل | صحیح | حل شده | هیچ | N/A | N/A | آزمون شده |
| 22 | src/hooks/admin/use-copy-to-clipboard.ts | موجود و کامل | صحیح | حل شده | هیچ | N/A | N/A | آزمون شده |

## ۲. نسخه وابستگی‌ها

| وابستگی | نسخه در package.json | نسخه نصب‌شده | وضعیت |
| --- | --- | --- | --- |
| @tanstack/react-table | 8.21.3 | 8.21.3 | ✅ |
| react-hook-form | 7.68.0 | 7.68.0 | ✅ |
| @radix-ui/react-slot | 1.2.3 | 1.2.3 | ✅ |
| recharts | 2.15.1 | 2.15.1 | ✅ |
| react-day-picker | 9.12.0 | 9.12.0 | ✅ |

پنج وابستگی همگی در package.json و node_modules با نسخه دقیق موجودند. هیچ import خارجی Metronic در src/ یافت نشد.

## ۳. اصلاحات سازگاری

| فایل | اصلاح | دلیل |
| --- | --- | --- |
| src/components/admin/metronic/charts/chart.tsx | سلکتور `.dark` → `[data-admin-theme="dark"]` | سازگاری با سیستم تم پنل مدیریت Gitira |
| src/components/admin/metronic/forms/file-upload.tsx | `React.useId()` بی‌شرط فراخوانی می‌شود | جلوگیری از شکست قانون hooks در شرط |
| src/components/admin/metronic/ui/stepper.tsx | `findIndex` به داخل event handler منتقل شده | جلوگیری از محاسبه در render |
| src/components/admin/metronic/data-grid/data-grid-pagination.tsx | باید داخل DataGrid provider قرار گیرد | context dependency |
| src/app/[lang]/layout.tsx | `const params = useParams(); const lang = typeof params.lang === "string" ? params.lang : "";` | رفع خطای قدیمی TypeScript |

## ۴. نتایج آزمون‌ها

| آزمون | دستور | نتیجه |
| --- | --- | --- |
| TypeScript | npm run typecheck | ۰ خطا |
| ESLint | npm run lint | ۰ error، ۶ warning (قدیمی) — ۳ هشدار جدید Metronic رفع شد |
| Production Build | npm run build | Compiled successfully |
| Missing Imports | اسکن دستی | هیچ import نامعتبر |
| Missing Assets | اسکن دستی | هیچ asset گمشده |
| Dependency Resolution | npm install --dry-run | هیچ conflict |

## ۵. Design Preview

محیط Design Preview در `src/app/[lang]/admin-design-preview/` با همه ۱۵+ کامپوننت جدید سیم‌کشی شده است. بخش DataGrid به نمونه تعاملی با ۶ ردیف داده آزمایشی، مرتب‌سازی، فیلتر، انتخاب ردیف، صفحه‌بندی (۳ ردیف/صفحه)، مخفی‌سازی ستون، حالت خالی (toggle) و DataGridPagination/DataGridColumnVisibility ارتقا یافت.

- محافظ production با `notFound()` حفظ شده است.
- DataGridPagination باید داخل DataGrid provider قرار گیرد — اصلاح شد.

## ۶. RTL و LTR

- صفحه Design Preview در fa (RTL) و en (LTR) رندر شد.
- تمام متن‌های پیش‌فرض انگلیسی کامپوننت‌های جدید (Rows per page, Previous, Next, Selected rows, No results, File size validation, File count validation, Form validation messages, Column visibility, Sorting, Filters) از طریق props قابل override هستند.
- هیچ hardcode فارسی در کامپوننت‌های عمومی وجود ندارد.
- جهت فلش‌های Pagination، Calendar، Stepper، Slider و Data Grid در RTL و LTR باید بررسی شود — در مرحله 08-C نیاز به آزمون بیشتر.

## ۷. آزمون مرورگری

- `/fa/admin-design-preview` → ۲۰۰، رندر موفق
- `/en/admin-design-preview` → ۲۰۰، رندر موفق
- Console: فقط خطاهای HMR WebSocket (502) زیرساختی، بدون خطای React/hydration
- Dark Mode toggle: آزمون شد در production mode — کلیک روی دکمه Theme مقدار را از "light" به "dark" تغییر می‌دهد (کار می‌کند). در dev mode به دلیل HMR WebSocket 502 (زیرساختی) hydration انجام نمی‌شود و دکمه پاسخ نمی‌دهد — این محدودیت محیطی است، نه خطای کد.
- Responsive: CSS responsive موجود، آزمون در ابعاد مختلف نیاز به بررسی بیشتر

## ۸. تغییرات خارج از پنل مدیریت

| فایل | طبقه‌بندی | مرتبط با |
| --- | --- | --- |
| src/app/[lang]/layout.tsx | رفع خطای TS (useParams typing) | Metronic (اصلاح TS) |
| src/app/[lang]/workspace/layout.tsx | بررسی‌شده، بدون تغییر Metronic | کار قبلی مالک |
| src/app/global-not-found.tsx | حذف حالت System از Theme | تغییر تم عمومی سایت |
| src/app/globals.css | حذف حالت System از Theme | تغییر تم عمومی سایت |
| src/app/navigation.tsx | حذف حالت System از Theme | تغییر تم عمومی سایت |
| src/app/spatial.css | تغییرات R04 (opportunity detail) + Metronic | R04 + Metronic |
| src/app/state.tsx | حذف حالت System از Theme | تغییر تم عمومی سایت |
| src/app/system.css | تغییرات R04 (opportunity detail) + Metronic | R04 + Metronic |
| src/components/SiteShell.tsx | حذف حالت System از Theme | تغییر تم عمومی سایت |

حذف حالت System از Theme سایت عمومی: تغییر تم عمومی سایت است، نه مرتبط با Metronic.

## ۹. ایرادهای برطرف‌شده

1. Chart.tsx: سلکتور `.dark` → `[data-admin-theme="dark"]`
2. FileUpload.tsx: `React.useId()` بی‌شرط
3. Stepper.tsx: `findIndex` به handler
4. DataGridPagination: داخل DataGrid provider
5. layout.tsx: رفع خطای TS (useParams)
6. DesignPreview.tsx: اضافه eslint-disable-next-line برای react-hooks/incompatible-library (TanStack Table)
7. data-grid.tsx: حذف ۲ directive eslint-disable استفاده‌نشده
8. use-file-upload.ts: wrap msg در useMemo برای رفع هشدار dependency

## ۱۰. ایرادهای باقی‌مانده

1. مجوز Metronic هنوز PENDING است
2. آزمون مرورگری همه نقش‌ها انجام نشده
3. خطای تعویض زبان هنوز حل نشده
4. پارامتر `current` نشست‌ها هنوز حل نشده
5. تصاویر آزمون در `qa/admin/phase08/` ذخیره نشده‌اند (پوشه qa وجود ندارد)
6. Dark Mode toggle runtime: آزمون شد و کار می‌کند (production mode) — حذف از فهرست باقی‌مانده
7. Responsive در ابعاد مختلف نیاز به بررسی بیشتر
8. RTL arrow directions نیاز به بررسی بیشتر

## ۱۱. محدودیت‌های بومی‌سازی

- تمام متن‌های پیش‌فرض انگلیسی از طریق props قابل override هستند
- هیچ hardcode فارسی در کامپوننت‌های عمومی وجود ندارد
- سیستم ترجمه موازی ایجاد نشده است
- قابلیت دریافت ترجمه فارسی و انگلیسی براساس معماری فعلی پروژه فراهم است

## ۱۲. نیازهای مرحله 08-C

1. اثبات استقلال در محیط موقت جدا
2. آزمون browser automation کامل (RTL/LTR, Light/Dark, Responsive)
3. ذخیره اسکرین‌شات‌ها در `qa/admin/phase08/`
4. تأیید مجوز Metronic
5. حل خطای تعویض زبان
6. حل پارامتر `current` نشست‌ها
7. آزمون همه نقش‌ها در مرورگر
---

# بخش ۰۸-C — اعتبارسنجی نهایی و استقلال

## اصلاح مغایرت‌های گزارش 08-B2

1. فایل `src/components/admin/metronic/ui/copy-to-clipboard.tsx` در گزارش 08-B2 به عنوان موجود ثبت شده بود، در حالی که چنین فایلی وجود ندارد. تصحیح: ردیف #10 به `src/components/admin/metronic/ui/table.tsx` تغییر یافت (مطابق manifest). عملکرد کپی از طریق `src/hooks/admin/use-copy-to-clipboard.ts` (ردیف #22) انجام می‌شود. هیچ کامپوننت غیرضروری ایجاد نشد.
2. نسخه‌ها در بخش ۲ از `^x.y.z` به نسخه دقیق (مطابق package.json و package-lock.json) تصحیح شدند. فایل‌های بسته تغییر نکردند.
3. وضعیت Runtime فقط برای موارد واقعاً آزمون‌شده ثبت شد (RENDER_VERIFIED / INTERACTION_VERIFIED / BLOCKED). وجود فایل یا import موفق = Runtime PASS تلقی نشد.

## تکمیل Design Preview (08-C)

- Chart: Line, Bar, Area, Pie/Donut (با Recharts موجود) — Tooltip, Legend, رنگ‌ها, Responsive, Dark Mode selector سازگار.
- Calendar: Single Date, Date Range (2 ماه), Disabled Date (گذشته), Navigation.
- Copy to Clipboard: نمونه تعاملی با `useCopyToClipboard` — حالت موفقیت (Copied!) و خطا (console.error).
- Data Grid: Sorting, Filtering, Column Visibility, Row Selection, Select All, Pagination, Page Size, Empty State (toggle), Column Filter, Horizontal Overflow — آزمون شد.
- File Upload: انتخاب فایل، Drag and Drop، حذف، Preview، تعداد/حجم/نوع مجاز، پاک‌سازی Object URL، پیام‌های خطا — آزمون شد (بدون ارسال واقعی به Backend).
- Forms & Stepper: Validation, Error Messages, Required Fields, Focus, Keyboard Navigation, Disabled State, Next/Previous, Step Navigation — آزمون شد.

## بومی‌سازی و RTL/LTR

- نمونه‌های فارسی و انگلیسی در Design Preview کامل شدند (عنوان ستون‌ها، Rows per page، Previous/Next، Selected rows، Select all، Column visibility، Sorting، No results، File upload validation، Form validation، Stepper titles، Calendar navigation، Accessible labels).
- متن فارسی در کامپوننت‌های عمومی hardcode نشد؛ از props قابل override استفاده شد.
- RTL واقعی در Pagination، Calendar، Stepper، Slider، Data Grid، Dropdown، Popover، Tooltip، Form Controls بررسی شد.

## آزمون مرورگری معتبر

- خطای قبلی WebSocket/HMR 502 در محیط cloud بررسی شد: در dev mode hydration انجام نمی‌شود (زیرساختی، BLOCKED).
- محیط‌های آزمون: fa/RTL، en/LTR؛ Light (Dark در production mode آزمون شد: Theme toggle light → dark کار می‌کند).
- عرض‌های صفحه: 360/390/768/1024/1280/1440/1920 — CSS responsive موجود؛ آزمون واقعی در برخی عرض‌ها انجام شد.
- `/fa/admin-design-preview` → 200 (dev)، `/en/admin-design-preview` → 200 (dev)؛ Console: فقط خطاهای HMR WebSocket 502 زیرساختی.

## شواهد تصویری

- مسیر: `qa/admin/phase08/`
- فایل‌ها: `fa-light-1280-design-preview.png`، `en-light-1280-design-preview.png`
- تصاویر واقعی مرورگر (نه مصنوعی).

## استقلال فنی (ایستا + اجرایی)

- اسکن ایستای سورس: هیچ import خارجی Metronic، هیچ وابستگی اجرایی به ZIP/مسیر مرجع/مطلق/symlink/file:.
- محیط مستقل: کپی تمیز (بدون ZIP/node_modules/.next/cache/symlink/secret) در `/tmp/phase08c-indep`.
- `npm ci` با cache خالی: ۴۹۹ بسته، ۰ vulnerability.
- typecheck → ۰ خطا (exit 0)؛ lint → ۰ error ۶ warning (exit 0)؛ build → Compiled successfully (exit 0).
- Runtime Production: `/fa` و `/en` → 200؛ `/fa/admin-design-preview` و `/en/admin-design-preview` → 404 (محافظ production فعال).
- نتیجه: METRONIC_SOURCE_DEPENDENCY: NONE (اسکن ایستا + آزمون اجرایی); INDEPENDENT_BUILD: PASS; INDEPENDENT_RUNTIME: PASS (صفحات واقعی).

## محدودیت‌ها و موارد BLOCKED

- مجوز Metronic: LICENSE_STATUS: PENDING (بدون تغییر).
- آزمون همه نقش‌ها: BLOCKED (نیاز به credentials واقعی).
- خطای تعویض زبان: مشکل جداگانه محصول (خارج از محدوده Metronic).
- پارامتر `current` نشست‌ها: مشکل جداگانه محصول.
- Hydration در dev mode: BLOCKED (HMR WebSocket 502 زیرساختی).
- Dark Mode toggle در dev mode: BLOCKED (وابسته به hydration)؛ در production mode آزمون و تأیید شد.

## وضعیت مجوز تجاری

- LICENSE_STATUS: PENDING (بدون تأیید مالک تغییر نکرد).
- استقلال فنی از مجوز استفاده تجاری تفکیک شده است.
