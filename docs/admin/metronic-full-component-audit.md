# ممیزی کامل اجزای Metronic — مرحله ۰۸-A

تاریخ: ۲۹ دسامبر ۲۰۲۶. مبنا: استخراج امن و بررسی ایستای `metronic-tailwind-react-demos.zip`، `metronic-tailwind-react-concepts.zip`، `metronic-tailwind-react-starter-kit.zip` و `metronic-tailwind-html-starter-kit.zip` (همه 9.4.13). این سند فقط تحلیل است؛ در این زیرمرحله هیچ فایلی منتقل، نصب یا اجرا نشد.

دسته‌بندی: **A** قبلاً منتقل‌شده و قابل استفاده، **B** لازم برای صفحات فعلی/نزدیک، **C** لازم برای ماژول‌های مصوب آینده، **D** فقط الگوی طراحی (سورس منتقل نمی‌شود)، **E** پیاده‌سازی مستقل، **F** غیرلازم برای Gitira، **G** مسدود/ناقص.

## خلاصه عددی

| گروه | تعداد | توضیح |
| --- | --- | --- |
| فایل‌های `components/ui` یکتا در سه بسته React | ۹۶ | ۷۸ Demos + ۱۸ اختصاصی Concepts (شامل ۱ فایل صفر بایت) |
| فایل‌های UI غیرخالی و یکتا | ۹۵ | `file-upload.tsx` در هر سه بسته صفر بایت است |
| قبلاً در پروژه (A) | ۲۶ | همان ۲۶ فایل `src/components/admin/metronic/ui/` مرحله ۰۶ |
| انتقال در 08-B (B + C) | ۱۹ | ۱۷ جزء B + ۲ جزء C (`chart`، `calendar`) |
| بازسازی مستقل در 08-B (E) | ۱ | `file-upload` بر پایه hook سالم |
| فقط الگوی طراحی (D) | ۸ + ۱۷ | ۸ جزء Demos + ۱۷ فایل تقویم رویداد Concepts (به‌علاوه `rating` در F) |
| غیرلازم (F) | ۲۴ + ۱ | ۲۴ جزء Demos + `rating.tsx` از Concepts |
| Starter Kit | ۷۷ | همه بایت‌به‌بایت تکراری Demos؛ ارزش انتقال ندارد |
| کامپوننت‌های اختصاصی Concepts (خارج از ui) | ۲۵۷ فایل | `components/layouts/*` و `components/{avatar-group,screen-loader}` — فقط الگو (D) |

جمع Demos UI: 26 A + 17 B + 2 C + 8 D + 1 E(از فایل خراب) + 24 F = **۷۸**.

## اجزای `components/ui` — بسته React Demos (۷۸ فایل)

منبع همه ردیف‌ها `react-demos/typescript/nextjs/components/ui/` نسخه 9.4.13 است. «وابستگی» فقط importهای مستقیم بیرونی است؛ زنجیره داخلی در `metronic-dependency-closure.md` آمده است. پروژه React 19.2.6 / Next 16.4.6 / Tailwind 4.1.17 دارد؛ سازگاری هر جزء در 08-B عملی آزموده می‌شود.

| فایل | دسته | تصمیم و دلیل فنی | وابستگی مستقیم بیرونی | نکته RTL/تم/سازگاری |
| --- | --- | --- | --- | --- |
| `accordion-menu.tsx` | A | منتقل‌شده در ۰۶؛ در ۰۷ برای `asChild` و سایدبار اصلاح شد. | radix-ui، CVA، lucide، react | تست‌شده در پوسته و RTL |
| `accordion.tsx` | B | انتقال در 08-B؛ برای بخش‌های بازشو (پیش‌فرض‌های پیشرفته، ریزجزئیات، فیلترها). | radix-ui، CVA، lucide، react | منطقی؛ باید در پیش‌نمایش تست شود |
| `alert-dialog.tsx` | A | منتقل‌شده ۰۶؛ پورتال مدیریتی دارد. | radix-ui، CVA، react | تست‌شده |
| `alert.tsx` | A | منتقل‌شده ۰۶. | CVA، lucide، react | تست‌شده |
| `aspect-ratio.tsx` | F | فقط wrapper ساده Radix AspectRatio؛ نیاز واقعی ندارد و با CSS قابل انجام است. | radix-ui، react | — |
| `avatar-group.tsx` | D | الگوی گروه آواتار؛ به `motion/react` وابسته است و برای Gitira موردنیاز فوری نیست؛ بعداً با `Avatar` موجود بازسازی شود. | motion/react، react | انیمیشن؛ نیاز به RTL ندارد |
| `avatar.tsx` | A | منتقل‌شده ۰۶. | radix-ui، CVA، react | تست‌شده |
| `badge.tsx` | A | منتقل‌شده ۰۶؛ توکن‌های success/warning/info اضافه شد. | radix-ui، CVA، react | تست‌شده |
| `breadcrumb.tsx` | A | منتقل‌شده ۰۶؛ در پوسته استفاده می‌شود. | radix-ui، lucide، react | `rtl:rotate-180` منبع |
| `button.tsx` | A | منتقل‌شده ۰۶؛ `mode="icon"`، `size`، `buttonVariants` دارد. | radix-ui، CVA، lucide، react | تست‌شده |
| `calendar.tsx` | C | انتقال در 08-B به‌عنوان پایه انتخاب تاریخ (میلادی)؛ نیاز `react-day-picker@9.12.0`. پشتیبانی جلالی ندارد (Gap ثبت شد). | react-day-picker، lucide، react | RTL chevron؛ کلاس‌ها با v9.12 باید تست شود |
| `card.tsx` | A | منتقل‌شده ۰۶؛ `CardHeader/CardTable/CardHeading/CardToolbar` دارد. | CVA، react | تست‌شده |
| `carousel.tsx` | F | نیاز به `embla-carousel-react`؛ در پنل مدیریت کاربردی ندارد. | embla-carousel-react، lucide، react | — |
| `chart.tsx` | C | انتقال در 08-B به‌عنوان تنها پایه نمودار (Recharts)؛ نیاز `recharts@2.15.1`. باید سلکتور تم تیره از `.dark` به `[data-admin-theme="dark"]` اصلاح شود. | recharts، react | محور RTL خودکار آینه نمی‌شود؛ تست لازم |
| `checkbox.tsx` | A | منتقل‌شده ۰۶. | radix-ui، CVA، lucide، react | تست‌شده |
| `code.tsx` | F | نمایش نمونه‌کد/کپی؛ کاربرد محصولی ندارد (hook کپی جدا منتقل می‌شود). | radix-ui، CVA، lucide، react | — |
| `collapsible.tsx` | B | انتقال 08-B؛ بخش‌های جمع‌شو برای ریزجزئیات و فیلترهای تحریریه. | radix-ui، react | منطقی |
| `command.tsx` | A | منتقل‌شده ۰۶؛ در پالت Ctrl+K استفاده می‌شود. | cmdk، dialog، lucide، react | تست‌شده |
| `context-menu.tsx` | F | منوی راست‌کلیک؛ در پنل مدیریت الگوی اصلی نیست (عملیات ردیف با DropdownMenu). | `@radix-ui/react-context-menu`، lucide، react | — |
| `counting-number.tsx` | F | عدد متحرک با `motion/react`؛ برای داشبورد داده‌محور لازم نیست. | motion/react، react | — |
| `data-grid.tsx` | B | انتقال 08-B به `data-grid/`؛ هسته DataGrid و context؛ نیاز `@tanstack/react-table@8.21.3`. | `@tanstack/react-table`، react | منطقی |
| `data-grid-table.tsx` | B | انتقال 08-B؛ جدول، skeleton، انتخاب ردیف، گسترش ردیف، sticky؛ افزودن `'use client'`. | `@tanstack/react-table`، CVA، react | pinning با left/right فیزیکی؛ RTL باید بررسی/اصلاح شود |
| `data-grid-column-header.tsx` | B | انتقال 08-B؛ مرتب‌سازی، منوی ستون (pin/move/visibility). | `@tanstack/react-table`، lucide، react | آیکون‌های جهت‌دار در RTL باید بررسی شوند |
| `data-grid-column-filter.tsx` | B | انتقال 08-B؛ فیلتر faceted با Popover+Command+Badge. | `@tanstack/react-table`، lucide، react | متن‌های انگلیسی باید بومی‌سازی شوند |
| `data-grid-column-visibility.tsx` | B | انتقال 08-B؛ نمایش/مخفی‌کردن ستون‌ها. | `@tanstack/react-table`، react | — |
| `data-grid-pagination.tsx` | B | انتقال 08-B؛ صفحه‌بندی، اندازه صفحه، skeleton. | lucide، react | برچسب‌ها انگلیسی؛ باید دوزبانه شود |
| `data-grid-table-dnd-rows.tsx` | D | الگوی جابه‌جایی ردیف؛ نیاز به ۴ بسته `@dnd-kit/*`؛ فعلاً منتقل نمی‌شود. | dnd-kit، react-table، lucide، react | کشیدن/رهاکردن نیاز دسترس‌پذیری کیبورد |
| `data-grid-table-dnd.tsx` | D | الگوی جابه‌جایی ستون؛ همان دلیل بالا. | dnd-kit، react-table، lucide، react | همان |
| `datefield.tsx` | D | ورودی تاریخ/زمان React Aria؛ نیاز `react-aria-components` (سنگین) و پشتیبانی جلالی ندارد؛ فقط الگو مستند می‌شود. | react-aria-components، CVA، react | RTL و تاریخ جلالی Gap |
| `dialog.tsx` | A | منتقل‌شده ۰۶؛ پورتال مدیریتی دارد. | radix-ui، CVA، lucide، react | تست‌شده |
| `drawer.tsx` | F | معادل Sheet با `vaul`؛ پروژه از Sheet پورتال‌دار خود استفاده می‌کند. | vaul، react | — |
| `dropdown-menu.tsx` | A | منتقل‌شده ۰۶؛ پورتال مدیریتی دارد. | radix-ui، lucide، react | تست‌شده |
| `file-upload.tsx` | G/E | **صفر بایت در همه آرشیوها**؛ غیرقابل استفاده. در 08-B یک `FileUpload` مستقل و واقعی بر پایه `hooks/use-file-upload.ts` ساخته می‌شود. | — | بدون منبع سالم |
| `form.tsx` | B | انتقال 08-B؛ `Form/FormField/FormItem/FormLabel/FormControl/FormDescription/FormMessage`؛ نیاز `react-hook-form@7.68.0` و `@radix-ui/react-slot@1.2.3` (direct). | react-hook-form، `@radix-ui/react-slot`، radix-ui، react | منطقی؛ تست اعتبارسنجی/خطا |
| `github-button.tsx` | F | دکمه شبکه اجتماعی با motion؛ بی‌ربط به محصول. | motion/react، CVA، lucide، react | — |
| `gradient-background.tsx` | F | پس‌زمینه تزئینی متحرک؛ خلاف راهنمای ساده و حرفه‌ای Gitira. | motion/react، react | — |
| `grid-background.tsx` | F | پس‌زمینه شبکه‌ای تزئینی. | motion/react، react | — |
| `hover-background.tsx` | F | پس‌زمینه تعاملی تزئینی. | motion/react، react | — |
| `hover-card.tsx` | F | کارت شناور hover؛ کاربرد ضروری در پنل شناسایی نشد. | `@radix-ui/react-hover-card`، react | — |
| `input.tsx` | A | منتقل‌شده ۰۶؛ `InputGroup`، `InputAddon`، `InputWrapper`، `inputVariants` دارد. | CVA، react | تست‌شده |
| `input-otp.tsx` | F | نیاز `input-otp`؛ Gitira جریان کد یک‌بارمصرف ندارد. | input-otp، lucide، react | — |
| `kanban.tsx` | D | الگوی هیئت تحریریه/وضعیت؛ نیاز dnd-kit و تست دسترس‌پذیری؛ فعلاً فقط الگو مستند می‌شود. | `@dnd-kit/core`، sortable، utilities، `@radix-ui/react-slot`، react | کشیدن/رهاکردن؛ موبایل پیچیده |
| `kbd.tsx` | B | انتقال 08-B؛ نمایش کلید میانبر (Ctrl+K) در جست‌وجو و راهنما؛ بدون وابستگی جدید. | CVA، react | — |
| `label.tsx` | A | منتقل‌شده ۰۶. | radix-ui، CVA، react | تست‌شده |
| `marquee.tsx` | F | متن متحرک تزئینی. | react | — |
| `menubar.tsx` | F | منوی افقی دسکتاپ؛ ساختار پنل سایدبار دارد. | radix-ui، lucide، react | — |
| `navigation-menu.tsx` | F | منوی ناوبری سایت عمومی؛ پنل از سایدبار استفاده می‌کند. | radix-ui، CVA، lucide، react | — |
| `pagination.tsx` | B | انتقال 08-B؛ اجزای ساده صفحه‌بندی برای جدول‌های سبک. | lucide، react | `sr-only` انگلیسی |
| `popover.tsx` | A | منتقل‌شده ۰۶ (بدون Portal؛ داخل محدوده مدیریت رندر می‌شود). | radix-ui، react | تست‌شده |
| `progress.tsx` | A | منتقل‌شده ۰۶. | radix-ui، react | تست‌شده |
| `radio-group.tsx` | B | انتقال 08-B؛ فرم‌ها (وضعیت انتشار، نقش، نوع منبع). | radix-ui، CVA، lucide، react | منطقی |
| `resizable.tsx` | D | الگوی پنل قابل تغییر اندازه؛ نیاز `react-resizable-panels`؛ فعلاً الگو. | react-resizable-panels، lucide، react | — |
| `scroll-area.tsx` | A | منتقل‌شده ۰۶. | radix-ui، react | تست‌شده |
| `scrollspy.tsx` | F | اسکرول‌اسپای صفحه؛ کاربرد مدیریتی ندارد. | react | — |
| `select.tsx` | A | منتقل‌شده ۰۶؛ پورتال مدیریتی؛ `indicatorPosition` و `size` دارد. | radix-ui، CVA، lucide، react | تست‌شده |
| `separator.tsx` | A | منتقل‌شده ۰۶. | radix-ui، react | تست‌شده |
| `sheet.tsx` | A | منتقل‌شده ۰۶؛ جهت منطقی `start` در ۰۷ اصلاح شد. | radix-ui، CVA، lucide، react | تست‌شده RTL/LTR |
| `shimmering-text.tsx` | F | متن درخشان متحرک؛ تزئینی. | motion/react، react | — |
| `skeleton-with-pattern.tsx` | F | skeleton تزئینی با الگو؛ Skeleton موجود کافی است. | react | — |
| `skeleton.tsx` | A | منتقل‌شده ۰۶. | react | تست‌شده |
| `slider.tsx` | B | انتقال 08-B؛ فیلترهای بازه عددی/تاریخی در صفحات داده. | radix-ui، react | RTL باید تست شود |
| `sliding-number.tsx` | F | انیمیشن عدد با framer-motion؛ غیرلازم. | framer-motion، react | — |
| `sonner.tsx` | A | منتقل‌شده ۰۶؛ بدون `next-themes` و سازگار با `data-admin-theme`. | sonner، react | تست‌شده |
| `sortable.tsx` | D | مرتب‌سازی کشیدنی عمومی با dnd-kit؛ فعلاً الگو. | dnd-kit، `@radix-ui/react-slot`، react | — |
| `stepper.tsx` | B | انتقال 08-B؛ wizard ورود گروهی و فرم‌های چندمرحله‌ای؛ بدون وابستگی جدید. | react | `role=tablist`/کیبورد دارد؛ کلاس‌های `group-data` باید تست شود |
| `svg-text.tsx` | F | متن SVG متحرک؛ تزئینی. | react | — |
| `switch.tsx` | A | منتقل‌شده ۰۶. | radix-ui، CVA، react | تست‌شده |
| `table.tsx` | B | انتقال 08-B؛ جدول ساده برای داده‌های کم/ثابت (سیستم DataGrid برای فهرست‌های مدیریتی). | react | wrapper اسکرول افقی دارد |
| `tabs.tsx` | A | منتقل‌شده ۰۶. | radix-ui، CVA، react | تست‌شده |
| `textarea.tsx` | A | منتقل‌شده ۰۶. | CVA، react | تست‌شده |
| `text-reveal.tsx` | F | انیمیشن متن. | motion/react، react | — |
| `toggle-group.tsx` | B | انتقال 08-B؛ انتخاب نمایش فهرست/کارت و فیلترهای چندگانه. | toggle، radix-ui، CVA، react | — |
| `toggle.tsx` | B | انتقال 08-B؛ دکمه‌های وضعیت فعال/غیرفعال (مثل ویرایشگر قالب). | radix-ui، CVA، react | — |
| `tooltip.tsx` | A | منتقل‌شده ۰۶؛ در ۰۷ پورتال مدیریتی گرفت. | radix-ui، CVA، react | تست‌شده |
| `tree.tsx` | D | نمایش درختی (سازمان/دانشگاه/رشته)؛ نیاز `@headless-tree/core`؛ فعلاً الگو. | `@headless-tree/core`، lucide، radix-ui، react | کیبورد و RTL نیاز بررسی |
| `typing-text.tsx` | F | متن تایپی متحرک. | motion/react، react | — |
| `video-text.tsx` | F | متن با پس‌زمینه ویدئو. | react | — |
| `word-rotate.tsx` | F | چرخش کلمات. | motion/react، react | — |

### اجزای UI اختصاصی Concepts (۱۸ فایل)

| فایل | دسته | تصمیم و دلیل | وابستگی مستقیم |
| --- | --- | --- | --- |
| `rating.tsx` | F | ستاره امتیازدهی؛ در ماژول‌های برنامه‌ریزی‌شده Gitira کاربرد ندارد. | lucide، react |
| `calendar/` (۱۷ فایل: `event-calendar.tsx`، `month-view`، `week-view`، `day-view`، `agenda-view`، `event-dialog`، `event-item`، `events-popup`، `draggable-event`، `droppable-cell`، `calendar-dnd-context`، `constants`، `types`، `utils`، `index`، `hooks/use-current-time-indicator`، `hooks/use-event-visibility`) | D | تقویم رویداد کامل (ماه/هفته/روز/برنامه + دیالوگ رویداد + جابه‌جایی)؛ به `date-fns`، `@remixicon/react`، `@dnd-kit/*`، `sonner`، `@/components/layouts/calendar/components/toolbar` وابسته است؛ جلالی ندارد؛ سورس منتقل نمی‌شود و مشخصات آن در `metronic-design-pattern-library.md` ثبت شد. | date-fns، dnd-kit، @remixicon/react، lucide، sonner |

> ۷۸ فایل هم‌نام Concepts نسخه‌های 9.4.13 با تفاوت‌های عمدتاً قالب‌بندی/چیدمان import هستند (بررسی `diff -w` روی نامزدهای انتقال: بدون تغییر رفتاری معنادار در نمونه‌های بررسی‌شده). مبنای انتقال برای اجزای مشترک، Demos است تا با منشأ ۲۶ جزء مرحله ۰۶ یکسان باشد.

## سایر منابع React Demos (خارج از `components/ui`)

| گروه | فایل‌های بررسی‌شده | دسته | تصمیم |
| --- | --- | --- | --- |
| Layouts (`app/components/layouts/demo1`) | `layout.tsx`، `sidebar`، `sidebar-header`، `sidebar-menu`، `header`، `toolbar`، `breadcrumb`، `content`، `footer`، `mega-menu*` | A/F | ساختار Demo 1 در مرحله ۰۷ اقتباس شد؛ بقیه دموها (demo2–10) و mega-menu غیرلازم‌اند. |
| Partials (۱۳۳ فایل) | `topbar/*`، `activities/*`، `cards/*`، `common/*`، `dialogs/*`، `dropdown-menu/*`، `mega-menu/*`، `navbar/*` | D/F | فقط الگو؛ `user-dropdown-menu` به `next-auth/react`، `next-themes` و i18n قالب وابسته است؛ `notifications/*` داده ساختگی دارند؛ `cards/*` کارت‌های پروفایل/فروشگاهی‌اند. |
| `components/common` (۹) | `container`، `content`، `content-loader`، `screen-loader`، `toolbar`، `confirm-dismiss-dialog`، `icons`، `coming-soon-toast`، `recaptcha-popover` | D/F | `container` به `settings-provider` وابسته است؛ `screen-loader` از asset قالب استفاده می‌کند؛ `icons` ۲۴۴ خط SVG درون‌خطی است؛ `confirm-dismiss-dialog` الگوی تأیید (AlertDialog موجود)؛ هیچ‌کدام منتقل نمی‌شوند. |
| `hooks` (۱۱) | `use-file-upload`، `use-copy-to-clipboard`، `use-mobile`، `use-mounted`، `use-scroll-position`، `use-viewport`، `use-slider-input`، `use-body-class`، `use-menu`، `use-recaptcha-v2`، `useTranslation` | B/F | فقط `use-file-upload.ts` (۱۰٬۵۸۶ بایت، واقعی و بدون وابستگی بیرونی) و `use-copy-to-clipboard.ts` (۶۶۷ بایت) در 08-B منتقل می‌شوند. بقیه یا قالب‌محورند یا با منطق موجود Gitira (AdminShell/layout) هم‌پوشانی دارند. |
| `lib` (۱۲) | `utils`، `helpers`، `dom`، `storage`، `demo-id`، `api`، `db`، `prisma`، `s3-client`، `s3-upload`، `recaptcha`، `post-auth-redirect` | A/F | `utils.ts` معادل `src/lib/admin/utils.ts` از قبل منتقل شده (A). بقیه: قالب‌محور یا ممنوع (Prisma/S3/DB/auth). `helpers.ts` (formatDate/formatDateTime/getInitials/toAbsoluteUrl) با `src/lib/format.ts` پروژه هم‌پوشانی دارد و منتقل نمی‌شود. |
| `providers` (۷) | auth، i18n، modules، query، settings، theme، tooltips | F | همه جایگزین‌های قالب‌اند؛ Gitira سیستم احراز هویت، زبان، تم و Context خود را دارد (NextAuth/next-themes/i18next ممنوع). |
| `config` / `types` / `i18n` / `services` / `prisma` | منو، تنظیمات، ترجمه، دمو دیتابیس | F | مخصوص دمو؛ هیچ‌کدام منتقل نمی‌شود. |
| `css` (۸) | `styles.css`، `config.reui.css`، `demo1.css`، component CSSها | F | CSS سراسری قالب وارد نمی‌شود؛ توکن‌ها و لایه محدودشده مدیریت از قبل وجود دارد. |
| `public` (۹۷۹) | آواتار، لوگو، پرچم، تصویر، محصول، illustration، فایل‌تایپ | F | هیچ asset تجاری/نمونه منتقل نمی‌شود؛ آیکون‌ها Lucide؛ پرچم/فایل‌تایپ بعداً بدون asset یا با طراحی Gitira. |
| KeenIcons (۴۰ فایل) | ۴ سبک فونت + CSS | F | Lucide موجود نیاز را برطرف می‌کند؛ فونت اضافه نمی‌شود. |

## React Concepts — `components/layouts` و ماژول‌ها (فقط الگو، D)

| ماژول | فایل‌های app / layout component | اجزای شاخص مشاهده‌شده | تصمیم |
| --- | --- | --- | --- |
| CRM | ۶۹ / ۲۲ | `contact-list` و `company-list` (DataGrid + جست‌وجو + Popover/Command + انتخاب ردیف)، `company-records` (Tabs: profile/activity/team/notes/tasks/files)، `new-company-sheet`، `new-contact-sheet` | D — الگوی سازمان/دانشگاه/کاربر و پرونده رکورد؛ داده mock منتقل نمی‌شود. |
| Store Inventory | ۱۰۰ / ۳۹ | `tables/product-list` و ۱۳ جدول دیگر (DataGrid + فیلتر + انتخاب + Toolbar + Sheetهای `product-form-sheet`، `product-details-analytics-sheet`، `order-details-sheet`، `settings-sheet`) | D — الگوی میزکار داده و فرم/جزئیات؛ بدون منطق فروشگاه. |
| Mail | ۵ / ۳۱ | `mail-list-wrapper`، `mail-list-header` (جست‌وجو، CategorySelector، تازه‌سازی)، `mail-list-messages`، `mail-view-*`، `compose-message`، `sidebar-labels` | D — الگوی صندوق/پیشنهادها (فهرست + جزئیات)؛ بدون سرویس ایمیل. |
| Calendar | ۲ / ۱۱ | `EventCalendar`، نماهای ماه/هفته/روز/برنامه، دیالوگ رویداد، DnD | D — الگوی مهلت‌ها/تقویم تحریریه؛ بدون جلالی. |
| Todo | ۴۳ / ۱۹ | صفحه‌های all-tasks/today/upcoming/priority/completed، `task-card`، `task-list`، `stats-cards`، `aside`، `new-task` | D — الگوی وظایف تحریریه/اولویت/مهلت؛ mock و services (از جمله `services/ai.ts`) منتقل نمی‌شود. |
| AI | ۲۰ / ۲۰ | `chat-starter`، `chat-messages`، `chat-message`، `chat-starter-input`، `chat-starter-actions`، `ai-model-selector`، `share-dialog`، mockها | D — فقط الگوی رابط دستیار پژوهشی آینده؛ بدون مدل/سرویس/mock. |
| Real Estate | ۲۲ / ۱۷ | `filters-config`، `pages/card`، `pages/map`، هدر/منوی فیلتر | D — فقط الگوی فیلتر حرفه‌ای و کارت/جزئیات رکورد؛ نقشه/Leaflet وارد نمی‌شود. |

## Starter Kit و HTML

- **Starter Kit:** `components/ui` کاملاً تکراری Demos است؛ Layoutها/configهای متعددش (`layout-1..30`) ارتباطی با پوسته مصوب Demo 1 ندارند. تصمیم: F (بدون انتقال).
- **HTML Starter Kit:** بلوک‌های HTML/CSS و JS وابسته به jQuery/پلاگین‌هاست. فقط مرجع بصری برای dropzone، date-picker، datatable و sortable؛ تصمیم: F برای انتقال، D برای مستندسازی الگو.

## نیازهای فعلی و آینده — خلاصه تصمیم‌ها

1. **Data Grid (اولویت اول):** یک راهکار مشترک بر پایه خانواده `data-grid*` + TanStack Table 8.21.3 برای همه فهرست‌های مدیریتی. `table.tsx` فقط برای جدول‌های ساده. هیچ کتابخانه یا سیستم جدول دوم اضافه نمی‌شود.
2. **Forms:** `form.tsx` + RadioGroup/Toggle/ToggleGroup/Slider + اجزای موجود (Input/Textarea/Select/Checkbox/Switch/Label). Combobox/MultiSelect/Tags/RichText در قالب وجود ندارد و به فهرست Gapها رفت.
3. **Calendar:** فقط پایه میلادی `calendar.tsx`; تقویم جلالی Gap است.
4. **Charts:** فقط Recharts (`chart.tsx`)؛ ApexCharts رد شد.
5. **File upload:** فایل UI خراب است؛ بازسازی مستقل بر پایه hook.
6. **الگوها:** تقویم رویداد، Kanban، Tree، CRM، Mail، Store Inventory، Todo، AI، Real Estate، صفحه‌های حساب/امنیت/نقش‌ها فقط مستند می‌شوند.
