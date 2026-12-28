# قابلیت‌های بک‌اند و میزان استفاده

در دامنه مشخص ۷۶ جفت method+URL با پیشوندهای `editorial/`, `admin/users/`, `admin/dashboard/`، تعداد ۱۶ جفت در کد فعلی مدیریت فراخوانی مستقیم یا پویا ندارند؛ عمومی و حساب شخصی خارج از شمارش‌اند. فهرست تک‌تک آن‌ها در `admin-api-catalog.md` با ستون مصرف آمده است. عدم مصرف در پنل به معنی نبود استفاده در بخش دیگر نیست.

| امکان | شواهد | استفاده فعلی یا فرصت |
|---|---|---|
| فیلتر/مرتب‌سازی کاربران | `accounts/admin_views.py`: `is_active`, `groups__name`, ordering چهار فیلد | `users/page.tsx` فقط search و page را می‌فرستد؛ افزودن filter/order می‌تواند با همان API و `IsAdminRole` بررسی شود. |
| فیلترهای اضافه audit | `audit/views.py`: target_type، target_id، actor، method علاوه بر فیلترهای صفحه | `audit/page.tsx` تنها action، search و تاریخ را در کنترل‌های دیده‌شده ارائه می‌کند؛ قابل پیشنهاد برای audit، با حفظ `IsAdminRole` و مراقبت از اطلاعات حساس. |
| تاریخچه و version | `opportunities/services.py`, `opportunities/serializers.py`; `conferences/serializers.py` | صفحه نسخه‌ها را نمایش و بررسی/انتشار می‌کند؛ detail فرصت عمومی/تحریریه فیلد change events و detail همایش deadline extensions/timeline دارد. این دو GET جزئیات تحریریه در پنل فعلی فراخوانی نمی‌شوند؛ diff اختصاصی ثابت نشده است. |
| فرصت و همایش | `opportunities/editorial.py`, `conferences/editorial.py` | مقایسه method و URL در جدول کاتالوگ ثبت شده؛ سه action کاربردی بدون فراخوانی در پنل در ادامه آمده است. شرایط وضعیت و نتیجه عملی همچنان نیازمند آزمون است. |
| import و rollback | `opportunities/management_views.py` | هر دو در `imports/page.tsx` استفاده می‌شوند؛ unused نیستند. |
| اعلان شخصی | `workspace/api_urls.py` با `me/notifications` | وجود endpoint شخصی به معنی مرکز اعلان مدیران یا مجوز گزارش سازمانی نیست. |

سه action کاربردیِ مصرف‌نشده: `POST editorial/opportunities/{pk}/suspend/` و `cancel/` با `IsEditor`، note اختیاری و اثر بر پذیرش/اعلان/یادآورها؛ و `POST editorial/conferences/{pk}/extend-deadline/` با `IsEditor`، نام فیلد مجاز، تاریخ جدید با timezone و reason اختیاری. مرجع نمایشی پیشنهادی Dialog در `components/ui/dialog.tsx`؛ پیچیدگی زیاد به علت اثر عملیاتی و لزوم داده آزمایشی. ۱۳ جفت دیگر شامل پنج PUT، هشت GET جزئیات هستند که پنل فعلاً به‌جای آن‌ها PATCH یا داده فهرست/edit-data استفاده می‌کند؛ نبود UI جداگانه به معنی نقص نیست.

تشخیص تکراری، داده منقضی و ناقص، عملیات گروهی، ارزیابی منابع و گزارش‌های پیشرفته در عملیات ثبت‌شده مدیریتی route اختصاصی شناسایی‌شده ندارند؛ مدل `DeduplicationRecord` به‌تنهایی API نیست. استفاده از قابلیت جدید و هر تغییر backend نیازمند مرحله و تأیید مستقل است.
