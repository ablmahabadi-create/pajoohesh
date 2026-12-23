// Shared labels and small visual constants for the homepage chrome.
// Real records come from the PajouhNama API; there is no mock catalog here.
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

/** ISO codes highlighted on the globe texture and the legacy country query param map. */
export const flags = ["ir", "de", "ca", "jp", "au", "fr"];

export const tr = (en: boolean) => (s: string) =>
  s.split("|")[+en] || s.split("|")[0];
