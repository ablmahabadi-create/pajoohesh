# راهنمای Design System مدیریت Gitira (Metronic) — وضعیت پس از 08-B2

تاریخ: ۲۹ دسامبر ۲۰۲۶. این راهنما برای توسعه‌دهندگان Gitira است. بخش‌های «موجود» وضعیت فعلی پروژه را توصیف می‌کنند؛ بخش‌های «پس از 08-B» برنامه تأییدنشده‌اند و تا اجرای 08-B در کد وجود ندارند.

## ۱. معماری و مسیرها

| مورد | مسیر |
| --- | --- |
| اجزای UI موجود (۲۶) | `src/components/admin/metronic/ui/` |
| اجزای پوسته (۱۳) | `src/components/admin/metronic/layout/` |
| پوسته و ناوبری | `src/components/admin/AdminShell.tsx`، `src/config/admin/navigation.ts` |
| استایل‌های محدودشده | `src/styles/admin/{tokens,metronic,theme,layout}.css` |
| PostCSS محدودساز | `scripts/postcss-admin-scope.cjs` → selector `[data-gitira-admin]` |
| پورتال مدیریتی | `src/lib/admin/portal.ts` (`getAdminPortalContainer`) |
| ابزار `cn` مدیریت | `@/lib/admin/utils` — **از `@/lib/utils` قالب استفاده نکنید** |
| فرمت‌دهنده‌ها | `src/lib/format.ts` (تاریخ/عدد فارسی و…) |
| پیش‌نمایش (فقط dev) | `src/app/[lang]/admin-design-preview/` |
| صفحات مدیریت | `src/app/[lang]/admin/` |

پوشه‌های 08-B (ساخته شده و فعال): `src/components/admin/metronic/data-grid/` (۶ فایل)، `forms/` (۲ فایل)، `charts/` (۱ فایل)، `calendar/` (۱ فایل)، `src/hooks/admin/` (۲ هوک). جزئیات در `metronic-integration-validation.md`.

## ۲. قواعد ثابت

1. **Scoped CSS:** هیچ CSS سراسری قالب import نمی‌شود؛ `globals.css` سایت عمومی دست نمی‌خورد. کلاس‌های Tailwind موجود در `metronic.css` (با `@theme inline` و `@custom-variant dark`) کافی‌اند. پوشه‌های زیر `src/components/admin/metronic` خودکار scan می‌شوند.
2. **تم:** روشن/تیره با `data-admin-theme="dark"`؛ از `.dark` یا `next-themes` استفاده نکنید.
3. **RTL/LTR:** با propertyهای منطقی (`ps/pe`, `ms/me`, `start/end`, `text-start`) کار کنید؛ `dir` از پوسته مدیریت به ارث می‌رسد. آیکون‌های جهت‌دار در RTL باید معکوس شوند (`rtl:rotate-180` یا شرط جهت).
4. **پورتال:** اجزای دارای Portal (Dialog، Sheet، DropdownMenu، Select، Tooltip، CommandDialog) از ظرف پورتال مدیریتی استفاده می‌کنند تا تم، فونت و جهت درست را بگیرند. پورتال جدید بدون `getAdminPortalContainer` نسازید.
5. **Import مستقیم:** barrel export سنگین نسازید. هر کامپوننت را از مسیر خودش import کنید تا کد اضافی در Layout/Shell بار نشود.
6. **مرز Server/Client:** فقط فایل‌های تعاملی `'use client'` دارند. Layout و صفحات سروری تا حد امکان سروری بمانند. `chart.tsx` و اجزای سنگین فقط در سطح صفحه/کامپوننت صفحه و در صورت لزوم با `next/dynamic` بار شوند؛ هرگز در `AdminShell` یا Layout import نشوند.
7. **ممنوع:** `@/components/ui/*`، `@/lib/utils`، `@/hooks/*`، `@/providers/*`، `@/config/*` (aliasهای قالب)، `next-themes`، `next-auth`، `prisma`، `motion`، `@remixicon/react`، `apexcharts`، KeenIcons، تصاویر/آواتار/لوگو/پرچم قالب.
8. **دسترس‌پذیری:** دکمه‌ها باید نام قابل دسترس داشته باشند؛ Dialog/Sheet باید عنوان داشته باشند؛ خطای فرم `aria-invalid` و پیام متصل؛ آیکون‌Only دکمه‌ها `aria-label`؛ متن‌های `sr-only` دوزبانه.
9. **بومی‌سازی:** برچسب‌های داخلی اجزای منتقل‌شده (از جمله صفحه‌بندی/خالی/فیلتر جدول) باید فارسی/انگلیسی را پشتیبانی کنند؛ متن انگلیسی ثابت در UI نهایی فارسی قابل قبول نیست.
10. **پیش‌نمایش:** هر جزء جدید در `admin-design-preview` (فقط dev؛ در production غیرفعال) با داده مصنوعی نمایش داده و آزمون می‌شود؛ داده مصنوعی هرگز وارد صفحات واقعی نمی‌شود.

## ۳. اجزای موجود (A) — استفاده در Gitira

| گروه | اجزا | نکته استفاده |
| --- | --- | --- |
| پایه | `button` (`buttonVariants`، `mode`، `size`)، `input` (`InputGroup`، `InputAddon`، `InputWrapper`)، `textarea`، `label`، `kbd` (پس از 08-B) | دکمه‌ها و ورودی‌های موجود را بازنویسی نکنید. |
| انتخاب | `select` (پورتال مدیریتی، `indicatorPosition`)، `checkbox`، `switch`، `radio-group`، `slider`، `toggle`، `toggle-group` (سه مورد آخر پس از 08-B) | برای فهرست‌های داده زیاد، جست‌وجو+Select+Popover یا الگوی Combobox آینده. |
| نمایش | `card` (`CardHeader`، `CardHeading`، `CardTable`، `CardToolbar`)، `badge`، `avatar`، `progress`، `skeleton`، `separator`، `scroll-area`، `alert`، `table` (08-B) | `CardTable` برای قرار دادن جدول بدون padding اضافه. |
| ناوبری | `tabs`، `breadcrumb`، `accordion`، `accordion-menu`، `collapsible` (موارد جدید 08-B) | `accordion-menu` سایدبار برای `navigation.ts`. |
| Overlay | `dialog`، `alert-dialog`، `sheet`، `dropdown-menu`، `popover`، `tooltip`، `command` | `command` در پالت `Ctrl/Cmd+K` پوسته؛ `sheet` جهت `start/end` منطقی. |
| بازخورد | `sonner` (`toast`)، `alert`، `skeleton` | `toast` برای موفقیت/خطای کوتاه؛ خطای فرم در خود فرم. |
| داده | `data-grid` + `data-grid-table` + `data-grid-column-*` + `data-grid-pagination` (08-B) | خانواده DataGrid برای همه فهرست‌های مدیریتی. |

## ۴. اجزای جدید پس از 08-B

### Data Grid (نیازمند `@tanstack/react-table@8.21.3`)

اجزا: `DataGrid`, `DataGridContainer`, `DataGridProvider`, `useDataGrid`؛ `DataGridTable` و زیراجزا (هدر/بدنه/ردیف/سلول/Select/SelectAll/Expandded/Empty/Loader/Skeleton)؛ `DataGridColumnHeader`؛ `DataGridColumnFilter`؛ `DataGridColumnVisibility`؛ `DataGridPagination`.

ویژگی‌ها (از سورس واقعی): `loadingMode: 'skeleton' | 'spinner'`؛ `emptyMessage`؛ `tableLayout: { columnsVisibility, columnsResizable, columnsPinnable, columnsMovable, ... }`؛ مرتب‌سازی/فیلتر/صفحه‌بندی از طریق `useReactTable` در صفحه؛ `meta.headerClassName`, `meta.cellClassName`, `meta.skeleton`, `meta.expandedContent` در تعریف ستون؛ sticky header؛ اسکرول افقی داخلی. ردیف‌ها می‌توانند به‌صورت سروری (`manualPagination/manualSorting/manualFiltering`) یا کلاینتی باشند. Pin/جابه‌جایی ستون با منوی هدر (بدون DnD). محدودیت‌ها: حالت خطا و نوار عملیات گروهی در کامپوننت نیست (الگوی Gitira در `metronic-design-pattern-library.md`)؛ pinning در RTL نیاز به تأیید آزمون 08-B دارد؛ برچسب‌ها دوزبانه می‌شوند.

نمونه الگوی استفاده (پس از 08-B؛ داده مصنوعی):

```tsx
'use client';
import { useState } from 'react';
import {
  getCoreRowModel, getPaginationRowModel, getSortedRowModel,
  useReactTable, type ColumnDef, type PaginationState, type SortingState,
} from '@tanstack/react-table';
import { Card, CardFooter, CardHeader, CardHeading, CardTable, CardToolbar } from '@/components/admin/metronic/ui/card';
import { DataGrid, DataGridContainer } from '@/components/admin/metronic/data-grid/data-grid';
import { DataGridTable, DataGridTableRowSelect, DataGridTableRowSelectAll } from '@/components/admin/metronic/data-grid/data-grid-table';
import { DataGridPagination } from '@/components/admin/metronic/data-grid/data-grid-pagination';
import { DataGridColumnHeader } from '@/components/admin/metronic/data-grid/data-grid-column-header';
import { DataGridColumnVisibility } from '@/components/admin/metronic/data-grid/data-grid-column-visibility';

// columns: ColumnDef<Row>[] با header: (props) => <DataGridColumnHeader title="..." column={props.column} />
// <DataGrid table={table} recordCount={data.length} tableLayout={{ columnsVisibility: true }}>
//   <DataGridContainer><CardTable><DataGridTable /></CardTable></DataGridContainer>
//   <CardFooter><DataGridPagination /></CardFooter>
// </DataGrid>
```

### Form (نیازمند `react-hook-form@7.68.0` و `@radix-ui/react-slot@1.2.3`)

`Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormDescription`, `FormMessage`, `useFormField`. با `useForm` در صفحه ترکیب می‌شود؛ اعتبارسنجی با قوانین RHF (در آینده در صورت تأیید: `zod` + `@hookform/resolvers`). پیام خطا با `FormMessage` و `aria-invalid`؛ دکمه submit با حالت `disabled`/loading.

### Chart (نیازمند `recharts@2.15.1`)

`ChartContainer`, `ChartTooltip`, `ChartTooltipContent`, `ChartLegend`, `ChartLegendContent`, `ChartStyle`. `config` رنگ‌ها را به‌صورت CSS variable می‌دهد (`--color-<key>`). فقط در صفحه dashboard/report import شود (نه Shell). سلکتور تم تیره به `[data-admin-theme="dark"]` اصلاح می‌شود. RTL محورها باید صریح تنظیم و تست شود.

### Calendar (نیازمند `react-day-picker@9.12.0`)

`Calendar` پایه انتخاب تاریخ میلادی (single/range با propهای DayPicker)؛ با `Popover` + `Button` برای DatePicker استفاده می‌شود. **جلالی پشتیبانی نمی‌شود** (Gap ثبت‌شده)؛ نمایش جلالی بعداً از طریق لایه adapter و بدون تغییر قرارداد ISO API اضافه می‌شود.

### FileUpload (بازسازی مستقل، بدون وابستگی جدید)

`src/components/admin/metronic/forms/file-upload.tsx` با `useFileUpload` از `@/hooks/admin/use-file-upload`: ناحیه انتخاب/رهاسازی، فهرست فایل‌ها، اعتبارسنجی، خطاها؛ بدون آپلود شبکه‌ای. در 08-B در پیش‌نمایش آزمون می‌شود.

### Stepper و اجزای تکمیلی

`Stepper` (گام‌ها با وضعیت انجام‌شده/جاری/خطا) برای wizardها؛ `Table`/`Pagination` برای جدول ساده؛ `Accordion`/`Collapsible`؛ `RadioGroup`/`Toggle`/`ToggleGroup`/`Slider`/`Kbd`؛ هوک‌های `use-file-upload` و `use-copy-to-clipboard` در `src/hooks/admin/`.

## ۵. مرزها و محدودیت‌های شناخته‌شده

- **پشتیبانی‌نشده در قالب (نیاز به بازسازی Gitira):** Combobox/MultiSelect/Searchable/Async/Cascading Select، Tags Input، Rich Text/Markdown Editor و Content Preview، تقویم جلالی، DateTime Picker یکپارچه، حالت خطای DataGrid، نوار عملیات گروهی.
- **الگوهای منتقل‌نشده:** EventCalendar، Kanban، Tree، Resizable، DnD Grid/جدول، HoverCard، ContextMenu، Drawer، Carousel، OTP و اجزای تزئینی (motion).
- **وابستگی‌های تأییدنشده:** `zod` مستقیم، `@hookform/resolvers`، `date-fns`، `@dnd-kit/*`، `@headless-tree/core`، `react-aria-components`، `@tanstack/react-query`، `react-resizable-panels`.
- **خطاهای baseline:** دو خطای TypeScript قدیمی در `src/app/[lang]/layout.tsx` (خارج از محدوده) و ۶ هشدار ESLint قدیمی؛ پنهان نمی‌شوند.

## ۶. افزودن جزء جدید (چک‌لیست)

1. تأیید مالک برای منبع، مجوز و وابستگی (در صورت وجود).
2. بررسی importهای بازگشتی و تطبیق aliasها؛ حذف asset/provider دمو.
3. `'use client'` فقط در صورت نیاز؛ بدون barrel؛ بدون Context جدید غیرضروری.
4. استفاده از توکن‌ها و `cn` Gitira؛ propertyهای logical؛ دوزبانه‌سازی متن‌ها.
5. افزودن به `admin-design-preview` با داده مصنوعی (فقط dev).
6. اجرای `npm run typecheck`، `npm run lint`، `npm run build` و آزمون مرورگری fa/en، روشن/تیره، موبایل/دسکتاپ، کیبورد/Escape/پورتال.
7. ثبت در `metronic-extraction-manifest.md`، `metronic-dependency-closure.md` و `metronic-component-map.md`؛ عدم ایجاد خطای جدید.
