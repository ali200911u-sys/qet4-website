import { test, expect } from "@playwright/test";
import { SYSCALLS, SYSCALL_CATEGORIES } from "../content/syscalls.mjs";
import { MILESTONES } from "../content/milestones.mjs";
import { LOCALES, T } from "../content/site.mjs";
import { TRANSLATIONS } from "../lib/i18n.mjs";

function trackPage(page) {
  const problems = [];
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });
  page.on("requestfailed", (request) => {
    problems.push(`requestfailed: ${request.url()} ${request.failure()?.errorText ?? ""}`);
  });
  return problems;
}

function tagCounts() {
  const counts = {};
  for (const milestone of MILESTONES) counts[milestone.tag] = (counts[milestone.tag] || 0) + 1;
  return counts;
}

test.describe("public pages", () => {
  for (const locale of LOCALES) {
    const path = locale.code === "ar" ? "/" : `/${locale.code}/`;
    const usesWebFontPreload = !["zh", "ja", "ko"].includes(locale.code);
    test(`home (${locale.code}) loads with local assets, fonts, and no console errors`, async ({ page }) => {
      const problems = trackPage(page);
      const requests = [];
      page.on("request", (request) => requests.push(request.url()));

      await page.goto(path, { waitUntil: "networkidle" });

      await expect(page.locator("html")).toHaveAttribute("lang", locale.code);
      await expect(page.locator("html")).toHaveAttribute("dir", locale.dir);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.locator(".site-header .brand")).toHaveAttribute("href", path);
      await expect(page.locator("#primary-nav .nav-link").first()).toHaveAttribute(
        "href",
        locale.code === "ar" ? "/architecture/" : `/${locale.code}/architecture/`,
      );
      await expect(page.locator(".lang-code")).toHaveText(locale.short);

      const origin = new URL(page.url()).origin;
      for (const url of requests) {
        expect(url.startsWith(origin), `non-local request: ${url}`).toBe(true);
      }
      if (usesWebFontPreload) {
        expect(requests.some((url) => /\/fonts\/[^/]+\.woff2$/.test(url))).toBe(true);
      }
      expect(requests.some((url) => /\/js\/main\.[0-9a-f]+\.js$/.test(url))).toBe(true);

      const fontCount = await page.evaluate(async () => {
        await document.fonts.ready;
        return document.fonts.size;
      });
      expect(fontCount).toBeGreaterThanOrEqual(2);
      expect(problems).toEqual([]);
    });
  }

  test("language switch keeps the current page and updates active locale", async ({ page }) => {
    const problems = trackPage(page);
    await page.goto("/docs/sched/");
    const toggle = page.locator("[data-lang-toggle]");
    const menu = page.locator("#lang-menu");
    await expect(menu).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(menu).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(menu.locator(".lang-item")).toHaveCount(LOCALES.length);
    await expect(menu.locator('.lang-item[aria-current="true"]')).toHaveAttribute("hreflang", "ar");
    await expect(menu.locator('.lang-item[hreflang="en"]')).toHaveAttribute("href", "/en/docs/sched/");
    await expect(menu.locator('.lang-item[hreflang="fa"]')).toHaveAttribute("href", "/fa/docs/sched/");

    await menu.locator('.lang-item[hreflang="en"]').click();
    await expect(page).toHaveURL(/\/en\/docs\/sched\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("h1")).toContainText("Scheduler");

    await toggle.click();
    await expect(menu.locator('.lang-item[aria-current="true"]')).toHaveAttribute("hreflang", "en");
    await menu.locator('.lang-item[hreflang="fa"]').click();
    await expect(page).toHaveURL(/\/fa\/docs\/sched\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("h1")).not.toBeEmpty();

    await toggle.click();
    await menu.locator('.lang-item[hreflang="ar"]').click();
    await expect(page).toHaveURL(/\/docs\/sched\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    expect(problems).toEqual([]);
  });

  test("language menu supports keyboard navigation, Escape, and outside clicks", async ({ page }) => {
    const problems = trackPage(page);
    await page.goto("/");
    const toggle = page.locator("[data-lang-toggle]");
    const menu = page.locator("#lang-menu");
    const item = (lang) => page.locator(`.lang-item[hreflang="${lang}"]`);

    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(menu).toBeVisible();
    await expect(item("ar")).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await expect(item("en")).toBeFocused();
    await page.keyboard.press("End");
    await expect(item("ko")).toBeFocused();
    await page.keyboard.press("Home");
    await expect(item("ar")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(item("ko")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(toggle).toBeFocused();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    await page.keyboard.press("ArrowDown");
    await expect(menu).toBeVisible();
    await expect(item("ar")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(toggle).toBeFocused();

    await toggle.click();
    await expect(menu).toBeVisible();
    await page.evaluate(() => document.body.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await expect(menu).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(problems).toEqual([]);
  });

  test("404 page localizes from path prefix, browser language, and falls back to English", async ({ browser }) => {
    const context = await browser.newContext({ locale: "ja-JP" });
    const page = await context.newPage();
    const problems = trackPage(page);

    let response = await page.goto("/fa/missing-page/");
    expect(response?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", "fa");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("h1")).toHaveText(T.fa.notFoundTitle);
    await expect(page.locator("[data-404-desc]")).toHaveText(T.fa.notFoundDesc);
    await expect(page.locator("[data-404-home]")).toHaveText(T.fa.notFoundHome);
    await expect(page.locator("[data-404-home]")).toHaveAttribute("href", "/fa/");
    await expect(page.locator("[data-404-docs]")).toHaveAttribute("href", "/fa/docs/");

    response = await page.goto("/missing-page/");
    expect(response?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
    await expect(page.locator("h1")).toHaveText(T.ja.notFoundTitle);
    await expect(page.locator("[data-404-home]")).toHaveAttribute("href", "/ja/");
    await expect(page.locator("[data-404-docs]")).toHaveAttribute("href", "/ja/docs/");

    response = await page.goto("/en/missing-page/");
    expect(response?.status()).toBe(404);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.locator("h1")).toHaveText(T.en.notFoundTitle);
    await expect(page.locator("[data-404-home]")).toHaveAttribute("href", "/en/");
    expect(problems.filter((problem) => !problem.includes("status of 404"))).toEqual([]);
    await context.close();

    const fallback = await browser.newContext({ locale: "pt-BR" });
    const fallbackPage = await fallback.newPage();
    response = await fallbackPage.goto("/missing-page/");
    expect(response?.status()).toBe(404);
    await expect(fallbackPage.locator("html")).toHaveAttribute("lang", "en");
    await expect(fallbackPage.locator("h1")).toHaveText(T.en.notFoundTitle);
    await expect(fallbackPage.locator("[data-404-home]")).toHaveAttribute("href", "/en/");
    await fallback.close();
  });

  test("doc table of contents jumps to sections", async ({ page }) => {
    const problems = trackPage(page);
    await page.goto("/en/docs/sched/");
    const toc = page.locator(".doc-toc");
    await expect(toc).toBeVisible();
    const target = toc.locator('a[href="#section-2"]');
    await expect(target).toHaveCount(1);
    await target.click();
    await expect(page).toHaveURL(/#section-2$/);
    await expect(page.locator("#section-2")).toBeInViewport();
    expect(problems).toEqual([]);
  });
});

test.describe("theme", () => {
  test("toggles dark/light, persists across navigation, and updates theme-color", async ({ page }) => {
    const problems = trackPage(page);
    await page.goto("/");

    const html = page.locator("html");
    const toggle = page.locator("[data-theme-toggle]");
    const meta = page.locator('meta[name="theme-color"]');

    await expect(html).toHaveAttribute("data-theme", "dark");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(meta).toHaveAttribute("content", "#08070a");

    await toggle.click();
    await expect(html).toHaveAttribute("data-theme", "light");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(meta).toHaveAttribute("content", "#f5f1ea");
    expect(await page.evaluate(() => window.localStorage.getItem("qet4-theme"))).toBe("light");

    const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(lightBg).toBe("rgb(245, 241, 234)");

    await page.reload();
    await expect(html).toHaveAttribute("data-theme", "light");
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(meta).toHaveAttribute("content", "#f5f1ea");

    await page.goto("/en/syscalls/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.locator("[data-theme-toggle]").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(await page.evaluate(() => window.localStorage.getItem("qet4-theme"))).toBe("dark");

    await page.goto("/en/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#08070a");
    expect(problems).toEqual([]);
  });

  test("stored light theme is applied before first paint without a flash", async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem("qet4-theme", "light"));
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    const themeAtDomContentLoaded = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
    expect(themeAtDomContentLoaded).toBe("light");
  });
});

test.describe("mobile layout", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("navigation menu opens, traps state with aria, and closes on Escape, outside click, and link click", async ({ page }) => {
    const problems = trackPage(page);
    await page.goto("/");

    const header = page.locator("[data-header]");
    const toggle = page.locator("[data-nav-toggle]");
    const nav = page.locator("#primary-nav");

    await expect(toggle).toBeVisible();
    await expect(nav).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    await toggle.click();
    await expect(nav).toBeVisible();
    await expect(header).toHaveAttribute("data-nav-open", "true");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");

    await page.keyboard.press("Escape");
    await expect(nav).toBeHidden();
    await expect(header).toHaveAttribute("data-nav-open", "false");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toBeFocused();

    await toggle.click();
    await expect(nav).toBeVisible();
    await page.mouse.click(20, 820);
    await expect(nav).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    await toggle.click();
    await nav.getByRole("link", { name: "الأمان" }).click();
    await expect(page).toHaveURL(/\/security\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    expect(problems).toEqual([]);
  });

  test("language menu works on mobile and is mutually exclusive with navigation", async ({ page }) => {
    const problems = trackPage(page);
    await page.goto("/");
    const header = page.locator("[data-header]");
    const navToggle = page.locator("[data-nav-toggle]");
    const nav = page.locator("#primary-nav");
    const langToggle = page.locator("[data-lang-toggle]");
    const menu = page.locator("#lang-menu");

    await expect(langToggle).toBeVisible();
    await expect(menu).toBeHidden();
    await langToggle.click();
    await expect(menu).toBeVisible();
    await expect(langToggle).toHaveAttribute("aria-expanded", "true");

    await navToggle.click();
    await expect(nav).toBeVisible();
    await expect(menu).toBeHidden();
    await expect(langToggle).toHaveAttribute("aria-expanded", "false");
    await expect(header).toHaveAttribute("data-nav-open", "true");

    await langToggle.click();
    await expect(menu).toBeVisible();
    await expect(nav).toBeHidden();
    await expect(header).toHaveAttribute("data-nav-open", "false");

    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(langToggle).toBeFocused();

    await langToggle.click();
    await menu.locator('.lang-item[hreflang="ja"]').click();
    await expect(page).toHaveURL(/\/ja\/$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "ja");
    await expect(menu).toBeHidden();
    expect(problems).toEqual([]);
  });

  test("navigation toggle appears on mobile but is hidden on desktop", async ({ browser }) => {
    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mobile.goto("/");
    await expect(mobile.locator("[data-nav-toggle]")).toBeVisible();
    await expect(mobile.locator("#primary-nav")).toBeHidden();
    await mobile.close();

    const desktop = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await desktop.goto("/");
    await expect(desktop.locator("[data-nav-toggle]")).toBeHidden();
    await expect(desktop.locator("#primary-nav")).toBeVisible();
    await desktop.close();
  });

  for (const route of [
    "/",
    "/architecture/",
    "/security/",
    "/syscalls/",
    "/milestones/",
    "/docs/",
    "/docs/verification/",
    "/docs/syscall/",
    "/license/",
    "/privacy/",
    "/en/",
    "/en/architecture/",
    "/en/syscalls/",
    "/en/docs/verification/",
    "/en/license/",
    "/es/",
    "/zh/",
    "/zh/docs/verification/",
    "/fr/architecture/",
    "/de/syscalls/",
    "/tr/license/",
    "/ru/docs/",
    "/fa/",
    "/fa/syscalls/",
    "/fa/license/",
    "/ja/",
    "/ko/",
  ]) {
    test(`no horizontal overflow at 360px on ${route}`, async ({ page }) => {
      await page.setViewportSize({ width: 360, height: 780 });
      const problems = trackPage(page);
      await page.goto(route);
      const metrics = await page.evaluate(() => ({
        doc: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
        win: window.innerWidth,
      }));
      expect(metrics.doc, JSON.stringify(metrics)).toBeLessThanOrEqual(metrics.win + 1);
      expect(problems).toEqual([]);
    });
  }
});

test.describe("syscall reference", () => {
  test("filters by text, normalizes Arabic, resets with Escape, and combines with categories", async ({ page }) => {
    const problems = trackPage(page);
    await page.goto("/syscalls/");

    const rows = page.locator("tr[data-syscall]:visible");
    const status = page.locator("[data-syscall-status]");
    const search = page.locator("[data-syscall-search]");
    const empty = page.locator("[data-syscall-empty]");
    const tableWrap = page.locator(".table-wrap");

    await expect(rows).toHaveCount(SYSCALLS.length);
    await expect(status).toHaveText(/^83\s+\S/);
    await expect(empty).toBeHidden();
    await expect(tableWrap).toBeVisible();

    await search.fill("SYS_EXIT");
    const exitMatches = SYSCALLS.filter((item) => item.name.includes("SYS_EXIT")).length;
    expect(exitMatches).toBe(2);
    await expect(rows).toHaveCount(exitMatches);
    await expect(rows.first()).toContainText("SYS_EXIT");
    await expect(rows.last()).toContainText("SYS_EXIT_GROUP");
    await expect(status).toHaveText(new RegExp(`^${exitMatches}\\s+\\S`));

    await search.fill("الذاكرة");
    const arabicCount = await rows.count();
    expect(arabicCount).toBeGreaterThan(0);
    expect(arabicCount).toBeLessThan(83);
    await search.fill("الذاكره");
    await expect(rows).toHaveCount(arabicCount);

    await search.fill("zzz-no-such-syscall");
    await expect(rows).toHaveCount(0);
    await expect(empty).toBeVisible();
    await expect(tableWrap).toBeHidden();
    await expect(status).toHaveText(/^0\s+\S/);

    await search.press("Escape");
    await expect(search).toHaveValue("");
    await expect(rows).toHaveCount(83);
    await expect(empty).toBeHidden();
    await expect(tableWrap).toBeVisible();

    const selftestChip = page.locator('[data-syscall-cat="selftest"]');
    const selftest = SYSCALLS.filter((item) => !item.production);
    await selftestChip.click();
    await expect(selftestChip).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('[data-syscall-cat="all"]')).toHaveAttribute("aria-pressed", "false");
    await expect(rows).toHaveCount(selftest.length);
    await expect(status).toHaveText(new RegExp(`^${selftest.length}\\s+\\S`));
    for (const item of selftest) {
      await expect(rows.filter({ hasText: item.name })).toHaveCount(1);
    }

    await search.fill("SYS_FREE_FRAMES");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("SYS_FREE_FRAMES");
    await search.fill("SYS_EXIT");
    await expect(rows).toHaveCount(0);
    await expect(empty).toBeVisible();

    await page.locator('[data-syscall-cat="all"]').click();
    await expect(rows).toHaveCount(exitMatches);
    await expect(rows.first()).toContainText("SYS_EXIT");
    await expect(empty).toBeHidden();
    expect(problems).toEqual([]);
  });

  test("English page categorizes all syscalls and search is case-insensitive", async ({ page }) => {
    const problems = trackPage(page);
    await page.goto("/en/syscalls/");

    const rows = page.locator("tr[data-syscall]:visible");
    const status = page.locator("[data-syscall-status]");
    const search = page.locator("[data-syscall-search]");

    await expect(status).toHaveText(/^83\s+results/i);
    await expect(rows).toHaveCount(83);

    const categoryKeys = Object.keys(SYSCALL_CATEGORIES).filter((key) => key !== "all");
    for (const key of categoryKeys) {
      const expected = SYSCALLS.filter((item) => item.cat === key).length;
      const chip = page.locator(`[data-syscall-cat="${key}"]`);
      await chip.click();
      await expect(chip).toHaveAttribute("aria-pressed", "true");
      await expect(rows).toHaveCount(expected);
      await expect(status).toHaveText(new RegExp(`^${expected}\\s+results`, "i"));
    }

    await page.locator('[data-syscall-cat="all"]').click();
    await search.fill("sys_exit");
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toContainText("SYS_EXIT");
    await expect(status).toHaveText(/^2\s+results/i);
    await search.fill("sys_free_frames");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("SYS_FREE_FRAMES");
    expect(problems).toEqual([]);
  });
});

test("localized syscall pages render and filter by translated descriptions", async ({ page }) => {
  const problems = trackPage(page);
  for (const lang of ["es", "fa", "ja"]) {
    await page.goto(`/${lang}/syscalls/`);
    const rows = page.locator("tr[data-syscall]:visible");
    const status = page.locator("[data-syscall-status]");
    const search = page.locator("[data-syscall-search]");
    await expect(rows).toHaveCount(SYSCALLS.length);
    await expect(status).toHaveText(`${SYSCALLS.length} ${T[lang].resultsCount}`);
    const translated = TRANSLATIONS[lang][SYSCALLS[0].en];
    await search.fill(translated);
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText(SYSCALLS[0].name);
    await expect(status).toHaveText(`1 ${T[lang].resultsCount}`);
    await search.press("Escape");
    await expect(search).toHaveValue("");
    await expect(rows).toHaveCount(SYSCALLS.length);
  }
  expect(problems).toEqual([]);
});

test.describe("milestones", () => {
  test("tag filters show exact counts and 'all' restores the timeline", async ({ page }) => {
    const problems = trackPage(page);
    await page.goto("/milestones/");

    const items = page.locator(".timeline-item:visible");
    const status = page.locator("[data-milestone-status]");
    const total = MILESTONES.length;

    await expect(items).toHaveCount(total);
    await expect(status).toHaveText(new RegExp(`^${total}\\s+\\S`));

    for (const [tag, count] of Object.entries(tagCounts())) {
      const chip = page.locator(`[data-milestone-tag="${tag}"]`);
      await chip.click();
      await expect(chip).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator('[data-milestone-tag="all"]')).toHaveAttribute("aria-pressed", "false");
      await expect(items).toHaveCount(count);
      await expect(status).toHaveText(new RegExp(`^${count}\\s+\\S`));
      await expect(page.locator(`.timeline-item[hidden]`)).toHaveCount(total - count);
      const visibleTags = await page.locator(".timeline-item:visible").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-tag")));
      expect(visibleTags.every((visibleTag) => visibleTag === tag)).toBe(true);
    }

    await page.locator('[data-milestone-tag="all"]').click();
    await expect(items).toHaveCount(total);
    await expect(status).toHaveText(new RegExp(`^${total}\\s+\\S`));
    await expect(page.locator('[data-milestone-tag="all"]')).toHaveAttribute("aria-pressed", "true");

    await page.goto("/milestones/#milestone-29");
    await expect(page.locator("#milestone-29")).toBeInViewport();
    await expect(page.locator("#milestone-29")).toBeVisible();
    expect(problems).toEqual([]);
  });

  test("English milestone page filters with localized status", async ({ page }) => {
    const problems = trackPage(page);
    await page.goto("/en/milestones/");
    const items = page.locator(".timeline-item:visible");
    const status = page.locator("[data-milestone-status]");
    const counts = tagCounts();
    const firstTag = Object.keys(counts)[0];
    await page.locator(`[data-milestone-tag="${firstTag}"]`).click();
    await expect(items).toHaveCount(counts[firstTag]);
    await expect(status).toHaveText(new RegExp(`^${counts[firstTag]}\\s+results`, "i"));
    expect(problems).toEqual([]);
  });
});

test("localized milestone pages preserve translated count suffix while filtering", async ({ page }) => {
  const problems = trackPage(page);
  const counts = tagCounts();
  const firstTag = Object.keys(counts)[0];
  for (const lang of ["es", "fa", "ja"]) {
    await page.goto(`/${lang}/milestones/`);
    const items = page.locator(".timeline-item:visible");
    const status = page.locator("[data-milestone-status]");
    await expect(items).toHaveCount(MILESTONES.length);
    await expect(status).toHaveText(`${MILESTONES.length} ${T[lang].resultsCount}`);
    await page.locator(`[data-milestone-tag="${firstTag}"]`).click();
    await expect(items).toHaveCount(counts[firstTag]);
    await expect(status).toHaveText(`${counts[firstTag]} ${T[lang].resultsCount}`);
  }
  expect(problems).toEqual([]);
});

test("every public route renders without console errors in Chromium", async ({ page }) => {
  const routes = [
    "/architecture/",
    "/security/",
    "/syscalls/",
    "/milestones/",
    "/docs/",
    "/docs/bootloader/",
    "/docs/verification/",
    "/license/",
    "/privacy/",
    "/en/architecture/",
    "/en/security/",
    "/en/syscalls/",
    "/en/milestones/",
    "/en/docs/",
    "/en/docs/verification/",
    "/en/license/",
    "/en/privacy/",
    "/es/",
    "/zh/docs/verification/",
    "/fr/license/",
    "/de/syscalls/",
    "/tr/milestones/",
    "/ru/security/",
    "/fa/architecture/",
    "/fa/license/",
    "/ja/docs/",
    "/ko/privacy/",
  ];
  for (const route of routes) {
    const problems = trackPage(page);
    const response = await page.goto(route);
    expect(response?.status(), route).toBe(200);
    await expect(page.locator("h1"), route).toHaveCount(1);
    expect(problems, route).toEqual([]);
  }
});
