# گزارش سلامت مخزن

تاریخ بررسی: ۲۰۲۶-۱۲-۲۸؛ مسیر واقعی `E:/project/PajouhNama`، شاخه `main` و upstream محلی `origin/main`. شمارش محلی ahead/behind برابر ۰/۰ است؛ بدون fetch، وضعیت جاری GitHub مستقل از آخرین اطلاعات ذخیره‌شده محلی تأیید نمی‌شود. نه commit، نه push و نه تغییر index انجام شد.

| فایل | سیستم محلی | Index / HEAD | Ignore | نتیجه |
|---|---|---|---|
| `METRONIC-INTEGRATION.md` | در ریشه موجود | untracked، در index و HEAD نیست | خیر | فایل فقط محلی است و باید صریحاً برای commit انتخاب شود. |
| `src/components/admin/AdminShell.module.css` | موجود و ۱۰۹۳۰ بایت | untracked، در index و HEAD نیست | خیر | import واقعی `AdminShell.tsx` به همین مسیر است؛ فایل باید همراه تغییرات مرتبط commit شود. |

بنابراین نبودن فایل‌ها در خروجی commit/GitHub با ثبت‌نشدن محلی سازگار است. HEAD نسخه‌ای از این دو فایل ندارد، پس مقایسه محتوا با نسخه commit شده ممکن نیست. بررسی نام‌ها در محدوده پروژه، همین مسیرها را یافت؛ اختلاف حروف نام مسیر مشاهده نشد. راهنمای مرحله قبل نسخه موقت QA هم داشت، ولی نسخه‌های استفاده‌شده در مسیرهای اصلی موجود هستند. در بررسی `src`، `public` و `docs/admin` تنها CSS فوق untracked بود؛ این نتیجه اثبات کامل نبود وابستگی نادیده دیگر در کل مخزن نیست. `.dockerignore` نیز untracked و نیازمند بررسی و ثبت جداگانه است. مستندات قبلی `docs/admin` و `AdminShell.tsx` و ارجاع AGENTS در HEAD/index موجودند.

پیش از این مرحله `.gitignore` فقط QA و چهار ZIP را حذف می‌کرد؛ `.env.local`، `node_modules/` و `.next/` در معرض ثبت ناخواسته بودند. بدون حذف داده، قواعد حفاظت از فایل‌های محیط، وابستگی‌ها، build، پشتیبان، محیط Python و SQLite اضافه شد. `git check-ignore -v --no-index` نادیده‌شدن `.env.local`، نمونه‌ای از node_modules، `.next`، QA و ZIP را تأیید کرد. `.git/info/exclude` بررسی شد و تنظیم `core.excludesfile` صریحی گزارش نشد. برای فایل‌هایی که قبلاً tracked شده‌اند ignore به‌تنهایی اثر ندارد؛ فایل `pajouhnama-backend/.env.example` قبلاً tracked است و محتوای آن در این بررسی منتشر نشده است. وضعیت امنیت محتوای همه فایل‌های tracked هنوز ممیزی نشده است.

## فایل‌های پیشنهادی برای commit بعد از مرور مالک

- `.gitignore`
- `.dockerignore` (از کار قبلی؛ پیش از ثبت بررسی شود)
- `METRONIC-INTEGRATION.md`
- `src/components/admin/AdminShell.module.css`
- `docs/admin/repository-integrity-report.md`
- `docs/admin/admin-shell-baseline.md`
- `docs/admin/metronic-phase1-dependencies.md`
- `docs/admin/metronic-integration-readiness.md`
- `docs/admin/implementation-status.md` (به‌روزرسانی این مرحله)

فهرست بدون `git add .` ثبت شود؛ `.env*` واقعی، داده، QA، بسته تجاری، node_modules و خروجی build نباید commit شوند. فایل‌های untracked و تغییرات دیگر کاربر باید جداگانه بررسی شوند. آخرین وضعیت باید بلافاصله قبل از commit مجدداً بررسی شود.
