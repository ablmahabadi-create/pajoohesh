# نقش‌ها و مجوزها

شناسه گروه‌های واقعی در کد: `Super Admin`, `Admin`, `Editor`, `Reviewer`, `Source Manager`, `Support`؛ همچنین `is_superuser` در بررسی سمت سرور و رابط امتیاز admin دارد. این شش نام نقش کدنویسی‌شده هستند، نه اثبات وجود شش گروه در پایگاه داده. نقش‌های هم‌زمان ترکیب می‌شوند.

| نقش منفرد | landing رابط | منوهای رابط |
|---|---|---|
| Super Admin / Admin / superuser | `/admin` | dashboard، content، imports، queue، inbox، users، audit، profile، sessions |
| Editor | `/admin/content` | content، imports، queue، inbox، profile، sessions |
| Reviewer | `/admin/queue` | queue، inbox، profile، sessions |
| Source Manager | `/admin/content` | content مربوط به منابع، profile، sessions |
| Support | `/admin/profile` | profile و sessions |

پیشوند زبان `/{lang}` است. Shell فهرست صفحه و نقش را کنترل می‌کند، اما امنیت نهایی backend است. `IsAdminRole` مدیر یا superuser؛ `IsEditor` مدیر/Editor؛ `IsReviewer` مدیر/Editor/Reviewer؛ `IsSourceManager` مدیر/Source Manager؛ `IsOwnerOrStaff` در سطح شیء مالک یا admin/support است. منبع: `src/lib/admin-roles.ts`, `src/components/admin/AdminShell.tsx`, `pajouhnama-backend/common/permissions.py`.

## ماتریس عملیات و تفاوت رابط/سرور

| عملیات | کنترل رابط | کنترل backend و شرایط |
|---|---|---|
| مشاهده/ساخت/ویرایش کاربران؛ تغییر نقش و وضعیت | `isAdmin` | `IsAdminRole`؛ guard تغییر خود و حساب ممتاز؛ اعطای نقش ممتاز فقط Super Admin/superuser. |
| مشاهده فرصت/همایش و بررسی record/revision | queue با `canReview` | `IsReviewer`؛ شامل Admin، Editor و Reviewer. |
| ساخت/تغییر/انتشار/archive فرصت/همایش | content برای Admin/Editor؛ دکمه publish با `canPublish` | `IsEditor`؛ جزئیات وضعیت و version در سرویس. **تفاوت قابل مشاهده در کد:** فرم بازشده در queue برای Reviewer دکمه ذخیره دارد ولی backend تغییر را رد می‌کند. |
| حذف draft | `canDeleteDraft` یعنی Admin و وضعیت draft | `IsAdminRole`، `If-Match` اجباری، منتشرنشده و بدون revision و وابستگی محافظت‌شده. |
| مدیریت source | `canManageSources` برای Admin/Source Manager | `IsSourceManager`؛ حذف candidate فقط Admin و شروط داده. Editor بدون Source Manager در UI source را نمی‌بیند و backend نیز با نقش Editor تنها آن را مجاز نمی‌کند. |
| نمایه همایش | content فقط Admin/Editor؛ verify با `canReview` | list/retrieve/form-fields/verify `IsReviewer` اما edit-data و write `IsEditor`؛ Reviewer مستقلاً API verify را دارد ولی منوی content به او نمایش داده نمی‌شود. |
| inbox | `canReview` | `IsReviewer` برای فهرست و تصمیم؛ reason رد در UI اجباری اما view آن را پیش‌فرض خالی می‌پذیرد. |
| import/rollback | `canUseImports` | `IsEditor`؛ rollback تغییر داده دارد. |
| audit و dashboard | `isAdmin` | `IsAdminRole`؛ dashboard suggestion count نیز `IsReviewer` را لازم دارد و Admin شامل آن است. |
| پروفایل/نشست خود | کارکنان | `IsAuthenticated` و `request.user`؛ API عمومی حساب به غیرکارکنان نیز محدود به خودشان است، ولی Shell آن‌ها را به پنل راه نمی‌دهد. |

ماتریس، اجرای آزمایشی نقش‌ها نیست. برای کاربران دارای چند نقش، اجتماع نقش‌ها و محدودیت‌های شیء باید در مرورگر و سرور با حساب مصنوعی مجاز سنجیده شود. `IsOwnerOrStaff` فقط object permission است و برای هر view باید در کنار سایر permissionها بررسی شود.
