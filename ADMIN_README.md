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
کاربران عادی دسترسی ندارند؛ اعضای گروه Admin یا Super Admin و ابرکاربران مجاز هستند. توکن در حافظه است و پس از بارگذاری مجدد صفحه باید دوباره وارد شوید.
