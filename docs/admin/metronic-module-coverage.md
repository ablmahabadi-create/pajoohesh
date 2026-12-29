# پوشش ماژول‌های Gitira توسط Design System — مرحله ۰۸-B2

تاریخ: ۲۹ دسامبر ۲۰۲۶. این سند فقط **پوشش طراحی/منابع UI** را برای ۳۰ ماژول بررسی می‌کند؛ هیچ ماژولی در این مرحله پیاده‌سازی نمی‌شود و هیچ API/بک‌اند/دیتابیسی تغییر نمی‌کند. مبنا برای وضعیت API: `docs/admin/backend-gaps.md` و `docs/admin/admin-api-catalog.md`.

راهنما: **A** = جزء موجود در پروژه؛ **B/C** = در 08-B منتقل می‌شود (هنوز نه)؛ **الگو** = در `metronic-design-pattern-library.md` مستند شده و بدون ZIP قابل بازسازی است؛ **اختصاصی** = نیاز به توسعه Gitira دارد.

## جدول پوشش ۳۰ ماژول

| # | ماژول | منابع UI آماده (A) و انتقالی 08-B (B/C) | الگوی مستند | توسعه اختصاصی UI | نیاز API (وضعیت فعلی) | نیاز باقی‌مانده به آرشیو Metronic |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Management Dashboard | A: Card/Badge/Progress/Skeleton/Alert؛ C: Chart (Recharts) | داشبورد (کارت متریک + نمودار) | کارت‌های KPI/روند واقعی، اتصال به API، محدودیت RTL نمودار | پایه: `admin/dashboard/analytics/` (شمارش کل)؛ روند انتشار، انقضا، کیفیت، مقایسه رشته/کشور نیازمند گسترش API است | خیر |
| 2 | Users Management | A + B: DataGrid/Table/Form/RadioGroup/Stepper | میزکار فهرست داده + پرونده رکورد | Wrapper سرور-ساید، نوار عملیات گروهی، حالت خطا، بومی‌سازی | موجود: `admin/users/` (search/filter/ordering/page)، CRUD، activate/deactivate، roles؛ API تحریریه نیست | خیر |
| 3 | User Details | A + B: Card/Tabs/Form/DataGrid/Sheet/AlertDialog | پرونده رکورد | فرم ویرایش/نقش‌ها متصل به API موجود؛ نمایش تاریخچه واقعی | موجود: `admin/users/{pk}/`، `roles/`، activate/deactivate | خیر |
| 4 | User Profile | A + B: Form/Input/Textarea/Avatar/Card | پروفایل و تنظیمات | فرم‌های حساب واقعی (فقط فیلدهای دارای API)؛ اعتبارسنجی | موجود: `auth/me/`، `me/profile/`، `me/preferences/` (پوشش کامل نوشتن باید در مرحله ماژول بررسی شود) | خیر |
| 5 | Research Opportunities | A + B: DataGrid/Form/Stepper/Calendar/Accordion/Kbd | میزکار فهرست داده + پرونده رکورد + Upload/Wizard | صفحه مستقل فرصت (تصمیم route)، فرم کامل، صف تحریریه موجود | موجود: `editorial/opportunities/` و general content؛ صفحه مستقل جدید نیاز به تصمیم دارد | خیر |
| 6 | Scholarships | A + B: DataGrid/Form/Calendar؛ تاریخ جلالی اختصاصی | میزکار فهرست داده + تقویم/مهلت | مدل‌سازی UI با فیلدهای واقعی پس از تعیین API | مدل/API مستقل بورسیه در بررسی‌ها اثبات نشده | خیر |
| 7 | Grants | A + B: DataGrid/Form/Calendar | میزکار فهرست داده | مانند بالا | فقط `funded-projects/` عمومی؛ API تحریریه/مدیریت گرنت اثبات نشده | خیر |
| 8 | Conferences | A + B: DataGrid/Form/Calendar/Accordion | میزکار فهرست داده + پرونده رکورد + تقویم | صفحه مستقل همایش (تصمیم route)، فرم نمایه‌ها/مهلت‌ها | موجود: `editorial/conferences/`، `editorial/conference-indexings/` (+verify)؛ `conferences/calendar/` عمومی | خیر |
| 9 | Research Needs | A + B: DataGrid/Form/Table | میزکار فهرست داده | UI مدیریتی پس از ایجاد API | `needs/` عمومی فقط‌خواندنی؛ CRUD مدیریتی ثبت نشده (Gap) | خیر |
| 10 | Programs | A + B: DataGrid/Form | میزکار فهرست داده | UI مدیریتی پس از ایجاد API | `programs/` عمومی موجود؛ route تحریریه شناسایی نشد (Gap) | خیر |
| 11 | Sources Management | A + B: DataGrid/Form/Sheet/AlertDialog | میزکار فهرست داده + پرونده رکورد | صفحه مدیریت منبع (صفحه مشترک content فعلی حفظ می‌شود) | موجود: `editorial/sources/` (IsSourceManager)، `form-fields/`، `edit-data/`، حذف candidate | خیر |
| 12 | Organizations and Universities | A + B: DataGrid/Form/Accordion (الگوی Tree فقط مستند) | میزکار فهرست داده + پرونده رکورد | UI مدیریت سازمان/دانشگاه پس از API | `organizations/` عمومی فقط‌خواندنی؛ endpoint مستقل دانشگاه و ویرایش مدیریتی شناسایی نشد (Gap) | خیر |
| 13 | Countries and Cities | A + B: DataGrid/Form/Table | میزکار فهرست داده | UI مدیریت پس از API؛ پرچم بدون asset قالب | `countries/` عمومی فقط‌خواندنی؛ endpoint شهر شناسایی نشد (Gap) | خیر |
| 14 | Academic Disciplines | A + B: DataGrid/Form (الگوی Tree مستند) | میزکار فهرست داده | UI مدیریتی پس از API | `disciplines/` عمومی فقط‌خواندنی؛ CRUD مدیریتی ثبت نشده (Gap) | خیر |
| 15 | Categories and Tags | A + B: DataGrid/Form/Badge/Command/Popover | فیلترها/جست‌وجوی پیشرفته + میزکار داده | Combobox/Tags Input اختصاصی؛ UI مدیریت پس از API | route مدیریتی مستقل برای دسته/برچسب شناسایی نشد (Gap) | خیر |
| 16 | Editorial Queue | A + B: DataGrid/Form/Stepper/Badge/Dialog | میزکار فهرست داده + پرونده رکورد | اتصال به APIهای موجود بازبینی/انتشار؛ هماهنگ با صفحه فعلی بدون بازنویسی خودسرانه | موجود: editorial opportunities/conferences و actionهای review/publish/archive | خیر |
| 17 | Editorial Workflow | A + B: Tabs/DataGrid/Sheet/DropdownMenu (الگوی Kanban مستند) | وظایف/گردش‌کار (Todo/Kanban) | نمای گردش‌کار اختصاصی؛ DnD فقط با تأیید dnd-kit | actionهای وضعیت موجود؛ API مستقل diff/restore شناسایی نشد (Gap) | خیر |
| 18 | Inbox and Suggestions | A + B: Tabs/Sheet/DataGrid/Accordion/Textarea/AlertDialog | فهرست+جزئیات صندوق، پرونده رکورد | پنل جزئیات پیشنهاد/اصلاح با داده واقعی | موجود: `editorial/submissions/`، `record-suggestions/`، `corrections/` + approve/reject/resolve | خیر |
| 19 | Import and Export | A + B: Stepper + FileUpload (بازسازی) + DataGrid/Alert/Table | آپلود و wizard ورود گروهی | اعتبارسنجی/گزارش خطای اختصاصی؛ UI خروجی گزارش‌ها | موجود: `editorial/import/opportunities/` (preview/apply)، batches، rollback؛ `audit-logs/export/` (json/csv) | خیر |
| 20 | File Management | A + B: FileUpload (بازسازی) + DataGrid/Alert/Sheet | آپلود + فهرست کارت/جدول | مدیریت فایل/پیوست و پیشرفت واقعی آپلود | API مدیریت فایل/پیوست شناسایی نشد؛ اتصال S3/سرویس جدید ممنوع (Gap) | خیر |
| 21 | Duplicate Detection UI | A + B: Card/DataGrid/AlertDialog/Badge/Sheet | میزکار داده + تأیید | نمای مقایسه/تصمیم تکراری‌ها | `DeduplicationRecord` در مدل هست؛ endpoint مدیریتی فهرست/تصمیم شناسایی نشد (Gap) | خیر |
| 22 | Data Quality | A + B: Card/DataGrid/Alert/Progress/Chart | داشبورد + میزکار داده | شاخص‌های کیفیت و صف بررسی اختصاصی | route مستقل مدیریتی شناسایی نشد؛ `verify`/validation بخشی از کنترل کیفیت است (Gap) | خیر |
| 23 | Deadline Calendar | C: Calendar (میلادی) + A Popover/Sheet/Badge | تقویم و مهلت‌ها | **تقویم جلالی adapter، نمای هفته/روز، تجمیع مهلت‌ها** | `conferences/calendar/` عمومی هست؛ API تجمیعی مهلت‌های مدیریتی شناسایی نشد؛ قرارداد تاریخ ISO تغییر نمی‌کند | خیر |
| 24 | Notifications | A: Sonner/Sheet/DropdownMenu/Switch + B: Table/Pagination | مرکز اعلان + تنظیمات | مرکز اعلان مدیریتی، وضعیت خوانده‌شده، تنظیم کانال‌ها | `me/notifications/` شخصی Workspace است، نه مرکز اعلان مدیریتی (Gap) | خیر |
| 25 | Sessions | A + B: DataGrid/Form? (فیلتر/مرتب‌سازی)/AlertDialog + hook کپی | نشست‌های فعال + Audit | اتصال به API موجود و اصلاح ارسال پارامتر `current` (خارج از 08-A/B؛ نیازمند تصمیم) | موجود: `auth/sessions/`، `auth/sessions/{jti}/` (DELETE)؛ صفحه فعلی `current` را نمی‌فرستد (ریسک ثبت‌شده در سند مرحله ۰۴) | خیر |
| 26 | Audit Logs | A + B: DataGrid + فیلترها + hook کپی + Sheet | Audit/فهرست داده | جزئیات رویداد در Sheet، خروجی CSV/JSON با API موجود | موجود: `editorial/audit-logs/`، `{pk}/`، `export/` با فیلترها | خیر |
| 27 | Reports and Analytics | C: Chart + A Card/DataGrid/Badge + B Table | داشبورد تحلیلی | کارت‌های متریک، مقایسه رشته/کشور، خروجی | `admin/dashboard/analytics/` شمارش پایه دارد؛ تحلیل روند/مقایسه API اختصاصی ندارد (Gap) | خیر |
| 28 | Account Settings | A + B: Form/Switch/RadioGroup/Calendar/Sheet | تنظیمات حساب | بخش‌های دارای API واقعی؛ بقیه تا تأمین API متوقف | `me/profile/`، `me/preferences/`؛ نوشتن همه تنظیمات اثبات نشده (Gap) | خیر |
| 29 | System Settings | A + B: Card/Form/Switch/Alert | تنظیمات با ناوبری بخش‌ها | UI تنظیمات سامانه پس از API | API تنظیمات کلی سامانه شناسایی نشد (Gap) | خیر |
| 30 | Future AI Assistant UI | A: Card/Textarea/Button/ScrollArea/Avatar/DropdownMenu/Sheet/Alert/Kbd + hook کپی | دستیار پژوهشی (فقط UI) | کل UI چت/تاریخچه/ورودی/هشدار اختصاصی؛ بدون mock و بدون سرویس | هیچ API/سرویس دستیار در محدوده فعلی وجود ندارد؛ تصمیم مالک لازم است | خیر |

## جمع‌بندی

- **قبل از 08-B:** ۲۶ جزء A موجود است؛ همه ۳۰ ماژول حداقل در سطح پایه (فهرست، کارت، فرم، اعلان) پوشش دارند و الگوهای لازم مستند شده‌اند.
- **پس از 08-B (برنامه):** خانواده DataGrid، Form، Chart، Calendar، FileUpload، Stepper و اجزای تکمیلی آماده می‌شوند؛ پوشش UI پایه برای ماژول‌های دارای API کامل (کاربران، حساب/نشست/Audit، محتوای تحریریه، منابع، صندوق، ورود گروهی) کامل می‌شود.
- **نیاز به توسعه اختصاصی Gitira (مستقل از Metronic):** Combobox/MultiSelect/Tags، Rich Text/Markdown، تقویم جلالی و نماهای رویداد، نوار عملیات گروهی/خطای DataGrid، UI مدیریت فایل و پیوست، مرکز اعلان، تشخیص تکراری/کیفیت داده، داشبورد تحلیلی پیشرفته، دستیار پژوهشی.
- **نیاز API:** ۱۳ حوزه در `backend-gaps.md` فاقد API مدیریتی کافی‌اند (نیاز پژوهشی، سازمان/دانشگاه، کشور/شهر، رشته، دسته/برچسب، بورسیه/گرنت/برنامه، تکراری/کیفیت، تقویم تجمیعی، اعلان سازمانی، نقش/مجوز مستقل، تحلیل روند، تنظیمات سامانه، فایل). این موارد خارج از محدوده 08-A/08-B هستند و هیچ APIای تغییر نمی‌کند.
- **نیاز به آرشیو Metronic برای هر ۳۰ ماژول: خیر** — یا توسط اجزای موجود/برنامه‌ریزی‌شده پوشش داده می‌شوند یا الگو/توسعه اختصاصی مستند شده است. این ادعا پس از اثبات استقلال در 08-C نهایی می‌شود.
- **جلالی:** هیچ ماژول تاریخ‌محور (۵، ۶، ۷، ۸، ۲۳ و تاریخ‌های انقضا/بازبینی) پشتیبانی جلالی از قالب نمی‌گیرد؛ Gap و معماری adapter ثبت شده است.
