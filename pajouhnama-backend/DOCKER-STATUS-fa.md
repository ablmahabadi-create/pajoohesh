# وضعیت اجرای Docker

Docker Desktop نصب و موتور آن اجرا شد. فایل `.env` برای توسعه محلی ایجاد شده است؛ مقادیر آن نمونه هستند و برای محیط عملیاتی مناسب نیستند.

## وضعیت تأییدشده

- Docker Hub در این محیط برای تصویر پایه `python:3.12-slim` خطای HTTP 403 می‌دهد؛ به همین دلیل `Dockerfile` از آینهٔ رسمی کتابخانهٔ Docker روی AWS ECR Public استفاده می‌کند: `public.ecr.aws/docker/library/python:3.12-slim`.
- ساخت تصویر `pajouhnama-backend:dev` با موفقیت انجام شد.
- `docker compose up -d --build` هر پنج سرویس را اجرا کرد: `db` (PostgreSQL 17)، `redis`، `web`، `worker` و `beat`.
- `docker compose exec web python manage.py migrate` بدون خطا اجرا شد.
- `GET http://127.0.0.1:8000/health/` پاسخ `200 {"status":"ok","database":"postgresql"}` داد.
- Celery worker به Redis متصل شد و تسک‌های `workspace.tasks.*` را ثبت کرد؛ Celery beat با زمان‌بندی شروع به کار کرد.
- ۱۰۶ آزمون خودکار روی PostgreSQL و SQLite پاس می‌شوند.

## دستورها

از PowerShell در پوشه بک‌اند اجرا کنید:

```powershell
$env:PATH = "$env:LOCALAPPDATA\Programs\DockerDesktop\resources\bin;$env:PATH"
docker compose up -d --build
docker compose exec web python manage.py migrate
docker compose exec web python manage.py test
```

اجرای مستقیم آزمون‌ها با SQLite در این محیط نیاز به تنظیم `$env:DB_ENGINE='sqlite'` دارد، زیرا فایل `.env` برای اتصال کانتینرها به PostgreSQL تنظیم شده است.
