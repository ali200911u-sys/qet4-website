import { SITE, LANG_META, NAV, T } from "../content/site.mjs";
import { esc, pick } from "./util.mjs";
import { icon } from "./icons.mjs";
import { localize } from "./i18n.mjs";
import { localize } from "./i18n.mjs";

function prefix(lang) {
  return lang === "ar" ? "" : `${lang}/`;
}

export function homeHref(lang) {
  return `/${prefix(lang)}`;
}

export function docHref(lang, slug) {
  return `/${prefix(lang)}docs/${slug}/`;
}

export function pageHref(lang, path = "") {
  return `/${prefix(lang)}${path}`;
}

const FONT_PRELOADS = {
  ar: ["/fonts/cairo-arabic.woff2", "/fonts/cairo-latin-ext.woff2"],
  en: ["/fonts/cairo-latin.woff2", "/fonts/cairo-latin-ext.woff2"],
  es: ["/fonts/Inter-latin.woff2", "/fonts/Inter-latin-ext.woff2"],
  de: ["/fonts/Inter-latin.woff2", "/fonts/Inter-latin-ext.woff2"],
  fr: ["/fonts/Inter-latin.woff2", "/fonts/Inter-latin-ext.woff2"],
  tr: ["/fonts/Inter-latin.woff2", "/fonts/Inter-latin-ext.woff2"],
  ru: ["/fonts/Inter-cyrillic.woff2", "/fonts/Inter-latin.woff2"],
  fa: ["/fonts/Vazirmatn-arabic.woff2", "/fonts/Vazirmatn-latin-ext.woff2"],
  zh: [],
  ja: [],
  ko: [],
};

function head({ lang, title, description, canonical, altPath, assets, jsonLd, noindex, type = "website" }) {
  const meta = LANG_META[lang];
  const ogImage = `/img/og/og-${lang}.png`;
  const preloads = (FONT_PRELOADS[lang] || [])
    .map((href) => `<link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin>`)
    .join("\n");
  const alternates = canonical
    ? `${SITE.langs.map((code) => `<link rel="alternate" hreflang="${code}" href="${esc(SITE.url + altPath[code])}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${esc(SITE.url + altPath[SITE.defaultLang])}">`
    : "";
  const jsonLdBlock = jsonLd
    ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`
    : "";
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex, follow">' : '<meta name="robots" content="index, follow, max-image-preview:large">'}
${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ""}
${alternates}
<meta name="theme-color" content="${SITE.themeColor}">
<meta name="color-scheme" content="dark light">
<meta property="og:site_name" content="Qet4">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${canonical ? `<meta property="og:url" content="${esc(canonical)}">` : ""}
<meta property="og:type" content="${esc(type)}">
<meta property="og:locale" content="${meta.og}">
<meta property="og:image" content="${esc(SITE.url + ogImage)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(pick(lang, { ar: "شعار نواة كيت4", en: "Qet4 microkernel emblem" }))}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(SITE.url + ogImage)}">
<link rel="alternate" type="application/rss+xml" title="Qet4 RSS" href="/${lang === "ar" ? "" : `${lang}/`}feed.xml">
<link rel="icon" href="/img/qet4-icon.svg" type="image/svg+xml">
<link rel="icon" href="/img/icon-512.png" type="image/png" sizes="512x512">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
${preloads}
<link rel="stylesheet" href="/css/${assets.css}">
<script src="/js/${assets.theme}"></script>
${jsonLdBlock}`;
}

function header({ lang, active, altPath }) {
  const t = T[lang];
  const meta = LANG_META[lang];
  const links = NAV.map((item) => {
    const isActive = active === item.id;
    return `<li><a class="nav-link${isActive ? " is-active" : ""}" href="${pageHref(lang, item.path)}"${isActive ? ' aria-current="page"' : ""}>${esc(pick(lang, item.label))}</a></li>`;
  }).join("");
  const langItems = SITE.langs.map((code) => {
    const itemMeta = LANG_META[code];
    const isCurrent = code === lang;
    return `<a class="lang-item${isCurrent ? " is-active" : ""}" role="menuitem" href="${esc(altPath[code])}" hreflang="${code}" lang="${code}" dir="${itemMeta.dir}"${isCurrent ? ' aria-current="true"' : ""}><span>${esc(itemMeta.label)}</span>${isCurrent ? icon("check", 16) : ""}</a>`;
  }).join("");
  return `<a class="skip-link" href="#main">${esc(t.skip)}</a>
<header class="site-header" data-header>
  <div class="container header-row">
    <a class="brand" href="${homeHref(lang)}" aria-label="${esc(t.homeLabel)}">
      <img class="brand-mark" src="/img/qet4-icon.svg" alt="" width="32" height="32">
      <span class="brand-name">Qet4 <span class="brand-sub">${esc(t.brandSub)}</span></span>
    </a>
    <nav id="primary-nav" class="primary-nav" aria-label="${esc(t.navLabel)}">
      <ul class="nav-list">${links}</ul>
    </nav>
    <div class="header-tools">
      <div class="lang-switcher" data-lang-switcher>
        <button class="lang-toggle" type="button" data-lang-toggle aria-haspopup="menu" aria-expanded="false" aria-controls="lang-menu" aria-label="${esc(`${t.languageMenu}: ${meta.label}`)}">
          ${icon("globe", 17)}<span class="lang-code" aria-hidden="true">${esc(meta.short)}</span>${icon("chevronDown", 13, "lang-chevron")}
        </button>
        <div class="lang-menu" id="lang-menu" role="menu" aria-label="${esc(t.languageMenu)}" hidden>${langItems}</div>
      </div>
      <a class="icon-btn header-search" href="${pageHref(lang, "search/")}" aria-label="${esc(t.searchLabel)}" title="${esc(t.searchLabel)}">${icon("search", 18)}</a>
      <button class="icon-btn theme-toggle" type="button" data-theme-toggle aria-label="${esc(t.theme)}" title="${esc(t.theme)}">
        <span class="theme-icon theme-icon-sun">${icon("sun", 18)}</span>
        <span class="theme-icon theme-icon-moon">${icon("moon", 18)}</span>
      </button>
      <button class="icon-btn nav-toggle" type="button" data-nav-toggle aria-controls="primary-nav" aria-expanded="false" aria-label="${esc(t.menuOpen)}" data-open-label="${esc(t.menuOpen)}" data-close-label="${esc(t.menuClose)}">
        <span class="nav-icon nav-icon-open">${icon("menu", 20)}</span>
        <span class="nav-icon nav-icon-close">${icon("close", 20)}</span>
      </button>
    </div>
  </div>
</header>`;
}

function footer({ lang }) {
  const t = T[lang];
  const platform = [
    { path: "start/", label: localize(lang, "البدء", "Getting Started") },
    { path: "architecture/", label: pick(lang, { ar: "المعمارية", en: "Architecture" }) },
    { path: "security/", label: pick(lang, { ar: "الأمان والتحقق", en: "Security & verification" }) },
    { path: "syscalls/", label: pick(lang, { ar: "مرجع نداءات النظام", en: "Syscall reference" }) },
  ];
  const resources = [
    { path: "docs/", label: pick(lang, { ar: "فهرس التوثيق", en: "Documentation index" }) },
    { path: "milestones/", label: pick(lang, { ar: "سجل المحطات", en: "Milestone log" }) },
    { path: "evidence/", label: localize(lang, "الأدلة", "Evidence") },
    { path: "status/", label: localize(lang, "الحالة", "Status") },
    { path: "faq/", label: localize(lang, "الأسئلة الشائعة", "FAQ") },
    { path: "search/", label: localize(lang, "البحث في الموقع", "Site search") },
    { path: "license/", label: pick(lang, { ar: "الترخيص", en: "License" }) },
  ];
  const legal = [
    { path: "license/", label: pick(lang, { ar: "ترخيص Qet4 المخصص", en: "Qet4 Custom License" }) },
    { path: "privacy/", label: pick(lang, { ar: "سياسة الخصوصية", en: "Privacy policy" }) },
  ];
  const col = (title, items) => `<div class="footer-col">
      <h2 class="footer-heading">${esc(title)}</h2>
      <ul class="footer-links">${items.map((it) => `<li><a href="${pageHref(lang, it.path)}">${esc(it.label)}</a></li>`).join("")}</ul>
    </div>`;
  return `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-brand">
        <a class="brand" href="${homeHref(lang)}" aria-label="${esc(t.homeLabel)}">
          <img class="brand-mark" src="/img/qet4-icon.svg" alt="" width="32" height="32">
          <span class="brand-name">Qet4 <span class="brand-sub">${esc(t.brandSub)}</span></span>
        </a>
        <p>${esc(t.footerTagline)}</p>
        <p class="footer-license-note">${esc(t.footerLicenseNote)}</p>
      </div>
      ${col(t.footerPlatform, platform)}
      ${col(t.footerResources, resources)}
      ${col(t.footerLegal, legal)}
    </div>
    <div class="footer-bottom">
      <p>${esc(t.footerRights)}</p>
      <p>${esc(t.footerNote)} · <a href="/${lang === "ar" ? "" : `${lang}/`}feed.xml">RSS</a></p>
    </div>
  </div>
</footer>`;
}

export function layout({ lang, active = "", meta, body, assets, altPath, jsonLd, noindex = false, type = "website", bodyClass = "" }) {
  const t = T[lang];
  const canonical = meta.canonical ?? null;
  return `<!doctype html>
<html lang="${lang}" dir="${t.dir}">
<head>
${head({ lang, title: meta.title, description: meta.description, canonical, altPath, assets, jsonLd, noindex, type })}
</head>
<body class="${bodyClass}">
${header({ lang, active, altPath })}
<main id="main" class="site-main" tabindex="-1">
${body}
</main>
${footer({ lang })}
<script defer src="/js/${assets.main}"></script>
${assets.syscalls ? `<script defer src="/js/${assets.syscalls}"></script>` : ""}
${assets.search ? `<script defer src="/js/${assets.search}"></script>` : ""}
</body>
</html>
`;
}

export function breadcrumbs(lang, items) {
  const t = T[lang];
  const parts = items.map((item, i) => {
    const last = i === items.length - 1;
    if (last || !item.href) {
      return `<li><span aria-current="page">${esc(item.label)}</span></li>`;
    }
    return `<li><a href="${esc(item.href)}">${esc(item.label)}</a></li>`;
  }).join(`<li class="crumb-sep" aria-hidden="true">${icon("chevron", 14, "dir-icon")}</li>`);
  return `<nav class="breadcrumbs" aria-label="${esc(t.breadcrumb)}"><ol>${parts}</ol></nav>`;
}
