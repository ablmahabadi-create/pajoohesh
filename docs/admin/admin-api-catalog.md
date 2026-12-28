# کاتالوگ API مدیریت — محدوده بررسی‌شده

مبنای شمارش این سند ۷۶ جفت method و مسیر در سه namespace مدیریتی است؛ APIهای عمومی و حساب شخصی در این عدد نیستند. Django Admin در `/admin/` از API پنل Next جدا است. مبنای پیش‌فرض فرانت `/api/v1` و مقصد پیش‌فرض rewrite در `next.config.ts`، سرور محلی Django با همان prefix است؛ متغیرهای محیطی می‌توانند مقصد یا base را تغییر دهند. مقدار متغیرها بررسی یا منتشر نشده است. `adminFetch` در صورت داشتن token هدر Bearer می‌گذارد؛ احراز هویت پیش‌فرض Django طبق `config/settings/base.py` شامل `VersionedJWTAuthentication` و `SessionAuthentication` است، مگر view آن را تغییر دهد. صفحه‌بندی پیش‌فرض `StandardPagination` با ۲۰ مورد و پارامتر `page_size` تا ۱۰۰ مورد است؛ هر endpoint ممکن است پاسخ متفاوتی داشته باشد.

| گروه | مسیر پس از `/api/v1`، method شناخته‌شده | سرور و مجوز | مصرف پنل و ملاحظات |
|---|---|---|---|
| ورود و هویت | `auth/login/` POST، `auth/me/` GET | `accounts/api_urls.py`, `accounts/views.py` | login و Shell؛ `/api/dev-login` مسیر جداگانه Next است و قرارداد آن در این مرحله کامل ردیابی نشده. |
| تحلیل | `admin/dashboard/analytics/` GET | `config/analytics_views.py`، `IsAdminRole`، `AdminDashboardAnalyticsSerializer` | Dashboard؛ `counts` شامل users، active_users، opportunities، conferences، research_needs، organizations، audit_logs؛ شمارش مستقیم جدول نه تعداد صفحه. |
| کاربران | `admin/users/` GET/POST؛ `admin/users/{id}/` GET/PATCH؛ `admin/users/{id}/roles/`, `activate/`, `deactivate/` POST | `accounts/admin_views.py`، `IsAdminRole`؛ `AdminUserSerializer` و `AdminUserCreateSerializer` | کاربران و جزئیات؛ جست‌وجوی username/email/name، فیلتر `is_active`, `groups__name` و ordering برای id/username/date_joined/last_login. ساخت نیازمند password معتبر؛ قواعد نقش‌های حساس در سرور. |
| تحریریه فرصت و همایش | `editorial/opportunities/`, `editorial/conferences/`؛ GET/POST، جزئیات GET/PATCH؛ `form-fields/`, `{id}/edit-data/`, `{id}/revisions/`؛ `review/`, `publish/`, `archive/` | `opportunities/editorial.py`, `conferences/editorial.py`, `common/editorial.py`؛ بسته به action، `IsEditor` یا `IsReviewer` | Content/Queue؛ برای تغییرات version هدر `If-Match` فرستاده می‌شود. فهرست method و مسیرهای ثبت‌شده در جدول ریز عملیات آمده است. |
| منابع و نمایه | `editorial/sources/`, `editorial/conference-indexings/` | `sources/views.py`, `conferences/editorial.py`؛ منابع `IsSourceManager` و حذف candidate فقط `IsAdminRole` | Content؛ delete candidate تنها منبع private/candidate بی‌وابستگی. |
| پیشنهاد و اصلاح | `editorial/submissions/`, `editorial/record-suggestions/`, `editorial/corrections/` | `submissions/views.py`، `IsReviewer` | Inbox؛ مسیرهای approve/reject و resolve در کد صفحه موجودند. |
| ورود گروهی | `editorial/import/opportunities/` POST؛ `editorial/import/batches/` GET؛ `editorial/import/batches/{uuid}/rollback/` POST | `opportunities/management_views.py`، `IsEditor` | Imports؛ `format`، `content` یا `rows` و `preview`؛ دسته‌ها حداکثر ۱۰۰ نتیجه بازمی‌گردانند و پاسخ `results` است. اعمال و rollback داده را تغییر می‌دهند. |
| ثبت فعالیت | `editorial/audit-logs/` GET؛ `editorial/audit-logs/export/` GET | `audit/views.py`، `IsAdminRole` | Audit؛ action، target_type، target_id، actor، method، search و بازه زمانی ISO؛ خروجی `export_format=csv|json`. |
| پروفایل/نشست | `auth/me/` GET؛ `auth/sessions/` GET؛ `auth/sessions/{jti}/` DELETE | `accounts/api_urls.py`, `accounts/views.py` | Profile و Sessions؛ revoke تغییر وضعیت است. |

مسیرهای عمومی و شخصی و قرارداد جزئی عملیات در بخش‌های بعدی تفکیک شده‌اند. `me/notifications/` اعلان شخصی است و مرکز اعلان مدیران نیست. هیچ درخواست HTTP در این بررسی ارسال نشده است.

## ریز عملیات مدیریتی ثبت‌شده در resolver

در این جدول «عملیات» یک جفت method و مسیر استاندارد است؛ پسوندهای قالب، OPTIONS، HEAD، ریشه router، APIهای عمومی، ورود و حساب شخصی خارج از این شمارش‌اند. با بارگذاری resolver و مسدودکردن اتصال پایگاه داده **۷۶ عملیات** در سه محدوده `admin/dashboard/`، `admin/users/` و `editorial/` شناسایی شد؛ ۱۶ مورد در کد پنل فعلی فراخوانی مستقیم یا پویا ندارند. این تعداد شامل endpointهای public یا account نیست و اثبات عدم استفاده خارج از پنل نیست. مجوز هر action با ساخت view و `get_permissions` و سپس تطبیق کد بررسی شده؛ شرایط شیء و کنترل‌های اضافی نیز اعمال می‌شوند. Serializer انتخابی view الزاماً serializer پاسخ action سفارشی نیست و برای هر مورد به کد view رجوع شود. هیچ درخواست HTTP و دسترسی پایگاه داده انجام نشده است.

| Method | مسیر Django و پیش‌فرض frontend | action | View | Permission | مصرف در پنل |
|---|---|---|---|---|---|
| GET | `/api/v1/admin/dashboard/analytics/` | `get` | `config.analytics_views.AdminDashboardAnalyticsView` | `IsAdminRole` | بله |
| GET | `/api/v1/editorial/opportunities/` | `list` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsReviewer` | بله |
| POST | `/api/v1/editorial/opportunities/` | `create` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsEditor` | بله |
| GET | `/api/v1/editorial/opportunities/form-fields/` | `form_fields` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsReviewer` | بله |
| GET | `/api/v1/editorial/opportunities/{pk}/` | `retrieve` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsReviewer` | خیر |
| PUT | `/api/v1/editorial/opportunities/{pk}/` | `update` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsEditor` | خیر |
| PATCH | `/api/v1/editorial/opportunities/{pk}/` | `partial_update` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsEditor` | بله |
| POST | `/api/v1/editorial/opportunities/{pk}/archive/` | `archive` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsEditor` | بله |
| POST | `/api/v1/editorial/opportunities/{pk}/cancel/` | `cancel` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsEditor` | خیر |
| DELETE | `/api/v1/editorial/opportunities/{pk}/draft/` | `delete_draft` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsAdminRole` | بله |
| GET | `/api/v1/editorial/opportunities/{pk}/edit-data/` | `edit_data` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsReviewer` | بله |
| POST | `/api/v1/editorial/opportunities/{pk}/publish/` | `publish` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsEditor` | بله |
| POST | `/api/v1/editorial/opportunities/{pk}/revisions/{revision_id}/publish/` | `publish_revision` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsEditor` | بله |
| POST | `/api/v1/editorial/opportunities/{pk}/review/` | `review` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsReviewer` | بله |
| POST | `/api/v1/editorial/opportunities/{pk}/revisions/{revision_id}/review/` | `review_revision` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsReviewer` | بله |
| GET | `/api/v1/editorial/opportunities/{pk}/revisions/` | `revisions` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsReviewer` | بله |
| POST | `/api/v1/editorial/opportunities/{pk}/revisions/` | `revisions` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsEditor` | بله |
| POST | `/api/v1/editorial/opportunities/{pk}/suspend/` | `suspend` | `opportunities.editorial.EditorialOpportunityViewSet` | `IsEditor` | خیر |
| POST | `/api/v1/editorial/import/opportunities/` | `post` | `opportunities.management_views.ManagementImportView` | `IsEditor` | بله |
| GET | `/api/v1/editorial/import/batches/` | `get` | `opportunities.management_views.ManagementImportBatchListView` | `IsEditor` | بله |
| POST | `/api/v1/editorial/import/batches/<uuid:batch_id>/rollback/` | `post` | `opportunities.management_views.ManagementImportRollbackView` | `IsEditor` | بله |
| GET | `/api/v1/editorial/conferences/` | `list` | `conferences.editorial.EditorialConferenceViewSet` | `IsReviewer` | بله |
| POST | `/api/v1/editorial/conferences/` | `create` | `conferences.editorial.EditorialConferenceViewSet` | `IsEditor` | بله |
| GET | `/api/v1/editorial/conferences/form-fields/` | `form_fields` | `conferences.editorial.EditorialConferenceViewSet` | `IsReviewer` | بله |
| GET | `/api/v1/editorial/conferences/{pk}/` | `retrieve` | `conferences.editorial.EditorialConferenceViewSet` | `IsReviewer` | خیر |
| PUT | `/api/v1/editorial/conferences/{pk}/` | `update` | `conferences.editorial.EditorialConferenceViewSet` | `IsEditor` | خیر |
| PATCH | `/api/v1/editorial/conferences/{pk}/` | `partial_update` | `conferences.editorial.EditorialConferenceViewSet` | `IsEditor` | بله |
| POST | `/api/v1/editorial/conferences/{pk}/archive/` | `archive` | `conferences.editorial.EditorialConferenceViewSet` | `IsEditor` | بله |
| DELETE | `/api/v1/editorial/conferences/{pk}/draft/` | `delete_draft` | `conferences.editorial.EditorialConferenceViewSet` | `IsAdminRole` | بله |
| GET | `/api/v1/editorial/conferences/{pk}/edit-data/` | `edit_data` | `conferences.editorial.EditorialConferenceViewSet` | `IsReviewer` | بله |
| POST | `/api/v1/editorial/conferences/{pk}/extend-deadline/` | `extend_deadline` | `conferences.editorial.EditorialConferenceViewSet` | `IsEditor` | خیر |
| POST | `/api/v1/editorial/conferences/{pk}/publish/` | `publish` | `conferences.editorial.EditorialConferenceViewSet` | `IsEditor` | بله |
| POST | `/api/v1/editorial/conferences/{pk}/revisions/{revision_id}/publish/` | `publish_revision` | `conferences.editorial.EditorialConferenceViewSet` | `IsEditor` | بله |
| POST | `/api/v1/editorial/conferences/{pk}/review/` | `review` | `conferences.editorial.EditorialConferenceViewSet` | `IsReviewer` | بله |
| POST | `/api/v1/editorial/conferences/{pk}/revisions/{revision_id}/review/` | `review_revision` | `conferences.editorial.EditorialConferenceViewSet` | `IsReviewer` | بله |
| GET | `/api/v1/editorial/conferences/{pk}/revisions/` | `revisions` | `conferences.editorial.EditorialConferenceViewSet` | `IsReviewer` | بله |
| POST | `/api/v1/editorial/conferences/{pk}/revisions/` | `revisions` | `conferences.editorial.EditorialConferenceViewSet` | `IsEditor` | بله |
| GET | `/api/v1/editorial/conference-indexings/` | `list` | `conferences.editorial.EditorialConferenceIndexingViewSet` | `IsReviewer` | بله |
| POST | `/api/v1/editorial/conference-indexings/` | `create` | `conferences.editorial.EditorialConferenceIndexingViewSet` | `IsEditor` | بله |
| GET | `/api/v1/editorial/conference-indexings/form-fields/` | `form_fields` | `conferences.editorial.EditorialConferenceIndexingViewSet` | `IsReviewer` | بله |
| GET | `/api/v1/editorial/conference-indexings/{pk}/` | `retrieve` | `conferences.editorial.EditorialConferenceIndexingViewSet` | `IsReviewer` | خیر |
| PUT | `/api/v1/editorial/conference-indexings/{pk}/` | `update` | `conferences.editorial.EditorialConferenceIndexingViewSet` | `IsEditor` | خیر |
| PATCH | `/api/v1/editorial/conference-indexings/{pk}/` | `partial_update` | `conferences.editorial.EditorialConferenceIndexingViewSet` | `IsEditor` | بله |
| DELETE | `/api/v1/editorial/conference-indexings/{pk}/` | `destroy` | `conferences.editorial.EditorialConferenceIndexingViewSet` | `IsEditor` | بله |
| GET | `/api/v1/editorial/conference-indexings/{pk}/edit-data/` | `edit_data` | `conferences.editorial.EditorialConferenceIndexingViewSet` | `IsEditor` | بله |
| POST | `/api/v1/editorial/conference-indexings/{pk}/verify/` | `verify` | `conferences.editorial.EditorialConferenceIndexingViewSet` | `IsReviewer` | بله |
| GET | `/api/v1/editorial/sources/` | `list` | `sources.views.EditorialSourceViewSet` | `IsSourceManager` | بله |
| POST | `/api/v1/editorial/sources/` | `create` | `sources.views.EditorialSourceViewSet` | `IsSourceManager` | بله |
| GET | `/api/v1/editorial/sources/form-fields/` | `form_fields` | `sources.views.EditorialSourceViewSet` | `IsSourceManager` | بله |
| GET | `/api/v1/editorial/sources/{pk}/` | `retrieve` | `sources.views.EditorialSourceViewSet` | `IsSourceManager` | خیر |
| PUT | `/api/v1/editorial/sources/{pk}/` | `update` | `sources.views.EditorialSourceViewSet` | `IsSourceManager` | خیر |
| PATCH | `/api/v1/editorial/sources/{pk}/` | `partial_update` | `sources.views.EditorialSourceViewSet` | `IsSourceManager` | بله |
| DELETE | `/api/v1/editorial/sources/{pk}/candidate/` | `candidate` | `sources.views.EditorialSourceViewSet` | `IsAdminRole` | بله |
| GET | `/api/v1/editorial/sources/{pk}/edit-data/` | `edit_data` | `sources.views.EditorialSourceViewSet` | `IsSourceManager` | بله |
| GET | `/api/v1/admin/users/` | `list` | `accounts.admin_views.AdminUserViewSet` | `IsAdminRole` | بله |
| POST | `/api/v1/admin/users/` | `create` | `accounts.admin_views.AdminUserViewSet` | `IsAdminRole` | بله |
| GET | `/api/v1/admin/users/{pk}/` | `retrieve` | `accounts.admin_views.AdminUserViewSet` | `IsAdminRole` | بله |
| PUT | `/api/v1/admin/users/{pk}/` | `update` | `accounts.admin_views.AdminUserViewSet` | `IsAdminRole` | خیر |
| PATCH | `/api/v1/admin/users/{pk}/` | `partial_update` | `accounts.admin_views.AdminUserViewSet` | `IsAdminRole` | بله |
| POST | `/api/v1/admin/users/{pk}/activate/` | `activate` | `accounts.admin_views.AdminUserViewSet` | `IsAdminRole` | بله |
| POST | `/api/v1/admin/users/{pk}/deactivate/` | `deactivate` | `accounts.admin_views.AdminUserViewSet` | `IsAdminRole` | بله |
| POST | `/api/v1/admin/users/{pk}/roles/` | `set_roles` | `accounts.admin_views.AdminUserViewSet` | `IsAdminRole` | بله |
| GET | `/api/v1/editorial/submissions/` | `list` | `submissions.views.EditorialSubmissionViewSet` | `IsReviewer` | بله |
| GET | `/api/v1/editorial/submissions/{pk}/` | `retrieve` | `submissions.views.EditorialSubmissionViewSet` | `IsReviewer` | خیر |
| POST | `/api/v1/editorial/submissions/{pk}/approve/` | `approve` | `submissions.views.EditorialSubmissionViewSet` | `IsReviewer` | بله |
| POST | `/api/v1/editorial/submissions/{pk}/reject/` | `reject` | `submissions.views.EditorialSubmissionViewSet` | `IsReviewer` | بله |
| GET | `/api/v1/editorial/corrections/` | `list` | `submissions.views.EditorialCorrectionViewSet` | `IsReviewer` | بله |
| GET | `/api/v1/editorial/corrections/{pk}/` | `retrieve` | `submissions.views.EditorialCorrectionViewSet` | `IsReviewer` | خیر |
| POST | `/api/v1/editorial/corrections/{pk}/resolve/` | `resolve` | `submissions.views.EditorialCorrectionViewSet` | `IsReviewer` | بله |
| GET | `/api/v1/editorial/record-suggestions/` | `list` | `submissions.views.EditorialRecordSuggestionViewSet` | `IsReviewer` | بله |
| GET | `/api/v1/editorial/record-suggestions/{pk}/` | `retrieve` | `submissions.views.EditorialRecordSuggestionViewSet` | `IsReviewer` | خیر |
| POST | `/api/v1/editorial/record-suggestions/{pk}/approve/` | `approve` | `submissions.views.EditorialRecordSuggestionViewSet` | `IsReviewer` | بله |
| POST | `/api/v1/editorial/record-suggestions/{pk}/reject/` | `reject` | `submissions.views.EditorialRecordSuggestionViewSet` | `IsReviewer` | بله |
| GET | `/api/v1/editorial/audit-logs/` | `list` | `audit.views.AuditLogViewSet` | `IsAdminRole` | بله |
| GET | `/api/v1/editorial/audit-logs/export/` | `export` | `audit.views.AuditLogViewSet` | `IsAdminRole` | بله |
| GET | `/api/v1/editorial/audit-logs/{pk}/` | `retrieve` | `audit.views.AuditLogViewSet` | `IsAdminRole` | خیر |

## قراردادهای کلیدی و اثرها

تمام مسیرهای این بخش زیر `/api/v1/` هستند مگر مسیر محلی Next. جزئیات مدل/serializer در `admin-data-model-map.md` و اعتبارسنجی‌های دقیق در فایل‌های ذکرشده است. فهرست صفحه‌بندی‌شده معمول DRF شامل `count`, `next`, `previous`, `results` است؛ endpointهای دستی ممکن است قالب متفاوتی داشته باشند.

| مجموعه | درخواست، پاسخ، کنترل و اثر |
|---|---|
| `auth/login/` POST | `CustomTokenObtainPairSerializer` با username/password؛ پاسخ access/refresh، `AllowAny` و محدودیت دفعات. `src/app/api/dev-login/route.ts` مسیر Next صرفاً development و loopback است که login واقعی backend را فراخوانی می‌کند؛ پسورد از محیط سرور خوانده می‌شود و در این ممیزی خوانده نشد. |
| `auth/me/` GET | `UserSerializer`, `IsAuthenticated`؛ `MeView.get_object` در صورت نبود profile/preferences آن‌ها را با `get_or_create` ایجاد می‌کند؛ این GET ممکن است DB را تغییر دهد. Shell و profile مصرف می‌کنند. |
| `auth/sessions/` GET و `auth/sessions/{jti}/` DELETE | `IsAuthenticated` و محدود به `request.user`؛ GET نتیجه `{results,count}` با id، created_at، expires_at، revoked، is_current و query اختیاری `current` می‌دهد؛ DELETE نشست همان کاربر را blacklist و audit می‌کند و نبود آن 404 است. صفحه فعلی `current` نمی‌فرستد؛ تشخیص نشست جاری قابل اتکا نیست. |
| `me/profile/` و `me/preferences/` GET/PUT/PATCH | `IsAuthenticated`، `UserProfileSerializer` / `UserPreferencesSerializer`، روی حساب فعلی؛ صفحه profile مدیریت از `auth/me/` استفاده می‌کند و فرم ویرایش ندارد. ساخت خودکار object ممکن است. |
| `admin/users/` | GET: `search`, `is_active`, `groups__name`, `ordering`, `page`, `page_size`؛ POST: username و password اجباری، email/name/roles/is_active اختیاری، نقش ممتاز تحت حفاظت. پاسخ ساخت `AdminUserCreateSerializer` است و password و roles فقط‌نوشتنی‌اند. `GET/PATCH/PUT {pk}/` از `AdminUserSerializer`؛ roles POST `{roles:[...]}` و activate/deactivate بدنه الزامی تعریف‌شده ندارند. همه `IsAdminRole` و guard حساب خود/ممتاز؛ تغییرات audit اختصاصی دارند. |
| فرصت/همایش تحریریه | GET list با `queue=reviews|revisions|all`، `page` و صفحه‌بندی؛ schema از `form-fields/` و داده فرم از `edit-data/` با write serializer؛ create/update از serializer نوشتنی. `If-Match` هنگام حضور در دسترسی به object کنترل می‌شود؛ حذف draft آن را الزام می‌کند. |
| review و انتشار | `review/` POST با `review_status` اختیاری (`reviewed`, `approved`, `rejected`, `needs_revision`) و `review_notes` اختیاری؛ publish بررسی `reviewed|approved` و زمان بررسی را لازم دارد. `revisions/` GET آرایه و POST بدنه `{payload:{...}}`؛ review و publish نسخه POST؛ version پایه نامعتبر 409. پاسخ action از serializer صریح در view گرفته می‌شود. |
| وضعیت فرصت و مهلت همایش | `cancel/` و `suspend/` POST با note اختیاری، `IsEditor`، تغییر وضعیت و side effect؛ `extend-deadline/` POST با `field_name`, `new_value` ISO دارای timezone و reason اختیاری؛ تاریخ جدید معتبر و دیرتر؛ 201 و `ConferenceDeadlineExtensionSerializer`. این سه action دکمه‌ای در پنل فعلی ندارند. |
| منابع و نمایه‌ها | source با `SourceEditorialSerializer`, `IsSourceManager`؛ candidate DELETE فقط `IsAdminRole` و صرفاً منبع خصوصی candidate بی‌وابستگی. `ConferenceIndexingSerializer`؛ list/retrieve/form-fields/verify برای `IsReviewer`، edit-data و تغییر برای `IsEditor`؛ verify مستقل به evidence URL نیاز دارد. |
| inbox | سه ViewSet با `IsReviewer` و serializer متناظر؛ GET فهرست/جزئیات؛ approve/reject پیشنهاد POST و reason اختیاری؛ correction resolve POST با status/resolution/resolution_reason. عملیات تصمیم رکورد را تغییر می‌دهد؛ سمت سرور برای reject در view مذکور reason را الزامی نمی‌کند، اگرچه رابط رد بدون متن را غیرفعال می‌کند. |
| import | POST با `dataset=opportunities` پیش‌فرض، `format=json|csv`، `rows` فهرست یا `content` رشته، `preview` پیش‌فرض true؛ parse/validation نامعتبر 400؛ preview و apply از نظر اثر باید توسط service ارزیابی شوند. `batches/` حداکثر ۱۰۰ دسته `{results:[...]}` بدون count/next؛ rollback POST روی UUID، شناسه ناموجود 404 و حالت نامعتبر 400؛ هر سه `IsEditor`. |
| audit | `AuditLogSerializer`, `IsAdminRole`؛ فیلتر action، target_type، target_id، actor، method، search، `created_at__gte/lte` با ISO و ordering. export با `export_format=csv|json` خروجی فایل، JSON آرایه و CSV streaming؛ قالب نامعتبر 400. |

خطاهای DRF از `common/exceptions.py` معمولاً در `{error:{code,message,details,request_id}}` برای 400/401/403/404/405/409/429 قرار می‌گیرند؛ پاسخ‌های ساخته‌شده مستقیم توسط برخی viewها لزوماً همین شکل ندارند. middleware برای درخواست‌های POST/PUT/PATCH/DELETE یک audit عمومی ثبت می‌کند و سرویس‌ها ممکن است audit اختصاصی هم بسازند. ثبت حتمی همه auditها بدون آزمون اثبات نمی‌شود زیرا middleware خطای ثبت را می‌گیرد.

## دسته‌های عمومی و شخصی

`needs/` فقط GET رکورد منتشرشده؛ `organizations/` فقط GET؛ `disciplines/` و `countries/` فقط GET و بدون صفحه‌بندی پیش‌فرض؛ همگی `AllowAny` و تعریف در viewهای app خودشان. `programs/`, `funded-projects/`, `sources/`, `opportunities/`, `conferences/` API عمومی دارند و مجوز یا امکان ویرایش مدیریتی از آن نتیجه نمی‌شود. `conferences/calendar/` و `conferences/{pk}/ics/` ثبت شده‌اند ولی تقویم کاری مدیریت نیستند. `me/notifications/` برای حساب جاری Workspace است. در URLهای بررسی‌شده route مستقل مدیریت taxonomy، اعلان سازمانی، عملیات گروهی، مدیریت کیفیت، نقش یا مجوز و گزارش تحلیلی پیشرفته شناسایی نشد؛ این به معنی نبود model/service نیست.

## پوشش ۲۲ دسته درخواست‌شده

| دسته | مسیر یا نتیجه ردیابی |
|---|---|
| Authentication | `auth/login/`, `auth/me/`, `auth/refresh/`, `auth/logout/`, `auth/logout-all/` در `accounts/api_urls.py`. |
| Admin Dashboard | `admin/dashboard/analytics/`؛ `IsAdminRole`. |
| Users و User Details | `admin/users/` و `{pk}/` و activate/deactivate؛ API تحریریه نیست. |
| Roles and Permissions | `{pk}/roles/` برای نقش کاربر؛ route مستقل مدیریت تعریف نقش/مجوز مشاهده نشد. |
| Opportunities | عمومی `opportunities/` و تحریریه `editorial/opportunities/`؛ public فقط published. |
| Conferences | عمومی `conferences/` و تحریریه `editorial/conferences/` و `editorial/conference-indexings/`. |
| Research Needs | `needs/` عمومی و فقط خواندنی؛ route تحریریه مجزا یافت نشد. |
| Sources | `sources/` عمومی و `editorial/sources/` مدیریتی. |
| Organizations | `organizations/` عمومی فقط خواندنی؛ route تحریریه ثبت نشده است. |
| Categories and Taxonomy | `disciplines/`, `countries/` عمومی فقط خواندنی؛ route مدیریتی مستقل برای طبقه‌بندی، شهر یا برچسب دیده نشد. |
| Editorial Workflow | actionهای review/publish/archive و موارد جزئی در جدول ۷۶ عملیات. |
| Content Versions | `revisions/` و review/publish در دو viewset فرصت و همایش؛ API diff/restore مستقل شناسایی نشد. |
| Submissions | `editorial/submissions/` و `editorial/record-suggestions/`؛ POSTهای عمومی ثبت پیشنهاد جداگانه‌اند. |
| Correction Requests | `editorial/corrections/` و resolve؛ API عمومی `corrections/` ثبت پیشنهاد است. |
| Imports | `editorial/import/opportunities/`, `editorial/import/batches/`, rollback. |
| Data Quality | route مستقل مدیریتی در جدول resolver شناسایی نشد؛ `verify` نمایه و validation بخشی از کنترل کیفیت‌اند. |
| Audit Logs | `editorial/audit-logs/`, `{pk}/`, `export/`. |
| Profile | `auth/me/`, `me/profile/`, `me/preferences/` برای خود کاربر. |
| Sessions | `auth/sessions/`, `auth/sessions/{jti}/` برای خود کاربر. |
| Analytics | `admin/dashboard/analytics/` شمارش کل؛ route تحلیلی پیشرفته مجزا در namespace مدیریتی شناسایی نشد. |
| Notifications | `me/notifications/` شخصی Workspace، نه مرکز اعلان مدیریتی. |

جدول methodها شامل مسیرهای دارای `^` و `$` و suffix جایگزین router نیست؛ مقادیر `{pk}` و `{revision_id}` پارامتر مسیرند. شرایط serializer و query به نوع action و تنظیمات واقعی بستگی دارند؛ برای هر تغییر داده و validation استثنایی باید به view/service همان سطر مراجعه شود، چون یک جدول نمی‌تواند خطاهای ناشی از دیتابیس یا تنظیمات متفاوت را تضمین کند.
