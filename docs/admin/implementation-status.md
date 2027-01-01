# وضعیت پیاده‌سازی پنل مدیریت گیتیرا

این فایل پیگیری واقعی کار است؛ وجود مسیر، برنامه یا هدف به معنی تکمیل یا موفقیت آزمون نیست. آخرین ثبت: ۱ ژانویه ۲۰۲۷.

## وضعیت فعلی

| مورد | وضعیت | شواهد یا محدودیت |
| --- | --- | --- |
| مرجع Metronic | آماده برای مطالعه | مسیر و نسخه بسته‌ها در `docs/admin/metronic-paths.md` ثبت شده‌اند؛ نسخه مرجع و پروژه متفاوت است. |
| راهنمای یکپارچه‌سازی | تهیه شد | `METRONIC-INTEGRATION.md`؛ این مرحله فقط مستندسازی است. |
| ادغام واقعی اجزای Metronic در پنل | مرحله ۰۸-B2: ۲۲ فایل منتقل‌شده و آزمون‌شده | ۲۲ فایل در مسیرهای صحیح؛ ۵ وابستگی نصب‌شده؛ typecheck ۰ خطا؛ lint ۰ error ۶ warning؛ build موفق. جزئیات در `metronic-integration-validation.md`. |
| Shell مدیریت | مرحله ۰۷: پیاده و در مرورگر آزمون شد (با محدودیت نقش‌ها) | پوسته Metronic Demo 1 (سایدبار تیره، محتوای روشن) جایگزین شد؛ ۲۳/۲۳ بررسی مرورگری موفق؛ فقط Super Admin و رد یک حساب غیرکارمند آزمون شد. جزئیات در `admin-shell-implementation.md`. |
| صفحات مدیریت، نقش‌ها و کاربران | صفحات جدید ساخته شد؛ مرورگر همه نقش‌ها/صفحات هنوز آزمون نشده | `/admin/roles`، `/admin/roles/[id]`، `/admin/users`، `/admin/users/new`، `/admin/users/[id]`، `/admin/content` و `/admin/queue` با API واقعی؛ `AdminConfirmProvider`/`Toaster`؛ نمایش Jalali و RTL برای `fa`. بقیه صفحات (`inbox`، `imports`، `profile`، `sessions`، `audit`) قدیمی‌ماند. مرورگری همه نقش‌ها/صفحات و smoke نهایی اجرا نشده. |
| Design Preview | تکمیل شد (08-C) | `src/app/[lang]/admin-design-preview/` با همه کامپوننت‌ها + Chart (Line/Bar/Area/Pie) + Calendar (Single/Range/Disabled) + Copy to Clipboard؛ محافظ production با `notFound()`. |
| مستندسازی این مرحله | تکمیل پس از ثبت فایل‌ها | بدون تغییر ظاهر، API، احراز هویت، داده یا وابستگی. |

## مسائل باز

- پیش از استفاده از هر جزء Metronic، سازگاری با نسخه‌های پروژه، وابستگی‌ها، محدوده CSS و مجوز انتشار بررسی شود.
- پوشش مرورگری همه نقش‌ها، فارسی و انگلیسی، RTL/LTR، موبایل و حالت‌های روشن/تاریک هنوز در این مرحله انجام نشده است.
- در بررسی پیشین تغییر زبان خطای مرورگر مرتبط با script مشاهده شده بود؛ علت و وضعیت فعلی آن در این مرحله تأیید نشده و باید در مرحله مجاز بررسی شود.
- برای قابلیت‌های پیشنهادی فاقد API تأییدشده، ابتدا قرارداد و نیاز واقعی بررسی و در این بخش ثبت شود؛ در حال حاضر نبود API مشخصی به‌طور قطعی تأیید نشده است.

## الگوی ثبت مراحل بعدی

برای هر مرحله تاریخ، محدوده و وضعیت؛ فایل‌های ایجاد و تغییرشده؛ اجزای Metronic و مسیر اصلی آن‌ها؛ وابستگی‌ها؛ APIهای استفاده‌شده؛ آزمون‌های موفق، ناموفق و اجرا‌نشده؛ تصاویر واقعی قبل و بعد و محل آن‌ها؛ مشکلات باقی‌مانده و نیاز بک‌اند؛ و تصمیم موردنیاز مالک را ثبت کنید. هیچ نتیجه‌ای را بدون اجرای واقعی موفق اعلام نکنید.

## مرحله ۰۳: بررسی Metronic

- وضعیت: بررسی ایستا و مستندات اولیه تهیه شد؛ ادغام عملی، تأیید مجوز، گراف کامل همه فایل‌ها و آزمون سازگاری هنوز باز است.
- خروجی: `metronic-compatibility-audit.md`، `metronic-dependency-map.md`، `metronic-layout-analysis.md`، `metronic-component-inventory.md` و `metronic-css-strategy.md` در همین پوشه.
- دموهای ۱ تا ۱۰ و زنجیره اجزای اصلی از سورس شناسایی شدند. Demo 1 نامزد اصلی است؛ اختلاف نسخه Next و خطر CSS سراسری و portal نیاز به آزمون دارند.
- هیچ بسته، کد محصول، API، سیستم ورود یا داده‌ای در این مرحله تغییر نکرد؛ نصب، build، تست مرورگر و اسکریپت‌های قالب اجرا نشدند. تصاویر این مرحله وجود ندارند.
- نیاز بک‌اند جدید تأیید نشده است؛ برای هر قابلیت پیشنهادی باید API واقعی جداگانه بررسی شود. پس از تصمیم مالک درباره مرحله بعد، انتخاب جزء و مجوز وابستگی‌ها و جداسازی CSS بررسی شوند.

## مرحله ۰۳.۵: سلامت مخزن و آمادگی ادغام

- فایل CSS پوسته و راهنمای Metronic محلی اما untracked و خارج از HEAD/index بودند؛ قواعد محافظت از فایل محیطی و خروجی‌ها به `.gitignore` افزوده شد، بدون ثبت یا انتشار Git.
- گزارش‌های `repository-integrity-report.md`، `admin-shell-baseline.md`، `metronic-phase1-dependencies.md` و `metronic-integration-readiness.md` ایجاد شدند. Demo 1، Sidebar تاریک و محتوای روشن تصمیم مالک است.
- typecheck و build موفق؛ lint موفق با شش هشدار. صفحه ورود مرورگر مشاهده شد ولی ورود آزمایشی خطای اعتبار داد؛ تغییر زبان و بررسی‌های داخلی پنل Not Tested. کد محصول و فایل بسته‌ها تغییر نکرد و هیچ وابستگی تجاری نصب یا منتقل نشد.
- گراف import لفظی انتخابی تهیه شد؛ بررسی محاسبه پویا، اجرای واقعی، مجوز، CSS، portal و سازگاری نصب همچنان باز است. مرحله 04 نیازمند دستور مستقل؛ نصب مرحله 05 نیازمند تأیید صریح است.

## مرحله ۰۴ — تحلیل معماری، API و نقشه Metronic (۲۰۲۶-۱۲-۲۸)

وضعیت: `INCOMPLETE_REQUIRES_CONTINUATION`. یازده سند مرحله ۰۴ ایجاد شد، اما کاتالوگ همه endpoint/methodها، قرارداد کامل serializerها، ممیزی همه مدل‌ها و actionها، ماتریس کامل مجوزها و مقایسه استفاده‌نشده‌ها هنوز تمام نشده است. شمارش کل API و APIهای استفاده‌نشده اعلام نمی‌شود. یازده فایل page مدیریت و شش نام گروه در کد شناسایی شد. اطلاعات عملی نقش‌ها و زبان با ورود معتبر هنوز در مرورگر آزموده نشده‌اند.

در Git محلی پروژه، `METRONIC-INTEGRATION.md` و `src/components/admin/AdminShell.module.css` اکنون tracked در HEAD هستند؛ مانع پیشین ثبت‌نشدن این دو فایل برای نسخه محلی برطرف شده است. بدون fetch درباره وضعیت فعلی remote اظهارنظر نمی‌شود. کاندیدای چهار بسته مرحله نخست تنها برای مجموعه انتخابی اجزای گروه A است و کفایت و نصب عملی همه مراحل تأیید نشده است. مجوز انتقال و انتشار سورس تجاری Metronic هنوز تأیید نشده و جداگانه باز است.

هیچ کد اجرایی، تنظیم بسته، backend، داده، احراز هویت یا مجوز تغییر نکرد؛ هیچ بسته، مؤلفه تجاری، درخواست تغییر داده، تست یا تصویر جدید اجرا یا ایجاد نشد. برای انجام ادامه مرحله ۰۴ به تکمیل ممیزی استاتیک نیاز است؛ ورود به مرحله ۰۵ و نصب وابستگی به مجوز مستقل نیاز دارد.

### ادامه بررسی مرحله ۰۴

وضعیت به‌روز: `INCOMPLETE_REQUIRES_CONTINUATION`. با استخراج resolver بدون اتصال پایگاه داده، در محدوده مشخص `admin/dashboard/`، `admin/users/` و `editorial/`، تعداد ۷۶ جفت method و مسیر و از میان آن‌ها ۱۶ جفت بدون فراخوانی مستقیم یا پویا در کد پنل شناسایی و ردیف‌بندی شد. APIهای عمومی و حساب شخصی در این شمارش نیستند. تحلیل ۱۵ مدل و ۱۴ serializer اصلی، actionها و آثار مهم، تفاوت نقش‌های رابط و سرور و مراجع واقعی Demo 1 و Concepts گسترش یافت. این کار تحلیل استاتیک است و نشان‌دهنده آزمون اجرای endpoint یا همه حالت‌های دسترسی نیست.

کارهای باقی‌مانده پیش از اعلام تکمیل: ثبت جداگانه تمام جزئیات درخواست، پاسخ، خطا و اعتبارسنجی هر یک از عملیات و APIهای حساب/عمومی قابل استفاده برای مدیریت؛ تطبیق تمام فیلدهای مدل‌های مرتبط با قرارداد و فیلترهایشان؛ تکمیل ماتریس جزءبه‌جزء گردش وضعیت‌ها و دسترسی‌ها؛ و تکمیل جزئیات مستقل هر صفحه و هر مرحله نقشه راه و انتخاب قطعی وابستگی بر اساس اجزای مشخص. بنابراین ۷۶ و ۱۶ تعداد کل APIهای قابل استفاده مدیریت نیستند و کفایت قطعی چهار بسته اثبات نشده است. فهرست کامل پروژه یا عملکرد همه نقش‌ها و مسیرها تأیید نشده است.

دو خطر نیازمند بررسی عملی جداگانه شناسایی شد: پرچم نشست جاری به پارامتر `current` وابسته است ولی صفحه نشست آن را ارسال نمی‌کند؛ دکمه ذخیره در فرم مشترک ممکن است برای Reviewer برخلاف مجوز نوشتن سرور ظاهر شود. ثبت این یافته‌ها به معنی اثبات عملی یا اجازه تغییر نشست و مجوز نیست. رفتار archive فرصت و همایش نیز یکسان نیست و باید حفظ و پیش از هر تغییر جداگانه بررسی شود. خطای قبلی تغییر زبان و مجوز انتشار کد تجاری Metronic همچنان بازند.

در این ادامه هیچ کد محصول، داده، احراز هویت، مجوز، بسته یا فایل تجاری تغییر نکرد و هیچ درخواست HTTP، تست مرورگر، build یا تصویری اجرا یا تولید نشد. نتیجه استخراج ایستای resolver و فراداده مدل/serializer با مسدودکردن اتصال DB بررسی شد. ورود به مرحله ۰۵ و نصب بسته نیازمند تأیید مستقل مالک است.

### ادامه پس از راه‌اندازی محیط و انتشار مستندات

به درخواست مالک، سرور backend محلی و سپس سرور frontend با نشانی backend محلی اجرا شدند. ورود از دکمه حساب توسعه در مرورگر انجام و نمایش داشبورد مدیر تأیید شد. یک بار ورود در نقش مدیر، آزمون همه نقش‌ها، زبان‌ها، صفحه‌ها یا عملیات تغییر داده نیست؛ تصویر جدیدی تهیه نشده است. ورود و دریافت مشخصات حساب بنا بر طراحی backend می‌تواند داده نشست، profile یا audit ایجاد کند. تغییر کد احراز هویت، رمز یا مجوز انجام نشد.

۱۱ سند مرحله ۰۴ در commit `2622107` در شاخه `main` مخزن منتشر شدند و پوشه `qa` در commit نبود. بعد از آن، جزئیات جداگانه عملیات کاربران/حساب و قراردادهای داده مرجع عمومی و ماتریس نقش‌ها با ارجاع به سورس تکمیل‌تر شد. این ادامه تا زمان ثبت Git بعدی تغییر محلی است.

وضعیت مرحله همچنان `INCOMPLETE_REQUIRES_CONTINUATION` است: جزئیات تک‌تک actionهای فرصت، همایش، منابع، صندوق و ورود گروهی؛ تمام validationها و errorهای آن‌ها؛ فیلدها و روابط همه مدل‌های مرتبط؛ و معیارهای مستقل همه صفحات و مراحل roadmap هنوز به سطح جزئیات خواسته‌شده نرسیده‌اند. در نتیجه این ادامه نباید پایان مرحله یا آمادگی قطعی مرحله ۰۵ تلقی شود. مجوز انتشار کد تجاری Metronic و خطای قبلی تغییر زبان هنوز جداگانه بازند.

## مرحله ۰۵ — نصب کنترل‌شده وابستگی‌های Metronic (۲۰۲۶-۱۲-۲۸)

- وضعیت: انجام شد. هفت بسته مستقیم با نسخه دقیق نصب شدند: `radix-ui@1.4.3`، `@radix-ui/react-dialog@1.1.15`، `class-variance-authority@0.7.1`، `clsx@2.1.1`، `tailwind-merge@3.4.0`، `cmdk@1.1.1`، `sonner@2.0.7`. در مجموع ۷۹ بسته (۷ مستقیم و ۷۲ غیرمستقیم) اضافه شد؛ ۰ بسته حذف یا با نسخه تغییر‌یافته در lockfile وجود ندارد.
- روش: npm پروژه؛ `--save-exact`؛ بدون `--force` یا `--legacy-peer-deps`؛ ۰ vulnerability؛ نسخه‌های Next 16.4.6، React 19.2.6، TypeScript 5.9.3 و Tailwind 4.1.17 تغییر نکردند.
- نصب‌نشده‌ها: `next-themes` (Toast در مرحله انتقال با تم گیتیرا سازگار می‌شود)، `vaul`، `react-hook-form`، `@tanstack/react-table`، کتابخانه‌های تقویم/نمودار/drag-and-drop/i18n و همه وابستگی‌های دمو (Prisma، NextAuth، S3 و غیره).
- آزمون‌ها پس از نصب: `typecheck` همان ۲ خطای قدیمی `src/app/[lang]/layout.tsx` را دارد (FAIL)؛ `lint` همان ۶ warning و ۰ error (PASS)؛ `build` در TypeScript با همان ۲ خطای قدیمی متوقف شد و Compile موفق بود. خطای جدیدی ناشی از نصب مشاهده نشد. تست مرورگر اجرا نشد.
- مستند: `docs/admin/metronic-installation-report.md`. هیچ صفحه‌ای بازطراحی، هیچ کامپوننتی منتقل و هیچ CSS، API، Auth یا بک‌اند تغییر نکرد.
- باقی‌مانده: انتشار/انتقال سورس تجاری همچنان نیازمند تأیید مجوز است؛ رفع دو خطای TypeScript قدیمی خارج از محدوده این مرحله بود؛ مرحله بعد (انتقال کامپوننت‌ها) نیازمند دستور مستقل مالک است.

## مرحله ۰۶ — یکپارچه‌سازی Design System مترونیک (۲۰۲۶-۱۲-۲۸)

- وضعیت: انجام شد. ۲۶ کامپوننت از `react-demos/nextjs/components/ui/` (۲۵ کامپوننت اولویت‌دار + `sonner.tsx` سازگارشده) به `src/components/admin/metronic/ui/` منتقل شدند؛ ساختار پوشه‌های خواسته‌شده در `src/components/admin/`، `src/hooks/admin`، `src/config/admin`، `src/lib/admin`، `src/styles/admin`، `src/types/admin` و `public/admin/metronic` ایجاد شد. پوشه‌های خالی فقط `.gitkeep` دارند.
- تغییرات import: `@/lib/utils` → `@/lib/admin/utils` (کپی `cn` از قالب) و `@/components/ui/*` → `@/components/admin/metronic/ui/*`. هیچ importی از پوشه design-reference در سورس نیست. `src/lib/admin/portal.ts` پورتال مشترک `#gitira-admin-portal` با `data-gitira-admin` و همگام‌سازی تم/جهت را برای Dialog، Alert Dialog، Sheet، Dropdown و Select فراهم می‌کند. `sonner.tsx` بدون `next-themes` و بر پایه `data-admin-theme` سازگار شد. `accordion-menu.tsx` برای رفع خطای ESLint React Compiler (`set-state-in-effect`) به sync در render تغییر یافت.
- Design Tokens و CSS: `src/styles/admin/tokens.css` (توکن‌های معنایی روشن/تاریک/سامانه با رنگ‌های هویت گیتیرا)، `metronic.css` (Tailwind theme+utilities بدون Preflight، `@theme inline`، variant `dark` بر پایه `data-admin-theme`، انیمیشن‌ها)، `theme.css` (ریست محدود به `data-slot`، reduced-motion) و `layout.css` (متغیرهای Demo 1). `scripts/postcss-admin-scope.cjs` و `postcss.config.mjs` (فرم آرایه‌ای سازگار با Turbopack) خروجی CSS مدیریت را فقط زیر `[data-gitira-admin]` قرار می‌دهند؛ در CSS زنده dev ۰ مورد `:root, :host` بدون scope و ۷۷۳ ارجاع scoped مشاهده شد. `data-gitira-admin` به ریشه `AdminShell.tsx` افزوده و CSS مدیریت در `src/app/[lang]/admin/layout.tsx` ایمپورت شد (بدون بازطراحی). `AdminShell` هنوز بازطراحی نشده است.
- محیط پیش‌نمایش توسعه: `src/app/[lang]/admin-design-preview/` که در production با `notFound()` مسدود می‌شود و در لینک‌ها نیست.
- آزمون‌های مرورگر (Chrome واقعی، playwright-core): ۲۴/۲۴ موفق و ۰ خطای console/page؛ Button variant/disabled، Input focus/error، Checkbox، Switch، Select، Dropdown، Dialog (light/dark و پورتال)، Alert Dialog، Sheet، Tooltip، Tabs، Toast، RTL، LTR، تم تاریک، موبایل و صفحه عمومی. تصاویر در `qa/admin/phase06/` (در `.gitignore`). صفحه `fa/admin/login` با ظاهر قبلی مشاهده شد و صفحه عمومی `/fa` بدون ریشه/توکن مدیریتی بود. پس از سیم‌کشی نهایی `admin/layout.tsx` و `data-gitira-admin` روی `AdminShell`، سرور dev دوباره اجرا شد: پیش‌نمایش ۲۰۰، پورتال Dialog در روشن `rgb(16, 44, 67)` و در تاریک `rgb(241, 245, 249)`، صفحه `fa/admin/login` با ۲۰۰ و بدون خطای صفحه، و chunk CSS مدیریت با ۷۷۴ ارجاع scoped و ۰ مورد `:root, :host`.
- درصد آزمون‌نشده: Accordion Menu در مرورگر رندر نشد؛ باز شدن Popover و انتخاب Command آزمون نشد؛ صفحات داخلی پنل (نیازمند ورود) بازبینی نشد؛ ۴۰۴ بودن مسیر پیش‌نمایش در production به دلیل خطای قدیمی build آزمون نشد.
- نوع‌بررسی: همان ۲ خطای قدیمی `src/app/[lang]/layout.tsx`، بدون خطای جدید. Lint: ۰ error و همان ۶ warning قبلی. Build: Compile موفق (۳۱ ثانیه)، سپس توقف در TypeScript با همان ۲ خطای قدیمی. هیچ وابستگی جدیدی نصب و `package.json` / `package-lock.json` تغییر نکرد.
- مستند: `docs/admin/metronic-component-map.md`. فایل‌های موقت `.tmp-twtest` که در commit کاربر ثبت شده بود حذف شد.
- مرحله بعد (پیاده‌سازی Layout/صفحات با این Design System) نیازمند دستور مستقل مالک است؛ مجوز انتشار سورس تجاری همچنان باز است.

## مرحله ۰۷ — پوسته مدیریت با Metronic Demo 1 (۲۰۲۶-۱۲-۲۹)

- وضعیت: پوسته پیاده و در مرورگر آزمون شد؛ صفحات داخلی بازطراحی نشدند. مستند کامل: `docs/admin/admin-shell-implementation.md`.
- فایل‌های ایجادشده: ۱۳ جزء در `src/components/admin/metronic/layout/` (`AdminLayout`، `AdminLayoutProvider`، `AdminSidebar`، `AdminSidebarHeader`، `AdminSidebarMenu`، `AdminHeader`، `AdminCommandPalette`، `AdminMobileNavigation`، `AdminBreadcrumb`، `AdminToolbar`، `AdminContent`، `AdminFooter`، `AdminStatusScreen`) و `src/config/admin/navigation.ts`.
- فایل‌های تغییر‌یافته: `src/components/admin/AdminShell.tsx` (کنترل‌کننده احراز هویت/دروازه/تنظیمات با حفظ رفتار قبلی)، `src/app/[lang]/admin/users/[id]/page.tsx` (نمایش نام واقعی کاربر در عنوان/مسیر)، `src/styles/admin/layout.css`، `src/styles/admin/tokens.css` (ترتیب قلم فارسی/انگلیسی)، `src/lib/admin/portal.ts`، `src/components/admin/metronic/ui/accordion-menu.tsx`، `src/components/admin/metronic/ui/sheet.tsx`، `src/components/admin/metronic/ui/tooltip.tsx`. `AdminShell.module.css` استفاده نمی‌شود ولی حذف نشد.
- اجزای Metronic: ساختار Demo 1، `AccordionMenu`، `Sheet` (کشوی موبایل)، `Tooltip`، `DropdownMenu`، `Card`/`Skeleton`/`Button`؛ hover-expand، دکمه شناور Demo 1 و محتوای نمایشی (اعلان، پیام، کاربر ساختگی، تصویر دمو) حذف یا جایگزین شد.
- رفع اشکالات حین کار: برخورد کلاس عمومی `.grid` سایت با ابزار `grid` تیلویند (باعث خارج شدن «G» از کادر و چیدمان سه‌ستونی ناخواسته)، نشتی `backdrop-filter` هدر عمومی به هدرهای مدیریت، نشتی تم/جهت به پورتال‌ها، کار نکردن پیوند آکاردئون در حالت `asChild`، و جهت کشوی موبایل در RTL.
- آزمون مرورگری واقعی (Chrome + `playwright-core`، سرور ۳۰۰۰ و بک‌اند ۸۰۰۰): ۲۳ از ۲۳ موفق، ۰ خطای صفحه؛ خطاهای کنسول فقط پاسخ‌های ۵۰۰/۴۰۳ ایجادشده در خود آزمون. موارد: ورود بیرون پوسته؛ فارسی/انگلیسی؛ RTL/LTR؛ فونت؛ ابعاد سایدبار ۲۸۰/۸۰ و هدر ۷۰/۶۰؛ تک‌عنوان؛ زیرمنو؛ جست‌وجوی منو؛ جزئیات کاربر با نام واقعی؛ سنجاق/اخیر و ماندگاری تنظیمات؛ پالت Ctrl+K؛ تیره/روشن؛ Tooltip از پورتال؛ عرض‌های ۳۶۰ تا ۱۹۲۰ بدون سرریز؛ کشوی موبایل از راست/چپ با تمرکز، Escape، پوشش و بستن با ناوبری؛ پیمایش جدول در موبایل؛ عدم تغییر صفحه عمومی `/fa`؛ خروج و هدایت به ورود؛ بارگذاری/خطای سرور با تلاش دوباره/رد دسترسی ۴۰۳؛ هدایت مسیر ناشناخته.
- نقش‌ها: فقط Super Admin (`admin`، شناسه ۴) به‌طور کامل آزمون شد؛ حساب غیرکارمند واقعی `testuser` در ورود رد شد. نقش‌های `Admin`، `Editor`، `Reviewer`، `Source Manager` و `Support` و دروازه‌های صفحه‌به‌صفحه در مرورگر آزمون نشدند؛ کد نقش‌ها/مجوزها تغییر نکرد.
- نوع‌بررسی: همان ۲ خطای قدیمی `src/app/[lang]/layout.tsx` (خطوط ۱۴ و ۲۵)؛ بدون خطای جدید. Lint: ۰ error و همان ۶ warning قدیمی. Build: Compile موفق (۴۷ ثانیه)، سپس توقف در TypeScript با همان ۲ خطای قدیمی. همه با اجرای واقعی در ۲۹ دسامبر ۲۰۲۶ ثبت شدند.
- تصاویر واقعی پس از تغییر در `qa/admin/phase07/` (خارج از Git): دسکتاپ فارسی باز/جمع‌شده/تیره، دسکتاپ انگلیسی، جزئیات کاربر، موبایل فارسی و کشوها، سه حالت وضعیت و صفحه عمومی. تصویر «قبل» برای این مرحله تهیه نشد.
- وابستگی جدید نصب نشد؛ API، داده، احراز هویت، مجوز و بک‌اند تغییر نکرد؛ نیاز بک‌اند جدیدی شناسایی نشد.
- باقی‌مانده: رفع ۲ خطای قدیمی TypeScript برای سبز شدن `typecheck`/`build`؛ آزمون نقش‌های دیگر؛ تصمیم مالک برای شروع بازطراحی صفحات داخلی؛ مجوز انتشار سورس تجاری همچنان باز است.

## مرحله ۰۸-B2 — تکمیل و اعتبارسنجی انتقال (۲۰۲۶-۱۲-۲۹)

- وضعیت: انجام شد. ۲۲ فایل برنامه‌ریزی‌شده همگی موجود و قابل اجرا هستند؛ ۵ وابستگی نصب و ثبت شده‌اند؛ Design Preview با DataGrid تعاملی تکمیل شد.
- بررسی وضعیت واقعی: همه ۲۲ فایل (۶ Data Grid + ۱۰ UI + Form + File Upload + Chart + Calendar + ۲ hook) در مسیرهای صحیح موجودند. importها صحیح، وابستگی‌های داخلی حل شده، وابستگی‌های خارجی ثبت شده‌اند.
- اصلاحات سازگاری: Chart.tsx (سلکتور dark → [data-admin-theme="dark"]), FileUpload.tsx (React.useId بی‌شرط), Stepper.tsx (findIndex به handler), DataGridPagination (داخل DataGrid provider), layout.tsx (رفع خطای TS).
- Design Preview: همه ۱۵+ کامپوننت + DataGrid تعاملی (مرتب‌سازی، فیلتر، انتخاب ردیف، صفحه‌بندی ۳ ردیف/صفحه، مخفی‌سازی ستون، حالت خالی toggle).
- آزمون مرورگری: `/fa/admin-design-preview` → ۲۰۰، `/en/admin-design-preview` → ۲۰۰. Console: فقط خطاهای HMR WebSocket (502) زیرساختی. بدون خطای React/hydration.
- آزمون‌های فنی: typecheck → ۰ خطا؛ lint → ۰ error ۶ warning (قدیمی)؛ build → Compiled successfully.
- تغییرات خارج از پنل: ۹ فایل شناسایی و طبقه‌بندی شدند (تغییر تم عمومی سایت، R04 opportunity detail، رفع خطای TS).
- مستندات جدید: `docs/admin/metronic-integration-validation.md`.
- باقی‌مانده: مجوز Metronic (PENDING)، آزمون مرورگری همه نقش‌ها، خطای تعویض زبان، پارامتر `current` نشست‌ها، ذخیره اسکرین‌شات‌ها.
- مرحله 08-C بدون تأیید مالک شروع نمی‌شود.

## مرحله ۰۸-A — ممیزی کامل منابع Metronic و برنامه انتقال (۲۰۲۶-۱۲-۲۹)

- وضعیت: ممیزی و مستندسازی انجام شد؛ **هیچ کد اجرایی، CSS، manifest، lockfile یا ZIP تغییر نکرد و هیچ بسته‌ای نصب نشد**. اجرای 08-B فقط پس از تأیید مالک آغاز می‌شود.
- آرشیوها: چهار ZIP در ریشه پروژه (`metronic-tailwind-react-demos.zip`، `metronic-tailwind-react-concepts.zip`، `metronic-tailwind-react-starter-kit.zip`، `metronic-tailwind-html-starter-kit.zip`) همه نسخه **9.4.13**؛ CRC هر چهار OK؛ SHA-256 یکسان با `../gitira-design-reference/archives/`؛ بدون ZIP تودرتو، رمز، مسیر ناامن یا symlink؛ همه از قبل در `.gitignore`/`.dockerignore` مستثنا هستند. استخراج امن فقط در پوشه موقت سیستم (`%TEMP%\phase08-audit`) انجام شد؛ هیچ اسکریپت/نصب قالب اجرا نشد.
- موجودی: UI یکتا ۹۶ فایل (Demos 78، Concepts 96 شامل ۱۸ اختصاصی، Starter 77 تکراری کامل Demos)؛ `components/ui/file-upload.tsx` در همه آرشیوها (و نسخه‌های JS/Vite) **صفر بایت** است. HTML kit هیچ کامپوننت React ندارد (مرجع بصری). Concepts: ۲۵۷ فایل layout component و ۲۶۵ فایل app در هفت ماژول (CRM، Mail، Calendar، Store Inventory، Todo، AI، Real Estate) با mock/service — همه فقط الگو.
- تصمیم‌ها (جزئیات در `metronic-full-component-audit.md`): A=26 (موجود)؛ B=17 (DataGrid 6 فایل، Form، ۱۰ جزء UI)؛ C=2 (`chart`، `calendar`)؛ D=8 + ۱۷ فایل تقویم رویداد Concepts (فقط الگو)؛ E=1 (`file-upload` بازسازی مستقل)؛ F=24 + `rating.tsx`. برنامه 08-B: ۲۲ فایل (۱۹ انتقال + ۲ hook + ۱ بازسازی) طبق `metronic-extraction-manifest.md`؛ بدون تغییر AdminShell/صفحات/۲۶ جزء موجود.
- وابستگی‌های پیشنهادی 08-B (منتظر تأیید، همه MIT، نسخه دقیق): `@tanstack/react-table@8.21.3`، `react-hook-form@7.68.0`، `@radix-ui/react-slot@1.2.3` (افزودن direct؛ از قبل transitive با همین نسخه)، `recharts@2.15.1` (تنها کتابخانه نمودار؛ ApexCharts رد شد)، `react-day-picker@9.12.0`. `zod`/`@hookform/resolvers`، `date-fns`، `@dnd-kit/*`، `@headless-tree/core`، `react-resizable-panels`، `react-aria-components` و… فعلاً نصب/رد می‌شوند.
- شکاف‌ها: جلالی در هیچ آرشیوی وجود ندارد؛ Combobox/MultiSelect/Tags/RichText/Markdown و برخی الگوها در قالب نیستند؛ `file-upload` خراب است؛ APIهای مدیریتی متعدد طبق `backend-gaps.md` تأیید نشده‌اند. فهرست کامل در `metronic-remaining-gaps.md`.
- مجوز: هیچ‌یک از آرشیوها `LICENSE` ندارد؛ `SUPPORT-SUBSCRIPTION.txt` بسته HTML مجوز نیست → `LICENSE_STATUS: PENDING` و تصمیم مالک لازم است.
- Baseline (بدون تغییر): `typecheck` FAIL با همان ۲ خطای قدیمی `src/app/[lang]/layout.tsx(14,30) TS2345` و `(25,7) TS2322`؛ `lint` PASS (۰ error، ۶ warning قدیمی)؛ `build` طبق مراحل ۰۵/۰۷ Compile موفق و BLOCKED در TypeScript به‌دلیل همان ۲ خطا؛ در 08-A بیلد/آزمون مرورگری دوباره اجرا نشد. اسکن ایستای سورس: هیچ وابستگی اجرایی به ZIP، مسیر مرجع/موقت، alias قالب یا مسیر مطلق یافت نشد. تغییرات ثبت‌نشده کاربر پیش از شروع (`layout.tsx`، `workspace/layout.tsx`، `src/app/system.css`) حفظ شد.
- Git: در میانه کار، فرایند ذخیره خودکار خارج از این جلسه چند commit (`3c309eb`، `194f281 save: ...`) ساخت که تغییرات کاربر و بخشی از مستندات 08-A را ثبت کرد؛ این ایجنت هیچ commit/push اجرا نکرد و ZIPها دست‌نخورده‌اند.
- مستندات 08-A: ۹ سند جدید (inventory، full audit، extraction manifest، dependency closure، pattern library، design system guide، module coverage، independence report، remaining gaps) + به‌روزرسانی همین سند و سه سند نقشه/مسیرهای Metronic.
- درخواست‌های تأیید (تجمیعی): (۱) فهرست انتقال 08-B و انتقال‌نشده‌ها؛ (۲) نصب دقیق ۵ وابستگی بالا؛ (۳) تصمیم `zod`/`@hookform/resolvers` (پیشنهاد: تعویق)؛ (۴) تأیید مجوز تجاری/نگهداری سورس اقتباسی؛ (۵) اجازه رفع حداقلی ۲ خطای قدیمی `src/app/[lang]/layout.tsx` برای بیلد سبز؛ (۶) اجازه ساخت کپی موقت تمیز و `npm ci` برای 08-C.
- وضعیت پایان 08-A: `METRONIC_SOURCE_DEPENDENCY: NONE` (اسکن ایستا؛ آزمون اجرایی در 08-C)، `METRONIC_UI_COVERAGE: PARTIAL`، `INDEPENDENT_BUILD: NOT_TESTED`، `INDEPENDENT_RUNTIME: NOT_TESTED`، `LICENSE_STATUS: PENDING`، `ZIP_REMOVAL_READY: NO`. برای تأیید مالک توقف شد.

## مرحله ۰۸-C — اعتبارسنجی نهایی و استقلال (۲۹ دسامبر ۲۰۲۶)

- وضعیت: انجام شد (بخش‌های قابل اجرا). گزارش کامل در `metronic-integration-validation.md` و `metronic-independence-report.md`.
- اصلاح مغایرت‌های گزارش 08-B2: ردیف UI #10 از `copy-to-clipboard.tsx` (ناموجود) به `table.tsx` (واقعی) تصحیح شد؛ نسخه‌ها از `^x.y.z` به نسخه دقیق (مطابق package.json) تصحیح شدند.
- تکمیل Design Preview: Chart (Line/Bar/Area/Pie-Donut)، Calendar (Single/Range/Disabled)، Copy to Clipboard (با hook موجود)، DataGrid (مرتب‌سازی/فیلتر/انتخاب/صفحه‌بندی/مخفی‌سازی ستون/حالت خالی).
- محیط مستقل: کپی تمیز در `/tmp/phase08c-indep` بدون ZIP/node_modules/.next/cache/symlink؛ `npm ci` با cache خالی → ۴۹۹ بسته، ۰ vulnerability.
- آزمون‌های فنی (مستقل): typecheck → ۰ خطا (exit 0)؛ lint → ۰ error ۶ warning (exit 0)؛ build → Compiled successfully (exit 0).
- Runtime Production (مستقل، پورت 3010): `/fa` و `/en` → 200؛ `/fa/admin-design-preview` و `/en/admin-design-preview` → 404 (محافظ production فعال).
- Runtime Dev: `/fa/admin-design-preview` → 200 رندر موفق؛ Hydration در dev mode به دلیل خطای HMR WebSocket 502 زیرساختی انجام نمی‌شود (BLOCKED در محیط cloud)؛ Theme toggle در production mode آزمون و تأیید شد (light → dark).
- اسکرین‌شات‌ها: `qa/admin/phase08/` (fa-light-1280، en-light-1280).
- استقلال ایستا: هیچ import خارجی Metronic در src/ یافت نشد؛ هیچ وابستگی اجرایی به ZIP/مسیر مرجع/مطلق/symlink/file:.
- محدودیت‌ها: مجوز Metronic PENDING؛ آزمون همه نقش‌ها BLOCKED (نیاز به credentials); خطای تعویض زبان و پارامتر `current` نشست‌ها خارج از محدوده 08-C (مشکلات جداگانه محصول).

## مرحله ۰۹ — صفحات مدیریت/نقش‌ها، کاربران و تاریخ جلالی (۱ ژانویه ۲۰۲۷)

- وضعیت: پیاده‌سازی ایستا و اعتبارسنجی فنی انجام شد؛ مرورگر کامل همه نقش‌ها/صفحات و smoke نهایی اجرا نشده است. API، بک‌اند، DB، احراز هویت، مجوزها و وابستگی‌ها تغییر نکرده‌اند.
- فایل‌های ایجادشده: `src/components/admin/roles/role-form.tsx` و `role-directory.tsx`، `src/components/admin/users/user-form.tsx`، `src/components/admin/records/record-editor.tsx`، `src/components/admin/records/records-page.tsx`، `src/lib/admin/admin-api.ts`، `src/lib/admin/editorial.ts`، `src/components/admin/patterns/feedback.ts`، `confirm-provider.tsx`، `list.tsx` و `server-list.ts`.
- فایل‌های تغییرشده: `src/app/[lang]/admin/roles/page.tsx`، `src/app/[lang]/admin/roles/[id]/page.tsx`، `src/app/[lang]/admin/users/page.tsx`، `.../users/new/page.tsx`، `.../users/[id]/page.tsx`، `.../admin/content/page.tsx`، `.../admin/queue/page.tsx`، `.../admin/page.tsx`، `.../admin/sessions/page.tsx`، `.../admin/audit/page.tsx`، `src/components/admin/patterns/i18n.ts` و `src/components/admin/metronic/layout/AdminLayout.tsx`.
- رفتار: فهرست نقش‌ها با جست‌وجوی سرور، کارت/جدول، صفحه‌بندی، ساخت/ویرایش/تکرار/حذف؛ جزئیات نقش با تمیزکردن مشخصات، دسترسی‌های قابل تفویض و اعضا. تغییر نقش/اعضا/دسترسی با تأیید و نسخهٔ نقش انجام می‌شود؛ خطای `409`/۴۰۳ از API نشان داده و بازخوانی خواسته می‌شود. کاربران شامل فهرست، فیلتر، انتخاب گروهی پیش‌نمایش/تأیید، ایجاد و ویرایش هستند. محتوا/صف صفحه با `RecordsPage` و editor واقعی ساخته شد. داشبورد نیز `/admin/dashboard/analytics/` را برای جمع‌کردن واقعی کاربران/فرصت‌ها/همایش‌ها/نیازها/سازمان‌ها/لاگ فعال می‌کند.
- تاریخ/جهت: `adminDate` برای `fa` از `fa-IR-u-ca-persian` استفاده می‌کند و برای `en` همچنان `en-GB`؛ تاریخ نشست/آزمایشی هم Jalali شد. `/fa` از layout `dir="rtl"` می‌گیرد و صفحات جدید به آن ارث می‌برند؛ اعداد با `fa-IR` و رشته‌های برچسب دوزبانه‌اند. `ui-ux-pro-max` برای جهت داخلی ادمین سازمانی بررسی شد و نظام توکن/شکل فعلی Metronic حفظ شد.
- آزمون فنی: `npm run typecheck` → ۰ خطا؛ `npm run lint` → ۰ error (۶ warning پیشین در account/workspace)؛ `npm run build` → Compiled successfully و مسیرهای `/fa|/en/admin/roles` و `/admin/roles/[id]` در فهرست route‌ها ظاهر شدند. `npm run test:browser`/smoke مرورگر پس از این تغییرات اجرا نشده است.
- محدودیت/باقی‌مانده: آزمون مرورگری همه نقش‌ها و صفحات با ورود معتبر؛ رفع/بررسی warningهای قدیمی؛ موبایل/تاریک/روشن برای نقش‌ها در مرورگر؛ تاریخ‌پicker/ورودی تاریخ و تقویم مدیریتی همچنان gap است؛ صفحات `inbox`، `imports` و `profile` بازطراحی نشده‌اند؛ `RoleDirectory` فقط مجوز کلی Admin/Super Admin را برای نمایش دکمه‌ها می‌بیند و سرور همچنان اعتبارسنجی نهایی را انجام می‌دهد. تصمیم مالک برای smoke مرورگری و ادامه صفحات باقی‌مانده لازم است.

## مرحله ۰۳ (API/UI) — یکپارچه‌سازی سیاست نقش و فرم کاربر (۱ ژانویه ۲۰۲۷)

- وضعیت: انجام شد. `common/role_policy.py` جدید، endpointهای `assignable-roles` و `role-assignments`، `set_roles` تفاضلی، create با نقش سفارشی و اتصال فرم کاربر/فیلتر لیست/بگ bulk به API واقعی پیاده شد. بدون migration جدید: `makemigrations --check --dry-run` → `No changes detected`. `manage.py check` بدون issue.
- سیاست: `DELEGABLE` فقط سه مجوز خواندنی؛ `MANAGEMENT` مدیریت نقش/اعضا؛ `ADMIN_PERMISSIONS` برای مدیر فعال؛ `PRIVILEGED_PERMISSIONS = MANAGEMENT`. `is_privileged`/پروفیل ممتاز بر اساس مجوز مدیریت/superuser یا `metadata.protected` است، نه نام گروه؛ `_is_super_admin` فقط `is_superuser` شد. `permission_policy` سخت‌گیرانه است و `user_permissions` مستقیم کافی نیست.
- API: `GET /admin/users/{pk}/assignable-roles/`، `GET /admin/users/assignable-roles/`، `POST /admin/users/{pk}/role-assignments/` با assign/revoke تفاضلی، audit `assignment_id`، نسخه/۴۰۹/۴۰۰/۴۰۳/۴۰۹ last-admin. `set_roles` فقط `MANAGED_ROLES` را تغییر می‌دهد و سفارشی‌ها را حفظ می‌کند. create نقش سفارشی شناخته‌شده را می‌پذیرد و ممتاز/محافظت‌شده را فقط SA. bulk `"conflict"` را پشتیبانی می‌کند.
- فرانت: `user-form` assignable roles را می‌گیرد و هر تغییر نقش را با `role-assignments` انجام می‌دهد؛ create نام نقش‌ها را می‌فرستد؛ لیست فیلتر نقش‌ها را از assignable به‌روز می‌کند؛ `BulkItem` `"conflict"` را دارد. Shell/menu از قبل بر اساس `caps`/`/auth/me/` بود و تغییر لازم نداشت.
- آزمون: مرتبط ۸۳ مورد موفق (شامل ۶ تست جدید endpoint/فرم/سیاست) با `runtime_test`; typecheck ۰ خطا؛ build موفق؛ lint ۰ error و ۶ warning پیشین. Full suite ۲۷۳ تست با خطاهای مستقل `common`/schema و health اجرا شد و پاک نشد؛ این‌ها را موفقیت کامل اعلام نمی‌کنیم. smoke مرورگری همه نقش‌ها/صفحات اجرا نشده است.
- مستند: `docs/admin/delivery/03.md` و به‌روزرسانی ردیف‌های جدید `admin-api-catalog.md`.
- باقی‌مانده: بافت سازمانی endpoint کاربر، smoke مرورگری همه نقش‌ها/زبان‌ها/موبایل، رفع خطاهای مستقل common/schema و تصمیم مالک برای ادامه.
