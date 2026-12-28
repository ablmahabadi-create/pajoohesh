# تطبیق صفحه‌ها با مرجع Metronic

ریشه همه مسیرهای مرجع جدول: `E:/project/gitira-design-reference/metronic/react-demos/nextjs/`. فایل‌های زیر در ریشه مرجع مشاهده شدند؛ مشاهده فایل به معنی مجوز کپی یا سازگاری اجرایی نیست. هیچ سورس تجاری منتقل نشده است.

| صفحه گیتیرا | مرجع واقعی فایل | کاربرد پیشنهادی و پیچیدگی |
|---|---|---|
| Shell | `app/components/layouts/demo1/layout.tsx`, `components/sidebar.tsx`, `components/sidebar-menu.tsx`, `components/header.tsx` | ساختار Demo 1؛ زیاد: حفظ session، نقش، جهت، keyboard و ترجیحات موجود. |
| ورود | `app/(auth)/signin/page.tsx`, `sign-in-form.tsx` | چیدمان فرم؛ متوسط؛ handler و احراز هویت قالب منتقل نشود. |
| dashboard | `app/(protected)/components/demo1/dark-sidebar/demo1-dark-sidebar-page.tsx`; `components/ui/card.tsx` | چیدمان صرف، بدون داده فروش؛ متوسط؛ فقط شمارش‌های واقعی analytics. |
| کاربران | `app/(protected)/user-management/users/page.tsx`, `components/user-list.tsx`; `components/ui/data-grid.tsx` | جدول و جست‌وجو؛ زیاد؛ به API و عملکرد کاربران گیتیرا وصل شود، داده نمونه قالب حذف شود. |
| جزئیات کاربر | `app/(protected)/user-management/users/[id]/page.tsx`, `components/user-profile.tsx` | فرم و layout؛ زیاد؛ محدودیت تغییر نقش و حساب ممتاز سرور حفظ شود. |
| محتوا و صف | `components/ui/data-grid.tsx`, `data-grid-table.tsx`, `tabs.tsx`; `app/(protected)/store-admin/inventory/all-products/page.tsx` | جدول و دسته‌بندی بصری، بدون منطق فروشگاه؛ زیاد؛ وضعیت، version، `If-Match` و workflow حفظ شوند. |
| صندوق | `components/ui/table.tsx`, `components/ui/tabs.tsx` | فهرست و تفکیک درخواست‌ها؛ متوسط؛ مرجع Concepts در ادامه شناسایی شده و اجرای آن بررسی نشده است. |
| import | `components/ui/stepper.tsx` | الگوی مرحله‌ها؛ زیاد؛ `components/ui/file-upload.tsx` در نسخه بررسی‌شده صفر بایت است و مرجع پیاده‌سازی محسوب نمی‌شود. preview/apply/rollback موجود حفظ شود. |
| audit | `app/(protected)/account/activity/page.tsx`, `content.tsx` | جدول رویداد؛ متوسط؛ export و فیلترهای موجود حفظ شود. |
| profile | `app/(protected)/account/home/user-profile/page.tsx`, `content.tsx` | اطلاعات پروفایل؛ کم تا متوسط؛ صفحه فعلی صرفاً خواندنی است. |
| sessions | `app/(protected)/account/security/current-sessions/page.tsx`, `components/current-sessions.tsx` | جدول نشست؛ متوسط؛ فقط endpoint نشست خود و ابطال مجاز موجود. |

مرجع ثانویه واقعی نسبت به `E:/project/gitira-design-reference/metronic/react-concepts/nextjs/`: `app/mail/page.tsx`, `components/layouts/mail/index.tsx` برای صندوق؛ `components/ui/calendar/event-calendar.tsx` برای تقویم آینده؛ `app/todo/all-tasks/task-column.tsx`, `components/ui/kanban.tsx` برای ایده صف؛ `components/layouts/crm/index.tsx` برای ایده مدیریت سازمان. این مسیرها صرفاً شواهد وجود فایل‌اند؛ منطق، داده و وابستگی‌های آن‌ها برای انتقال تأیید نشده است.

`components/ui/data-grid.tsx` و `data-grid-table.tsx` مستقیماً از `@tanstack/react-table` استفاده می‌کنند؛ مرجع `users/components/user-list.tsx` علاوه بر آن `@tanstack/react-query` دارد. این دو در `package.json` فعلی پروژه ثبت نشده‌اند، ولی برای نصب مرحله ۰۵ پیشنهاد نمی‌شوند؛ در مرحله جدول باید انتخاب سازگار و موافقت مستقل تعیین شود. `lucide-react` در پروژه موجود است و نسخه قالب متفاوت است؛ به‌صورت خودکار جایگزین نشود. `components/ui/file-upload.tsx` صفر بایت است و نمی‌تواند به‌عنوان کامپوننت قابل انتقال تلقی شود؛ نمونه غیرخالی `app/(protected)/account/home/settings-plain/components/files-upload.tsx` تنها یک مرجع جایگزین برای بررسی در مرحله import است، نه تأیید وابستگی یا مجوز انتقال. assetهای هر صفحه هنگام انتخاب قطعه دقیق بررسی شوند.

برای همه: RTL/LTR، breakpoint موبایل، تم موجود و keyboard/focus و جداسازی CSS/portal نیازمند بررسی عملی‌اند. Demo provider، NextAuth، Prisma، داده، منطق و تنظیمات قالب منتقل نشوند. معیار مشترک پذیرش هر صفحه: API و نقش و عملیات موجود حفظ شود، هیچ داده ساختگی نباشد، loading/error/empty و keyboard کار کنند و در دو زبان، جهت، تم و عرض دسکتاپ/موبایل در مرورگر با قبل/بعد ارزیابی شود. نمایش نیازها و سازمان فقط با API عمومی read-only موجود است؛ ایجاد/ویرایش آن‌ها backend جدید می‌خواهد. مجوز تجاری پیش از کپی/انتشار سورس باید مشخص شود.
