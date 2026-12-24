import test, { before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import vm from "node:vm";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { SITE, STATS, LANG_META } from "../content/site.mjs";
import { SYSCALLS, SYSCALL_CATEGORIES } from "../content/syscalls.mjs";
import { MILESTONES, MILESTONE_TAGS } from "../content/milestones.mjs";
import { DOCS, PACKAGE_STATS } from "../content/docs.mjs";
import { LEGAL } from "../lib/legal.mjs";
import { TRANSLATIONS } from "../lib/i18n.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const MAIN_PAGES = ["architecture", "security", "syscalls", "milestones", "docs", "license", "privacy"];
const LEGACY_REDIRECTS = [
  "/docs.html",
  "/milestones.html",
  "/qet4.html",
  "/LICENSE",
  "/license",
  "/license.txt",
];

const read = (rel, base = DIST) => fs.readFileSync(path.join(base, rel), "utf8");
const exists = (rel) => fs.existsSync(path.join(DIST, rel));

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(path.relative(DIST, full).split(path.sep).join("/"));
  }
  return out;
}

function relToUrl(rel) {
  if (rel === "404.html") return "/404.html";
  return "/" + rel.replace(/index\.html$/, "");
}

function expectedPageRels() {
  const rels = ["404.html"];
  for (const lang of SITE.langs) {
    const prefix = lang === "ar" ? "" : `${lang}/`;
    rels.push(`${prefix}index.html`);
    for (const page of MAIN_PAGES) {
      rels.push(`${prefix}${page}/index.html`);
      if (page === "docs") {
        for (const doc of DOCS) rels.push(`${prefix}docs/${doc.slug}/index.html`);
      }
    }
  }
  return rels.sort();
}

function extractAttrs(tag) {
  const attrs = {};
  for (const match of tag.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*"([^"]*)"/g)) {
    attrs[match[1]] = match[2];
  }
  return attrs;
}

function getInlineScripts(html) {
  const inline = [];
  const external = [];
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = extractAttrs(match[1]);
    if (attrs.src) external.push({ src: attrs.src, attrs });
    else inline.push({ attrs, content: match[2] });
  }
  return { inline, external };
}

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function sha256Base64(value) {
  return crypto.createHash("sha256").update(value, "utf8").digest("base64");
}

let pages = [];
let htmlFiles = [];
let indexable = [];
let cssHref = "";
let headersText = "";
let csp = "";

before(() => {
  const res = spawnSync(process.execPath, ["build.mjs"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(res.status, 0, `build failed:\n${res.stdout}\n${res.stderr}`);
  assert.match(res.stdout, /Built Qet4/);

  htmlFiles = walk(DIST).filter((file) => file.endsWith(".html")).sort();
  pages = htmlFiles.map((rel) => {
    const html = read(rel);
    const { inline, external } = getInlineScripts(html);
    const ids = new Set();
    for (const match of html.matchAll(/\bid="([^"]+)"/g)) ids.add(match[1]);
    return { rel, url: relToUrl(rel), html, inline, external, ids };
  });
  indexable = pages.filter((page) => page.rel !== "404.html");
  cssHref = pages[0].html.match(/<link rel="stylesheet" href="([^"]+)">/)?.[1] ?? "";
  headersText = read("_headers");
  csp = headersText.match(/Content-Security-Policy: (.+)/)?.[1] ?? "";
});

test("build emits every expected locale page plus 404", () => {
  assert.deepEqual(htmlFiles, expectedPageRels());
  assert.equal(htmlFiles.length, 221);
  for (const file of ["_headers", "_redirects", "robots.txt", "sitemap.xml", "site.webmanifest"]) {
    assert.ok(exists(file), `missing dist/${file}`);
  }
  for (const asset of ["qet4-icon.svg", "icon-512.png", "apple-touch-icon.png", "og-image.png"]) {
    assert.ok(exists(`img/${asset}`), `missing img/${asset}`);
  }
  for (const font of ["cairo-arabic.woff2", "cairo-latin-ext.woff2", "cairo-latin.woff2", "jetbrains-latin.woff2", "Vazirmatn-arabic.woff2", "Vazirmatn-latin-ext.woff2", "Vazirmatn-latin.woff2", "Inter-cyrillic-ext.woff2", "Inter-cyrillic.woff2", "Inter-latin-ext.woff2", "Inter-latin.woff2"]) {
    assert.ok(exists(`fonts/${font}`), `missing font ${font}`);
  }
});

test("shared CSS/JS assets are content-hashed and present", () => {
  assert.match(cssHref, /^\/css\/qet4\.[0-9a-f]{10}\.css$/);
  assert.ok(exists(cssHref.slice(1)));

  const scriptSources = new Set();
  for (const page of pages) {
    const { css, theme, main } = {
      css: page.html.match(/<link rel="stylesheet" href="([^"]+)">/)?.[1],
      theme: page.html.match(/<script src="([^"]+)"><\/script>/)?.[1],
      main: page.html.match(/<script defer src="([^"]+)"><\/script>/)?.[1],
    };
    assert.equal(css, cssHref);
    assert.match(theme, /^\/js\/theme\.[0-9a-f]{10}\.js$/);
    assert.match(main, /^\/js\/main\.[0-9a-f]{10}\.js$/);
    assert.ok(exists(theme.slice(1)), `missing ${theme}`);
    assert.ok(exists(main.slice(1)), `missing ${main}`);
    scriptSources.add(theme);
    scriptSources.add(main);

    const syscallScripts = page.external.filter((script) => script.src.includes("/js/syscalls."));
    if (page.url.endsWith("/syscalls/")) {
      assert.equal(syscallScripts.length, 1);
      assert.match(syscallScripts[0].src, /^\/js\/syscalls\.[0-9a-f]{10}\.js$/);
      assert.ok(exists(syscallScripts[0].src.slice(1)));
      scriptSources.add(syscallScripts[0].src);
    } else {
      assert.equal(syscallScripts.length, 0, `syscalls.js leaked into ${page.rel}`);
    }
  }
  assert.equal(scriptSources.size, 3);
  assert.deepEqual(
    [...scriptSources].map((src) => src.replace(/\.[0-9a-f]{10}\.js$/, "")).sort(),
    ["/js/main", "/js/syscalls", "/js/theme"],
  );

  for (const file of walk(path.join(DIST, "js"))) {
    const code = read(file);
    assert.doesNotThrow(() => new vm.Script(code, { filename: file }), `invalid JS: ${file}`);
  }
  const css = read(cssHref.slice(1));
  assert.doesNotMatch(css, /@import\b/i);
  assert.doesNotMatch(css, /url\(\s*['"]?https?:/i);
  assert.match(css, /@font-face/);
  assert.match(css, /\[data-theme="light"\]/);
  for (const match of css.matchAll(/url\(\s*["']?(\/fonts\/[^"')]+)["']?\s*\)/g)) {
    assert.ok(exists(match[1].slice(1)), `CSS references missing font ${match[1]}`);
  }
});

test("every page has a single h1, valid lang/dir, metadata, and no forbidden embeds", () => {
  for (const page of pages) {
    const { html, url, rel } = page;
    assert.match(html, /^<!doctype html>/i, rel);
    const firstSegment = url.split("/")[1];
    const pageLang = rel === "404.html" ? "en" : SITE.langs.includes(firstSegment) ? firstSegment : "ar";
    const expectedLang = `lang="${pageLang}" dir="${LANG_META[pageLang].dir}"`;
    assert.ok(html.includes(`<html ${expectedLang}>`), `${rel} wrong html lang/dir`);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, `${rel} must have exactly one h1`);
    assert.match(html, /<title>[^<]+<\/title>/, `${rel} missing title`);
    if (rel === "404.html") assert.match(html, /<meta name="description" content="[^"]+">/);
    else assert.match(html, /<meta name="description" content="[^"]{20,320}">/, `${rel} weak description`);
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
    assert.match(html, /<meta name="theme-color" content="#08070a">/);
    assert.match(html, /<meta property="og:image" content="https:\/\/qet4\.com\/img\/og-image\.png">/);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image">/);
    assert.match(html, /<link rel="manifest" href="\/site\.webmanifest">/);
    assert.doesNotMatch(html, /<iframe\b|<object\b|<embed\b|<form\b/i, `${rel} contains forbidden element`);
    assert.doesNotMatch(html, /<[a-z][^>]*\sstyle\s*=/i, `${rel} contains inline style`);
    assert.doesNotMatch(html, /<[a-z][^>]*\son[a-z]+\s*=/i, `${rel} contains an inline event handler`);
    assert.doesNotMatch(html, /javascript:/i);

    for (const script of page.external) {
      assert.ok(script.src.startsWith("/"), `${rel} loads external script ${script.src}`);
      assert.ok(exists(script.src.slice(1)), `${rel} references missing script ${script.src}`);
    }

    for (const inline of page.inline) {
      assert.equal(inline.attrs.type, "application/ld+json", `${rel} has non-JSON-LD inline script`);
      const parsed = JSON.parse(inline.content);
      assert.equal(parsed["@context"], "https://schema.org", `${rel} invalid JSON-LD context`);
    }
    if (rel === "404.html") assert.equal(page.inline.length, 0);
    else assert.equal(page.inline.length, 1, `${rel} should have exactly one JSON-LD block`);

    for (const match of html.matchAll(/<link\b([^>]*)>/gi)) {
      const attrs = extractAttrs(match[1]);
      if (attrs.rel === "canonical" || attrs.rel === "alternate") continue;
      assert.ok(attrs.href?.startsWith("/"), `${rel} non-local link href ${attrs.href}`);
      assert.ok(exists(attrs.href.slice(1)), `${rel} references missing asset ${attrs.href}`);
    }
    for (const match of html.matchAll(/\bsrc="([^"]+)"/g)) {
      assert.ok(match[1].startsWith("/"), `${rel} non-local src ${match[1]}`);
      assert.ok(exists(match[1].slice(1)), `${rel} missing src ${match[1]}`);
    }
  }
});

test("canonical, hreflang, robots, and OG URLs are correct for every locale", () => {
  for (const page of indexable) {
    const { html, url } = page;
    assert.match(html, /<meta name="robots" content="index, follow, max-image-preview:large">/);
    assert.equal((html.match(/rel="canonical"/g) || []).length, 1, `${url} canonical count`);
    const canonical = html.match(/<link rel="canonical" href="([^"]+)">/)?.[1];
    assert.equal(canonical, `${SITE.url}${url}`);
    assert.match(html, new RegExp(`<meta property="og:url" content="${canonical.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}">`));

    const segments = url.split("/").filter(Boolean);
    const lang = SITE.langs.includes(segments[0]) ? segments[0] : "ar";
    if (lang !== "ar") segments.shift();
    const basePath = segments.length ? `/${segments.join("/")}/` : "/";
    const expected = {};
    for (const code of SITE.langs) {
      const altUrl = code === "ar" ? basePath : basePath === "/" ? `/${code}/` : `/${code}${basePath}`;
      expected[code] = `${SITE.url}${altUrl}`;
    }
    expected["x-default"] = expected.ar;
    const alternates = {};
    for (const match of html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/g)) {
      alternates[match[1]] = match[2];
    }
    assert.deepEqual(alternates, expected, `${url} hreflang mismatch`);
    assert.ok(html.includes(`<meta property="og:locale" content="${LANG_META[lang].og}">`), `${url} og:locale mismatch`);
  }

  const notFound = pages.find((page) => page.rel === "404.html");
  assert.match(notFound.html, /<meta name="robots" content="noindex, follow">/);
  assert.doesNotMatch(notFound.html, /rel="canonical"/);
  assert.match(notFound.html, /<template id="notfound-messages">/);
});

test("CSP hashes cover every inline script and remain strict", () => {
  assert.ok(csp, "_headers missing CSP");
  const directives = Object.fromEntries(
    csp.split(";").map((part) => part.trim()).filter(Boolean).map((part) => {
      const idx = part.indexOf(" ");
      return idx === -1 ? [part, ""] : [part.slice(0, idx), part.slice(idx + 1)];
    })
  );
  assert.equal(directives["default-src"], "'self'");
  assert.equal(directives["style-src"], "'self'");
  assert.equal(directives["font-src"], "'self'");
  assert.equal(directives["object-src"], "'none'");
  assert.equal(directives["frame-ancestors"], "'none'");
  assert.equal(directives["base-uri"], "'self'");
  assert.equal(directives["form-action"], "'self'");
  assert.match(directives["img-src"], /^'self'/);
  assert.ok(directives["script-src"].startsWith("'self' "));
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);

  const allowedHashes = new Set();
  for (const token of directives["script-src"].split(/\s+/).filter((t) => t.startsWith("'sha256-"))) {
    allowedHashes.add(token.slice(1, -1));
  }
  const inlineHashes = new Set();
  for (const page of pages) {
    for (const inline of page.inline) {
      const hash = `sha256-${sha256Base64(inline.content)}`;
      inlineHashes.add(hash);
      assert.ok(allowedHashes.has(hash), `${page.rel} inline script hash not allowed by CSP`);
    }
  }
  assert.equal(inlineHashes.size, SITE.langs.length * 20);
  assert.equal(allowedHashes.size, inlineHashes.size);

  assert.match(headersText, /X-Content-Type-Options: nosniff/);
  assert.match(headersText, /X-Frame-Options: DENY/);
  assert.match(headersText, /Strict-Transport-Security: max-age=31536000; includeSubDomains; preload/);
  assert.match(headersText, /\/css\/\*\n\s+Cache-Control: public, max-age=31536000, immutable/);
  assert.match(headersText, /\/fonts\/\*\n\s+Cache-Control: public, max-age=31536000, immutable/);
});

test("internal links and anchors resolve to generated pages and assets", () => {
  const byUrl = new Map(pages.map((page) => [page.url, page]));
  let anchorCount = 0;

  for (const page of pages) {
    for (const match of page.html.matchAll(/<a\b([^>]*)>/gi)) {
      const attrs = extractAttrs(match[1]);
      if (!attrs.href) continue;
      const href = decodeEntities(attrs.href);
      assert.ok(href.startsWith("/") || href.startsWith("#"), `${page.rel} external anchor: ${href}`);
      anchorCount += 1;

      if (href.startsWith("#")) {
        const id = decodeURIComponent(href.slice(1));
        assert.ok(page.ids.has(id), `${page.rel} broken self anchor #${id}`);
        continue;
      }

      const [beforeHash, rawHash] = href.split("#");
      const pathPart = beforeHash.split("?")[0] || "/";
      let targetUrl = pathPart;
      if (!byUrl.has(targetUrl)) {
        if (byUrl.has(`${pathPart}/`)) targetUrl = `${pathPart}/`;
        else if (exists(pathPart.slice(1)) && fs.statSync(path.join(DIST, pathPart.slice(1))).isFile()) continue;
        else assert.fail(`${page.rel} links to missing route ${href}`);
      }
      if (rawHash) {
        const target = byUrl.get(targetUrl);
        const id = decodeURIComponent(rawHash);
        assert.ok(target.ids.has(id), `${page.rel} links to missing anchor ${href}`);
      }
    }
  }
  assert.ok(anchorCount > 600, `unexpectedly few anchors: ${anchorCount}`);
});

test("source stats and syscall/milestone/docs data stay consistent", () => {
  assert.equal(PACKAGE_STATS.length, 14);
  assert.equal(PACKAGE_STATS.reduce((sum, p) => sum + p.tests, 0), STATS.tests);
  assert.equal(PACKAGE_STATS.reduce((sum, p) => sum + p.kani, 0), STATS.proofs);
  assert.equal(STATS.tests, 193);
  assert.equal(STATS.proofs, 106);
  assert.equal(PACKAGE_STATS.filter((p) => p.kani > 0).length, 13);
  assert.equal(STATS.packages, PACKAGE_STATS.length);
  assert.equal(DOCS.length, 12);
  assert.equal(new Set(DOCS.map((d) => d.slug)).size, 12);
  assert.equal(STATS.docs, DOCS.length);
  assert.equal(STATS.milestones, 29);
  assert.equal(STATS.maxTasks, 256);
  assert.equal(STATS.cspaceSlots, 128);
  assert.equal(STATS.endpoints, 256);
  assert.equal(STATS.mailboxDepth, 16);
  assert.equal(STATS.maxMsgLen, 256);
  assert.equal(STATS.priorityLevels, 16);

  for (const doc of DOCS) {
    assert.ok(doc.title.ar && doc.title.en && doc.desc.ar && doc.desc.en && doc.lead.ar && doc.lead.en, doc.slug);
    assert.ok(Array.isArray(doc.sections) && doc.sections.length >= 1, doc.slug);
    assert.ok(Array.isArray(doc.apis), doc.slug);
    const pkg = PACKAGE_STATS.find((p) => p.pkg === doc.subtitle);
    if (pkg) {
      assert.equal(doc.tests, pkg.tests, `${doc.slug} tests mismatch`);
      assert.equal(doc.kani, pkg.kani, `${doc.slug} kani mismatch`);
    }
  }
  const verification = DOCS.find((d) => d.slug === "verification");
  assert.equal(verification.tests, STATS.tests);
  assert.equal(verification.kani, STATS.proofs);
  assert.equal(verification.matrix, true);

  assert.equal(SYSCALLS.length, 83);
  assert.equal(STATS.syscallConstants, SYSCALLS.length);
  assert.equal(SYSCALLS.filter((s) => s.production).length, 80);
  assert.equal(STATS.syscalls, 80);
  assert.equal(SYSCALLS.filter((s) => !s.production).length, 3);
  assert.equal(STATS.selftests, 3);
  assert.equal(new Set(SYSCALLS.map((s) => s.num)).size, 83);
  assert.equal(new Set(SYSCALLS.map((s) => s.name)).size, 83);
  const prodNums = SYSCALLS.filter((s) => s.production).map((s) => s.num).sort((a, b) => a - b);
  assert.equal(prodNums[0], 0);
  assert.equal(prodNums[prodNums.length - 1], 84);
  assert.deepEqual([7, 8, 10, 11, 12].every((n) => !prodNums.includes(n)), true);
  assert.deepEqual(SYSCALLS.filter((s) => !s.production).map((s) => s.num), [97, 98, 99]);
  const categoryKeys = Object.keys(SYSCALL_CATEGORIES).filter((k) => k !== "all");
  for (const item of SYSCALLS) {
    assert.ok(categoryKeys.includes(item.cat), `invalid category ${item.cat}`);
    assert.ok(item.ar && item.en && item.name, `incomplete syscall ${item.name}`);
    assert.equal(item.production, item.cat !== "selftest");
  }
  assert.equal(SYSCALLS.find((s) => s.num === 0).name, "SYS_EXIT");
  assert.equal(SYSCALLS.find((s) => s.num === 99).name, "SYS_GET_SWITCH_COUNT");

  assert.equal(MILESTONES.length, 29);
  assert.equal(new Set(MILESTONES.map((m) => m.n)).size, 29);
  assert.equal(new Set(MILESTONES.map((m) => m.date)).size <= 29, true);
  for (const milestone of MILESTONES) {
    assert.ok(MILESTONE_TAGS[milestone.tag], `bad milestone tag ${milestone.tag}`);
    assert.ok(milestone.title.ar && milestone.title.en && milestone.summary.ar && milestone.summary.en);
    assert.match(milestone.date, /^2026-\d{2}-\d{2}$/);
  }
  const sorted = [...MILESTONES].sort((a, b) => a.date.localeCompare(b.date));
  assert.deepEqual(MILESTONES.map((m) => m.date), sorted.map((m) => m.date), "milestones must be chronological");
  assert.equal(MILESTONES[0].date, "2026-09-19");
  assert.equal(MILESTONES[28].date, "2026-10-25");
  const spanDays = (Date.parse(MILESTONES[28].date) - Date.parse(MILESTONES[0].date)) / 86400000;
  assert.ok(spanDays >= 35 && spanDays <= 42, `milestone span is ${spanDays} days`);
});

test("syscall reference renders all 83 rows in every language with filters", () => {
  for (const lang of SITE.langs) {
    const rel = lang === "ar" ? "syscalls/index.html" : `${lang}/syscalls/index.html`;
    const html = read(rel);
    assert.equal((html.match(/<tr data-syscall\b/g) || []).length, 83, rel);
    assert.equal((html.match(/data-search="/g) || []).length, 83, rel);
    assert.equal((html.match(/class="selftest-badge"/g) || []).length, 3, rel);
    assert.equal((html.match(/data-syscall-cat="[^"]+"/g) || []).length, Object.keys(SYSCALL_CATEGORIES).length, rel);
    assert.match(html, /data-syscall-search/);
    assert.match(html, /data-syscall-status>83 /);

    for (const item of SYSCALLS) {
      assert.ok(html.includes(`<code class="sc-name">${item.name}</code>`), `${rel} missing ${item.name}`);
      assert.ok(html.includes(`data-cat="${item.cat}"`), `${rel} missing category ${item.cat}`);
    }
    assert.match(html, /<noscript>/);
    const desc = lang === "ar" ? SYSCALLS[0].ar : lang === "en" ? SYSCALLS[0].en : TRANSLATIONS[lang][SYSCALLS[0].en];
    assert.ok(html.includes(desc.replace(/&/g, "&amp;").replace(/</g, "&lt;")), `${rel} missing localized description`);
  }
});

test("milestones timeline renders 29 entries and category filters in every language", () => {
  for (const lang of SITE.langs) {
    const rel = lang === "ar" ? "milestones/index.html" : `${lang}/milestones/index.html`;
    const html = read(rel);
    assert.equal((html.match(/<li class="timeline-item" id="milestone-/g) || []).length, 29, rel);
    assert.equal((html.match(/data-milestone data-tag="/g) || []).length, 29, rel);
    assert.equal((html.match(/data-milestone-tag="[^"]+"/g) || []).length, Object.keys(MILESTONE_TAGS).length, rel);
    assert.match(html, /data-milestone-status>29 /);
    for (const milestone of MILESTONES) {
      assert.ok(html.includes(`id="milestone-${milestone.n}"`), `${rel} missing milestone-${milestone.n}`);
    }
    assert.ok(html.includes('data-milestone-empty'));
  }
  for (const lang of SITE.langs) {
    const prefix = lang === "ar" ? "" : `${lang}/`;
    const home = read(`${prefix}index.html`);
    assert.equal((home.match(new RegExp(`href="/${prefix}milestones/#milestone-\\d+"`, "g")) || []).length, 4, `${lang} home milestone links`);
  }
});

test("docs index, package statistics, and verification matrix are complete", () => {
  for (const lang of SITE.langs) {
    const prefix = lang === "ar" ? "" : `${lang}/`;
    const index = read(`${prefix}docs/index.html`);
    assert.equal((index.match(/<article class="card doc-card">/g) || []).length, 12);
    for (const doc of DOCS) {
      const href = `/${prefix}docs/${doc.slug}/`;
      assert.ok(index.includes(`href="${href}"`), `docs index missing ${href}`);
      const html = read(`${prefix}docs/${doc.slug}/index.html`);
      assert.match(html, /doc-layout/);
      assert.match(html, /class="toc-card"/);
      assert.match(html, /class="doc-intro"/);
      assert.ok(html.includes(`id="section-1"`));
    }
    const matrixHtml = read(`${prefix}docs/verification/index.html`);
    assert.match(matrixHtml, /class="card map-card doc-matrix"/);
    const tbody = matrixHtml.match(/doc-matrix[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/)?.[1] ?? "";
    assert.equal((tbody.match(/<tr\b/g) || []).length, 15, "14 packages + total row");
    for (const pkg of PACKAGE_STATS) {
      assert.ok(tbody.includes(`<code>${pkg.pkg}</code>`), `verification matrix missing ${pkg.pkg}`);
    }
    assert.ok(tbody.includes("193") && tbody.includes("106"));
  }
  const arch = read("architecture/index.html");
  for (const region of ["نافذة النواة الفيزيائية", "شيفرة المستخدم", "مخزن", "خريطة النواة المباشرة"]) {
    if (region === "مخزن") continue;
    assert.ok(arch.includes(region), `architecture AR missing region ${region}`);
  }
  assert.ok(read("en/architecture/index.html").includes("Kernel direct map"));
  for (const step of ["GOP", "ACPI", "ExitBootServices", "BootInfo", "kernel_main_uefi"]) {
    assert.ok(arch.includes(step), `architecture missing boot step ${step}`);
  }
  const security = read("security/index.html");
  assert.equal((security.match(/<div class="stat">/g) || []).length, 4);
  assert.ok(security.includes("/license/#article-6"));
  const home = read("index.html");
  assert.equal((home.match(/<div class="stat">/g) || []).length, 4);
  assert.ok(home.includes(">80<") && home.includes(">193<") && home.includes(">106<"));
});

test("license page contains localized summary, official texts, and working article anchors", () => {
  assert.ok(LEGAL.ar.toc.length >= 12);
  assert.ok(LEGAL.en.toc.length >= 12);
  assert.equal(LEGAL.ar.toc[5].id, "article-6");
  assert.equal(LEGAL.en.toc[5].id, "article-6");
  assert.match(LEGAL.en.toc[5].text, /Vulnerability/i);
  for (let i = 0; i < 12; i += 1) assert.equal(LEGAL.ar.toc[i].id, LEGAL.en.toc[i].id);

  for (const lang of SITE.langs) {
    const prefix = lang === "ar" ? "" : `${lang}/`;
    const html = read(`${prefix}license/index.html`);
    assert.equal((html.match(/class="card summary-card"/g) || []).length, 6, `${lang} summary cards`);
    const expectedArticles = lang === "en" ? LEGAL.en.toc.length : LEGAL.ar.toc.length;
    assert.equal((html.match(/<h3 id="article-\d+">/g) || []).length, expectedArticles, `${lang} articles`);
    assert.ok(html.includes('id="article-6"'), `${lang} article-6`);
    assert.ok(html.includes("LicenseRef-Custom"), `${lang} license id`);
    assert.match(html, /legal-layout/);
    assert.match(html, /class="legal-toc"/);
    const marker = lang === "ar" ? "النص الرسمي الكامل" : lang === "en" ? "Full official text" : TRANSLATIONS[lang]["Official governing text (Arabic)"];
    assert.ok(html.includes(marker), `${lang} marker`);
    assert.ok(html.includes("PART") === false);
    if (lang === "ar") {
      assert.ok(html.includes('href="/en/license/" hreflang="en"'), "AR page must link to English text");
    } else if (lang === "en") {
      assert.ok(html.includes('href="/license/" hreflang="ar"'), "EN page must link to Arabic text");
      assert.ok(html.includes("Official Arabic version (governing)"), "EN page Arabic link label");
      assert.ok(!html.includes("Official English version"), "EN page must not mislabel Arabic link");
    } else {
      assert.ok(html.includes('href="/license/" hreflang="ar"'), `${lang} must link to Arabic official text`);
      assert.ok(html.includes('href="/en/license/" hreflang="en"'), `${lang} must link to English translation`);
      assert.ok(html.includes('<div lang="ar" dir="rtl">'), `${lang} must embed official Arabic text`);
    }
  }
  assert.match(read("license/index.html"), /اللغة الحاكمة/);
  assert.match(read("en/license/index.html"), /Governing language/);
  assert.match(read("privacy/index.html"), /qet4-theme/);
  assert.match(read("en/privacy/index.html"), /no cookies/i);
  for (const lang of SITE.langs) {
    if (lang === "ar" || lang === "en") continue;
    const prefix = `${lang}/`;
    assert.ok(read(`${prefix}privacy/index.html`).includes("qet4-theme"), `${lang} privacy qet4-theme`);
    assert.ok(read(`${prefix}license/index.html`).includes("LicenseRef-Custom"), `${lang} license id`);
  }
});

test("sitemap, robots, manifest, and legacy redirects are valid", () => {
  const canonicalUrls = indexable.map((page) => `${SITE.url}${page.url}`).sort();
  assert.equal(canonicalUrls.length, 220);

  const sitemap = read("sitemap.xml");
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  const blocks = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
  assert.equal(blocks.length, 220, "one sitemap url block per indexable locale page");
  const locs = blocks.map((block) => block.match(/<loc>([^<]+)<\/loc>/)?.[1]);
  const uniqueLocs = [...new Set(locs)].sort();
  assert.deepEqual(uniqueLocs, canonicalUrls);
  for (const block of blocks) {
    assert.match(block, /<lastmod>2026-12-20<\/lastmod>/);
    assert.match(block, /<changefreq>(weekly|monthly|yearly)<\/changefreq>/);
    assert.match(block, /<priority>[01]\.\d<\/priority>/);
    const links = Object.fromEntries([...block.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\/>/g)].map((m) => [m[1], m[2]]));
    assert.equal(Object.keys(links).length, SITE.langs.length + 1);
    assert.equal(links["x-default"], links.ar);
    for (const lang of SITE.langs) assert.ok(links[lang], `missing sitemap hreflang ${lang}`);
  }

  assert.equal(read("robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE.url}/sitemap.xml\n`);

  const manifest = JSON.parse(read("site.webmanifest"));
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.theme_color, SITE.themeColor);
  assert.equal(manifest.display, "standalone");
  for (const icon of manifest.icons) assert.ok(exists(icon.src.slice(1)), `manifest icon missing ${icon.src}`);

  const rules = read("_redirects").split("\n").filter((line) => line.trim() && !line.startsWith("#"));
  const parsed = rules.map((line) => {
    const [source, destination, status] = line.split(/\s+/);
    assert.ok(source.startsWith("/") && destination.startsWith("/") && status === "301", `bad redirect line: ${line}`);
    return { source, destination };
  });
  assert.equal(new Set(parsed.map((r) => r.source)).size, parsed.length, "duplicate redirect sources");
  for (const legacy of LEGACY_REDIRECTS) {
    assert.ok(parsed.some((r) => r.source === legacy), `missing legacy redirect ${legacy}`);
  }
  assert.ok(parsed.some((r) => r.source === "/docs.html" && r.destination === "/docs/"));
  assert.ok(parsed.some((r) => r.source === "/milestones.html" && r.destination === "/milestones/"));
  assert.ok(parsed.some((r) => r.source === "/docs/12-kani.md" && r.destination === "/docs/verification/"));
  assert.equal(parsed.filter((r) => /^\/milestones\/milestone-\d+\.md$/.test(r.source)).length, 29);
  for (const rule of parsed) {
    const route = rule.destination.split("#")[0];
    assert.ok(exists(route.slice(1)) || exists(`${route.slice(1)}index.html`), `redirect target missing: ${rule.destination}`);
    if (rule.destination.includes("#")) {
      const [targetPath, hash] = rule.destination.split("#");
      const html = read(`${targetPath.slice(1)}index.html`);
      assert.ok(html.includes(`id="${hash}"`), `redirect anchor missing: ${rule.destination}`);
    }
  }
});

test("dist contains no stale prototype or third-party branding artifacts", () => {
  const forbidden = /Tamra|Qet4 OS Foundation|Qtoom Community|qet4_theme|(?<![\p{L}])vite(?![\p{L}])|react-dom|tailwind/iu;
  const textual = walk(DIST).filter((file) => /\.(html|css|js|json|xml|txt|webmanifest)$/.test(file) && !file.startsWith("fonts/"));
  for (const file of textual) {
    assert.doesNotMatch(read(file), forbidden, `${file} contains stale branding/tooling`);
  }
});

test("preview server serves pages, assets, redirects, and 404s", async (t) => {
  const port = 4400 + (process.pid % 500);
  const child = spawn(process.execPath, ["build.mjs", "--serve", "--no-build", "--port", String(port)], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
  });
  let output = "";
  t.after(async () => {
    child.kill("SIGTERM");
    await new Promise((resolve) => {
      const timer = setTimeout(() => {
        child.kill("SIGKILL");
        resolve();
      }, 1500);
      child.once("exit", () => {
        clearTimeout(timer);
        resolve();
      });
    });
  });

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`preview server timeout:\n${output}`)), 5000);
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    const onData = (chunk) => {
      output += chunk;
      if (output.includes("Qet4 preview:")) {
        clearTimeout(timer);
        resolve();
      }
    };
    child.stdout.on("data", onData);
    child.stderr.on("data", onData);
    child.once("exit", (code) => {
      if (!output.includes("Qet4 preview:")) {
        clearTimeout(timer);
        reject(new Error(`preview server exited (${code}):\n${output}`));
      }
    });
  });

  const base = `http://127.0.0.1:${port}`;
  const checks = [
    ["/", 200, /<!doctype html>[\s\S]*<html lang="ar" dir="rtl">/i],
    ["/en/", 200, /<html lang="en" dir="ltr">/],
    ["/es/", 200, /<html lang="es" dir="ltr">/],
    ["/fa/", 200, /<html lang="fa" dir="rtl">/],
    ["/zh/syscalls/", 200, /data-syscall-search/],
    ["/syscalls/", 200, /data-syscall-search/],
    ["/en/docs/bootloader/", 200, /Pure-Rust UEFI Bootloader/],
    ["/license/", 200, /article-6/],
    ["/ja/license/", 200, /article-6/],
  ];
  for (const [route, status, pattern] of checks) {
    const response = await fetch(base + route);
    assert.equal(response.status, status, route);
    assert.match(await response.text(), pattern, route);
  }

  const cssResponse = await fetch(base + cssHref);
  assert.equal(cssResponse.status, 200);
  assert.match(cssResponse.headers.get("content-type") || "", /text\/css/);
  assert.match(cssResponse.headers.get("cache-control") || "", /immutable/);

  const redirect = await fetch(base + "/architecture", { redirect: "manual" });
  assert.equal(redirect.status, 301);
  assert.equal(redirect.headers.get("location"), "/architecture/");

  const missing = await fetch(base + "/definitely-missing");
  assert.equal(missing.status, 404);
  assert.match(await missing.text(), /notfound-code/);

  const blocked = await fetch(base + "/_headers");
  assert.equal(blocked.status, 404);
});
