# نقشه کامپوننت‌های Metronic — مرحله ۰۶

تاریخ: ۲۰۲۶-۱۲-۲۸. منبع: `../gitira-design-reference/metronic/react-demos/nextjs/` نسخه 9.4.13 (فقط خواندنی). مسیر پروژه: Gitira. در این مرحله هیچ صفحه یا AdminShell بازطراحی نشد و فایل‌های `package.json` و `package-lock.json` تغییر نکردند.

## خلاصه معماری

- پوشه مقصد کامپوننت‌ها: `src/components/admin/metronic/ui/`. alias `@/*` پروژه حفظ شد.
- تابع `cn` در `src/lib/admin/utils.ts` (نسخه واقعی `lib/utils.ts` قالب) قرار گرفت؛ `@/lib/utils` قالب به `@/lib/admin/utils` و `@/components/ui/*` قالب به `@/components/admin/metronic/ui/*` تغییر یافت.
- `src/lib/admin/portal.ts`: ساخت و مدیریت container پورتال‌ها (`#gitira-admin-portal`) با `data-gitira-admin` و همگام‌سازی `data-admin-theme`، `dir` و `lang` با shell. بنابراین Dialog، Alert Dialog، Sheet، Dropdown و Select داخل محدوده تم و CSS مدیریت باز می‌شوند.
- CSS مدیریت در `src/styles/admin/` قرار دارد و فقط با `[data-gitira-admin]` فعال می‌شود. `theme` و `layout` در `src/app/[lang]/admin/layout.tsx` ایمپورت شدند و `data-gitira-admin=""` به ریشه `AdminShell.tsx` افزوده شد (بدون تغییر ظاهر).
- هیچ ایمپورتی از پوشه design-reference در سورس عملیاتی وجود ندارد.

## فایل‌های CSS

| فایل | نقش |
| --- | --- |
| `src/styles/admin/tokens.css` | توکن‌های معنایی روی `[data-gitira-admin]` برای روشن/تاریک/سامانه. رنگ‌های اصلی گیتیرا: Primary `#007065`، Navy `#061C31`، Mint `#5EEAD4`، Background `#F7F9FC`، Danger `#DC2626`، Warning نمایشی `#F59E0B` و توکن متنی در دسترس `#B45309` در روشن. Sidebar تیره با `--sidebar` و `--sidebar-active`. فونت Vazir/Inter موجود پروژه. |
| `src/styles/admin/metronic.css` | ورودی Tailwind 4 بدون Preflight (`theme.css` + `utilities.css` با `important` و `source(none)`)، `@source` محدود به `components/admin/metronic` و صفحات مدیریت. نگاشت `@theme inline` به توکن‌ها، variant سفارشی `dark` بر پایه `data-admin-theme`، و utilityهای انیمیشن (animate-in/out، fade/zoom/slide، accordion). |
| `src/styles/admin/theme.css` | ریست‌های محدود به `[data-slot]` برای خنثی‌کردن قواعد سراسری قدیمی (globals.css) فقط داخل کامپوننت‌های Metronic؛ رفتار focus-visible، Toaster و `prefers-reduced-motion`. |
| `src/styles/admin/layout.css` | متغیرهای چیدمان Demo 1 (عرض سایدبار، ارتفاع هدر، transition) برای مرحله چیدمان. |
| `scripts/postcss-admin-scope.cjs` | پلاگین PostCSS که خروجی Tailwind را فقط برای `src/styles/admin/*` به `[data-gitira-admin]` محدود می‌کند؛ هیچ `:root, :host` یا selector بدون scope در خروجی dev باقی نماند (بررسی CSS زنده: ۰ مورد `:root, :host`). |

`postcss.config.mjs` از فرم آرایه‌ای استفاده می‌کند تا پلاگین محلی با Turbopack کار کند. `rtl.css` ایجاد نشد چون RTL در کامپوننت‌ها با ویژگی‌های منطقی (`start/end`, `ms/me`, `ps/pe`) و variantهای `rtl:` خود Tailwind پوشش داده شده است.

## نقشه کامپوننت‌ها

مسیر منبع همه ردیف‌ها `../gitira-design-reference/metronic/react-demos/nextjs/components/ui/` و مقصد `src/components/admin/metronic/ui/` است مگر در ردیف‌های دیگر ذکر شود.

| کامپوننت | فایل منبع | مسیر مقصد | وابستگی‌ها | تغییرات اعمال‌شده / علت | RTL | Dark | تست |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Button | `button.tsx` | `src/components/admin/metronic/ui/button.tsx` | radix-ui (Slot)، CVA، lucide-react، `cn` | فقط اصلاح importها | پشتیبانی منطقی و بررسی بصری RTL | تست‌شده در light/dark | مرورگر: variantها، disabled، رنگ Primary/Secondary، رندر RTL |
| Card | `card.tsx` | همان پوشه | CVA، `cn` | فقط import | بله (بصری) | بله | رندر و بررسی بصری در light/dark/responsive |
| Badge | `badge.tsx` | همان پوشه | radix-ui، CVA، `cn` | import؛ توکن‌های accent/foreground موفقیت/هشدار/اطلاعات به tokens اضافه شد | بله | بله | رندر و بررسی بصری همه variantها |
| Avatar | `avatar.tsx` | همان پوشه | radix-ui، CVA، `cn` | import | بله | بله | رندر و بررسی بصری |
| Input | `input.tsx` | همان پوشه | CVA، `cn` | import | بله | بله | مرورگر: focus (تغییر border) و aria-invalid (border خطا) |
| Textarea | `textarea.tsx` | همان پوشه | CVA، `cn` | import | بله | بله | رندر و بررسی بصری |
| Label | `label.tsx` | همان پوشه | radix-ui، CVA، `cn` | import | بله | بله | رندر و بررسی بصری |
| Select | `select.tsx` | همان پوشه | radix-ui، lucide-react، CVA، `cn` | import + پورتال با `getAdminPortalContainer()` تا تم/CSS مدیریت اعمال شود | گزینه‌ها و trigger در RTL بررسی شد | بله (از طریق پورتال) | مرورگر: باز شدن و انتخاب Reviewer |
| Checkbox | `checkbox.tsx` | همان پوشه | radix-ui، lucide-react، CVA، `cn` | import | بله | بله | مرورگر: toggle شدن checked |
| Switch | `switch.tsx` | همان پوشه | radix-ui، CVA، `cn` | import | بله | بله | مرورگر: toggle شدن |
| Separator | `separator.tsx` | همان پوشه | radix-ui، `cn` | import | بله | بله | رندر بصری |
| Skeleton | `skeleton.tsx` | همان پوشه | `cn` | import | بله | بله | رندر بصری |
| Alert | `alert.tsx` | همان پوشه | button، CVA، lucide-react، `cn` | import (button به مسیر پروژه) | بله | بله | رندر بصری primary solid و warning light در light/dark |
| Dropdown Menu | `dropdown-menu.tsx` | همان پوشه | radix-ui، lucide-react، `cn` | import + container پورتال در Portal wrapper و `DropdownMenuContent` | بله (پورتال هم‌جهت) | بله | مرورگر: باز شدن در پورتال، رنگ پس‌زمینه، بستن با Escape |
| Dialog | `dialog.tsx` | همان پوشه | radix-ui، CVA، lucide-react، `cn` | import + container پورتال | بله (بستن در سمت end) | بله | مرورگر: پورتال، پس‌زمینه light/dark، رنگ متن title در dark، بستن با Escape، موبایل |
| Alert Dialog | `alert-dialog.tsx` | همان پوشه | radix-ui، button، CVA، `cn` | import + container پورتال | بله | بله | مرورگر: باز شدن و Cancel |
| Sheet | `sheet.tsx` | همان پوشه | radix-ui، CVA، lucide-react، `cn` | import + container پورتال | بله (`start/end` و `rtl:slide-*` خود منبع) | بله | مرورگر: باز شدن در پورتال، پس‌زمینه، بستن با Escape |
| Tooltip | `tooltip.tsx` | همان پوشه | radix-ui، CVA، `cn` | import؛ در منبع Portal ندارد پس تغییر پورتال لازم نبود | بله | بله | مرورگر: نمایش با hover |
| Breadcrumb | `breadcrumb.tsx` | همان پوشه | radix-ui، lucide-react، `cn` | import | بله (`rtl:rotate-180` منبع) | بله | رندر بصری |
| Scroll Area | `scroll-area.tsx` | همان پوشه | radix-ui، `cn` | import | بله | بله | رندر بصری با اسکرول |
| Accordion Menu | `accordion-menu.tsx` | همان پوشه | radix-ui، CVA، lucide-react، `cn` | import + جایگزینی `useEffect` همگام‌سازی `selectedValue` با الگوی sync در render تا خطای ESLint React Compiler (`set-state-in-effect`) برطرف شود؛ رفتار موردنظر حفظ شد | خصوصیات منطقی؛ آزمون مرورگری انجام نشد | آزمون مرورگری انجام نشد | فقط Type Check و Lint؛ در پیش‌نمایش مرورگر رندر/تست نشد |
| Command | `command.tsx` | همان پوشه | cmdk، dialog، lucide-react، `@radix-ui/react-dialog` (نوع)، `cn` | import؛ Dialog داخلی از پورتال مدیریت استفاده می‌کند | بله | بله | رندر بصری داخل پیش‌نمایش؛ تعامل انتخاب آزموده نشد |
| Popover | `popover.tsx` | همان پوشه | radix-ui، `cn` | import؛ در منبع Portal ندارد | بله | بله | رندر trigger؛ باز شدن popover در تست مرورگر آزموده نشد |
| Tabs | `tabs.tsx` | همان پوشه | radix-ui، CVA، `cn` | import | بله | بله | مرورگر: تغییر tab و نمایش محتوا |
| Progress | `progress.tsx` | همان پوشه | radix-ui، `cn` | import | بله | بله | رندر بصری |
| Toast (Sonner) | `sonner.tsx` | همان پوشه | sonner، react | حذف `next-themes`؛ تم از `data-admin-theme` و prop `theme` می‌آید؛ wrapper با `data-gitira-admin`؛ خواندن `prefers-color-scheme` برای حالت system | بله | بله | مرورگر: نمایش toast در light |

### وابستگی‌های مشترک

`src/lib/admin/utils.ts` وابسته به `clsx@2.1.1` و `tailwind-merge@3.4.0`. کامپوننت‌ها از بسته‌های نصب‌شده مرحله ۰۵ استفاده می‌کنند: `radix-ui@1.4.3`، `@radix-ui/react-dialog@1.1.15`، `class-variance-authority@0.7.1`، `clsx@2.1.1`، `tailwind-merge@3.4.0`، `cmdk@1.1.1`، `sonner@2.0.7` و `lucide-react@1.94.0` موجود. هیچ وابستگی جدیدی در این مرحله نصب نشد.

## محیط پیش‌نمایش توسعه

- مسیر: `src/app/[lang]/admin-design-preview/` (صفحه و `DesignPreview.tsx`). در `NODE_ENV === "production"` تابع `notFound()` اجرا می‌شود تا در نسخه production صفحه نمایشی عمومی نباشد؛ در لینک‌های سایت یا منوی مدیریت جایی ندارد.
- تصاویر واقعی مرورگر: `qa/admin/phase06/` (پوشه `qa/` در `.gitignore` است). شامل: `preview-light-fa-rtl.png`، `preview-dark-fa-rtl.png`، `preview-dark-ltr.png`، `preview-light-mobile.png`، `dialog-light-fa.png`، `dialog-dark-fa.png`، `dialog-light-mobile.png`، `sheet-light-fa.png`، `dropdown-light.png`، `public-home-fa-1440.png`، `admin-login-after.png`.

## نتیجه آزمون مرورگر (Chrome واقعی با playwright-core)

۲۴ مورد از ۲۴ مورد موفق، بدون خطای console/page (به‌جز ۴۰۴ پیش‌فرض `favicon.ico`):
Button variant/disabled، Input focus و error، Checkbox، Switch، Select، Dropdown در پورتال، Dialog light/dark (پس‌زمینه و رنگ عنوان در پورتال)، Alert Dialog، Sheet، Tooltip، Tabs، Toast، RTL، LTR، تم تاریک، موبایل ۳۹۰px بدون سرریز افقی و Dialog در viewport موبایل، و صفحه عمومی `/fa` بدون ریشه یا توکن مدیریتی. صفحه `fa/admin/login` در مرورگر باز و با ظاهر قبلی مشاهده شد.

## محدودیت‌ها و آزمون‌های انجام‌نشده

- Accordion Menu در پیش‌نمایش مرورگر رندر و آزمون نشد.
- باز شدن Popover و تعامل انتخاب Command در مرورگر آزمون نشد (فقط رندر).
- دسترس‌پذیری کامل کیبورد و کنتراست همه حالت‌ها به‌صورت ابزار خودکار سنجیده نشد؛ کنتراست رنگ‌های توکن بر اساس محاسبه نسبی انتخاب شد و بازبینی بصری انجام شد.
- AdminShell و صفحات داخلی پنل بازطراحی نشدند؛ ورود به پنل و مشاهده صفحات داخلی نیازمند اعتبارنامه است و در این مرحله آزمون نشد.
- Build در مرحله TypeScript به دلیل دو خطای قدیمی `src/app/[lang]/layout.tsx` متوقف می‌شود (خطای جدیدی اضافه نشد)؛ به همین دلیل ۴۰۴ بودن مسیر پیش‌نمایش در خروجی production عملاً آزمون نشد.

## به‌روزرسانی مرحله ۰۸-A (۲۰۲۶-۱۲-۲۹)

- این نقشه برای ۲۶ کامپوننت موجود و ۱۳ جزء Layout همچنان معتبر است؛ هیچ‌یک در 08-A تغییر نکرد و هیچ فایلی به `src/` اضافه نشد.
- ممیزی کامل چهار آرشیو 9.4.13 انجام شد (CRC سالم، هش یکسان با پوشه مرجع). از ۹۶ فایل UI یکتا: A=26، B=17، C=2، D=8 (+۱۷ فایل EventCalendar Concepts)، E=1 (`file-upload` بازسازی)، F=24 (+`rating`)؛ Starter و HTML انتقال ندارند. جزئیات: `metronic-full-component-audit.md` و `metronic-archive-inventory.md`.
- برنامه انتقال 08-B (تأییدنشده، هنوز اجرا نشده) طبق `metronic-extraction-manifest.md`: ۶ فایل در `data-grid/`، `forms/form.tsx`، `forms/file-upload.tsx` (بازسازی مستقل)، `charts/chart.tsx`، `calendar/calendar.tsx`، ۱۰ جزء در `ui/` (accordion، collapsible، kbd، pagination، radio-group، slider، stepper، table، toggle، toggle-group) و دو hook در `src/hooks/admin/`؛ جمعاً ۲۲ فایل. نیازمندی‌ها و استثناها در `metronic-dependency-closure.md`.
- الگوهای صفحه‌های آینده (CRM، Mail، تقویم رویداد، Todo/Kanban، AI، Store Inventory، Real Estate، حساب/امنیت/Audit) در `metronic-design-pattern-library.md` مستند شد و راهنمای توسعه‌دهنده در `metronic-design-system-guide.md` و پوشش ماژول‌ها در `metronic-module-coverage.md` است.
