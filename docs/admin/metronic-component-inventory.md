# فهرست اجزای مرجع Metronic

منبع این فهرست `react-demos/nextjs/` است. وجود هر فایل فقط ظرفیت بررسی را نشان می‌دهد، نه تأیید کیفیت، سازگاری یا مجوز انتقال. تعداد فایل‌های شناسایی‌شده: `components/ui` تعداد ۷۸، `components/common` تعداد ۹، `components/keenicons` تعداد ۴۰، `app/components/partials` تعداد ۱۳۳، `config` تعداد ۴، `providers` تعداد ۷، `hooks` تعداد ۱۱، `lib` تعداد ۱۲ و `css` تعداد ۸. فهرست و importهای اجزای اصلی با جست‌وجوی ایستا بررسی شدند؛ بررسی خط‌به‌خط همه فایل‌ها و کل نمودار بازگشتی آن‌ها در این مرحله انجام نشده است.

| گروه | فایل‌ها و مسیرهای مرجع |
|---|---|
| Layout | `app/components/layouts/demo1` تا `demo10`؛ `components/common/container.tsx`, `content.tsx`, `toolbar.tsx` |
| Navigation | `ui/accordion-menu.tsx`, `breadcrumb.tsx`, `navigation-menu.tsx`, `menubar.tsx`, `pagination.tsx`, `tabs.tsx`, `scrollspy.tsx` |
| Data Grid / Table | `ui/data-grid*.tsx`, `ui/table.tsx` |
| Forms / Inputs | `ui/form.tsx`, `input.tsx`, `textarea.tsx`, `select.tsx`, `checkbox.tsx`, `radio-group.tsx`, `switch.tsx`, `label.tsx`, `input-otp.tsx` |
| Feedback | `ui/alert.tsx`, `progress.tsx`, `skeleton.tsx`, `sonner.tsx`; `common/content-loader.tsx`, `screen-loader.tsx` |
| Dialog / Drawer / Sheet / Toast / Tooltip | `ui/dialog.tsx`, `alert-dialog.tsx`, `drawer.tsx`, `sheet.tsx`, `sonner.tsx`, `tooltip.tsx` |
| Charts / Calendar / Date | `ui/chart.tsx`, `calendar.tsx`, `datefield.tsx` |
| Upload / Kanban / Stepper / Command | `ui/file-upload.tsx`, `kanban.tsx`, `stepper.tsx`, `command.tsx` |
| Authentication / Profile / Users / Security | نمونه صفحات در `app/` و partialهای `app/components/partials/`؛ منوی کاربر `partials/topbar/user-dropdown-menu.tsx` به NextAuth وابسته است. کاربرد برای گیتیرا نیازمند جداسازی و بررسی موردی است. |
| Notifications | `partials/topbar/notifications-sheet.tsx`؛ نمونه است و اتصال واقعی یا نیاز محصول تأیید نشده است. |

`components/ui/file-upload.tsx` در این استخراج فایل صفر‌بایت است؛ کارایی آن قابل ادعا نیست. `config/menu.config.tsx` و `settings.config.ts` تنظیمات قالب‌اند؛ `providers` شامل auth, settings, theme, i18n, modules, query و tooltips است. `hooks` ابزار موبایل و بدنه دارد؛ `lib` علاوه بر utils شامل API، DB، Prisma و S3 هم هست. هیچ‌کدام را کامل وارد نکنید. جزئیات نامزدها در `metronic-dependency-map.md` است.

## React Concepts

پوشه‌های واقعی `app/ai`, `calendar`, `crm`, `mail`, `real-estate`, `store-inventory`, `todo` وجود دارند. Mail می‌تواند مرجع ظاهری صندوق، Todo برای وظایف، Calendar برای مهلت‌ها، CRM برای کاربران/سازمان‌ها، Store Inventory برای جدول اطلاعات و AI برای ایده آینده باشد؛ Real Estate صرفاً الگوی بصری کم‌اولویت است. این نگاشت‌ها پیشنهادند، نه قابلیت موجود. پوشه‌های mock و services در Concepts وجود دارند و نباید به محصول منتقل شوند. پیش از هر قابلیت واقعی API و نقش‌ها جداگانه بررسی شوند.

## دارایی‌ها

`public/media` شامل app، avatars، banners، brand-logos، file-types، flags، illustrations، images، products، store و ui است؛ در مجموع حدود ۹۷۹ فایل public شناسایی شد. Sidebar/Header دمو۱ به لوگوهای نمونه `media/app/*` و آواتار نمونه ارجاع دارند؛ گیتیرا باید هویت و داده واقعی خود را استفاده کند. Keenicons شامل فونت و CSS در `components/keenicons/assets` است؛ اگر Lucide موجود کافی باشد الزامی برای انتقال آن نیست. هیچ asset تا انتخاب جزء و تأیید مجوز ضروری شناخته نشده؛ کل `public`، لوگوی نمونه، آواتارها و تصاویر تجاری منتقل نشوند.
