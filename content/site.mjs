import { translate } from "../lib/i18n.mjs";

export const LOCALES = [
  { code: "ar", label: "العربية (AR)", short: "AR", og: "ar_IQ", dir: "rtl" },
  { code: "en", label: "English (EN)", short: "EN", og: "en_US", dir: "ltr" },
  { code: "es", label: "Español (ES)", short: "ES", og: "es_ES", dir: "ltr" },
  { code: "zh", label: "简体中文 (ZH)", short: "ZH", og: "zh_CN", dir: "ltr" },
  { code: "fr", label: "Français (FR)", short: "FR", og: "fr_FR", dir: "ltr" },
  { code: "de", label: "Deutsch (DE)", short: "DE", og: "de_DE", dir: "ltr" },
  { code: "tr", label: "Türkçe (TR)", short: "TR", og: "tr_TR", dir: "ltr" },
  { code: "ru", label: "Русский (RU)", short: "RU", og: "ru_RU", dir: "ltr" },
  { code: "fa", label: "فارسی (FA)", short: "FA", og: "fa_IR", dir: "rtl" },
  { code: "ja", label: "日本語 (JA)", short: "JA", og: "ja_JP", dir: "ltr" },
  { code: "ko", label: "한국어 (KO)", short: "KO", og: "ko_KR", dir: "ltr" },
];

export const LANG_META = Object.fromEntries(LOCALES.map((locale) => [locale.code, locale]));

export const SITE = {
  url: "https://qet4.com",
  defaultLang: "ar",
  langs: LOCALES.map((locale) => locale.code),
  name: { ar: "كيت4", en: "Qet4" },
  legalName: "Qet4",
  owner: { ar: "شركة كتوم (Qtoom)", en: "Qtoom Company" },
  brandSub: { ar: "نواة صغرى", en: "Microkernel" },
  ogImage: "/img/og-image.png",
  themeColor: "#08070a",
  license: "LicenseRef-Custom",
  sourceDate: "2026-12-20",
};

export const NAV = [
  { id: "architecture", path: "architecture/", icon: "layers", label: { ar: "المعمارية", en: "Architecture" } },
  { id: "security", path: "security/", icon: "shield", label: { ar: "الأمان", en: "Security" } },
  { id: "syscalls", path: "syscalls/", icon: "terminal", label: { ar: "نداءات النظام", en: "Syscalls" } },
  { id: "docs", path: "docs/", icon: "book", label: { ar: "التوثيق", en: "Docs" } },
  { id: "milestones", path: "milestones/", icon: "clock", label: { ar: "المحطات", en: "Milestones" } },
  { id: "license", path: "license/", icon: "scale", label: { ar: "الترخيص", en: "License" } },
];

const BASE_T = {
  ar: {
    dir: "rtl",
    skip: "تخطَّ إلى المحتوى الرئيسي",
    navLabel: "التنقل الرئيسي",
    menu: "القائمة",
    menuOpen: "فتح قائمة التنقل",
    menuClose: "إغلاق قائمة التنقل",
    theme: "تبديل المظهر الفاتح أو الداكن",
    homeLabel: "كيت4 — الصفحة الرئيسية",
    languageMenu: "تغيير اللغة",
    brandSub: "نواة صغرى",
    footerTagline: "نواة صغرى بلغة Rust لبيئة العتاد المجرد، بقدرات صريحة وتحقق رسمي للمكونات النقية.",
    footerPlatform: "المنصة",
    footerResources: "المصادر",
    footerLegal: "القانوني",
    footerPrivacy: "الخصوصية",
    footerLicense: "الترخيص",
    footerDocs: "فهرس التوثيق",
    footerMilestones: "سجل المحطات",
    footerSyscalls: "مرجع النداءات",
    footerArchitecture: "المعمارية",
    footerSecurity: "الأمان والتحقق",
    footerRights: "© 2026 Qet4 — مشروع من شركة كتوم (Qtoom). جميع الحقوق محفوظة.",
    footerNote: "موقع ثابت بلا ملفات تعريف ارتباط ولا أدوات تتبّع ولا طلبات خارجية.",
    footerLicenseNote: "المصدر متاح للعرض فقط بموجب ترخيص Qet4 المخصص — ليس ترخيصاً مفتوح المصدر.",
    breadcrumb: "مسار التنقل",
    homeCrumb: "الرئيسية",
    readDoc: "قراءة الدليل",
    viewAll: "عرض الكل",
    nextDoc: "الدليل التالي",
    prevDoc: "الدليل السابق",
    backToDocs: "العودة إلى الفهرس",
    sourceRef: "المسار في المستودع",
    learnMore: "اعرف المزيد",
    readLicense: "قراءة الترخيص",
    viewSyscalls: "استعراض النداءات",
    copy: "نسخ",
    copied: "تم النسخ",
    filterLabel: "تصفية",
    searchLabel: "بحث",
    searchPlaceholder: "ابحث بالاسم أو الرقم أو الوصف…",
    noResults: "لا توجد نتائج مطابقة.",
    resultsCount: "نتيجة معروضة",
    all: "الكل",
    tableNum: "الرقم",
    tableName: "الاسم",
    tableCategory: "الفئة",
    tableDesc: "الوصف",
    tests: "اختبار",
    proofs: "إثبات Kani",
    source: "المصدر",
    notFoundTitle: "الصفحة غير موجودة",
    notFoundDesc: "الرابط الذي طلبته غير موجود أو تغيّر. جرّب العودة إلى الصفحة الرئيسية أو فهرس التوثيق.",
    notFoundHome: "الصفحة الرئيسية",
    notFoundDocs: "فهرس التوثيق",
  },
  en: {
    dir: "ltr",
    skip: "Skip to main content",
    navLabel: "Main navigation",
    menu: "Menu",
    menuOpen: "Open navigation menu",
    menuClose: "Close navigation menu",
    theme: "Toggle light or dark theme",
    homeLabel: "Qet4 — Home",
    languageMenu: "Change language",
    brandSub: "Microkernel",
    footerTagline: "A Rust microkernel for bare metal, built on explicit capabilities and formally verified pure components.",
    footerPlatform: "Platform",
    footerResources: "Resources",
    footerLegal: "Legal",
    footerPrivacy: "Privacy",
    footerLicense: "License",
    footerDocs: "Documentation index",
    footerMilestones: "Milestone log",
    footerSyscalls: "Syscall reference",
    footerArchitecture: "Architecture",
    footerSecurity: "Security & verification",
    footerRights: "© 2026 Qet4 — a Qtoom project. All rights reserved.",
    footerNote: "Static site with no cookies, no trackers, and no external requests.",
    footerLicenseNote: "Source is view-only under the Qet4 Custom License — not an open-source license.",
    breadcrumb: "Breadcrumb",
    homeCrumb: "Home",
    readDoc: "Read guide",
    viewAll: "View all",
    nextDoc: "Next guide",
    prevDoc: "Previous guide",
    backToDocs: "Back to index",
    sourceRef: "Repository path",
    learnMore: "Learn more",
    readLicense: "Read the license",
    viewSyscalls: "Browse syscalls",
    copy: "Copy",
    copied: "Copied",
    filterLabel: "Filter",
    searchLabel: "Search",
    searchPlaceholder: "Search by name, number, or description…",
    noResults: "No matching results.",
    resultsCount: "results shown",
    all: "All",
    tableNum: "Number",
    tableName: "Name",
    tableCategory: "Category",
    tableDesc: "Description",
    tests: "tests",
    proofs: "Kani proofs",
    source: "Source",
    notFoundTitle: "Page not found",
    notFoundDesc: "The page you requested does not exist or has moved. Try the home page or the documentation index.",
    notFoundHome: "Home",
    notFoundDocs: "Documentation index",
  },
};

export const T = {};

for (const locale of LOCALES) {
  const lang = locale.code;
  if (lang === "ar" || lang === "en") {
    T[lang] = { ...BASE_T[lang], dir: locale.dir };
    continue;
  }
  const translated = { dir: locale.dir };
  for (const [key, value] of Object.entries(BASE_T.en)) {
    if (key === "dir") continue;
    translated[key] = value === "" ? "" : translate(lang, value);
  }
  T[lang] = translated;
}

export const STATS = {
  syscalls: 80,
  selftests: 3,
  syscallConstants: 83,
  packages: 14,
  tests: 193,
  proofs: 106,
  docs: 12,
  milestones: 29,
  maxCpus: 8,
  maxTasks: 256,
  cspaceSlots: 128,
  endpoints: 256,
  mailboxDepth: 16,
  maxMsgLen: 256,
  priorityLevels: 16,
};

const LICENSE_SUMMARY_EN = [
  { k: "Nature", v: "A source-available, view-only proprietary license. It is not an open-source license." },
  { k: "Permitted", v: "Visual inspection of the source in the browser for transparency and theoretical security review." },
  { k: "Prohibited", v: "Copying, downloading, redistribution, building, executing, or commercial use without a separate commercial agreement." },
  { k: "Academic research", v: "Separate academic research licenses under Section 3-3 after a formal request through Qtoom channels." },
  { k: "Ownership", v: "Qtoom Company and engineer Ameen. The Arabic text is the official governing version." },
  { k: "Vulnerability reports", v: "Governed by Article 6; a report is not a contribution and grants no ownership claim." },
];

export const LICENSE_SUMMARY = {
  ar: [
    { k: "الطبيعة", v: "ترخيص ملكية خاص متاح المصدر للعرض فقط (View-Only Transparency)، وليس ترخيصاً مفتوح المصدر." },
    { k: "المسموح", v: "فحص المصدر بصرياً داخل المتصفح لأغراض الشفافية والتحقق النظري والأمني." },
    { k: "الممنوع", v: "النسخ أو التنزيل أو إعادة النشر أو البناء أو التشغيل أو الاستخدام التجاري دون اتفاق تجاري منفصل." },
    { k: "البحث الأكاديمي", v: "تراخيص بحث أكاديمي منفصلة وفق المادة 3-3 بعد طلب رسمي عبر قنوات Qtoom." },
    { k: "الملكية", v: "شركة كتوم (Qtoom) والمهندس أمين. النص العربي هو النص الرسمي الحاكم." },
    { k: "الإبلاغ عن الثغرات", v: "وفق المادة 6؛ لا يُعد الإبلاغ مساهمة ولا يمنح حقاً ملكياً." },
  ],
  en: LICENSE_SUMMARY_EN,
};

for (const lang of SITE.langs) {
  if (lang === "ar" || lang === "en") continue;
  LICENSE_SUMMARY[lang] = LICENSE_SUMMARY_EN.map((item) => ({
    k: translate(lang, item.k),
    v: translate(lang, item.v),
  }));
}
