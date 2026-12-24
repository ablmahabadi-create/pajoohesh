// R09 public content: bilingual copy for informational and legal pages.
// No invented statistics, contact details, licenses, partners or legal claims.
// Legal pages are marked as drafts until a qualified review approves them.

export type Bi = { fa: string; en: string };
export const pick = (value: Bi, en: boolean) => (en ? value.en : value.fa);

export type ContentSection = {
  id: string;
  heading: Bi;
  paragraphs?: Bi[];
  bullets?: Bi[];
  note?: Bi;
};

export type ContentDoc = {
  eyebrow: Bi;
  title: Bi;
  desc: Bi;
  draft?: boolean;
  sections: ContentSection[];
};

export const DRAFT_NOTICE: Bi = {
  fa: "این متن پیش‌نویس است و هنوز بازبینی حقوقی نشده است. تا زمان تأیید، آن را سند حقوقی قطعی تلقی نکنید.",
  en: "This text is a draft and has not had legal review. Until it is approved, do not treat it as a final legal document.",
};

export const CONTENT_PAGES: Record<
  "about" | "help" | "methodology" | "privacy" | "terms" | "accessibility",
  ContentDoc
> = {
  about: {
    eyebrow: { fa: "درباره پژوه‌نما", en: "About PajouhNama" },
    title: { fa: "درباره پژوه‌نما", en: "About PajouhNama" },
    desc: {
      fa: "پژوه‌نما یک سامانه برای کشف، مقایسه و پیگیری فرصت‌های پژوهشی، نیازهای پژوهشی و همایش‌های علمی است.",
      en: "PajouhNama is a platform to discover, compare and follow research opportunities, research needs and scientific conferences.",
    },
    sections: [
      {
        id: "mission",
        heading: { fa: "هدف ما", en: "Our purpose" },
        paragraphs: [
          {
            fa: "پژوهشگران برای پیدا کردن فراخوان‌ها، گرنت‌ها، فرصت‌های مطالعاتی و همایش‌ها باید منابع پراکنده را دنبال کنند. پژوه‌نما این اطلاعات را در یک جا گرد می‌آورد تا مقایسه و تصمیم‌گیری ساده‌تر شود.",
            en: "Researchers often have to follow many scattered sources to find calls, grants, fellowships and conferences. PajouhNama brings this information together so it is easier to compare and decide.",
          },
          {
            fa: "سامانه روی شفافیت داده تأکید دارد: هر رکورد باید منبع داشته باشد و ادعای برگزارکننده از تأیید مستقل جدا نمایش داده شود.",
            en: "The platform focuses on data transparency: every record should have a source, and an organizer's claim is shown separately from independent verification.",
          },
        ],
      },
      {
        id: "what-we-do",
        heading: { fa: "در پژوه‌نما چه کاری می‌توانید انجام دهید؟", en: "What you can do here" },
        bullets: [
          { fa: "جست‌وجو و فیلتر فرصت‌های پژوهشی بر اساس کشور، رشته، نوع حمایت و مهلت.", en: "Search and filter research opportunities by country, discipline, support type and deadline." },
          { fa: "مشاهده نیازهای پژوهشی و همایش‌های ملی و بین‌المللی همراه با تقویم مهلت‌ها.", en: "Browse research needs and national or international conferences with a deadline calendar." },
          { fa: "ذخیره رکوردها، ساخت پوشه، یادداشت، وظیفه، یادآور و خروجی تقویم (ICS) در میزکار شخصی.", en: "Save records and keep folders, notes, tasks, reminders and calendar exports (ICS) in a personal workspace." },
          { fa: "گزارش خطا، درخواست اصلاح و معرفی فرصت، نیاز، همایش یا منبع جدید.", en: "Report errors, request corrections and suggest a new opportunity, need, conference or source." },
        ],
      },
      {
        id: "limits",
        heading: { fa: "آنچه پژوه‌نما انجام نمی‌دهد", en: "What PajouhNama does not do" },
        paragraphs: [
          {
            fa: "پژوه‌نما درخواست‌های پژوهشی را تأیید یا رد نمی‌کند و واسطه ارسال درخواست نیست. همیشه پیش از اقدام، اطلاعات را در وب‌سایت رسمی برگزارکننده بررسی کنید.",
            en: "PajouhNama does not approve or reject applications and is not an intermediary for submissions. Always check the details on the organizer's official website before you act.",
          },
        ],
        note: {
          fa: "هیچ رتبه‌بندی، اعتبار علمی یا آمار ساختگی در این سامانه منتشر نمی‌شود. آمار صفحه «پوشش داده‌ها» به‌صورت زنده از API خوانده می‌شود.",
          en: "No ranking, academic credit or invented statistic is published here. The figures on the Data coverage page are read live from the API.",
        },
      },
    ],
  },
  help: {
    eyebrow: { fa: "راهنمای استفاده", en: "How to use PajouhNama" },
    title: { fa: "راهنمای استفاده", en: "How to use PajouhNama" },
    desc: {
      fa: "گام‌به‌گام با بخش‌های اصلی سامانه آشنا شوید.",
      en: "A short guide to the main parts of the platform.",
    },
    sections: [
      {
        id: "search",
        heading: { fa: "جست‌وجو و کاوش فرصت‌ها", en: "Search and explore opportunities" },
        bullets: [
          { fa: "در صفحه «فرصت‌های پژوهشی» می‌توانید با فیلترهای نوع، کشور، رشته، سازمان، وضعیت و مهلت جست‌وجو کنید.", en: "On the Opportunities page, filter by type, country, discipline, organization, status and deadline." },
          { fa: "برای جست‌وجوی ترکیبی فرصت‌ها، نیازها و همایش‌ها از صفحه «جست‌وجو» استفاده کنید.", en: "Use the Search page to search across opportunities, research needs and conferences together." },
          { fa: "نشانی صفحه همراه با فیلترها در URL ذخیره می‌شود و می‌توانید آن را به اشتراک بگذارید.", en: "Filters are kept in the page URL, so you can bookmark or share a result page." },
        ],
      },
      {
        id: "workspace",
        heading: { fa: "میزکار شخصی", en: "Personal workspace" },
        bullets: [
          { fa: "با حساب کاربری می‌توانید فرصت‌ها و همایش‌ها را ذخیره کنید و وضعیت شخصی برای هرکدام بگذارید.", en: "With an account you can save opportunities and conferences and set a personal status for each." },
          { fa: "پوشه‌ها برای دسته‌بندی، یادداشت‌ها برای نکته‌های شخصی، برنامه‌ریز برای وظیفه و یادآور، و تقویم برای رویدادها است.", en: "Use folders to group items, notes for personal remarks, the planner for tasks and reminders, and the calendar for events." },
          { fa: "از صفحه تقویم می‌توانید خروجی ICS بگیرید تا رویدادها را در تقویم دلخواه خود وارد کنید.", en: "On the calendar page you can export an ICS file to add events to your own calendar." },
          { fa: "پوشه‌ها و تقویم و برنامه‌ریز بدون حساب کاربری در همین مرورگر نگه داشته می‌شوند؛ با ورود، داده‌ها به حساب شما منتقل می‌شود.", en: "Folders, calendar and planner are kept in this browser without an account; after sign-in your data moves to your account." },
        ],
      },
      {
        id: "conferences",
        heading: { fa: "همایش‌های علمی", en: "Scientific conferences" },
        bullets: [
          { fa: "در فهرست همایش‌ها می‌توانید بر اساس ملی/بین‌المللی، حضوری/آنلاین/ترکیبی، پذیرش باز و نزدیک به پایان مرور کنید.", en: "In the conference list you can browse by national or international scope, in-person, online or hybrid mode, open paper calls and closing deadlines." },
          { fa: "تاریخ‌های پذیرش مقاله، ثبت‌نام و برگزاری جدا هستند؛ بسته‌شدن پذیرش مقاله به معنی پایان ثبت‌نام نیست.", en: "Paper acceptance, registration and event dates are separate; closed paper acceptance does not mean registration is closed." },
          { fa: "اگر مهلتی تمدید شده باشد، سابقه تمدید در صفحه همایش نمایش داده می‌شود.", en: "When a deadline is extended, the extension history appears on the conference page." },
        ],
      },
      {
        id: "contribute",
        heading: { fa: "مشارکت و گزارش", en: "Contribute and report" },
        bullets: [
          { fa: "از بخش «مشارکت» می‌توانید فرصت، نیاز پژوهشی، همایش یا منبع معرفی کنید.", en: "From the Participate section you can suggest an opportunity, research need, conference or source." },
          { fa: "هر پیشنهاد پس از ارسال یک کد رهگیری می‌گیرد و در صف بررسی تحریریه قرار می‌گیرد. انتشار بدون بررسی انجام نمی‌شود.", en: "Each suggestion receives a tracking code and enters the editorial review queue. Nothing is published without review." },
          { fa: "با کد رهگیری می‌توانید وضعیت پیشنهاد یا گزارش خود را پیگیری کنید.", en: "Use the tracking code to check the status of your suggestion or report." },
        ],
      },
    ],
  },
  methodology: {
    eyebrow: { fa: "روش‌شناسی", en: "Methodology" },
    title: { fa: "روش‌شناسی داده‌ها", en: "Data methodology" },
    desc: {
      fa: "چگونه اطلاعات گردآوری، اعتبارسنجی و به‌روزرسانی می‌شود.",
      en: "How information is collected, validated and updated.",
    },
    sections: [
      {
        id: "collect",
        heading: { fa: "گردآوری و منبع", en: "Collection and sources" },
        paragraphs: [
          {
            fa: "اطلاعات هر رکورد از منبع رسمی یا منبع عمومی معتبر گرفته می‌شود. هر منبع در سامانه نام، نشانی وب، دسته داده و وضعیت پوشش دارد.",
            en: "Each record is based on an official or reliable public source. Every source has a name, web address, data category and coverage status in the platform.",
          },
          {
            fa: "رکوردها فقط پس از بررسی تحریریه منتشر می‌شوند. پیش‌نویس‌ها، رکوردهای ردشده و بایگانی‌شده در API عمومی نمایش داده نمی‌شوند.",
            en: "Records are published only after editorial review. Drafts, rejected records and archived records are not returned by the public API.",
          },
        ],
      },
      {
        id: "validation",
        heading: { fa: "اعتبارسنجی و تاریخ‌ها", en: "Validation and dates" },
        bullets: [
          { fa: "تاریخ‌ها با منطقه زمانی ذخیره می‌شوند و هر رکورد زمان آخرین اعتبارسنجی خود را دارد.", en: "Dates are stored timezone-aware, and each record carries its last validation time." },
          { fa: "وضعیت پذیرش مقاله، ثبت‌نام و برگزاری همایش جدا از هم محاسبه می‌شود.", en: "Paper acceptance, registration and event statuses for conferences are computed separately." },
          { fa: "تمدید مهلت به‌صورت رویداد ثبت می‌شود و مقدار قبلی و جدید را نگه می‌دارد.", en: "A deadline extension is recorded as an event that keeps both the old and the new value." },
        ],
      },
      {
        id: "credit",
        heading: { fa: "نمایه‌ها و اعتبار علمی", en: "Indexing and academic credit" },
        paragraphs: [
          {
            fa: "ادعای برگزارکننده درباره نمایه‌شدن (مثلاً Scopus یا ISC) به‌عنوان «ادعای برگزارکننده» نمایش داده می‌شود. برچسب «تأیید مستقل‌شده» فقط وقتی ثبت می‌شود که شاهد یا نشانی تأیید وجود داشته باشد.",
            en: "An organizer's claim about indexing (for example Scopus or ISC) is shown as an “organizer claim”. The “independently verified” label is used only when evidence or a verification link exists.",
          },
          {
            fa: "پژوه‌نما رتبه‌بندی همایش‌ها یا اعتبار علمی ساختگی نمی‌سازد و هیچ نمایه‌ای را بدون شاهد تأیید نمی‌کند.",
            en: "PajouhNama does not create conference rankings or invented academic credit, and it does not verify an index without evidence.",
          },
        ],
      },
      {
        id: "corrections",
        heading: { fa: "تصحیح و به‌روزرسانی", en: "Corrections and updates" },
        paragraphs: [
          {
            fa: "کاربران می‌توانند خطا یا درخواست اصلاح را ثبت کنند. هر گزارش کد رهگیری دارد و در صف بررسی تحریریه قرار می‌گیرد. نتایج بررسی در وضعیت عمومی گزارش نمایش داده می‌شود.",
            en: "Users can report errors or request corrections. Each report has a tracking code and enters the editorial review queue. The outcome appears in the public status of the report.",
          },
        ],
      },
    ],
  },
  privacy: {
    eyebrow: { fa: "سیاست حریم خصوصی", en: "Privacy policy" },
    title: { fa: "سیاست حریم خصوصی", en: "Privacy policy" },
    desc: {
      fa: "توضیح اینکه چه داده‌هایی ذخیره می‌شود و چگونه استفاده می‌شود.",
      en: "An explanation of what data is stored and how it is used.",
    },
    draft: true,
    sections: [
      {
        id: "account",
        heading: { fa: "داده‌های حساب کاربری", en: "Account data" },
        bullets: [
          { fa: "برای ساخت حساب، نام کاربری، رایانامه و رمز عبور لازم است. رمز عبور به‌صورت هش‌شده نگهداری می‌شود.", en: "Creating an account requires a username, email address and password. Passwords are stored hashed." },
          { fa: "داده‌های میزکار شامل موارد ذخیره‌شده، پوشه‌ها، یادداشت‌ها، وظیفه‌ها، یادآورها، تقویم و تنظیمات به حساب شما وابسته است.", en: "Workspace data such as saved items, folders, notes, tasks, reminders, calendar events and preferences belongs to your account." },
          { fa: "می‌توانید از میزکار، داده‌های خود را خروجی بگیرید یا درخواست حذف حساب ثبت کنید.", en: "From the workspace you can export your data or request account deletion." },
        ],
      },
      {
        id: "browser",
        heading: { fa: "داده‌های مرورگر", en: "Browser data" },
        bullets: [
          { fa: "پوسته (روشن/تیره) و برخی داده‌های میزکار پیش از ورود در حافظه محلی همین مرورگر نگه داشته می‌شود.", en: "Theme preference and some workspace data are kept in this browser's local storage before sign-in." },
          { fa: "توکن دسترسی در حافظه صفحه نگه داشته می‌شود و در حافظه محلی نوشته نمی‌شود.", en: "The access token is kept in page memory and is not written to local storage." },
        ],
      },
      {
        id: "forms",
        heading: { fa: "پیام‌ها و فرم‌های عمومی", en: "Messages and public forms" },
        paragraphs: [
          {
            fa: "اطلاعاتی که در فرم‌های تماس، گزارش خطا، درخواست اصلاح یا معرفی رکورد می‌نویسید برای بررسی همان درخواست ذخیره می‌شود. نام و رایانامه در این فرم‌ها اختیاری است مگر در فرم تماس.",
            en: "Information you enter in contact, error report, correction request or suggestion forms is stored to review that request. Name and email are optional in these forms except the contact form.",
          },
        ],
      },
      {
        id: "cookies",
        heading: { fa: "کوکی‌ها و ابزارهای ردیابی", en: "Cookies and tracking" },
        paragraphs: [
          { fa: "این نسخه از سامانه از کوکی تبلیغاتی یا ابزار تحلیلی شخص ثالث استفاده نمی‌کند.", en: "This version of the platform uses no advertising cookies or third-party analytics." },
        ],
      },
    ],
  },
  terms: {
    eyebrow: { fa: "شرایط استفاده", en: "Terms of use" },
    title: { fa: "شرایط استفاده", en: "Terms of use" },
    desc: {
      fa: "قواعد استفاده از سامانه و محدودیت مسئولیت.",
      en: "Rules for using the platform and limits of responsibility.",
    },
    draft: true,
    sections: [
      {
        id: "service",
        heading: { fa: "ماهیت سامانه", en: "Nature of the service" },
        paragraphs: [
          {
            fa: "پژوه‌نما اطلاعات عمومی فرصت‌های پژوهشی، نیازها و همایش‌ها را برای کاوش نمایش می‌دهد. این اطلاعات جایگزین متن رسمی فراخوان یا وب‌سایت برگزارکننده نیست.",
            en: "PajouhNama displays public information about research opportunities, needs and conferences for exploration. This information does not replace the official call text or the organizer's website.",
          },
        ],
      },
      {
        id: "use",
        heading: { fa: "استفاده مجاز", en: "Acceptable use" },
        bullets: [
          { fa: "اطلاعات را پیش از هر اقدام با منبع رسمی بررسی کنید.", en: "Check information against the official source before you act." },
          { fa: "از ارسال محتوای نادرست، تکراری یا دارای نشانی‌های نامعتبر خودداری کنید.", en: "Do not submit false or duplicate content or invalid links." },
          { fa: "مسئولیت تصمیم‌های مبتنی بر اطلاعات این سامانه بر عهده خود کاربر است.", en: "You are responsible for decisions based on information from this platform." },
        ],
      },
      {
        id: "content",
        heading: { fa: "محتوای کاربران", en: "User content" },
        paragraphs: [
          {
            fa: "با ارسال پیشنهاد یا گزارش، اجازه بررسی و در صورت تأیید ویرایش آن را به تحریریه می‌دهید. انتشار پیشنهادها بدون بررسی انجام نمی‌شود.",
            en: "By submitting a suggestion or report you allow the editorial team to review it and, if approved, edit it. Suggestions are not published without review.",
          },
        ],
      },
    ],
  },
  accessibility: {
    eyebrow: { fa: "دسترس‌پذیری", en: "Accessibility" },
    title: { fa: "بیانیه دسترس‌پذیری", en: "Accessibility statement" },
    desc: {
      fa: "وضعیت فعلی دسترس‌پذیری سامانه و مسیر گزارش مشکل.",
      en: "The current accessibility status of the platform and how to report a problem.",
    },
    draft: true,
    sections: [
      {
        id: "features",
        heading: { fa: "ویژگی‌های پیاده‌سازی‌شده", en: "Implemented features" },
        bullets: [
          { fa: "راست‌چین بودن کامل فارسی و چپ‌چین بودن انگلیسی، همراه با ویژگی lang روی صفحه.", en: "Full right-to-left layout for Persian and left-to-right for English, with the page lang attribute set." },
          { fa: "پیوند «پرش به محتوا» در ابتدای صفحات و حالت تمرکز قابل مشاهده برای پیوندها، دکمه‌ها و ورودی‌ها.", en: "A skip-to-content link at the top of pages and visible focus styles for links, buttons and inputs." },
          { fa: "برچسب‌گذاری نقش‌ها (role) و وضعیت (aria-current, aria-expanded) برای ناوبری، فرم‌ها و پیام‌ها.", en: "Roles and states (aria-current, aria-expanded) for navigation, forms and status messages." },
          { fa: "پشتیبانی از پوسته روشن و تیره و اندازه‌های مختلف صفحه.", en: "Support for light and dark themes and different screen sizes." },
        ],
      },
      {
        id: "limits",
        heading: { fa: "محدودیت‌ها", en: "Known limits" },
        paragraphs: [
          {
            fa: "این بیانیه ادعای انطباق کامل با هیچ استانداردی را نمی‌کند. دسترس‌پذیری بخش‌های تعاملی (مانند کره سه‌بعدی و جدول‌های تقویم) باید در بازبینی بعدی کامل شود.",
            en: "This statement does not claim full conformance with any standard. Accessibility of interactive parts (such as the 3D globe and calendar grids) needs further review.",
          },
        ],
      },
      {
        id: "report",
        heading: { fa: "گزارش مشکل دسترس‌پذیری", en: "Report an accessibility problem" },
        paragraphs: [
          {
            fa: "مشکل دسترس‌پذیری را از فرم تماس با دسته «دسترس‌پذیری» ارسال کنید. جزئیات صفحه، مرورگر و ابزار کمکی مورد استفاده را بنویسید.",
            en: "Send accessibility problems through the contact form with the “Accessibility” category. Include the page, browser and assistive tool you used.",
          },
        ],
      },
    ],
  },
};

export const FAQ_ITEMS: Array<{ id: string; q: Bi; a: Bi[] }> = [
  {
    id: "real-data",
    q: { fa: "اطلاعات این صفحه واقعی است؟", en: "Is the information on this page real?" },
    a: [
      {
        fa: "بله. صفحات عمومی فقط رکوردهای منتشرشده را از API پژوه‌نما می‌گیرند. اگر API در دسترس نباشد، پیام خطا نمایش داده می‌شود و داده ساختگی جای آن نمی‌نشیند.",
        en: "Yes. Public pages show only published records from the PajouhNama API. When the API is unavailable, an error message is shown and no fake data replaces it.",
      },
    ],
  },
  {
    id: "conference-index",
    q: { fa: "چرا نمایه یک همایش «ادعای برگزارکننده» علامت خورده است؟", en: "Why is a conference index marked as an “organizer claim”?" },
    a: [
      {
        fa: "یعنی برگزارکننده یا صفحه رسمی همایش نمایه‌شدن را اعلام کرده، اما پژوه‌نما هنوز شاهد مستقل برای آن ثبت نکرده است. این با «تأیید مستقل‌شده» که شاهد دارد متفاوت است.",
        en: "It means the organizer or the official page has announced the indexing, but PajouhNama has not yet recorded independent evidence. This differs from “independently verified”, which has evidence.",
      },
    ],
  },
  {
    id: "deadline-extension",
    q: { fa: "چطور می‌فهمم مهلت همایش تمدید شده است؟", en: "How do I know a conference deadline was extended?" },
    a: [
      {
        fa: "در فهرست همایش‌ها نشان «مهلت تمدید شده» و در صفحه جزئیات، بخش «سابقه تمدید مهلت» مقدار قبلی، مقدار جدید و دلیل را نشان می‌دهد.",
        en: "The conference list shows a “Deadline extended” badge, and the detail page has a “Deadline extension history” section with the old value, new value and reason.",
      },
    ],
  },
  {
    id: "save",
    q: { fa: "برای ذخیره کردن رکوردها باید حساب بسازم؟", en: "Do I need an account to save records?" },
    a: [
      {
        fa: "برای ذخیره همیشگی و همگام‌سازی، بله. برخی ابزارهای میزکار پیش از ورود در حافظه همین مرورگر کار می‌کنند و پس از ورود منتقل می‌شوند.",
        en: "For permanent saving and syncing, yes. Some workspace tools work in this browser before sign-in and move to your account afterwards.",
      },
    ],
  },
  {
    id: "tracking",
    q: { fa: "کد رهگیری چه کاربردی دارد؟", en: "What is a tracking code for?" },
    a: [
      {
        fa: "پس از ثبت پیشنهاد فرصت، نیاز، همایش یا منبع و همچنین گزارش خطا، یک کد رهگیری می‌گیرید. با آن می‌توانید وضعیت بررسی را ببینید.",
        en: "After you submit an opportunity, need, conference or source suggestion, or an error report, you get a tracking code. Use it to check the review status.",
      },
    ],
  },
  {
    id: "correction",
    q: { fa: "تفاوت «گزارش خطا» و «درخواست اصلاح» چیست؟", en: "What is the difference between an error report and a correction request?" },
    a: [
      {
        fa: "گزارش خطا برای اطلاعات نادرست یا ناقص است؛ مانند مهلت اشتباه یا لینک خراب. درخواست اصلاح برای تغییر یا تکمیل اطلاعاتی است که ممکن است هنوز در سامانه نباشد یا نیاز به بررسی داشته باشد.",
        en: "An error report is for wrong or incomplete information, such as a wrong deadline or broken link. A correction request is for changes or additions that may not yet be in the platform or need review.",
      },
    ],
  },
  {
    id: "contact",
    q: { fa: "چطور با پشتیبانی تماس بگیرم؟", en: "How do I contact support?" },
    a: [
      {
        fa: "از فرم صفحه «تماس با ما» استفاده کنید. در این نسخه شماره تلفن یا نشانی پستی عمومی منتشر نشده است و پیام‌ها از همین فرم ثبت می‌شوند.",
        en: "Use the form on the Contact page. No public phone number or postal address is published in this version; messages are submitted through this form.",
      },
    ],
  },
];

export const PUBLIC_LINKS: Array<{ href: string; label: Bi; group: "about" | "participate" | "legal" }> = [
  { href: "/about", label: { fa: "درباره پژوه‌نما", en: "About" }, group: "about" },
  { href: "/help", label: { fa: "راهنمای استفاده", en: "Help" }, group: "about" },
  { href: "/faq", label: { fa: "پرسش‌های متداول", en: "FAQ" }, group: "about" },
  { href: "/methodology", label: { fa: "روش‌شناسی", en: "Methodology" }, group: "about" },
  { href: "/sources", label: { fa: "منابع اطلاعاتی", en: "Data sources" }, group: "about" },
  { href: "/coverage", label: { fa: "پوشش داده‌ها", en: "Data coverage" }, group: "about" },
  { href: "/submit", label: { fa: "معرفی فرصت، نیاز، همایش یا منبع", en: "Suggest a record" }, group: "participate" },
  { href: "/corrections", label: { fa: "گزارش خطا و درخواست اصلاح", en: "Report an error" }, group: "participate" },
  { href: "/contact", label: { fa: "تماس با ما", en: "Contact" }, group: "participate" },
  { href: "/privacy", label: { fa: "حریم خصوصی", en: "Privacy" }, group: "legal" },
  { href: "/terms", label: { fa: "شرایط استفاده", en: "Terms" }, group: "legal" },
  { href: "/accessibility", label: { fa: "دسترس‌پذیری", en: "Accessibility" }, group: "legal" },
];
