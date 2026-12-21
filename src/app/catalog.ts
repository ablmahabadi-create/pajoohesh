export const goals = [
  "اجرای پروژه سفارشی|Commissioned project",
  "تأمین مالی ایده پژوهشی خودم|Fund my research idea",
  "حمایت از پایان‌نامه و رساله|Thesis funding",
  "یافتن شریک پژوهشی|Find a research partner",
  "فرصت پسادکتری|Postdoctoral fellowship",
  "فرصت مطالعاتی|Visiting fellowship",
  "دسترسی به تجهیزات و زیرساخت|Research facilities",
  "یافتن موضوع پژوهشی|Find a research topic",
  "شرکت در چالش نوآوری|Innovation challenge",
  "پژوهش مشترک بین‌المللی|International research",
];
export const countries = [
  "ایران|Iran",
  "آلمان|Germany",
  "کانادا|Canada",
  "ژاپن|Japan",
  "استرالیا|Australia",
  "فرانسه|France",
];
export const flags = ["ir", "de", "ca", "jp", "au", "fr"];
export const coords = [
  [51, 35],
  [13, 52],
  [-75, 45],
  [139, 36],
  [149, -35],
  [2, 49],
];
export const orgs = [
  "دانشگاه تهران|University of Tehran",
  "دانشگاه فنی مونیخ|Technical University of Munich",
  "دانشگاه تورنتو|University of Toronto",
  "دانشگاه توکیو|University of Tokyo",
  "دانشگاه ملی استرالیا|Australian National University",
  "دانشگاه پاریس ساکلی|Paris-Saclay University",
  "دانشگاه صنعتی شریف|Sharif University of Technology",
];
export const marks = ["UT", "TUM", "U of T", "UTokyo", "ANU", "UPS", "SUT"];
export const fields = [
  "مهندسی و فناوری|Engineering & technology",
  "علوم پزشکی|Medical sciences",
  "علوم پایه|Natural sciences",
  "علوم انسانی|Humanities",
  "محیط زیست|Environment",
  "علوم اجتماعی|Social sciences",
];
export const subs = [
  "هوش مصنوعی|Artificial intelligence",
  "سلامت دیجیتال|Digital health",
  "فیزیک|Physics",
  "زبان‌شناسی|Linguistics",
  "آب و اقلیم|Water & climate",
  "اقتصاد|Economics",
  "انرژی|Energy",
  "مواد|Materials",
  "بوم‌شناسی|Ecology",
];
export const applicants = [
  "پژوهشگر|Researcher",
  "دانشجو|Student",
  "گروه پژوهشی|Research team",
];
export const shelves = [
  "تازه‌ترین‌ها|Latest",
  "نزدیک‌ترین مهلت|Closing soon",
  "تمدیدشده|Extended",
  "ایران|Iran",
  "بین‌المللی|International",
  "گرنت پژوهشی|Grants",
  goals[2],
  "فرصت دکتری|PhD",
  goals[4],
  goals[5],
  "نیازهای پژوهشی|Research needs",
  goals[0],
  "همکاری پژوهشی|Collaboration",
  "پیشنهاد برای من|For me",
  "ذخیره‌شده‌ها|Saved",
];
export const scopes = [
  "ایران و جهان|Worldwide",
  "ایران|Iran",
  "جهان به‌جز ایران|Outside Iran",
];
export const sets = [
  "همه فرصت‌ها|All opportunities",
  "فرصت‌های باز|Open calls",
  "نیازهای پژوهشی|Research needs",
  "همه موارد|All records",
];
export const statuses = [
  "باز|Open",
  "تمدیدشده|Extended",
  "نزدیک به پایان|Closing soon",
  "پایان‌یافته|Closed",
];
export const parts = [
  "همه بخش‌ها|All fields",
  "عنوان|Title",
  "متن|Text",
  "شناسه|ID",
];
export const tr = (en: boolean) => (s: string) =>
  s.split("|")[+en] || s.split("|")[0];
export const digits = (s: string) =>
  s.replace(/[۰-۹٠-٩]/g, (c) => String(c.charCodeAt(0) % 16));
export const normalize = (s: string) =>
  digits(s)
    .toLowerCase()
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک")
    .replace(/[\u200c|،,.-]/g, " ")
    .trim();
export function day(iso: string, en: boolean) {
  return new Intl.DateTimeFormat(
    en ? "en-u-ca-persian" : "fa-IR-u-ca-persian",
    { dateStyle: "medium", timeZone: "UTC" },
  ).format(new Date(iso));
}
export function catalog(today: string) {
  const item = (
    id: number,
    title: string,
    text: string,
    org: number,
    goal: number,
    sub: number,
    who: number,
    end: string,
    fund = 0,
    extended = false,
  ) => {
    const country = org % 6,
      field = [0, 1, 2, 3, 4, 5, 0, 0, 4][sub],
      left = Math.round((Date.parse(end) - Date.parse(today)) / 86400000);
    const status = left < 0 ? 3 : extended ? 1 : left <= 14 ? 2 : 0;
    return {
      id: `PN-${id}`,
      title,
      text,
      org,
      goal,
      sub,
      who,
      end,
      fund,
      extended,
      country,
      field,
      left,
      status,
      need: [0, 7, 8].includes(goal),
      keywords: [
        orgs[org],
        marks[org],
        countries[country],
        fields[field],
        subs[sub],
        goals[goal],
        goal === 1 ? "گرنت grant" : "",
        sub === 0 ? "AI یادگیری ماشین machine learning" : "",
        goal === 2 ? "دکتری PhD" : "",
      ].join(" "),
    };
  };
  return [
    item(
      121,
      "گرنت توسعه هوش مصنوعی در پزشکی|AI in medicine research grant",
      "طراحی مدل یادگیری ماشین برای تحلیل تصاویر پزشکی|Machine learning for medical image analysis",
      0,
      1,
      0,
      0,
      "2027-03-12",
      24000,
    ),
    item(
      120,
      "فرصت پسادکتری در انرژی‌های تجدیدپذیر|Postdoc in renewable energy",
      "بهینه‌سازی ذخیره انرژی خورشیدی|Optimizing solar energy storage",
      1,
      4,
      6,
      0,
      "2027-01-18",
      48000,
      true,
    ),
    item(
      119,
      "پایش هوشمند کیفیت منابع آب|Smart water quality monitoring",
      "توسعه حسگرهای کم‌هزینه برای رودخانه‌ها|Low-cost sensor design for rivers",
      2,
      0,
      4,
      2,
      "2027-05-15",
      36000,
    ),
    item(
      118,
      "حمایت از رساله دکتری در فناوری نانو|Nanotechnology PhD funding",
      "مطالعه خواص مواد دوبعدی|Investigating two-dimensional materials",
      6,
      2,
      7,
      1,
      "2027-01-02",
      12000,
    ),
    item(
      117,
      "همکاری در تحلیل داده‌های سلامت|Health data collaboration",
      "ایجاد شبکه پژوهشی سلامت دیجیتال|Building a digital health network",
      3,
      3,
      1,
      2,
      "2027-07-17",
    ),
    item(
      116,
      "مطالعات زبان‌های در معرض خطر|Visiting research on endangered languages",
      "مستندسازی گویش‌های محلی|Documenting local dialects",
      4,
      5,
      3,
      0,
      "2027-06-12",
      15000,
    ),
    item(
      115,
      "دسترسی به آزمایشگاه فوتونیک|Photonics laboratory access",
      "آزمون قطعات نوری|Optical component testing",
      5,
      6,
      2,
      2,
      "2027-04-10",
    ),
    item(
      114,
      "اقتصاد شهری و توسعه پایدار|Urban economics and sustainability",
      "مطالعه تأثیر حمل و نقل عمومی بر اشتغال|Effects of public transport on employment",
      0,
      7,
      5,
      1,
      "2027-08-21",
    ),
    item(
      113,
      "چالش نوآوری در مدیریت پسماند|Waste management innovation challenge",
      "ارائه راهکار برای بازیافت شهری|Propose urban recycling solutions",
      6,
      8,
      8,
      2,
      "2027-02-26",
      8000,
      true,
    ),
    item(
      112,
      "پژوهش مشترک در تغییرات اقلیمی|Joint climate change research",
      "بررسی الگوهای بارش در مناطق خشک|Rainfall patterns in dry regions",
      1,
      9,
      4,
      2,
      "2027-04-12",
      56000,
    ),
    item(
      111,
      "گرنت پژوهش در سلامت از راه دور|Telehealth research grant",
      "ارزیابی دسترسی عادلانه به خدمات درمانی|Assess equity in healthcare access",
      2,
      1,
      1,
      0,
      "2027-09-14",
      32000,
    ),
    item(
      110,
      "پیش‌بینی مصرف انرژی با هوش مصنوعی|AI energy demand forecasting",
      "طراحی سامانه تحلیل داده برای شبکه برق|Data analysis tools for the power grid",
      6,
      0,
      0,
      2,
      "2027-10-01",
      17000,
    ),
    item(
      109,
      "پسادکتری فیزیک محاسباتی|Computational physics postdoc",
      "شبیه‌سازی مواد پیشرفته|Advanced materials simulation",
      5,
      4,
      2,
      0,
      "2026-01-05",
      42000,
    ),
  ];
}
export type Item = ReturnType<typeof catalog>[number];
export type Filters = Record<string, string>;
export function filter(
  items: Item[],
  f: Filters,
  saved: string[],
  interest: string,
) {
  const tab = Number(f.tab || 0);
  const list = items.filter((i) => {
    const searchable =
      [`${i.id} ${i.title} ${i.text} ${i.keywords}`, i.title, i.text, i.id][
        Number(f.part)
      ] || `${i.id} ${i.title} ${i.text} ${i.keywords}`;
    return (
      normalize(f.q || "")
        .split(/\s+/)
        .every((term) => normalize(searchable).includes(term)) &&
      (
        ["org", "goal", "sub", "who", "country", "field", "status"] as const
      ).every((k) => !f[k] || String(i[k]) === f[k]) &&
      (i.left >= 0 ||
        ((f.set === "3" || f.status === "3" || tab === 14) &&
          f.set !== "1" &&
          f.set !== "2")) &&
      (!f.min || i.fund >= Number(digits(f.min))) &&
      (!f.max || (i.fund > 0 && i.fund <= Number(digits(f.max)))) &&
      (!f.from || i.end >= f.from) &&
      (!f.to || i.end <= f.to) &&
      (f.scope === "1"
        ? i.country === 0
        : f.scope === "2"
          ? i.country !== 0
          : true) &&
      (f.set === "2" ? i.need : f.set === "1" ? !i.need : true) &&
      [
        true,
        true,
        i.extended,
        i.country === 0,
        i.country !== 0,
        i.goal === 1,
        i.goal === 2,
        i.goal === 2,
        i.goal === 4,
        i.goal === 5,
        i.need,
        i.goal === 0,
        [3, 9].includes(i.goal),
        !interest || String(i.field) === interest,
        saved.includes(i.id),
      ][tab]
    );
  });
  return tab === 1
    ? list.sort((a, b) => a.left - b.left)
    : tab === 14
      ? list.sort((a, b) => saved.indexOf(a.id) - saved.indexOf(b.id))
      : list;
}
export const unique = (items: Item[], key: keyof Item) =>
  new Set(items.map((i) => i[key])).size;
