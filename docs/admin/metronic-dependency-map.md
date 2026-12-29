# نقشه وابستگی Metronic

مبنای نسخه، `package.json` سه منبع React و peerهای موجود در `react-demos/nextjs/package-lock.json` است؛ بازه peer به‌تنهایی تضمین سازگاری با Next 16.4.6 یا تست عملی نیست. `—` یعنی بسته در manifest اصلی گیتیرا نیست. نصب صرفاً پس از انتخاب جزء، بررسی قرارداد/مجوز و تأیید مالک انجام شود.

| دسته / بسته | گیتیرا | Demos / Concepts / Starter | انتخاب پیشنهادی و ریسک |
|---|---|---|---|
| `radix-ui` | — | ^1.4.2 / ^1.4.3 / ^1.4.3 | کاندید 1.4.3 برای button/dialog/select؛ peer React/DOM 16.8–19 در lock؛ تعامل و portal باید تست شود. |
| `class-variance-authority` | — | ^0.7.1 در هر سه | کاندید 0.7.1 برای button/input؛ در lock peer تعریف نشده. |
| `clsx`, `tailwind-merge` | — | ^2.1.1، ^3.4.0 در هر سه | کاندید 2.1.1 و 3.4.0 برای `cn`؛ در lock peer تعریف نشده. |
| `lucide-react` | ^1.94.0 | ^0.525.0 / ^0.541.0 / ^0.556.0 | استفاده از نسخه موجود؛ تفاوت API آیکون‌ها باید آزموده شود. peer نسخه lock دمو React 16.5–19 است. |
| `@tanstack/react-table` | — | ^8.21.3 در هر سه | فقط برای Data Grid انتخاب‌شده؛ کاندید 8.21.3؛ peer React/DOM >=16.8؛ تغییر رفتار صفحه‌بندی ریسک دارد. |
| `react-hook-form` | — | ^7.58.0 / ^7.62.0 / ^7.68.0 | فقط فرم انتخاب‌شده؛ lock دمو 7.68.0 با peer React 16.8–19؛ فرم فعلی قابل استفاده مجدد است. |
| `@hookform/resolvers`, `zod` | — | ^5.1.1/^3.25.67 ؛ ^5.2.1/^4.1.3 ؛ ^5.2.1/^4.1.13 | انتخاب فقط پس از بررسی جفت نسخه و نیاز؛ اختلاف major اعتبارسنجی ریسک است. lock دمو zod 3.25.76 بدون peer ثبت‌شده. |
| `date-fns`, `react-day-picker`, `react-aria-components` | — | ^4.1.0، ^9.7.0، ^1.10.1 / ^4.1.0، ^9.9.0، ^1.12.0 / همان Concepts | برای تقویم/تاریخ فقط در صورت نیاز؛ `jalaali-js` موجود برای تاریخ فارسی است و جایگزین خودکار تقویم UI نیست. peerهای این خانواده کامل بررسی نشده‌اند. |
| `recharts`, `apexcharts`, `react-apexcharts` | — | 2.15.1، 4.7.0، 1.7.0 در هر سه | فعلاً نصب نشوند؛ نیاز و peer و API واقعی نمودار بعداً بررسی شود. |
| `@dnd-kit/core`, `sortable`, `modifiers` | — | ^6.3.1، ^10.0.0، ^9.0.0 در هر سه | فقط drag-and-drop مورد تأیید؛ peer و دسترس‌پذیری عملی هنوز بررسی نشده. |
| `cmdk` / `vaul` / `sonner` | — | ^1.1.1 / ^1.1.2 / ^2.0.5 در Demos؛ در دو بسته دیگر sonner ^2.0.7 | برای command/drawer/toast فقط در صورت نیاز؛ lock دمو: cmdk و sonner React 18/19، vaul React 16.8–19. |
| `next-themes` | — | ^0.4.6 در هر سه | فعلاً نصب نشود؛ قالب toaster به آن وابسته است اما گیتیرا تم خود را دارد. lock دمو React/DOM 16.8–19. |
| `@tanstack/react-query` | — | ^5.81.5 / ^5.85.5 / ^5.85.5 | فقط در صورت نیاز اثبات‌شده؛ fetch موجود قابل استفاده است؛ peer بررسی نشده. |
| `i18next`, `react-i18next`, `next-i18next` | — | Demos: ^25.2.1، ^15.5.3، ^15.4.2؛ Concepts/Starter: react-i18next ^15.7.2 | حفظ مسیریابی زبان گیتیرا؛ نصب پیش‌فرض ممنوع. peer کامل بررسی نشده. |
| `@remixicon/react` | — | ^4.6.0 در هر سه | آیکون موجود Lucide ترجیح دارد؛ peer بررسی نشده. |

نسخه‌های این جدول پیشنهادی قطعی و نصب‌شده نیستند. برای سایر dependencyها، peer و سازگاری Next و React یا هنوز بررسی نشده یا پیش از انتخاب جزء باید به‌روز بررسی شود؛ `package-lock.json` مرجع و manifest هر بسته شواهد نهایی همان نسخه هستند. پروژه state محلی React دارد؛ کتابخانه state سراسری مشخصی از manifest آن یا مرجع در این بررسی شناسایی نشد.

## گراف واردات برای نامزدهای اصلی

نشانه `→` وابستگی مستقیم سورس است؛ نمودار گزیده است و به معنی کامل بودن بسته‌های انتقالی یا تأیید سازگاری نیست.

- `button.tsx` → `radix-ui` Slot + `class-variance-authority` + `lucide-react` + `lib/utils.ts` → `clsx` + `tailwind-merge`.
- `input.tsx` → `class-variance-authority` + `cn` → `clsx` + `tailwind-merge`.
- `dialog.tsx` و `sheet.tsx` → `radix-ui` Dialog + CVA + Lucide + `cn`؛ Client Component و portal دارند، محل portal و تم/جهت باید آزموده شود.
- `data-grid.tsx` → TanStack Table + context داخلی؛ `data-grid-table.tsx` → grid context + checkbox + TanStack + CVA + `cn`؛ `data-grid-pagination.tsx` → button + select + skeleton + grid context + Lucide. نحوه صفحه‌بندی سمت سرور باید به API فعلی متصل بماند.
- `form.tsx` → `react-hook-form` + `@radix-ui/react-slot` + `radix-ui` Label + `label.tsx` + `cn`؛ نیازهای transitive و peer جداگانه لازم‌اند.
- `command.tsx` → `cmdk` + dialog + نوع `@radix-ui/react-dialog` + Lucide + `cn`; `drawer.tsx` → `vaul` + `cn`.
- `calendar.tsx` → `react-day-picker` + button + Lucide + `cn`؛ `datefield.tsx` → `react-aria-components` + input + CVA + `cn`.
- `chart.tsx` → `recharts` + context داخلی + `cn`؛ `kanban.tsx` → `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `@radix-ui/react-slot` + context داخلی. دو بسته آخر در manifest اصلی دمو به‌صورت مستقیم ثبت نشده‌اند؛ اتکا به نصب گذرا ریسک دارد.
- `sonner.tsx` → `sonner` + `next-themes`؛ `tooltip.tsx` → `radix-ui` + CVA + `cn`؛ `table.tsx` → `cn`. برخی نامزدها Client هستند؛ نبود `use client` در فایل الزاماً تضمین اجرای مستقل سرور نیست، زیرا مرز والد و importهای تعاملی مؤثر است. ارتباط مستقیم این اجزای پایه با Auth یا DB در importهای بررسی‌شده دیده نشد؛ این نتیجه به کل قالب تعمیم ندارد.

## دستور مشروط، نه دستور اجرا

اگر در مرحله بعد مالک نصب را تأیید کند و تنها انتقال منطبق button/input و زنجیره فوق انتخاب شود، کاندید اولیه برای بررسی حل وابستگی و مجوز چنین است:

`npm install --save-exact radix-ui@1.4.3 class-variance-authority@0.7.1 clsx@2.1.1 tailwind-merge@3.4.0`

این دستور تست یا اجرا نشده، ممکن است بسته‌های دیگری برای جزء انتخابی لازم شوند، و نصب اکنون مجاز نیست. برای حل واقعی از `--force` یا `--legacy-peer-deps` استفاده نشود. Prisma، NextAuth، auth adapter، سرویس S3، seed، کتابخانه‌های دمو و پکیج‌های بدون نیاز را نصب نکنید.

## به‌روزرسانی مرحله ۰۸-A (۲۰۲۶-۱۲-۲۹)

- `package.json` و `package-lock.json` در 08-A تغییر نکردند؛ هیچ بسته‌ای نصب نشد. جدول بالا سند تاریخی مرحله ۰۴ است.
- بستار کامل و به‌روز اجزای منتخب در `metronic-dependency-closure.md` و فهرست نصب/تعویق/رد در `metronic-extraction-manifest.md` است.
- کاندید دقیق نصب 08-B (منتظر تأیید مالک، همه MIT، نسخه‌های lock دموها): `@tanstack/react-table@8.21.3`، `react-hook-form@7.68.0`، `recharts@2.15.1` (تنها کتابخانه نمودار؛ ApexCharts@4.7.0 رد شد)، `react-day-picker@9.12.0` و `@radix-ui/react-slot@1.2.3` (افزودن به‌عنوان direct؛ از قبل transitive با همین نسخه در lock پروژه؛ باید dedupe با `npm ls` بررسی شود).
- تعویق: `@hookform/resolvers@5.2.2` و `zod@4.6.7` (zod فعلاً فقط dev transitive است)، `date-fns@4.1.0`، `@dnd-kit/core@6.3.1` + `sortable@10.0.0` + `modifiers@9.0.0` + `utilities@3.2.2`، `@headless-tree/core@1.5.1`، `react-resizable-panels@3.0.6`، `@tanstack/react-query@5.90.12`، `react-aria-components@1.13.0`.
- رد: `apexcharts@4.7.0` + `react-apexcharts@1.7.0`، `@remixicon/react@4.7.0`، `motion`، `framer-motion`، `vaul@1.1.2`، `embla-carousel-react@8.6.0`، `input-otp@1.4.2`، `next-themes@0.4.6`، `tw-animate-css@1.4.0` و همه وابستگی‌های دمو/بک‌اند (NextAuth، Prisma، S3، faker، leaflet، adapterهای auth و…).
- `lucide-react@1.94.0` پروژه حفظ می‌شود؛ نام ۳۰ آیکون مورداستفاده اجزای منتخب در نسخه نصب‌شده موجود است (نسخه دموها 0.525.0).
