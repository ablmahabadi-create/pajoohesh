# بستار وابستگی‌های Metronic — مرحله ۰۸-B2

تاریخ: ۲۹ دسامبر ۲۰۲۶. این سند زنجیره کامل وابستگی‌های داخلی و خارجی اجزای منتخب (مجموعه ۲۲ فایل مانیفست انتقال در 08-B) و همچنین وابستگی‌های موجود/آینده را ثبت می‌کند. وضعیت انتقال: **انجام شد.** ۲۲ فایل منتقل و آزمون شده‌اند. ۵ وابستگی نصب شده‌اند. جزئیات در `metronic-integration-validation.md`.

## ۱. وابستگی‌های خارجی (npm)

### الف) نصب مستقیم موجود در پروژه که دوباره استفاده می‌شود

| بسته | نسخه پروژه | استفاده در اجزای جدید |
| --- | --- | --- |
| `react` / `react-dom` | 19.2.6 | همه اجزا |
| `radix-ui` | 1.4.3 | Accordion، Collapsible، RadioGroup، Slider، Toggle، ToggleGroup، Label، Popover، Select، DropdownMenu، Command |
| `class-variance-authority` | 0.7.1 | Table? (نه)، header? (نه)، Accordion (trigger variants)، RadioGroup، Toggle، Kbd، DataGridTable (row/td variants)، DataGrid? — همه از قبل موجود |
| `clsx` + `tailwind-merge` (در `src/lib/admin/utils.ts`) | موجود | `cn` در همه فایل‌ها |
| `lucide-react` | 1.94.0 | همه آیکون‌ها؛ نام‌های مورداستفاده بررسی شد و در 1.94.0 موجودند: `ArrowDown, ArrowLeft, ArrowLeftToLine, ArrowRight, ArrowRightToLine, ArrowUp, Check, ChevronsUpDown, ChevronLeft, ChevronRight, ChevronLeftIcon, ChevronRightIcon, Circle, CirclePlus, PinOff, Settings2, MoreHorizontal, XIcon, UploadIcon, RefreshCwIcon, FileTextIcon, FileSpreadsheetIcon, FileArchiveIcon, ImageIcon, HeadphonesIcon, VideoIcon, TriangleAlert, Clock3, CalendarDays`. (نسخه Lucide دموها 0.525.0 است؛ پروژه 1.94.0 را نگه می‌دارد.) |
| `sonner` | 2.0.7 | اعلان (کپی، آپلود) |
| `cmdk` | 1.1.1 | `DataGridColumnFilter` از طریق `command.tsx` موجود |
| `@radix-ui/react-dialog` | 1.1.15 | از طریق `command.tsx`/`sheet.tsx` |

### ب) وابستگی‌های جدید پیشنهادی برای 08-B (منتظر تأیید مالک)

| بسته | نسخه دقیق | مجوز | نسخه Demos lock | Peer | مصرف‌کننده | اثر bundle |
| --- | --- | --- | --- | --- | --- | --- |
| `@tanstack/react-table` | 8.21.3 | MIT | 8.21.3 | react >=16.8, react-dom >=16.8 | ۶ فایل `data-grid/` | متوسط؛ فقط در مسیرهای دارای جدول؛ برای همه فهرست‌های مدیریتی مشترک است |
| `react-hook-form` | 7.68.0 | MIT | 7.68.0 | react ^16.8–^19 | `forms/form.tsx` | کم/متوسط؛ فقط فرم‌ها |
| `@radix-ui/react-slot` | 1.2.3 | MIT | 1.2.3 | react ^16.8–^19 | `forms/form.tsx` | ناچیز؛ **از قبل transitive در lock با همین نسخه** |
| `recharts` | 2.15.1 | MIT | 2.15.1 | react, react-dom ^16–^19 | `charts/chart.tsx` | زیاد؛ فقط با import سطح صفحه/`dynamic` و نه در Layout/Shell |
| `react-day-picker` | 9.12.0 | MIT | 9.12.0 | react >=16.8، node >=18 | `calendar/calendar.tsx` | کم/متوسط؛ فقط صفحات دارای تقویم |

اندازه دقیق gzip پس از نصب در 08-B اندازه‌گیری و ثبت می‌شود (بدون حدس). هیچ پکیجی جایگزین یا نسخه فریم‌ورک‌ها تغییر نمی‌کند. `@radix-ui/react-slot` نباید نسخه دوم با نسخه متفاوت بسازد؛ پس از نصب، `npm ls @radix-ui/react-slot` باید فقط 1.2.3 (deduped) نشان دهد.

### ج) وابستگی‌های به‌تعویق‌افتاده / ردشده

جدول کامل با دلیل در `metronic-extraction-manifest.md` (بخش «وابستگی‌های نصب‌نشده»). خلاصه بستار فعلی: `@hookform/resolvers` و `zod` (فقط dev transitive)، `date-fns`، `@dnd-kit/*`، `react-aria-components`، `vaul`، `@headless-tree/core`، `@tanstack/react-query`، `react-resizable-panels` نصب نمی‌شوند؛ `apexcharts`، `@remixicon/react`، `embla-carousel-react`، `motion`، `input-otp`، `next-themes`، `tw-animate-css` و وابستگی‌های دمو/بک‌اند رد می‌شوند.

## ۲. بستار داخلی هر فایل منتخب (پس از تطبیق مسیرها)

مسیرهای مقصد نسبت به `src/` هستند. `utils` = `@/lib/admin/utils`؛ `ui/` = `@/components/admin/metronic/ui/`. هیچ‌یک از اجزای زیر به `@/components/ui`, `@/hooks`, `@/providers`, `@/config` قالب وابسته نمی‌ماند.

| فایل مقصد | importهای داخلی | importهای بیرونی | Hook/Provider/Asset/CSS |
| --- | --- | --- | --- |
| `components/admin/metronic/data-grid/data-grid.tsx` | `lib/admin/utils` | react، `@tanstack/react-table` | فقط Context React (بدون Provider بیرونی)؛ Tailwind توکن‌های موجود |
| `.../data-grid/data-grid-table.tsx` | `ui/checkbox`، `ui/scroll-area`? (بررسی در انتقال؛ منبع فقط checkbox و data-grid را import می‌کند)، `./data-grid`، `lib/admin/utils` | react، `@tanstack/react-table`، CVA | `useDataGrid`؛ CSS متغیرهای چیدمان از `tableLayout`؛ skeleton با `Skeleton`/کلاس |
| `.../data-grid/data-grid-column-header.tsx` | `ui/button`، `ui/dropdown-menu`، `ui/checkbox` (در منوی ستون)، `./data-grid`، `lib/admin/utils` | react، `@tanstack/react-table`، lucide | `useDataGrid`؛ DropdownMenu پورتال مدیریتی موجود |
| `.../data-grid/data-grid-column-filter.tsx` | `ui/badge`، `ui/button`، `ui/command`، `ui/popover`، `ui/separator`، `lib/admin/utils` | react، `@tanstack/react-table`، lucide | Command/Popover (بدون پورتال جدید)؛ داخل محدوده مدیریت |
| `.../data-grid/data-grid-column-visibility.tsx` | `ui/dropdown-menu`، `lib/admin/utils` (در صورت نیاز) | react، `@tanstack/react-table` | DropdownMenu موجود |
| `.../data-grid/data-grid-pagination.tsx` | `ui/button`، `ui/select`، `ui/skeleton`، `./data-grid`، `lib/admin/utils` | react، lucide | `useDataGrid`؛ Select پورتال مدیریتی |
| `components/admin/metronic/forms/form.tsx` | `ui/label`، `lib/admin/utils` | react، react-hook-form، `@radix-ui/react-slot`، radix-ui (LabelPrimitive) | Context RHF؛ فقط داخل `<Form>` |
| `components/admin/metronic/forms/file-upload.tsx` (جدید) | `ui/alert`، `ui/button`، `lib/admin/utils`، `@/hooks/admin/use-file-upload` | react، lucide | هوک جدید؛ بدون asset؛ بدون شبکه |
| `components/admin/metronic/charts/chart.tsx` | `lib/admin/utils` | react، recharts | تزریق `<style>` تم؛ باید `.dark` → `[data-admin-theme="dark"]` اصلاح شود؛ بدون Asset |
| `components/admin/metronic/calendar/calendar.tsx` | `ui/button` (`buttonVariants`)، `lib/admin/utils` | react، react-day-picker، lucide | CSS react-day-picker با کلاس‌های Tailwind؛ بدون asset |
| `components/admin/metronic/ui/accordion.tsx` | `lib/admin/utils` | react، radix-ui، CVA، lucide | — |
| `.../ui/collapsible.tsx` | `lib/admin/utils` | react، radix-ui | — |
| `.../ui/table.tsx` | `lib/admin/utils` | react | wrapper اسکرول افقی داخلی |
| `.../ui/pagination.tsx` | `lib/admin/utils` | react، lucide | — |
| `.../ui/radio-group.tsx` | `lib/admin/utils` | react، radix-ui، CVA، lucide | — |
| `.../ui/slider.tsx` | `lib/admin/utils` | react، radix-ui | — |
| `.../ui/stepper.tsx` | `lib/admin/utils` | react | Context داخلی؛ بدون وابستگی بیرونی |
| `.../ui/toggle.tsx` | `lib/admin/utils` | react، radix-ui، CVA | — |
| `.../ui/toggle-group.tsx` | `./toggle`، `lib/admin/utils` | react، radix-ui، CVA | — |
| `.../ui/kbd.tsx` | `lib/admin/utils` | react، CVA | — |
| `hooks/admin/use-file-upload.ts` | — | react | فقط هوک‌های React |
| `hooks/admin/use-copy-to-clipboard.ts` | — | react | `navigator.clipboard` با fallback؛ بدون وابستگی |

### اجزای موجود مورد استفاده مجدد (بدون تغییر)

`button`، `checkbox`، `label`، `popover`، `command`، `badge`، `separator`، `dropdown-menu`، `select`، `skeleton`، `alert`، `card` و `sonner` (برای toast) همگی در `ui/` موجود و در مراحل ۰۶/۰۷ سازگار شده‌اند (`buttonVariants`، `CardTable/CardToolbar`، `Select.indicatorPosition`، پورتال مدیریتی Dropdown/Select/Dialog/Tooltip). زنجیره بستار به `AdminLayoutProvider` یا `providers/` قالب وابسته نیست؛ فقط `DataGrid` به Context داخلی خود نیاز دارد و `Form` به RHF Context.

## ۳. بستار CSS، Tailwind، تم و پورتال

- **Tailwind:** `src/styles/admin/metronic.css` دارای `@source "../../components/admin/metronic"`، `@source "../../app/[lang]/admin"` و `@source "../../app/[lang]/admin-design-preview"` است. پوشه‌های جدید `data-grid/`، `forms/`، `charts/`، `calendar/` زیر همان مسیر هستند و خودکار scan می‌شوند؛ نیازی به CSS سراسری جدید نیست. اگر کلاس‌های `react-day-picker` یا `recharts` خارج از source باشند، فقط در همان فایل `@source` محدود اضافه می‌شود (بدون لمس `globals.css`).
- **CSS Scope:** `scripts/postcss-admin-scope.cjs` خروجی Tailwind را زیر `[data-gitira-admin]` محدود می‌کند. هیچ CSS عمومی قالب import نمی‌شود؛ `styles.css`، `demo1.css` و `config.reui.css` قالب منتقل نمی‌شوند.
- **تم:** `data-admin-theme="dark"` در محدوده مدیریت. تنها نقطه تم‌وابسته جدید: `chart.tsx` (سلکتور `.dark` باید اصلاح شود) و کلاس‌های dark موجود در `calendar.tsx` که با `@custom-variant dark` پروژه سازگارند.
- **Portal:** اجزای جدید پورتال مستقل نمی‌سازند؛ `dropdown-menu`، `select`، `dialog`/`sheet` و `tooltip` موجود از `src/lib/admin/portal.ts` (ظرف مدیریت با تم/جهت) استفاده می‌کنند. Popover و Command داخل محدوده مدیریت رندر می‌شوند.
- **RTL:** Radix جهت را از `dir` والد/Provider می‌گیرد؛ `DataGrid` از موقعیت فیزیکی `left/right` برای pinning استفاده می‌کند و در 08-B باید در fa/en آزمون و در صورت نیاز با منطق logical اصلاح شود. Slider و Calendar نیز در RTL آزمون می‌شوند.
- **فونت/آیکون/Asset:** Vazirmatn و Inter موجود؛ Lucide 1.94.0؛ هیچ فونت یا تصویر قالب منتقل نمی‌شود.

## ۴. ریسک‌ها و نکات بازبینی در 08-B

| مورد | ریسک | اقدام |
| --- | --- | --- |
| pinning در `data-grid-table` | استفاده از `left/right` فیزیکی؛ در RTL ممکن است سمت معکوس شود | آزمون fa/en؛ اصلاح با property منطقی یا شرط جهت |
| `chart.tsx` | سلکتور `.dark` با تم Gitira مطابقت ندارد؛ `<style>` تزریقی | اصلاح به `[data-admin-theme="dark"]`؛ آزمون تم/Resize/Tooltip/RTL |
| `react-day-picker` 9.12 | کلیدهای classNames نوشته‌شده برای ^9.7 ممکن است در 9.12 تغییر کرده باشد | آزمون رندر/ناوبری/محدوده تاریخ؛ اصلاح کلیدها در صورت هشدار |
| `stepper.tsx` | `useEffect` با وابستگی `btnRef.current` و eslint-disable در منبع | اجرای lint؛ در صورت هشدار جدید، اصلاح تمیز بدون تغییر رفتار |
| برچسب‌های ثابت انگلیسی | `Rows per page`، `of`، `Go to previous/next page`، `No results found.`، `Clear filters` | افزودن propهای اختیاری/متن‌های fa/en در 08-B؛ آزمون در طراحی پیش‌نمایش |
| `@radix-ui/react-slot` | خطر دو نسخه در lock | `npm ls` بعد از نصب؛ باید 1.2.3 deduped باشد |
| `recharts` 2.15.1 + React 19 | peer سازگار اعلام شده اما باید عملاً آزمون شود | تست رندر در پیش‌نمایش؛ در صورت خطا گزارش به مالک (بدون ارتقای خودسرانه) |
| `DataGridTableBodyRowExpandded` | غلط املایی نام export در منبع | حفظ نام برای وفاداری به API یا ثبت در راهنما؛ بدون شکستن import |
| `demo` hookها | `use-file-upload` پیام‌های انگلیسی و رفتار مخصوص دمو دارد | بازبینی کامل؛ حفظ API واقعی (input/dropzone) و حذف شبیه‌سازی‌ها |

## ۵. وابستگی‌های آینده (خارج از 08-B)

در صورت تصویب ماژول‌ها: `@hookform/resolvers` + `zod` (اعتبارسنجی اشتراکی)، `date-fns` (فقط اگر adapter تاریخ به آن نیاز داشته باشد)، `@dnd-kit/*` (Kanban/مرتب‌سازی)، `@headless-tree/core` (Tree). هر کدام نیازمند تأیید و بررسی سازگاری جداگانه است. برای جلالی، `jalaali-js@2.0.1` (و `@types/jalaali-js`) از قبل موجود است و وابستگی جدیدی لازم نیست مگر تصمیم معماری بعدی.
