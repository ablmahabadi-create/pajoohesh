# بک‌اند پژوه‌نما

بک‌اند Django برای سامانهٔ پژوه‌نما: فرصت‌های پژوهشی، نیازهای پژوهشی،
جست‌وجوی دوزبانه، موتور بررسی شرایط متقاضی، فضای شخصی کاربر، پیشنهاد و اصلاح
اطلاعات، اعلان‌ها، ورود/خروج داده و مدیریت داخلی.

## پیش‌نیازها

- Python 3.12 (برای اجرای بدون Docker)
- Docker و Docker Compose (روش پیشنهادی)
- PostgreSQL 17 و Redis (از طریق Docker Compose)

## ۱. نصب Docker

Docker Desktop را نصب و اجرا کنید. بررسی نصب:

```powershell
docker --version
docker compose version
```

## ۲. تنظیم Environment Variables

فایل `.env.example` را به `.env` کپی کنید و مقادیر را تغییر دهید:

```powershell
Copy-Item .env.example .env
```

حداقل متغیرهای مهم: `DJANGO_SECRET_KEY`، `POSTGRES_*`، `CELERY_*`،
`EMAIL_*`، `CORS_*`، `JWT_*`، `OTP_*` و `SMS_*`. فهرست کامل در `.env.example` است.

## ۳. اجرای PostgreSQL (و Redis)

```powershell
docker compose up -d db redis
```

## ۴. اجرای Migration

روش Docker:

```powershell
docker compose up -d --build
docker compose exec web python manage.py migrate
```

روش محلی با SQLite:

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
$env:DB_ENGINE = "sqlite"
.\.venv\Scripts\python manage.py migrate
```

## ۵. ساخت Superuser

```powershell
docker compose exec web python manage.py createsuperuser
```

## ۶. بارگذاری داده آزمایشی

```powershell
docker compose exec web python manage.py seed_demo
```

این دستور داده‌های نمونه را با علامت «دادهٔ نمایشی» ایجاد می‌کند. برای
بازسازی ایندکس جست‌وجو پس از ورود انبوه داده:

```powershell
docker compose exec web python manage.py rebuild_search_index
```

## ۷. اجرای Django

```powershell
docker compose up -d web
```

سلامت سرویس: `GET http://127.0.0.1:8000/health/` (بررسی عمیق با Redis:
`GET http://127.0.0.1:8000/health/?deep=1`)

## ۸. مشاهده Swagger

- مستندات تعاملی: `http://127.0.0.1:8000/api/docs/`
- شمای OpenAPI: `http://127.0.0.1:8000/api/schema/`

## ۹. اجرای Celery

worker و beat در `docker compose up -d` اجرا می‌شوند:

```powershell
docker compose up -d worker beat
```

## ۱۰. اجرای تست‌ها

```powershell
docker compose exec web python manage.py test
```

یا محلی:

```powershell
$env:DB_ENGINE = "sqlite"
.\.venv\Scripts\python manage.py test
```

## ۱۱. گرفتن Backup

```powershell
docker compose exec -T db pg_dump -U pajouhnama pajouhnama > backup.sql
```

## ۱۲. بازیابی Backup

```powershell
Get-Content backup.sql | docker compose exec -T db psql -U pajouhnama pajouhnama
```

## ۱۳. بنچمارک جست‌وجو

```powershell
docker compose exec web python manage.py search_benchmark --rows 500 --queries 5
```

## وضعیت فعلی

- ۱۵۴ تست خودکار روی PostgreSQL 17، SQLite و داخل Docker پاس می‌شوند
  (شامل ۵۰ سناریوی محصول و ۱۴ تست امنیتی).
- OpenAPI بدون خطا و بدون هشدار تولید می‌شود؛ `/api/schema/` و `/api/docs/`
  پاسخ ۲۰۰ می‌دهند.
- Docker Compose کامل (db, redis, web, worker, beat) تست شده است.
- احراز هویت: JWT با چرخش/بلک‌لیست، نسخه‌بندی توکن برای ابطال فوری، مدیریت
  نشست‌های فعال، خروج از همه نشست‌ها، تغییر رمز، حذف حساب، تأیید ایمیل،
  مدیریت کاربران ادمین، و ورود/تأیید با OTP از طریق ایمیل و پیامک
  (`/api/v1/auth/otp/request/` و `/api/v1/auth/otp/verify/`).

## محدودیت‌های صادقانه

- ارسال ایمیل با سرویس واقعی نیازمند تنظیم `EMAIL_*` و اعتبارنامهٔ ارائه‌دهنده
  است؛ در این محیط فقط با backend حافظه‌ای تست شده است.
- ارسال پیامک واقعی نیازمند `SMS_BACKEND=accounts.sms.HttpSMSBackend` و
  `SMS_API_URL`، `SMS_API_KEY` و `SMS_SENDER` است؛ پیش‌فرض `ConsoleSMSBackend`
  فقط کد را در لاگ می‌نویسد.
- رتبه‌بندی اولیهٔ جست‌وجو در PostgreSQL سمت دیتابیس انجام می‌شود
  (`pg_trgm` + مرتب‌سازی سطح)، اما تأیید نهایی سطح و مفاهیم مرتبط در Python
  است.
- رابط کاربری Next.js خارج از محدودهٔ این بک‌اند است.

مستندات بیشتر: `ARCHITECTURE.md`، `API-CONTRACTS.md`، `DATA-DICTIONARY.md`،
`DATABASE-ERD.md`، `ELIGIBILITY-ENGINE.md`، `SEARCH-ENGINE.md`، `SECURITY.md`،
`BACKGROUND-JOBS.md`، `TEST-REPORT.md`، `PROJECT-STATUS.md`.
