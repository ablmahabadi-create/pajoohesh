# نصب و اجرای محلی پروژهٔ پژوه‌نما

این بسته شامل فرانت‌اند Next.js و بک‌اند Django است. نصب وابستگی‌ها برای بار نخست به اینترنت نیاز دارد. فایل‌های حساس یا دادهٔ واقعی را در مخزن قرار ندهید.

## پیش‌نیازها
- Node.js نسخهٔ 20.9 یا بالاتر و npm
- Python 3.12 برای اجرای بک‌اند بدون Docker
- برای اجرای کامل با PostgreSQL/Redis: Docker Desktop و Docker Compose

## فرانت‌اند (Next.js)
در ریشهٔ پروژه:

```sh
npm ci
```

در صورت اجرای بک‌اند محلی، فایل `.env.local` بسازید:

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

فرمان اجرا و کنترل:

```sh
npm run dev
npm run typecheck
npm run lint
npm run build
npm start
```

نشانی توسعه: `http://localhost:3000/fa` (ریشه به `/fa` هدایت می‌شود).

## بک‌اند با SQLite (بدون Docker)
در ترمینال جداگانه:

```sh
cd pajouhnama-backend
python -m venv .venv
```

فعال‌سازی محیط مجازی:
- Windows PowerShell: `.\.venv\Scripts\Activate.ps1`
- macOS/Linux: `source .venv/bin/activate`

سپس:

```sh
python -m pip install -r requirements.txt
```

یک نسخه از `.env.example` را با نام `.env` بسازید و برای توسعهٔ محلی مقادیر را بازبینی کنید. سپس DB را SQLite تنظیم و مهاجرت‌ها را اجرا کنید:

```powershell
$env:DB_ENGINE = "sqlite"
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

در macOS/Linux از `export DB_ENGINE=sqlite` به‌جای دستور PowerShell استفاده کنید. API در `http://localhost:8000`، مستندات در `/api/docs/` و پنل Django در `/admin/` در دسترس است. تست‌ها: `python manage.py test`.

## اجرای بک‌اند کامل با Docker Compose
در `pajouhnama-backend` فایل `.env.example` را به `.env` کپی کنید. مقادیر توسعه را بازبینی کنید؛ رمزهای نمونه برای محیط تولید مناسب نیستند. سپس:

```sh
docker compose up -d --build
docker compose exec web python manage.py migrate
docker compose exec web python manage.py createsuperuser
```

سرویس‌ها شامل PostgreSQL، Redis، وب، Celery worker و beat هستند. خاموش‌کردن: `docker compose down`؛ برای حذف دادهٔ پایگاه‌داده نیز (با احتیاط): `docker compose down -v`.

## نکات مهم
- فرانت‌اند و بک‌اند را در دو ترمینال اجرا کنید.
- در صورت تغییر نشانی API، `NEXT_PUBLIC_API_BASE_URL` را هماهنگ کنید.
- برای ارائهٔ عمومی، کلید Django، رمز پایگاه‌داده، CORS/CSRF و تنظیمات ایمیل/SMS را با مقادیر امن واقعی تنظیم کنید؛ `.env` را منتشر نکنید.
- این راهنما براساس فایل‌های README و تنظیمات موجود در پروژه نوشته شده است؛ اجرای نصب و آزمون‌ها در این محیط انجام نشده است.
