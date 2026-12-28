# تحلیل Layoutهای Metronic

ریشه شواهد `../gitira-design-reference/metronic/react-demos/nextjs/app/components/layouts/`؛ ده پوشه `demo1` تا `demo10` وجود دارد. مقایسه زیر از ساختار و importهای Layoutهاست، نه مشاهده مرورگر؛ تم، RTL، حالت موبایل و جمع‌شدن هر دمو به‌طور عملی تأیید نشده‌اند.

| دمو | ساختار قابل مشاهده در سورس | تناسب اولیه و نکته |
|---|---|---|
| 1 | Sidebar، Header، Footer؛ تشخیص موبایل و Settings | نامزد اصلی: ناوبری جانبی و سلسله‌مراتب مناسب پنل؛ نیاز به حذف محتوای نمونه و سازگاری جهت/تم. |
| 2 | Header، Navbar، Toolbar، Footer؛ بدون Sidebar در Layout | ناوبری افقی؛ برای تعداد زیاد بخش‌های مدیریتی احتمال شلوغی بیشتر است. |
| 3 | Sidebar باریک، Navbar، Header و Toolbar | دو سطح ناوبری؛ پیچیدگی بیشتر. |
| 4 | Sidebar اصلی/ثانویه، Header موبایل و Toolbar | منوی دو بخشی؛ فقط در صورت نیاز به سلسله‌مراتب زیاد. |
| 5 | Sidebar و Navbar و Header و Toolbar | ترکیب چند ناوبری؛ از نظر تراکم باید آزموده شود. |
| 6 | Sidebar با منوی primary/secondary، Header و Toolbar | انعطاف بیشتر همراه با پیچیدگی. |
| 7 | Header، Mega Menu و Toolbar؛ بدون Sidebar در Layout | منوی افقی؛ برای پنل اطلاعاتی انتخاب اول نیست. |
| 8 | Sidebar، Header و Toolbar | گزینه جانبی ساده‌تر برای مقایسه بصری؛ بدون مشاهده عملی برتری ثابت نیست. |
| 9 | Navbar، Mega Menu، Header و Toolbar | ناوبری افقی و منوی بزرگ، احتمال تراکم. |
| 10 | Sidebar با منوی primary/secondary، Header و Toolbar | امکانات متعدد از جمله import تقویم؛ برای شروع وابستگی بیشتر. |

Layoutهای دارای `useIsMobile` بر اساس کد موبایل و دسکتاپ را تفکیک می‌کنند؛ عدم وجود آن در Layout سایر دموها به معنی نبود پشتیبانی موبایل در فرزندان نیست. همه از `useSettings` استفاده می‌کنند. درباره collapse و RTL و dark مستقل هر دمو شواهد کافی برای تضمین وجود ندارد و باید در مرحله انتخابی و مرورگر بررسی شود.

## Demo 1

همه فایل‌های خواسته‌شده در `demo1/layout.tsx` و `demo1/components/` وجود دارند: `sidebar.tsx`، `sidebar-header.tsx`، `sidebar-menu.tsx`، `header.tsx`، `toolbar.tsx`، `breadcrumb.tsx`، `content.tsx`، `footer.tsx`، `mega-menu.tsx` و `mega-menu-mobile.tsx`. Layout کلاینتی با `useIsMobile` و `useSettings` است و کلاس‌های `demo1`, `sidebar-fixed`, `header-fixed`, `sidebar-collapse` و `layout-initialized` را روی body می‌گذارد. Sidebar در دسکتاپ نمایش داده می‌شود؛ Header برای موبایل Sheet دارد. `demo1.css` عرض عادی 280px، عرض جمع‌شده 80px و ارتفاع Header هفتاد پیکسل با نسخه موبایل ۶۰ پیکسل را تعریف می‌کند. جمع‌شدن روی hover، کیبورد و touch نیازمند آزمون است.

Sidebar منوی `MENU_SIDEBAR` قالب و accordion/badge دارد؛ toolbar و breadcrumb از همان تنظیمات استفاده می‌کنند. Header علاوه بر جست‌وجو، اعلان، چت، منوی اپ و آواتار نمونه، به StoreClient و منوی کاربر قالب وابسته است. Mega Menu و Footer شامل مسیرها یا پیوندهای نمایشی قالب‌اند؛ انتقال مستقیم مجاز نیست. Layout به settings provider، hook موبایل، CSS دمو و بخش‌های زیرین وابسته است. نام مستعار قالب با گیتیرا متفاوت است.

Sidebar بر اساس `settings.layouts.demo1.sidebarTheme` یا مسیر حاوی `dark-sidebar` کلاس `dark` می‌گیرد؛ حالت روشن از نبود این شرط حاصل می‌شود. این با تم کلی و attribute فعلی گیتیرا یکسان نیست. CSS از `padding-inline-start` و `inset-inline-start` و کلاس‌های `rtl:`/`ltr:` استفاده می‌کند، اما `SheetContent side="left"` در Header به‌صورت فیزیکی ثابت است؛ RTL کامل به اصلاح و آزمون نیاز دارد. هیچ نتیجه قطعی بصری یا دسترس‌پذیری از این بررسی ایستا حاصل نشده است.
