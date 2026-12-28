# گردش تحریریه و نسخه‌ها

در `common/choices.py` مقادیر `PublicationStatus`: `draft`, `pending_review`, `published`, `rejected`, `withdrawn`, `archived` هستند؛ `approved` و `needs_revision` را نباید با وضعیت انتشار یکی دانست. کد UI در `Records.tsx` review با `approved`, `needs_revision`, `rejected` ارسال می‌کند. `AcceptanceStatus` مانند `open`, `closed` وضعیت پذیرش فرصت است و با انتشار متفاوت است.

برای فرصت و همایش `editorial/{opportunities|conferences}/{id}/review/`، `publish/`، `archive/`، `revisions/` و review/publish نسخه در viewsetها تعریف شده‌اند. کد `Records.tsx` نسخهٔ جاری را با `If-Match` ارسال می‌کند. تغییر رکورد منتشرشده به صورت `{payload: ...}` برای revision پیشنهاد می‌شود؛ خود رکورد زنده با ایجاد revision فرصت تغییر نمی‌کند (`opportunities/services.py`). نسخه draft قدیمی هنگام ساخت draft جدید superseded می‌شود. بررسی نسخه فقط draft را به approved یا rejected می‌برد؛ انتشار نسخه فقط برای approved و با base_version سازگار ممکن است، پس از اعمال version افزایش و `ChangeEvent` و audit ثبت می‌شود. یادداشت review در UI ارسال می‌شود اما اجباری بودن همه شرایط از این بررسی ثابت نیست.

انتشار فرصت زمان انتشار، version، متن جست‌وجو و audit را تغییر می‌دهد. تغییر بعضی وضعیت‌های پذیرش فرصت در `opportunities/services.py` می‌تواند reminder را متوقف و اعلان تولید کند؛ نباید آن را صرفاً تغییر رنگ نشان دانست. فرم سرور `form-fields/` و `edit-data/` است؛ `EditorialRecords` برای تغییرات transaction/lock و بررسی نسخه دارد. منابع: `common/editorial.py`, `opportunities/editorial.py`, `opportunities/services.py`, `conferences/editorial.py`, `Records.tsx`.

## گذارهای صریح موجود

| عملیات | وضعیت/داده ورودی و نقش | نتیجه و اثر تأییدشده در کد |
|---|---|---|
| review رکورد | `IsReviewer`؛ `review_status` یکی از reviewed/approved/rejected/needs_revision، notes اختیاری | review_status، یادداشت، شناسه بازبین، زمان و version؛ review همایش audit اختصاصی دارد، review فرصت در خود action audit اختصاصی ندارد؛ middleware عمومی مستقل است. |
| publish رکورد | `IsEditor`؛ review باید approved/reviewed و زمان review موجود باشد | publication_status=published، published_at، version و search text و audit؛ وضعیت اولیه publication مشخصاً در این action محدود نشده است. |
| archive همایش | `IsEditor` | publication_status=archived، version و audit. |
| archive فرصت | `IsEditor` | `is_archived=true`, `acceptance_status=closed`, `is_actionable=false`, version؛ این action به‌صراحت `publication_status` را تغییر نمی‌دهد و نباید با archive همایش یکسان نمایش داده شود. |
| ایجاد revision | `IsEditor`؛ payload غیرخالی، فقط فیلدهای مجاز و معتبر | draft قبلی superseded؛ base_version ثبت می‌شود؛ رکورد زنده تغییر نمی‌کند؛ audit. |
| review revision | `IsReviewer`؛ وضعیت revision حتماً draft، نتیجه approved/rejected، notes اختیاری | status و بازبین و زمان و audit؛ رکورد منتشرشده تغییر نمی‌کند. |
| publish revision | `IsEditor`؛ approved و نسخه پایه برابر version جاری | داده بر رکورد زنده اعمال و version زیاد می‌شود، revision published و audit ثبت می‌شود؛ فرصت علاوه بر آن `ChangeEvent` ثبت می‌کند؛ اختلاف نسخه 409. |
| حذف draft | Admin، هدر If-Match، بدون سابقه انتشار یا revision | حذف؛ ارتباط محافظت‌شده 409 و وضعیت نامعتبر 400؛ عملیات برگشت‌پذیر فرض نشود. |
| cancel/suspend فرصت | `IsEditor`؛ note اختیاری | تغییر acceptance_status و flags؛ تغییر version، ChangeEvent، توقف بعضی یادآورها، اعلان و audit. |
| extend-deadline همایش | `IsEditor`؛ field_name مجاز، new_value دارای timezone و دیرتر، reason اختیاری | تغییر تاریخ، version و history/audit؛ هیچ کنترل پنل فعلی برای آن دیده نشد. |

وضعیت‌های هر دو revision طبق مدل `draft`, `approved`, `rejected`, `published`, `superseded` هستند؛ `expired` وضعیت publication در `PublicationStatus` نیست. مسیر مستقل بازگردانی revision یا مقایسه diff در router تحریریه مشاهده نشد. `Opportunity` و `Conference` با خود تغییر نسخه برگشت خودکار نمی‌کنند. `management_import.py` در preview محتوای فرصت را ذخیره نمی‌کند، اما کل درخواست POST می‌تواند audit عمومی ایجاد کند؛ apply ناموفق یک batch شکست‌خورده ثبت می‌کند و rollback می‌تواند رکورد ساخته‌شده را حذف و مقادیر قبلی را بازگرداند. هنگام آزمون مجاز این آثار را در نظر بگیرید. Metronic Tabs/Dialog/Data Grid فقط پیشنهاد ظاهری است.
