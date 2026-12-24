import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { SITE } from "./content/site.mjs";
import { DOCS } from "./content/docs.mjs";
import { MILESTONES } from "./content/milestones.mjs";
import {
  homePage,
  architecturePage,
  securityPage,
  syscallsPage,
  milestonesPage,
  docsIndexPage,
  docPage,
  licensePage,
  privacyPage,
  notFoundPage,
} from "./lib/pages.mjs";
import {
  startPage,
  statusPage,
  faqPage,
  evidencePage,
  searchPage,
  feedXml,
  evidenceJson,
  localePrefix,
} from "./lib/extra-pages.mjs";
import { layout } from "./lib/layout.mjs";
import { hashContent, scriptHash } from "./lib/util.mjs";
import { missingKeys } from "./lib/i18n.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(ROOT, "dist");
const CSS_DIR = path.join(ROOT, "css");
const JS_DIR = path.join(ROOT, "js");
const ASSETS_DIR = path.join(ROOT, "assets");

const CSS_FILES = ["tokens.css", "base.css", "layout.css", "components.css", "pages.css"];
const LAST_MOD = SITE.sourceDate;

const OLD_DOCS = [
  ["01-bootloader", "bootloader"],
  ["02-pmm", "pmm"],
  ["03-heap", "heap"],
  ["04-vmm", "vmm"],
  ["05-sched", "sched"],
  ["06-cap", "cap"],
  ["07-ipc", "ipc"],
  ["08-elf", "elf"],
  ["09-syscall", "syscall"],
  ["10-irq", "irq"],
  ["11-sync", "sync"],
  ["12-kani", "verification"],
];

const PUBLIC_PAGES = [
  { id: "home", path: "", fn: homePage, priority: "1.0", freq: "weekly" },
  { id: "architecture", path: "architecture/", fn: architecturePage, priority: "0.8", freq: "monthly" },
  { id: "security", path: "security/", fn: securityPage, priority: "0.8", freq: "monthly" },
  { id: "syscalls", path: "syscalls/", fn: syscallsPage, priority: "0.8", freq: "monthly" },
  { id: "milestones", path: "milestones/", fn: milestonesPage, priority: "0.7", freq: "weekly" },
  { id: "docs", path: "docs/", fn: docsIndexPage, priority: "0.8", freq: "monthly" },
  { id: "start", path: "start/", fn: startPage, priority: "0.8", freq: "monthly" },
  { id: "status", path: "status/", fn: statusPage, priority: "0.7", freq: "weekly" },
  { id: "evidence", path: "evidence/", fn: evidencePage, priority: "0.7", freq: "monthly" },
  { id: "faq", path: "faq/", fn: faqPage, priority: "0.6", freq: "monthly" },
  { id: "search", path: "search/", fn: searchPage, priority: "0.5", freq: "monthly" },
  ...DOCS.map((doc) => ({
    id: `docs-${doc.slug}`,
    path: `docs/${doc.slug}/`,
    fn: (lang) => docPage(lang, doc.slug),
    priority: "0.7",
    freq: "monthly",
  })),
  { id: "license", path: "license/", fn: licensePage, priority: "0.4", freq: "yearly" },
  { id: "privacy", path: "privacy/", fn: privacyPage, priority: "0.3", freq: "yearly" },
];

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{};])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim();
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeFile(file, content) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, content);
}

function copyDir(from, to) {
  ensureDir(to);
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dest);
    else fs.copyFileSync(src, dest);
  }
}

function buildAssets() {
  const cssSource = CSS_FILES.map((file) => fs.readFileSync(path.join(CSS_DIR, file), "utf8")).join("\n");
  const css = minifyCss(cssSource);
  const cssName = `qet4.${hashContent(css)}.css`;
  writeFile(path.join(DIST, "css", cssName), css);

  const readJs = (name) => fs.readFileSync(path.join(JS_DIR, name), "utf8");
  const assets = { css: cssName, theme: "", main: "", syscalls: "", search: "" };
  for (const name of ["theme", "main", "syscalls", "search"]) {
    const source = readJs(`${name}.js`);
    const fileName = `${name}.${hashContent(source)}.js`;
    writeFile(path.join(DIST, "js", fileName), source);
    assets[name] = fileName;
  }

  copyDir(path.join(ASSETS_DIR, "fonts"), path.join(DIST, "fonts"));
  copyDir(path.join(ASSETS_DIR, "img"), path.join(DIST, "img"));
  return assets;
}

const inlineScriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;

function collectInlineScriptHashes(html, target) {
  let match;
  inlineScriptRe.lastIndex = 0;
  while ((match = inlineScriptRe.exec(html))) {
    if (/\bsrc\s*=/i.test(match[1])) continue;
    if (!match[2]) continue;
    target.add(scriptHash(match[2]));
  }
}

function escapeXml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;",
  }[ch]));
}

function buildCsp(hashes) {
  const scriptSrc = ["'self'", ...hashes].join(" ");
  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "media-src 'none'",
    "object-src 'none'",
    "worker-src 'none'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}

function buildHeaders(hashes) {
  return `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: accelerometer=(), autoplay=(), camera=(), display-capture=(), encrypted-media=(), fullscreen=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), sync-xhr=(), usb=(), xr-spatial-tracking=()
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
  Content-Security-Policy: ${buildCsp(hashes)}

/css/*
  Cache-Control: public, max-age=31536000, immutable

/js/*
  Cache-Control: public, max-age=31536000, immutable

/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/img/*
  Cache-Control: public, max-age=604800, must-revalidate
`;
}

function buildRedirects() {
  const lines = [
    "# Legacy routes from the previous single-page qet4.com site",
    "/docs.html /docs/ 301",
    "/milestones.html /milestones/ 301",
    "/qet4.html / 301",
    "/LICENSE /license/ 301",
    "/license /license/ 301",
    "/license.txt /license/ 301",
    "/docs/index.html /docs/ 301",
    "/milestones/index.html /milestones/ 301",
  ];
  for (const [oldSlug, newSlug] of OLD_DOCS) {
    lines.push(`/docs/${oldSlug}.md /docs/${newSlug}/ 301`);
    lines.push(`/docs/${oldSlug}/ /docs/${newSlug}/ 301`);
  }
  for (const milestone of MILESTONES) {
    lines.push(`/milestones/milestone-${milestone.n}.md /milestones/#milestone-${milestone.n} 301`);
    lines.push(`/milestones/milestone-${milestone.n}.html /milestones/#milestone-${milestone.n} 301`);
  }
  return `${lines.join("\n")}\n`;
}

function buildSitemap(entries) {
  const groups = new Map();
  for (const entry of entries) {
    const key = entry.path;
    if (!groups.has(key)) groups.set(key, {});
    groups.get(key)[entry.lang] = entry;
  }
  const rows = [...groups.values()].map((group) => {
    const defaultItem = group[SITE.defaultLang] || Object.values(group)[0];
    const alternates = [
      ...SITE.langs.filter((lang) => group[lang]).map((lang) => `    <xhtml:link rel="alternate" hreflang="${lang}" href="${escapeXml(group[lang].url)}"/>`),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(defaultItem.url)}"/>`,
    ].join("\n");
    const urlBlocks = SITE.langs.filter((lang) => group[lang]).map((lang) => {
      const item = group[lang];
      return `  <url>
    <loc>${escapeXml(item.url)}</loc>
    <lastmod>${LAST_MOD}</lastmod>
    <changefreq>${item.freq}</changefreq>
    <priority>${item.priority}</priority>
${alternates}
  </url>`;
    });
    return urlBlocks.join("\n");
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${rows.join("\n")}
</urlset>
`;
}

function buildSecurityTxt() {
  return `# Qet4 coordinated disclosure. Article 6 of the Qet4 Custom License governs reports.
Contact: mailto:security@qtoom.com
Expires: 2027-12-20T00:00:00.000Z
Preferred-Languages: ar, en
Canonical: ${SITE.url}/.well-known/security.txt
Policy: ${SITE.url}/security/#disclosure
`;
}

function buildManifest() {
  return `${JSON.stringify({
    name: "Qet4 — نواة صغرى",
    short_name: "Qet4",
    description: "نواة صغرى بلغة Rust لبيئة x86_64 UEFI بعزل قائم على القدرات وبراهين رياضية.",
    lang: "ar",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: SITE.themeColor,
    theme_color: SITE.themeColor,
    icons: [
      { src: "/img/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/img/qet4-icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  }, null, 2)}\n`;
}

function build() {
  fs.rmSync(DIST, { recursive: true, force: true });
  ensureDir(DIST);

  const assets = buildAssets();
  const cspHashes = new Set();
  const publicEntries = [];
  const writtenFiles = new Set();

  for (const spec of PUBLIC_PAGES) {
    const altPath = Object.fromEntries(SITE.langs.map((code) => [code, `/${code === "ar" ? "" : `${code}/`}${spec.path}`]));
    for (const lang of SITE.langs) {
      const page = spec.fn(lang);
      const relDir = lang === "ar" ? spec.path : `${lang}/${spec.path}`;
      const relFile = `${relDir}index.html`;
      const canonical = `${SITE.url}/${relDir}`;
      const layoutAssets = { css: assets.css, theme: assets.theme, main: assets.main };
      if (page.extraJs === "syscalls") layoutAssets.syscalls = assets.syscalls;
      if (page.extraJs === "search") layoutAssets.search = assets.search;
      const html = layout({
        lang,
        active: page.active ?? "",
        meta: { title: page.title, description: page.description, canonical },
        body: page.body,
        assets: layoutAssets,
        altPath,
        jsonLd: page.jsonLd,
        noindex: !!page.noindex,
        type: page.type ?? "website",
      });
      writeFile(path.join(DIST, relFile), html);
      writtenFiles.add(relFile);
      collectInlineScriptHashes(html, cspHashes);
      if (!page.noindex) {
        publicEntries.push({
          lang,
          path: spec.path,
          relFile,
          url: canonical,
          priority: spec.priority,
          freq: spec.freq,
        });
      }
    }
  }

  const notFound = notFoundPage();
  const homeAltPath = Object.fromEntries(SITE.langs.map((code) => [code, `/${code === "ar" ? "" : `${code}/`}`]));
  const notFoundHtml = layout({
    lang: "en",
    active: "",
    meta: { title: notFound.title, description: notFound.description, canonical: null },
    body: notFound.body,
    assets: { css: assets.css, theme: assets.theme, main: assets.main },
    altPath: homeAltPath,
    noindex: true,
  });
  writeFile(path.join(DIST, "404.html"), notFoundHtml);
  collectInlineScriptHashes(notFoundHtml, cspHashes);

  const missing = missingKeys();
  if (missing.length && process.env.QET4_I18N_ALLOW_MISSING !== "1") {
    const sample = missing.slice(0, 12).map((item) => `  [${item.lang}] ${item.en}`).join("\n");
    throw new Error(`${missing.length} missing translation keys (${new Set(missing.map((item) => item.lang)).size} locales). First entries:\n${sample}`);
  }

  const sortedHashes = [...cspHashes].sort();
  writeFile(path.join(DIST, "_headers"), buildHeaders(sortedHashes));
  writeFile(path.join(DIST, "_redirects"), buildRedirects());
  writeFile(path.join(DIST, "sitemap.xml"), buildSitemap(publicEntries));
  writeFile(path.join(DIST, "site.webmanifest"), buildManifest());
  writeFile(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);
  writeFile(path.join(DIST, ".well-known", "security.txt"), buildSecurityTxt());
  for (const lang of SITE.langs) {
    writeFile(path.join(DIST, localePrefix(lang), "feed.xml"), feedXml(lang));
    writeFile(path.join(DIST, localePrefix(lang), "evidence.json"), evidenceJson());
  }
  writeFile(path.join(DIST, "evidence.json"), evidenceJson());

  const htmlCount = writtenFiles.size + 1;
  const indexableCount = publicEntries.length;
  const size = directorySize(DIST);
  return { assets, htmlCount, indexableCount, cspHashes: sortedHashes.length, bytes: size };
}

function directorySize(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += directorySize(full);
    else total += fs.statSync(full).size;
  }
  return total;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
};

function startServer(port) {
  const server = http.createServer((req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD" });
      res.end("Method Not Allowed");
      return;
    }
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
      res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Bad Request");
      return;
    }
    if (pathname.split("/").some((segment) => segment === ".." || segment.startsWith("_") && segment !== "_")) {
      sendNotFound(req, res);
      return;
    }
    if (pathname === "/_headers" || pathname === "/_redirects") {
      sendNotFound(req, res);
      return;
    }
    const rel = pathname.replace(/^\/+/, "");
    const isInsideDist = (target) => target === DIST || target.startsWith(DIST + path.sep);
    let file = path.resolve(DIST, rel);
    if (!isInsideDist(file)) {
      sendNotFound(req, res);
      return;
    }
    let stat = null;
    try {
      stat = fs.statSync(file);
    } catch {}
    if (stat && stat.isDirectory()) {
      if (!pathname.endsWith("/")) {
        res.writeHead(301, { Location: `${pathname}/${new URL(req.url, "http://localhost").search}` });
        res.end();
        return;
      }
      file = path.join(file, "index.html");
      try {
        stat = fs.statSync(file);
      } catch {
        stat = null;
      }
    } else if (!stat && !path.extname(rel)) {
      const candidate = path.resolve(DIST, rel, "index.html");
      if (isInsideDist(candidate) && fs.existsSync(candidate)) {
        res.writeHead(301, { Location: `${pathname}/${new URL(req.url, "http://localhost").search}` });
        res.end();
        return;
      }
    }
    if (!stat || !stat.isFile()) {
      sendNotFound(req, res);
      return;
    }
    const ext = path.extname(file).toLowerCase();
    const type = MIME[ext] || "application/octet-stream";
    const headers = {
      "Content-Type": type,
      "Content-Length": stat.size,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": rel.startsWith("css/") || rel.startsWith("js/") || rel.startsWith("fonts/")
        ? "public, max-age=31536000, immutable"
        : "no-cache",
    };
    res.writeHead(200, headers);
    if (req.method === "HEAD") res.end();
    else fs.createReadStream(file).pipe(res);
  });

  function sendNotFound(req, res) {
    const file = path.join(DIST, "404.html");
    let body = "Not Found";
    try {
      body = fs.readFileSync(file, "utf8");
    } catch {}
    res.writeHead(404, {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Length": Buffer.byteLength(body),
      "X-Content-Type-Options": "nosniff",
    });
    res.end(req.method === "HEAD" ? undefined : body);
  }

  server.listen(port, "127.0.0.1", () => {
    console.log(`Qet4 preview: http://127.0.0.1:${port}/  (${SITE.langs.length} locales)`);
    console.log("Press Ctrl+C to stop.");
  });
  return server;
}

function parsePort() {
  for (let i = 0; i < process.argv.length; i += 1) {
    const arg = process.argv[i];
    if (arg === "--port" && process.argv[i + 1]) return Number(process.argv[i + 1]);
    if (arg.startsWith("--port=")) return Number(arg.slice("--port=".length));
  }
  return Number(process.env.PORT || 4173);
}

const invokedDirectly = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (invokedDirectly) {
  const serve = process.argv.includes("--serve");
  const noBuild = process.argv.includes("--no-build");
  if (serve && noBuild) {
    if (!fs.existsSync(path.join(DIST, "index.html"))) {
      console.error("dist/ not found. Run `node build.mjs` first.");
      process.exit(1);
    }
    console.log("Serving existing dist/ without rebuilding.");
    startServer(parsePort());
  } else {
    const started = Date.now();
    const result = build();
    console.log(`Built Qet4 in ${Date.now() - started} ms`);
    console.log(`  pages: ${result.htmlCount} HTML files (${result.indexableCount} indexable URLs + 404, ${SITE.langs.length} locales)`);
    console.log(`  CSP script hashes: ${result.cspHashes}`);
    console.log(`  assets: css/${result.assets.css}, js/${result.assets.theme}, js/${result.assets.main}, js/${result.assets.syscalls}, js/${result.assets.search}`);
    console.log(`  size: ${(result.bytes / 1024).toFixed(1)} KiB in dist/`);
    if (serve) startServer(parsePort());
  }
}

export { build, startServer };
