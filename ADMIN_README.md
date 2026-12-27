# Pajoohnama Mechanical Atlas - Admin Console

This is the admin console for the Pajoohnama Mechanical Atlas project.

## Features
- **Secure Admin Login**: Uses backend `/auth/login/` endpoint.
- **Session Management**: Access token stored in memory (module scope). **Reloading the page requires logging in again.**
- **Dashboard**: Overview of users and audit logs.
- **User Management**: 
  - List users with search and pagination.
  - View user details.
  - Activate/Deactivate users.
  - Edit user roles (Super Admin, Admin, Editor, Reviewer, Source Manager, Support).
- **Audit Logs**: View system activity logs with filtering.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```

3. Access the admin console at `/fa/admin` or `/en/admin`.

## API Configuration
The console expects the following environment variable:
- `NEXT_PUBLIC_API_BASE_URL`: Base URL of the backend API (default: `http://localhost:8000/api/v1`).

## Security Note
This application follows a strict security model where tokens are not persisted in `localStorage` or cookies to prevent XSS attacks. However, this means that a page refresh will clear the session, requiring the administrator to log in again.


## ورود به پنل مدیریت (فارسی)
۱. در پوشه pajouhnama-backend فایل .env.example را به .env کپی کنید و تنظیمات محیط را تکمیل کنید.
۲. وابستگی‌ها را طبق README-fa.md نصب کنید؛ سپس python manage.py migrate و python manage.py createsuperuser را اجرا کنید. برای ورود از ایمیل و رمز عبور همان ابرکاربر استفاده کنید.
۳. بک‌اند را در پورت 8000 و فرانت‌اند را با npm ci و npm run dev در پورت 3000 اجرا کنید.
۴. http://localhost:3000/fa/admin/login را باز کنید.
کاربران عادی دسترسی ندارند؛ اعضای نقش‌های Super Admin، Admin، Editor، Reviewer، Source Manager و Support و ابرکاربران مجاز هستند. هر نقش فقط بخش‌های مجاز خود را می‌بیند (مثلاً بازبین صف تحریریه و پیشنهادها، ویراستار مدیریت محتوا و ورود داده، مدیر منبع فقط منابع، پشتیبان فقط پروفایل و نشست‌ها). توکن در حافظه است و پس از بارگذاری مجدد صفحه باید دوباره وارد شوید.


---

## راهنمای حساب کاربری و پنل مدیریت

### ثبت‌نام و ورود کاربران عادی
کاربران عادی می‌توانند از صفحه **ثبت‌نام عمومی** (`/fa/login`) حساب کاربری خود را ایجاد کنند و وارد سیستم شوند. پس از ورود، به پنل شخصی خود در مسیر `/fa/workspace` هدایت می‌شوند.

### ورود مدیران (Superuser)
حساب مدیر ارشد (superuser) از طریق دستور زیر در ترمینال ایجاد می‌شود:

```bash
python manage.py createsuperuser
```

سپس مدیر از طریق `/fa/admin/login` وارد پنل مدیریت می‌شود.

### ایجاد گروه‌های نقش
با اجرای migrate، شش گروه نقش به‌صورت خودکار ایجاد می‌شوند:

| گروه | شرح |
|---|---|
| Super Admin | دسترسی کامل به تمام بخش‌ها |
| Admin | مدیریت کاربران و محتوا |
| Editor | ویرایش و ایجاد محتوا |
| Reviewer | بازبینی و تأیید محتوا |
| Source Manager | مدیریت منابع و ارجاعات |
| Support | پشتیبانی فنی کاربران |

برای اعمال تغییرات، دستور زیر را اجرا کنید:

```bash
python manage.py migrate accounts
```

> **نکته:** این migrate علاوه بر اعمال تغییرات ساختاری، گروه‌های فوق را نیز در جدول `auth_group` درج می‌کند.
