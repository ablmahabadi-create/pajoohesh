# نیازهای باقی‌مانده و شکاف‌های Metronic — مرحله ۰۸-B2

تاریخ: ۲۹ دسامبر ۲۰۲۶. این سند جمع‌بندی Gapهای قابلیت، تصمیم‌های مالک، baseline و ریسک‌هاست. موارد این سند در 08-A حل نمی‌شوند؛ برنامه اجرای 08-B در `metronic-extraction-manifest.md` است.

## ۱. قابلیت‌هایی که در قالب Metronic وجود ندارند یا ناقص‌اند

| نیاز Gitira | یافته بررسی سورس | تصمیم/راهکار مستقل |
| --- | --- | --- |
| File Upload (`components/ui/file-upload.tsx`) | **صفر بایت در هر چهار آرشیو و نسخه‌های JS/Vite**؛ الگوی `settings-plain/files-upload` پیشرفت/تصاویر نمایشی دارد | بازسازی مستقل در 08-B بر پایه `hooks/use-file-upload.ts` (واقعی) + Lucide + Alert/Button؛ بدون پیشرفت جعلی و بدون اتصال شبکه/S3 |
| جلالی/شمسی | جست‌وجوی `jalaali|jalali|shamsi|persian date|hijri` در آرشیوها **۰ نتیجه**؛ react-day-picker/date-fns میلادی‌اند | ثبت به‌عنوان Gap؛ معماری: ذخیره/ارسال ISO میلادی (بدون تغییر API) + لایه نمایش/ورودی جلالی با `jalaali-js@2.0.1` موجود؛ در آینده adapter `dateLib` یا کامپوننت اختصاصی |
| Combobox / Searchable Select / Multi Select / Async Select / Cascading Select | در `components/ui` وجود ندارد؛ فقط Select ساده Radix و Command | بازسازی با `Popover` + `Command` + `Badge`/`Checkbox` (مولتی‌سلکت با چیپ)؛ یا Select برای داده کم؛ بدون کتابخانه جدید |
| Tags Input | وجود ندارد | بازسازی با Input/Command/Badge در فاز ماژول‌های برچسب |
| Rich Text Editor / Markdown Editor / Content Preview | هیچ ادیتوری در UI یا وابستگی‌های قالب نیست (فقط `code.tsx` نمایشی برای نمونه‌کد) | Gap؛ نیازمند تصمیم مالک برای انتخاب کتابخانه یا ادیتور ساده Markdown با پیش‌نمایش |
| تقویم رویداد مدیریتی (ماه/هفته/روز/برنامه، DnD) | فقط در Concepts به‌صورت نمونه با date-fns/@remixicon/dnd-kit و بدون جلالی | الگو مستند شد؛ بازسازی Gitira با اجزای موجود/08-B؛ DnD و date-fns نیازمند تأیید جدا |
| Date Picker / Range Picker / DateTime Picker / Time Picker یکپارچه | `calendar.tsx` (تک/بازه میلادی) و `datefield.tsx` (React Aria؛ منتقل نمی‌شود) | Calendar در 08-B؛ بقیه در فاز تقویم جلالی/تاریخ |
| حالت خطای DataGrid | در `data-grid*` حالت Error وجود ندارد | الگوی Gitira: Alert + تلاش دوباره در سطح صفحه |
| نوار عملیات گروهی (Bulk Actions) | کامپوننت مستقل ندارد؛ فقط ترکیب در صفحات دمو | الگوی قابل‌استفاده مجدد در `src/components/admin/patterns/` در فاز صفحه‌ها |
| Wrapper سرور-ساید DataGrid (Django) | Metronic فقط اتصال TanStack را دارد؛ helper سرور-ساید ندارد | بازسازی Gitira روی پاسخ‌های صفحه‌بندی موجود (`page/page_size/ordering/search/count/results`) بدون تغییر API |
| حالت موبایل جداول (کارت به‌جای ردیف، ستون‌های اولویت‌دار) | وجود ندارد | اسکرول افقی + نوار ابزار wrap؛ کارت موبایل اختیاری با ToggleGroup/Card |
| کنترل‌های آماده KPI/روند/Sparkline | کامپوننت UI مستقل ندارد؛ صفحات دمو از Card/Progress/نمودارها استفاده می‌کنند | بازسازی Gitira بر اساس `dashboard-metrics-plan` و داده واقعی |
| کتابخانه نمودار | قالب دو کتابخانه دارد: Recharts در `chart.tsx` (و ۹ فایل Concepts) و ApexCharts در ۵ صفحه Demos | فقط Recharts 2.15.1 انتخاب شد؛ ApexCharts رد شد |
| RTL نمودار | Recharts به‌صورت خودکار محورها/برچسب‌ها را آینه نمی‌کند | آزمون RTL در 08-B؛ تنظیم صریح محور/جهت در فاز داشبورد |
| دکمه/قابلیت Copy، Timeline، Empty، Screen Loader | Copy فقط hook دارد؛ Timeline/Empty کامپوننت مستقل UI ندارند؛ ScreenLoader قالب به لوگوی Metronic وابسته است | `use-copy-to-clipboard` در 08-B؛ بقیه بازسازی Gitira |
| Notification Center سازمانی مدیریتی | فقط UI نمونه با داده ساختگی در partialها؛ API شخصی Workspace کافی نیست | نیاز به API و UI اختصاصی (Gap) |
| مدیریت فایل/پیوست و پیشرفت واقعی آپلود | نه کامپوننت سالم، نه API | `FileUpload` پایه در 08-B؛ آپلود واقعی نیازمند API/سرویس (تصمیم جداگانه مالک) |
| UI تشخیص تکراری و کیفیت داده | فقط مدل/فیلد در بک‌اند؛ UI در قالب نبود | Gap (API + UI اختصاصی) |
| دستیار پژوهشی AI | فقط الگوی Concepts با mock؛ هیچ API/سرویس | Gap؛ فقط الگوی UI مستند شد |
| نقش‌ها/مجوزهای مستقل، تنظیمات سامانه، تحلیل روند | UI قالب عمومی است؛ API در `backend-gaps.md` تأیید نشده | Gap در سطح API/UI؛ طراحی مستقل پس از تصمیم مالک |

## ۲. تصمیم‌ها و تأییدهای موردنیاز مالک (تجمیعی برای 08-B)

1. **تأیید فهرست انتقال 08-B (۲۲ فایل):** ۱۷ جزء B + ۲ جزء C (`chart`، `calendar`) + ۲ hook + ۱ بازسازی `file-upload`؛ فهرست دقیق در `metronic-extraction-manifest.md`. هم‌چنین تأیید فهرست «انتقال‌نشده‌ها» (از جمله رد ApexCharts، motion، Remixicon، Drawer، Tree/Kanban/DnD/EventCalendar).
2. **تأیید نصب دقیق ۵ وابستگی:** `@tanstack/react-table@8.21.3`، `react-hook-form@7.68.0`، `@radix-ui/react-slot@1.2.3` (افزودن direct؛ نسخه از قبل transitive است)، `recharts@2.15.1`، `react-day-picker@9.12.0` — همه MIT، بدون `--force`/`--legacy-peer-deps`، بدون تغییر نسخه‌های Next/React/TS/Tailwind/Lucide. در صورت عدم تأیید هر مورد، جزء وابسته منتقل نمی‌شود.
3. **تصمیم درباره `zod` و `@hookform/resolvers`:** پیشنهاد: فعلاً نصب نشوند (اعتبارسنجی با قوانین react-hook-form)؛ اگر مالک می‌خواهد: نصب `zod@4.6.7` direct + `@hookform/resolvers@5.2.2` پس از بررسی سازگاری zod 4 (دموها از zod 3.25.76 استفاده می‌کند و پروژه فقط dev transitive zod 4.6.7 دارد).
4. **تأیید مجوز تجاری:** آیا مجوز Metronic/Envato مالک اجازه می‌دهد سورس اقتباسی در این مخزن نگهداری شود؟ مخزن عمومی است یا خصوصی؟ آیا انتشار/تحویل محصول نهایی به مشتری پوشش داده می‌شود؟ آیا باید اعلان مجوز خاصی حفظ شود؟ (هیچ فایل LICENSE در آرشیو نیست.) تا پاسخ، `LICENSE_STATUS: PENDING` و هیچ سورس تجاری در مخزن عمومی/پشتیبان قابل انتشار/سند عمومی قرار نمی‌گیرد.
5. **تصمیم درباره ۲ خطای قدیمی TypeScript:** در `src/app/[lang]/layout.tsx` (خارج از محدوده 08)؛ برای اینکه `typecheck`/`build`/آزمون استقلال 08-C بتواند PASS شود، اجازه رفع حداقلی این دو خطا لازم است (یا پذیرش ثبت BLOCKED).
6. **تصمیم درباره 08-C:** اجازه ساخت کپی موقت تمیز خارج از پروژه و نصب مجدد وابستگی‌ها با `npm ci` (فقط از lockfile) برای آزمون استقلال. بدون این اجازه، 08-C قابل اجرا نیست.
7. **تصمیم‌های آینده (خارج از 08-B):** `date-fns@4.1.0`، `@dnd-kit/core@6.3.1 + sortable@10.0.0 + modifiers@9.0.0 (+ utilities@3.2.2)`، `@headless-tree/core@1.5.1`، `react-resizable-panels@3.0.6`، `@tanstack/react-query@5.90.12`، `react-aria-components@1.13.0`؛ ادیتور متن غنی؛ سرویس آپلود؛ APIهای جدید فهرست‌شده در `backend-gaps.md`.

## ۳. Baseline و محدودیت‌های ثبت‌شده در 08-A

- `typecheck`: FAIL با همان ۲ خطای قدیمی `src/app/[lang]/layout.tsx(14,30) TS2345` و `(25,7) TS2322`؛ ۰ خطای جدید.
- `lint`: PASS؛ ۰ error و همان ۶ warning قدیمی (SecurityClient، SettingsClient، FoldersContent).
- `build`: در مرحله ۰۵/۰۷ Compile موفق و توقف در TypeScript به‌دلیل همان ۲ خطا؛ در 08-A بیلد دوباره اجرا نشد (تغییر کدی نبود).
- ZIPها: چهار آرشیو CRC سالم، هش یکسان با پوشه مرجع، دست‌نخورده؛ بدون تغییر `.gitignore`/`.dockerignore`.
- تغییرات ثبت‌نشده کاربر (`src/app/[lang]/layout.tsx`، `src/app/[lang]/workspace/layout.tsx`، `src/app/system.css`) حفظ شد.
- نقش‌های غیر Super Admin و برخی حالت‌ها در مراحل قبل آزمون‌نشده‌اند؛ 08-A آزمون مرورگری جدیدی اجرا نکرد.

## ۴. ریسک‌های بازبینی در 08-B

1. **Pinning در RTL** (`data-grid-table` از `left/right` فیزیکی استفاده می‌کند) — آزمون fa/en و اصلاح در صورت نیاز.
2. **تم تیره Chart** (سلکتور `.dark` در منبع) — باید به `[data-admin-theme="dark"]` اصلاح شود.
3. **react-day-picker 9.12** — سازگاری کلیدهای classNames نسخه قالب (^9.7) باید آزموده و در صورت نیاز اصلاح شود.
4. **stepper.tsx** — `useEffect` با `btnRef.current` و eslint-disable منبع؛ بررسی warning جدید lint.
5. **بومی‌سازی متن‌های ثابت** (صفحه‌بندی، خالی، فیلتر، `sr-only`) — باید دوزبانه شود.
6. **Recharts 2.15.1 با React 19.2.6** — peer سازگار است اما باید رندر/Tooltip/Resize در مرورگر آزمون شود؛ هر خطا گزارش شود، بدون ارتقای خودسرانه.
7. **`@radix-ui/react-slot`** — کنترل dedupe با `npm ls` (فقط 1.2.3).
8. **حجم bundle** — Recharts سنگین است؛ نباید در Shell/Layout یا barrel عمومی import شود؛ فقط سطح صفحه/`dynamic`؛ اندازه gzip پس از نصب اندازه‌گیری شود.
9. **`DataGridTableBodyRowExpandded`** — غلط املایی نام export در منبع؛ حفظ سازگاری API یا مستندسازی.
10. **پیش‌نمایش dev-only** — محافظ production در `admin-design-preview` باید حفظ و در 08-C آزموده شود (بیلد فعلی به‌دلیل خطای قدیمی کامل نمی‌شود).

## ۵. جمع‌بندی باقی‌مانده‌ها برای رسیدن به `ZIP_REMOVAL_READY: YES`

1. تأیید مالک برای مانیفست 08-B، وابستگی‌ها و مجوز.
2. اجرای 08-B (انتقال، تطبیق، بومی‌سازی، پیش‌نمایش، آزمون‌های مرورگری، به‌روزرسانی مستندات) و توقف برای تأیید.
3. تصمیم درباره رفع ۲ خطای قدیمی TypeScript (برای بیلد سبز).
4. اجرای 08-C در محیط تمیز مستقل بدون ZIP/مرجع/کش و موفقیت بیلد و اجرای مستقل.
5. به‌روزرسانی `metronic-independence-report.md` با نتایج واقعی 08-C و سپس اعلام وضعیت‌ها؛ حذف ZIPها فقط با خود مالک انجام می‌شود.
