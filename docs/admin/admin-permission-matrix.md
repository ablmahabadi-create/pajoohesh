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

## مقایسه نقش‌های منفرد در backend

علامت ✓ نشان‌دهنده عبور از permission class نام‌برده است، نه تضمین موفقیت عملیات؛ اعتبار داده، guard هدف، وضعیت رکورد و نسخه همچنان می‌توانند عملیات را رد کنند. `SA` یعنی گروه Super Admin یا `is_superuser`، `A` یعنی Admin. گروه‌های هم‌زمان امتیازهای خود را ترکیب می‌کنند.

| عملیات و permission سرور | SA | A | Editor | Reviewer | Source Manager | Support |
|---|---|---|---|---|---|---|
| فهرست و جزئیات کاربران، dashboard، audit: `IsAdminRole` | ✓ | ✓ | — | — | — | — |
| تغییر مشخصات، فعال‌سازی و نقش کاربران: `IsAdminRole` | ✓ | ✓ | — | — | — | — |
| اعطای نقش Admin/Super Admin و تغییر حساب ممتاز دیگر | ✓ | — | — | — | — | — |
| خواندن فرصت/همایش و بررسی نسخه یا محتوا: `IsReviewer` | ✓ | ✓ | ✓ | ✓ | — | — |
| ساخت، ویرایش، انتشار، بایگانی و import فرصت/همایش: `IsEditor` | ✓ | ✓ | ✓ | — | — | — |
| حذف draft: `IsAdminRole` و شرایط رکورد | ✓ | ✓ | — | — | — | — |
| مدیریت source: `IsSourceManager` | ✓ | ✓ | — | — | ✓ | — |
| حذف source candidate: `IsAdminRole` و شرایط رکورد | ✓ | ✓ | — | — | — | — |
| بررسی inbox: `IsReviewer` | ✓ | ✓ | ✓ | ✓ | — | — |
| profile و نشست خود: `IsAuthenticated` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

حتی SA در `AdminUserViewSet._guard_target` نمی‌تواند حساب خودش را از این عملیات تغییر دهد. نقش Admin بدون SA نمی‌تواند حساب ممتاز را تغییر دهد یا نقش ممتاز بدهد. «بازگرداندن نسخه محتوا» endpoint مستقل اثبات‌شده ندارد؛ rollback ورود گروهی عملیاتی جدا با `IsEditor` است. پنل فعلی برای حذف عمومی محتوای منتشرشده یا مدیریت تعاریف نقش/مجوز API مستقلی ندارد. `IsOwnerOrStaff` در endpointهای دارای آن ممکن است اجازه شیء متعلق به خود را علاوه بر Admin/Support بدهد؛ جدول بالا آن را به تمام APIها تعمیم نمی‌دهد.
