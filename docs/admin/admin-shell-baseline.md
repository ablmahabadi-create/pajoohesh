# قرارداد حفظ قابلیت‌های AdminShell

مبنای این سند سورس `src/components/admin/AdminShell.tsx`, `AdminShell.module.css`, `AdminAccessContext.tsx`, `src/lib/admin-roles.ts` و `admin-session.ts` است. «موجود» یعنی در سورس دیده شده؛ هیچ قابلیت زیر در این مرحله پس از ورود موفق مرورگری تأیید نشده است. در Demo 1 بدون دلیل و تأیید مالک حذف نشوند.

| قابلیت | محل و عملکرد فعلی | وابستگی و حفظ در Demo 1 / مرجع UI |
|---|---|---|
| Sidebar گروهی | `groups`, `filteredGroups`, `renderPage`، گروه‌های باز/بسته | role caps و Link؛ حفظ فهرست و گروه‌ها؛ مرجع `demo1/sidebar-menu.tsx` و `ui/accordion-menu.tsx`. |
| Collapse | `preferences.collapsed` و دکمه ناوبری؛ موبایل drawer مستقل | CSS module، media query و ترجیحات کاربر؛ مرجع `sidebar-header.tsx`؛ حفظ کیبورد و برچسب. |
| Ctrl/Cmd+K | listener و `AdminCommandPalette`، حرکت با کلید و انتخاب صفحه/تم | صفحات مجاز و theme؛ حفظ shortcut و focus؛ `ui/dialog` و در صورت نیاز بعدی `ui/command`، بدون نصب پیش‌فرض cmdk. |
| علاقه‌مندی | `pinned`, `toggleValue`, `renderPage` | localStorage تنظیمات غیرحساس هر کاربر؛ حفظ کنترل سنجاق و فیلتر مجوز؛ Button/Tooltip. |
| صفحات اخیر | `preferences.recent` تا پنج صفحه و `activePage` | مسیر و نقش؛ حفظ ترتیب و فقط موارد مجاز؛ منوی Sidebar. |
| زبان | جایگزینی `/fa` و `/en` در pathname با `router.push` | Next router و `lang`؛ مسیر، جهت و پارامتر dynamic باید حفظ و آزموده شود؛ Header/Button. |
| Theme | light/dark/system در ترجیحات و `data-admin-theme` | CSS پنل؛ حفظ استقلال از تم عمومی؛ Dropdown/Button موجود قالب فقط پوسته. |
| تنظیمات شخصی | `gitira-admin-ui:${identity.id}` برای collapsed، compact، groups، pinned، recent، theme | ذخیره در localStorage با شناسه؛ توکن ذخیره نمی‌شود؛ بدون انتقال Provider قالب. |
| Compact | `preferences.compact` و کلاس `styles.compact` | CSS module؛ حفظ toggle و تراکم؛ Dropdown/Menu. |
| منوی وابسته به نقش | `allowed`، `getAdminCapabilities`، `AdminAccessProvider` | UI فقط نمایش است؛ تأیید نهایی در API؛ حفظ نقش‌ها و landingها. |
| کنترل دسترسی | session حافظه‌ای، `/auth/me/`، حالت 401/403/network/server | `adminFetch` و API Django؛ استفاده از منطق موجود؛ بدون NextAuth. |
| نشست | لینک `/sessions` و پاک‌کردن توکن هنگام خروج | صفحه Sessions و API فعلی؛ handler خروج Shell پاک‌سازی محلی می‌کند؛ جایگزین کردن با logout قالب مجاز نیست. |
| موبایل | drawer و برگرداندن focus؛ media query 900px | CSS و مدیریت focus؛ Sheet قالب پس از اصلاح RTL و portal ممکن است؛ تست لازم. |

آزمون مرورگر: صفحه ورود فارسی دیده شد؛ ورود با دکمه آزمایشی به علت خطای اعتبار حساب ناموفق بود. بنابراین همه سناریوهای پس از ورود، از جمله تغییر زبان، صفحه داخلی، dynamic، حالت collapsed، تم تاریک، Ctrl+K، نقش‌ها و موبایل: **Not Tested**. refresh پس از تغییر زبان نیز Not Tested. این مورد به معنی نبود خطا نیست.
