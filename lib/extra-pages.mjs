import { SITE, T, STATS } from "../content/site.mjs";
import { SYSCALLS, SYSCALL_CATEGORIES } from "../content/syscalls.mjs";
import { MILESTONES, MILESTONE_TAGS } from "../content/milestones.mjs";
import { DOCS, PACKAGE_STATS } from "../content/docs.mjs";
import { esc, pick, formatDate } from "./util.mjs";
import { localize } from "./i18n.mjs";
import { icon } from "./icons.mjs";
import { breadcrumbs, pageHref, docHref } from "./layout.mjs";

const tr = (lang, ar, en) => localize(lang, ar, en);
const num = (n) => Number(n).toLocaleString("en-US");

function prefix(lang) {
  return lang === "ar" ? "" : `${lang}/`;
}

function hero(lang, { eyebrow, title, lede, crumbs = [] }) {
  const list = [{ label: T[lang].homeCrumb, href: pageHref(lang) }, ...crumbs];
  return `<section class="page-hero">
  <div class="container">
    ${breadcrumbs(lang, list)}
    <p class="eyebrow eyebrow-sm">${esc(eyebrow)}</p>
    <h1 class="page-title">${esc(title)}</h1>
    <p class="page-lede">${esc(lede)}</p>
  </div>
</section>`;
}

function sectionHead({ eyebrow, title, lede }) {
  return `<div class="section-head">
    <p class="eyebrow eyebrow-sm">${esc(eyebrow)}</p>
    <h2 class="section-title">${esc(title)}</h2>
    ${lede ? `<p class="section-lede">${esc(lede)}</p>` : ""}
  </div>`;
}

function linkCard({ iconName, title, text, href, link }) {
  return `<article class="card feature-card">
    <span class="card-icon">${icon(iconName, 22)}</span>
    <h3 class="card-title">${esc(title)}</h3>
    <p class="card-text">${esc(text)}</p>
    <a class="card-link" href="${href}">${esc(link)}${icon("arrow", 15, "dir-icon")}</a>
  </article>`;
}

export function startPage(lang) {
  const steps = [
    {
      iconName: "scale",
      title: tr(lang, "اقرأ الترخيص أولاً", "Read the license first"),
      text: tr(lang,
        "يسمح ترخيص Qet4 المخصص بالفحص البصري لأغراض الشفافية والمراجعة النظرية. النسخ والتنزيل والبناء والتشغيل وإعادة التوزيع والاستخدام التجاري تتطلب اتفاقاً منفصلاً مع كتوم.",
        "The Qet4 Custom License permits visual inspection for transparency and theoretical review. Copying, downloading, building, executing, redistribution, and commercial use require a separate agreement with Qtoom."),
      href: pageHref(lang, "license/"),
      link: T[lang].readLicense,
    },
    {
      iconName: "layers",
      title: tr(lang, "راجع المعمارية", "Review the architecture"),
      text: tr(lang,
        "تعرّف على كيفية ترابط المحمل والذاكرة والجدولة والقدرات قبل الانتقال إلى تفاصيل الكود.",
        "See how the bootloader, memory, scheduling, and capabilities fit together before looking at source-level details."),
      href: pageHref(lang, "architecture/"),
      link: tr(lang, "المعمارية", "Architecture"),
    },
    {
      iconName: "fingerprint",
      title: tr(lang, "تحقق من الأدلة", "Check the evidence"),
      text: tr(lang,
        "اقرأ كيف تُعدّ أرقام الموقع وما يغطيه نطاق التحقق وما لا يغطيه.",
        "Read how the website's figures are counted and what the verification scope does and does not cover."),
      href: pageHref(lang, "evidence/"),
      link: tr(lang, "الأدلة", "Evidence"),
    },
    {
      iconName: "shield",
      title: tr(lang, "اختر مسارك", "Choose a route"),
      text: tr(lang,
        "تواصل مع كتوم عبر قنواتها الرسمية للوصول التجاري أو الأكاديمي. يتطلب ترخيص البحث الأكاديمي طلباً رسمياً وفق المادة 3-3، وتتبع تقارير الأمان المادة 6.",
        "Contact Qtoom through its official channels for commercial or academic access. Academic research licenses require a formal request under Section 3-3; security reports follow Article 6."),
      href: pageHref(lang, "security/#disclosure"),
      link: tr(lang, "سياسة الإفصاح", "Disclosure policy"),
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: tr(lang, "البدء", "Getting Started"),
    description: tr(lang,
      "كيت4 متاح للفحص فقط وليس للتنزيل المفتوح. ابدأ بالترخيص ثم راجع المعمارية والأدلة ومسارات التواصل.",
      "Qet4 is available for inspection, not open download. Start with the license, then review architecture, evidence, and contact routes."),
    inLanguage: lang,
    mainEntityOfPage: `${SITE.url}${pageHref(lang, "start/")}`,
  };

  const lede = tr(lang,
    "كيت4 متاح للفحص وليس للتنزيل المفتوح. لا يوفّر هذا الموقع ثنائيات النواة ولا تعليمات البناء.",
    "Qet4 is source-available for inspection, not an open-source download. This site does not provide kernel binaries or build instructions.");

  const body = `
${hero(lang, {
  eyebrow: tr(lang, "البدء", "Getting Started"),
  title: tr(lang, "ابدأ بالترخيص.", "Start with the license."),
  lede,
  crumbs: [{ label: tr(lang, "البدء", "Getting Started") }],
})}

<section class="section section-tight">
  <div class="container">
    <div class="card-grid card-grid-4">
      ${steps.map((step) => linkCard(step)).join("")}
    </div>
    <div class="callout">
      <span class="callout-icon">${icon("scale", 22)}</span>
      <div>
        <h3>${esc(tr(lang, "حدود الترخيص", "License boundary"))}</h3>
        <p>${esc(tr(lang,
          "هذا الإرشاد معلوماتي فقط، وليس استشارة قانونية ولا منحاً للترخيص. النص العربي للترخيص هو النسخة الرسمية الحاكمة.",
          "This guidance is informational, not legal advice and not a license grant. The Arabic text of the license is the official governing version."))}</p>
      </div>
    </div>
    <div class="cta-row cta-center">
      <a class="btn btn-primary" href="${pageHref(lang, "license/")}">${esc(T[lang].readLicense)}${icon("arrow", 18, "dir-icon")}</a>
      <a class="btn btn-ghost" href="${pageHref(lang, "faq/")}">${esc(tr(lang, "الأسئلة الشائعة", "FAQ"))}</a>
    </div>
  </div>
</section>`;

  return {
    title: `${tr(lang, "البدء", "Getting Started")} — ${tr(lang, "كيت4", "Qet4")}`,
    description: lede,
    active: "start",
    jsonLd,
    type: "website",
    body,
  };
}

export function statusPage(lang) {
  const date = formatDate(SITE.sourceDate, lang);
  const lede = tr(lang,
    "تسجل هذه الصفحة لقطة المصدر العامة بتاريخ {date}. تصف محاور خارطة الطريق مجالات عمل وليست التزامات مؤرخة أو ضماناً لإصدارات مستقبلية.",
    "This page records the public source snapshot dated {date}. Roadmap themes describe areas of work, not dated commitments or guarantees of future releases.").replace("{date}", date);

  const themes = [
    [tr(lang, "تشديد الحدود", "Boundary hardening"),
      tr(lang,
        "مواصلة مراجعة حدود نداءات النظام وIPC والقدرات؛ لا توجد ميزة أو إصدار محدد معلن.",
        "Continue reviewing syscall, IPC, and capability boundaries; no specific feature or release is promised.")],
    [tr(lang, "عمق التحقق", "Verification depth"),
      tr(lang,
        "تتمتع الحزم النقية ومكونات مختارة ببراهين. توسيع التغطية خارج النطاق المعلن يتطلب عمل إثبات ومراجعة إضافيين.",
        "Pure packages and selected components have proofs. Expanding coverage beyond the stated scope would require additional proof work and review.")],
    [tr(lang, "وضوح التوثيق", "Documentation clarity"),
      tr(lang,
        "إبقاء الصفحات العامة متوافقة مع لقطة المصدر الحالية وتصحيح الأرقام المتقادمة عند اكتشافها.",
        "Keep public pages aligned with the current source snapshot and correct stale figures when they are found.")],
    [tr(lang, "نضج التشغيل", "Operational maturity"),
      tr(lang,
        "تبقى السائقون والخدمات خارج Ring 0 بحكم التصميم. أي توسع أوسع في المنصة يتطلب اتفاقات وتحققاً منفصلين.",
        "Drivers and services remain outside Ring 0 by design. Any broader platform work requires separate agreements and validation.")],
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: tr(lang, "الحالة", "Status"),
    description: lede,
    inLanguage: lang,
    mainEntityOfPage: `${SITE.url}${pageHref(lang, "status/")}`,
    dateModified: SITE.sourceDate,
  };

  const body = `
${hero(lang, {
  eyebrow: tr(lang, "الحالة", "Status"),
  title: tr(lang, "لقطة، لا وعد.", "Snapshot, not a promise."),
  lede,
  crumbs: [{ label: tr(lang, "الحالة", "Status") }],
})}

<section class="section section-tight">
  <div class="container">
    <dl class="stat-band stat-band-compact">
      <div class="stat"><dt>${esc(tr(lang, "نداء نظام إنتاجي", "Production syscalls"))}</dt><dd>${num(STATS.syscalls)}</dd></div>
      <div class="stat"><dt>${esc(tr(lang, "اختبار وحدة", "Unit tests"))}</dt><dd>${num(STATS.tests)}</dd></div>
      <div class="stat"><dt>${esc(tr(lang, "فرضية إثبات Kani", "Kani proof harnesses"))}</dt><dd>${num(STATS.proofs)}</dd></div>
      <div class="stat"><dt>${esc(tr(lang, "حزمة نقية", "Pure packages"))}</dt><dd>${num(STATS.packages)}</dd></div>
    </dl>
    <p class="stat-note"><strong>${esc(tr(lang, "اللقطة الحالية", "Current snapshot"))}:</strong> <time datetime="${esc(SITE.sourceDate)}">${esc(date)}</time> · ${esc(tr(lang, "كيت4", "Qet4"))} <code>${esc(SITE.license)}</code></p>
  </div>
</section>

<section class="section section-alt">
  <div class="container">
    ${sectionHead({
      eyebrow: tr(lang, "خارطة الطريق", "Roadmap"),
      title: tr(lang, "محاور العمل.", "Roadmap themes"),
      lede: tr(lang,
        "لا تواريخ ولا التزامات تسليم على هذه الصفحة. المحاور إشارات عالية المستوى فقط.",
        "No dates or delivery commitments are stated on this page. Themes are high-level signals only."),
    })}
    <div class="card-grid card-grid-4">
      ${themes.map(([title, text], i) => `<article class="card feature-card">
        <span class="card-icon mono">0${i + 1}</span>
        <h3 class="card-title">${esc(title)}</h3>
        <p class="card-text">${esc(text)}</p>
      </article>`).join("")}
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="callout callout-soft">
      <span class="callout-icon">${icon("clock", 22)}</span>
      <div>
        <h3>${esc(tr(lang, "تابع سجل التطوير", "Follow the build log"))}</h3>
        <p>${esc(tr(lang,
          "سجل المحطات سجل تاريخي لـ 29 خطوة، وليس جدولاً زمنياً مستقبلياً.",
          "The milestone log is a historical record of 29 steps, not a forward schedule."))}</p>
        <div class="cta-row">
          <a class="btn btn-ghost" href="${pageHref(lang, "milestones/")}">${esc(tr(lang, "المحطات", "Milestones"))}</a>
          <a class="btn btn-ghost" href="/${prefix(lang)}feed.xml">RSS</a>
          <a class="btn btn-ghost" href="${pageHref(lang, "evidence/")}">${esc(tr(lang, "الأدلة", "Evidence"))}</a>
        </div>
      </div>
    </div>
  </div>
</section>`;

  return {
    title: `${tr(lang, "الحالة", "Status")} — ${tr(lang, "كيت4", "Qet4")}`,
    description: lede,
    active: "status",
    jsonLd,
    type: "website",
    body,
  };
}

export function faqPage(lang) {
  const date = formatDate(SITE.sourceDate, lang);
  const qa = [
    [tr(lang, "هل كيت4 مفتوح المصدر؟", "Is Qet4 open source?"),
      tr(lang,
        "لا. المصدر متاح للفحص البصري بموجب ترخيص Qet4 المخصص (LicenseRef-Custom). وهو ليس ترخيصاً مفتوح المصدر.",
        "No. The source is available for visual inspection under the Qet4 Custom License (LicenseRef-Custom). It is not an open-source license.")],
    [tr(lang, "هل يمكنني تنزيل كيت4 أو بناءه أو تشغيله؟", "Can I download, build, or run Qet4?"),
      tr(lang,
        "ليس بموجب ترخيص هذا الموقع. النسخ والتنزيل والبناء والتشغيل وإعادة التوزيع والاستخدام التجاري تتطلب اتفاقاً منفصلاً مع كتوم. لا ينشر هذا الموقع ثنائيات نواة ولا تعليمات بناء.",
        "Not under this website's license. Copying, downloading, building, executing, redistribution, and commercial use require a separate agreement with Qtoom. This site publishes no kernel binaries or build instructions.")],
    [tr(lang, "كيف أبلّغ عن ثغرة؟", "How do I report a vulnerability?"),
      tr(lang,
        "اتبع المادة 6 من الترخيص وأرسل التفاصيل بشكل خاص إلى security@qtoom.com. يوضح ملف security.txt مسار الإفصاح. الإبلاغ ليس مساهمة ولا يمنح حقاً ملكياً.",
        "Follow Article 6 of the license and send details privately to security@qtoom.com. The security.txt file lists the disclosure route. A report is not a contribution and grants no ownership claim.")],
    [tr(lang, "كيف أطلب وصولاً أكاديمياً أو تجارياً؟", "How do I request academic or commercial access?"),
      tr(lang,
        "تواصل مع كتوم عبر قنواتها الرسمية. يحتاج الاستخدام التجاري إلى اتفاق تجاري منفصل، وتتطلب تراخيص البحث الأكاديمي طلباً رسمياً وفق المادة 3-3.",
        "Contact Qtoom through its official channels. Commercial use needs a separate commercial agreement, and academic research licenses require a formal request under Section 3-3.")],
    [tr(lang, "أين تتوقف البراهين الرسمية؟", "Where do the formal proofs stop?"),
      tr(lang,
        "تغطي Kani الحزم النقية وarch والمحمل. كود core للعتاد المباشر والجمعية تغطيها اختبارات الوحدة واختبارات تكامل QEMU، وليس البراهين الرسمية.",
        "Kani covers the pure packages, arch, and the bootloader. Bare-metal core code and assembly are covered by unit tests and QEMU integration tests, not formal proofs.")],
    [tr(lang, "هل يتتبع هذا الموقع الزوار؟", "Does this website track visitors?"),
      tr(lang,
        "لا. لا يستخدم الموقع ملفات تعريف ارتباط أو تحليلات أو إعلانات أو طلبات شبكة خارجية. يخزّن فقط تفضيل المظهر محلياً؛ راجع سياسة الخصوصية.",
        "No. The site uses no cookies, analytics, ads, or external runtime requests. It stores only a theme preference in local storage; see the privacy policy.")],
    [tr(lang, "هل يمكنني المساهمة في كيت4؟", "Can I contribute to Qet4?"),
      tr(lang,
        "لا توجد برامج مساهمة عامة معلنة. تخضع تقارير الأمان للمادة 6 وليست مساهمات. تواصل مع كتوم لأي استفسار آخر.",
        "No public contribution program is announced. Security reports are governed by Article 6 and are not contributions. Contact Qtoom for any other inquiry.")],
  ];

  const lede = tr(lang,
    "إجابات قصيرة حول الترخيص والتحقق والإبلاغ واستخدام هذا الموقع.",
    "Short answers about licensing, verification, reporting, and using this website.");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    name: tr(lang, "الأسئلة الشائعة", "FAQ"),
    inLanguage: lang,
    mainEntityOfPage: `${SITE.url}${pageHref(lang, "faq/")}`,
    mainEntity: qa.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };

  const body = `
${hero(lang, {
  eyebrow: tr(lang, "الأسئلة الشائعة", "FAQ"),
  title: tr(lang, "إجابات مباشرة.", "Straight answers."),
  lede,
  crumbs: [{ label: tr(lang, "الأسئلة الشائعة", "FAQ") }],
})}

<section class="section section-tight">
  <div class="container">
    <div class="faq-list">
      ${qa.map(([q, a]) => `<details class="faq-item">
        <summary>${esc(q)}</summary>
        <p>${esc(a)}</p>
      </details>`).join("")}
    </div>
    <div class="callout callout-soft">
      <span class="callout-icon">${icon("shield", 22)}</span>
      <div>
        <h3>${esc(tr(lang, "الإفصاح المنسق", "Coordinated disclosure"))}</h3>
        <p>${esc(tr(lang,
          "أرسل التفاصيل الأمنية بشكل خاص إلى security@qtoom.com. المادة 6 من الترخيص تحكم التقارير، ولا توجد مكافآت أو التزام بزمن استجابة معلن على هذا الموقع.",
          "Send security details privately to security@qtoom.com. Article 6 of the license governs reports, and no bug bounty or response-time commitment is stated on this site."))}</p>
        <div class="cta-row">
          <a class="btn btn-ghost" href="/.well-known/security.txt">security.txt</a>
          <a class="btn btn-ghost" href="${pageHref(lang, "security/#disclosure")}">${esc(tr(lang, "سياسة الإفصاح", "Disclosure policy"))}</a>
        </div>
      </div>
    </div>
  </div>
</section>`;

  return {
    title: `${tr(lang, "الأسئلة الشائعة", "FAQ")} — ${tr(lang, "كيت4", "Qet4")}`,
    description: lede,
    active: "faq",
    jsonLd,
    type: "website",
    body,
  };
}

export function evidencePage(lang) {
  const date = formatDate(SITE.sourceDate, lang);
  const lede = tr(lang,
    "توضح هذه الصفحة كيف تُشتق أرقام الموقع من لقطة مصدر كيت4 وكيف يُفحص الموقع الثابت نفسه. لا تمنح أي حقوق لبناء النواة أو تشغيلها.",
    "This page records how the website's figures are derived from the Qet4 source snapshot and how the static site itself is checked. It grants no rights to build or run the kernel.");

  const metrics = [
    [tr(lang, "نداء نظام إنتاجي", "Production syscalls"), `${num(STATS.syscalls)} (${num(STATS.syscallConstants)} ${esc(tr(lang, "ثابت ABI", "ABI constants"))})`, "abi/src/syscall.rs"],
    [tr(lang, "نداء اختبار ذاتي", "Self-test calls"), num(STATS.selftests), "abi-selftest feature"],
    [tr(lang, "اختبار وحدة", "Unit tests"), num(STATS.tests), tr(lang, "الحزم الأربع عشرة", "14 pure packages")],
    [tr(lang, "فرضية إثبات Kani", "Kani proof harnesses"), num(STATS.proofs), tr(lang, "الحزم النقية وarch والمحمل", "Pure packages, arch, bootloader")],
    [tr(lang, "حزمة نقية", "Pure packages"), num(STATS.packages), "abi … vmm"],
    [tr(lang, "أدلة هندسية", "Engineering guides"), num(STATS.docs), "content/docs.mjs"],
    [tr(lang, "محطة تطوير", "Milestones"), num(STATS.milestones), "content/milestones.mjs"],
    [tr(lang, "لقطة المصدر", "Source snapshot"), date, `<time datetime="${esc(SITE.sourceDate)}">${esc(SITE.sourceDate)}</time>`],
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: tr(lang, "الأدلة", "Evidence"),
    description: lede,
    inLanguage: lang,
    mainEntityOfPage: `${SITE.url}${pageHref(lang, "evidence/")}`,
    dateModified: SITE.sourceDate,
  };

  const body = `
${hero(lang, {
  eyebrow: tr(lang, "الأدلة", "Evidence"),
  title: tr(lang, "معدودة من المصدر.", "Counted from source."),
  lede,
  crumbs: [{ label: tr(lang, "الأدلة", "Evidence") }],
})}

<section class="section section-tight">
  <div class="container">
    <div class="table-wrap">
      <table class="data-table spec-table">
        <caption class="sr-only">${esc(tr(lang, "مقاييس لقطة مصدر كيت4", "Qet4 source snapshot metrics"))}</caption>
        <thead><tr>
          <th scope="col">${esc(tr(lang, "المقياس", "Metric"))}</th>
          <th scope="col">${esc(tr(lang, "القيمة", "Value"))}</th>
          <th scope="col">${esc(T[lang].source)}</th>
        </tr></thead>
        <tbody>${metrics.map(([metric, value, source]) => `<tr><td><strong>${esc(metric)}</strong></td><td>${value}</td><td><code>${source}</code></td></tr>`).join("")}</tbody>
      </table>
    </div>
    <p class="fine-print">${esc(tr(lang,
      "قد تذكر وثائق النواة القديمة 89 إثباتاً و166 اختباراً؛ أما اللقطة الحالية فتقيس 106 إثباتات و193 اختباراً.",
      "Old kernel documents may cite 89 proofs and 166 tests; the current snapshot is measured as 106 proofs and 193 tests."))}</p>
  </div>
</section>

<section class="section section-alt">
  <div class="container split">
    <div class="split-copy">
      ${sectionHead({
        eyebrow: tr(lang, "نطاق التحقق", "Verification scope"),
        title: tr(lang, "البراهين لها حدود معلنة.", "Proofs have a stated boundary."),
        lede: tr(lang,
          "تغطي Kani الحزم النقية وarch والمحمل. كود core للعتاد المباشر والجمعية تعتمد على اختبارات الوحدة واختبارات تكامل QEMU.",
          "Kani covers the pure packages, arch, and bootloader. Bare-metal core code and assembly rely on unit tests and QEMU integration tests."),
      })}
      <ul class="check-list">
        <li>${icon("check", 17)}<span>${esc(tr(lang, "14 حزمة نقية: 193 اختبار وحدة و106 إثباتات Kani.", "14 pure packages: 193 unit tests and 106 Kani proofs."))}</span></li>
        <li>${icon("check", 17)}<span>${esc(tr(lang, "المحمل: 21 اختباراً و43 إثباتاً تغطي EFI وGOP وخريطة الذاكرة وELF وExitBootServices.", "Bootloader: 21 tests and 43 proofs covering EFI, GOP, memory map, ELF, and ExitBootServices."))}</span></li>
        <li>${icon("check", 17)}<span>${esc(tr(lang, "core والجمعية: اختبارات وحدة وQEMU، وليست ضمن نطاق Kani.", "core and assembly: unit tests and QEMU, not covered by Kani."))}</span></li>
      </ul>
      <div class="cta-row">
        <a class="btn btn-ghost" href="${pageHref(lang, "evidence.json")}">${esc(tr(lang, "ملف JSON للأدلة", "Evidence JSON"))}</a>
        <a class="btn btn-ghost" href="${pageHref(lang, "security/")}">${esc(tr(lang, "مصفوفة التحقق", "Verification matrix"))}</a>
      </div>
    </div>
    <div class="split-panel">
      <div class="panel-head"><span class="mono">website checks</span><span class="badge-soft">Node.js</span></div>
      <pre class="code-block"><code>node build.mjs
pnpm test
pnpm check
pnpm test:e2e</code></pre>
      <h3 class="panel-subtitle">${esc(tr(lang, "ماذا تغطي فحوص الموقع؟", "What these checks cover"))}</h3>
      <p class="panel-note">${esc(tr(lang,
        "تتحقق من الصفحات المولدة والروابط والمراسي وتجزئات CSP وتغطية الترجمات والبحث والتصفية والتخطيط المتجاوب. لا تعيد تشغيل براهين النواة.",
        "They verify generated pages, internal links and anchors, CSP hashes, localization coverage, search and filter behavior, and responsive layout. They do not re-run kernel proofs."))}</p>
    </div>
  </div>
</section>`;

  return {
    title: `${tr(lang, "الأدلة", "Evidence")} — ${tr(lang, "كيت4", "Qet4")}`,
    description: lede,
    active: "evidence",
    jsonLd,
    type: "article",
    body,
  };
}

function searchItem(lang, { cat, label, title, text, href }) {
  const haystack = `${label} ${title} ${text}`.toLocaleLowerCase(lang);
  return `<li class="search-result" data-search-item data-cat="${esc(cat)}" data-search="${esc(haystack)}">
    <a href="${esc(href)}">
      <span class="search-type">${esc(label)}</span>
      <strong>${esc(title)}</strong>
      ${text ? `<span class="search-desc">${esc(text)}</span>` : ""}
    </a>
  </li>`;
}

export function searchEntries(lang) {
  const catPage = tr(lang, "صفحات", "Pages");
  const catDoc = tr(lang, "التوثيق", "Documentation");
  const catSys = tr(lang, "نداءات النظام", "Syscalls");
  const catMs = tr(lang, "المحطات", "Milestones");

  const pages = [
    { path: "", title: tr(lang, "كيت4 — نواة صغرى بلغة Rust", "Qet4 — A capability-based Rust microkernel"), text: tr(lang, "نواة صغرى بقدرات صريحة", "Capability-based microkernel") },
    { path: "start/", title: tr(lang, "البدء", "Getting Started"), text: tr(lang, "الترخيص والفحص والخطوات الأولى", "License, inspection, first steps") },
    { path: "architecture/", title: tr(lang, "المعمارية", "Architecture"), text: tr(lang, "الإقلاع والعناوين والأنظمة الفرعية والحزم", "Boot path, address space, subsystems, packages") },
    { path: "security/", title: tr(lang, "الأمان والتحقق", "Security & verification"), text: tr(lang, "القدرات وتطهير المؤشرات ومصفوفة التحقق", "Capabilities, pointer sanitization, verification matrix") },
    { path: "syscalls/", title: tr(lang, "مرجع نداءات النظام", "Syscall reference"), text: tr(lang, "جدول 83 ثابت ABI ونداءات إنتاجية", "83 ABI constants and production calls") },
    { path: "milestones/", title: tr(lang, "المحطات", "Milestones"), text: tr(lang, "سجل 29 خطوة تطوير", "29-step build log") },
    { path: "docs/", title: tr(lang, "التوثيق", "Documentation"), text: tr(lang, "12 دليلاً هندسياً", "12 engineering guides") },
    { path: "evidence/", title: tr(lang, "الأدلة", "Evidence"), text: tr(lang, "المقاييس والنطاق والفحص", "Metrics, scope, checks") },
    { path: "status/", title: tr(lang, "الحالة", "Status"), text: tr(lang, "اللقطة الحالية ومحاور العمل", "Current snapshot and roadmap themes") },
    { path: "faq/", title: tr(lang, "الأسئلة الشائعة", "FAQ"), text: tr(lang, "الترخيص والإبلاغ والاستخدام", "Licensing, reporting, use") },
    { path: "license/", title: tr(lang, "الترخيص", "License"), text: tr(lang, "ترخيص Qet4 المخصص", "Qet4 Custom License") },
    { path: "privacy/", title: tr(lang, "سياسة الخصوصية", "Privacy policy"), text: tr(lang, "لا تتبع ولا ملفات تعريف ارتباط", "No tracking or cookies") },
  ];

  return [
    ...pages.map((p) => ({ cat: "page", label: catPage, title: p.title, text: p.text, href: pageHref(lang, p.path) })),
    ...DOCS.map((d) => ({ cat: "doc", label: catDoc, title: pick(lang, d.title), text: pick(lang, d.desc), href: docHref(lang, d.slug) })),
    ...SYSCALLS.map((s) => ({ cat: "syscall", label: catSys, title: `${s.num} — ${s.name}`, text: tr(lang, s.ar, s.en), href: `${pageHref(lang, "syscalls/")}#syscall-${s.num}` })),
    ...MILESTONES.map((m) => ({ cat: "milestone", label: catMs, title: `#${m.n} — ${pick(lang, m.title)}`, text: pick(lang, m.summary), href: `${pageHref(lang, "milestones/")}#milestone-${m.n}` })),
  ];
}

export function searchPage(lang) {
  const entries = searchEntries(lang);
  const counts = {
    page: entries.filter((e) => e.cat === "page").length,
    doc: entries.filter((e) => e.cat === "doc").length,
    syscall: entries.filter((e) => e.cat === "syscall").length,
    milestone: entries.filter((e) => e.cat === "milestone").length,
  };
  const lede = tr(lang,
    "رشّح الصفحات والأدلة ونداءات النظام والمحطات المترجمة في هذه اللغة. كل شيء يعمل محلياً في متصفحك.",
    "Filter the localized pages, guides, syscall entries, and milestones in this locale. Everything runs locally in your browser.");

  const chips = [
    ["all", T[lang].all, entries.length],
    ["page", tr(lang, "صفحات", "Pages"), counts.page],
    ["doc", tr(lang, "التوثيق", "Documentation"), counts.doc],
    ["syscall", tr(lang, "نداءات النظام", "Syscalls"), counts.syscall],
    ["milestone", tr(lang, "المحطات", "Milestones"), counts.milestone],
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SearchResultsPage",
    name: tr(lang, "البحث في الموقع", "Site search"),
    description: lede,
    inLanguage: lang,
    mainEntityOfPage: `${SITE.url}${pageHref(lang, "search/")}`,
  };

  const body = `
${hero(lang, {
  eyebrow: T[lang].searchLabel,
  title: tr(lang, "ابحث في كل صفحة عامة.", "Search every public page."),
  lede,
  crumbs: [{ label: T[lang].searchLabel }],
})}

<section class="section section-tight">
  <div class="container">
    <div class="filter-bar" data-site-search-controls>
      <div class="search-field">
        <label class="sr-only" for="site-search">${esc(T[lang].searchLabel)}</label>
        ${icon("search", 18)}
        <input id="site-search" type="search" placeholder="${esc(T[lang].searchPlaceholder)}" autocomplete="off" spellcheck="false" data-site-search-input>
      </div>
      <div class="chip-row" role="group" aria-label="${esc(T[lang].filterLabel)}">
        ${chips.map(([cat, label, count], i) => `<button class="filter-chip${i === 0 ? " is-active" : ""}" type="button" data-site-search-cat="${esc(cat)}" aria-pressed="${i === 0 ? "true" : "false"}">${esc(label)} <span class="chip-count">${num(count)}</span></button>`).join("")}
      </div>
      <p class="filter-status" role="status" aria-live="polite" data-site-search-status>${num(entries.length)} ${esc(T[lang].resultsCount)}</p>
    </div>
    <ol class="search-results" data-site-search-results>
      ${entries.map((entry) => searchItem(lang, entry)).join("")}
    </ol>
    <div class="empty-state" data-site-search-empty hidden>
      <p>${esc(T[lang].noResults)}</p>
      <p>${esc(tr(lang, "جرّب عنوان صفحة أو موضوع دليل أو اسم أو رقم نداء نظام أو محطة.", "Try a page title, guide topic, syscall name or number, or milestone."))}</p>
    </div>
    <noscript><p class="fine-print">${esc(tr(lang, "تظهر كل النتائج دون JavaScript؛ البحث والتصفية يحتاجان JavaScript.", "All results are visible without JavaScript; search and filtering require JavaScript."))}</p></noscript>
  </div>
</section>`;

  return {
    title: `${T[lang].searchLabel} — ${tr(lang, "كيت4", "Qet4")}`,
    description: lede,
    active: "search",
    jsonLd,
    type: "website",
    extraJs: "search",
    body,
  };
}

export function disclosureSection(lang) {
  return `<section class="section" id="disclosure">
  <div class="container">
    <div class="callout disclosure-card">
      <span class="callout-icon">${icon("shield", 22)}</span>
      <div>
        <p class="eyebrow eyebrow-sm">${esc(tr(lang, "الإفصاح المنسق", "Coordinated disclosure"))}</p>
        <h2>${esc(tr(lang, "أبلغ بشكل خاص أولاً.", "Report privately first."))}</h2>
        <p>${esc(tr(lang,
          "أرسل تفاصيل الثغرة المشتبه بها بشكل خاص إلى security@qtoom.com. تحكم المادة 6 من ترخيص Qet4 المخصص التقارير؛ الإبلاغ ليس مساهمة ولا ينشئ حقاً ملكياً.",
          "Send suspected vulnerability details privately to security@qtoom.com. Article 6 of the Qet4 Custom License governs reports; a report is not a contribution and creates no ownership claim."))}</p>
        <p>${esc(tr(lang,
          "يرجى تجنب الإفصاح العلني قبل أن تتاح لكتوم فرصة مراجعة التقرير. لا يعلن هذا الموقع عن مكافآت ثغرات أو التزام بزمن استجابة.",
          "Please avoid public disclosure before Qtoom has had a chance to review the report. This site states no bug bounty and no response-time commitment."))}</p>
        <div class="cta-row">
          <a class="btn btn-ghost" href="/.well-known/security.txt">${esc(tr(lang, "قراءة security.txt", "Read security.txt"))}</a>
          <a class="btn btn-ghost" href="${pageHref(lang, "faq/")}">${esc(tr(lang, "الأسئلة الشائعة", "FAQ"))}</a>
          <a class="btn btn-ghost" href="${pageHref(lang, "license/")}#article-6">${esc(tr(lang, "المادة 6", "Article 6"))}</a>
        </div>
      </div>
    </div>
  </div>
</section>`;
}

export function bootDiagram(lang) {
  const title = tr(lang, "مسار الإقلاع في لمحة", "Boot path at a glance");
  const desc = tr(lang,
    "يتولى محمل UEFI إعداد الفيرموير ويسلّم BootInfo بصيغة repr(C) إلى kernel_main_uefi.",
    "The UEFI loader owns firmware setup and hands a repr(C) BootInfo to kernel_main_uefi.");
  return `<figure class="diagram-card">
    <svg class="diagram-svg" viewBox="0 0 560 220" role="img" aria-labelledby="boot-diagram-title boot-diagram-desc">
      <title id="boot-diagram-title">${esc(title)}</title>
      <desc id="boot-diagram-desc">${esc(desc)}</desc>
      <defs>
        <marker id="boot-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" class="d-arrowhead"></path>
        </marker>
      </defs>
      <rect x="8" y="58" width="122" height="82" rx="12" class="d-box"></rect>
      <rect x="154" y="58" width="122" height="82" rx="12" class="d-box"></rect>
      <rect x="300" y="58" width="122" height="82" rx="12" class="d-box"></rect>
      <rect x="430" y="58" width="122" height="82" rx="12" class="d-box d-box-accent"></rect>
      <text x="69" y="85" text-anchor="middle" class="d-label">UEFI</text>
      <text x="69" y="106" text-anchor="middle" class="d-sub">GOP · ACPI · ESP</text>
      <text x="215" y="85" text-anchor="middle" class="d-label">loader</text>
      <text x="215" y="106" text-anchor="middle" class="d-sub">ELF64 · SHA-256</text>
      <text x="361" y="85" text-anchor="middle" class="d-label">ExitBootServices</text>
      <text x="361" y="106" text-anchor="middle" class="d-sub">BootInfo</text>
      <text x="491" y="85" text-anchor="middle" class="d-label">kernel_main</text>
      <text x="491" y="106" text-anchor="middle" class="d-sub">Ring 0 · RDI</text>
      <line x1="130" y1="99" x2="150" y2="99" class="d-edge" marker-end="url(#boot-arrow)"></line>
      <line x1="276" y1="99" x2="296" y2="99" class="d-edge" marker-end="url(#boot-arrow)"></line>
      <line x1="422" y1="99" x2="442" y2="99" class="d-edge" marker-end="url(#boot-arrow)"></line>
      <text x="280" y="176" text-anchor="middle" class="d-sub">BootInfo → RDI · EntryBootServices → kernel_main_uefi</text>
    </svg>
    <figcaption><strong>${esc(title)}</strong><span>${esc(desc)}</span></figcaption>
  </figure>`;
}

export function addressDiagram(lang) {
  const title = tr(lang, "تقسيم فضاء العناوين", "Address-space split");
  const desc = tr(lang,
    "يشغل فضاء المستخدم النطاق القانوني الأدنى؛ وتعيش النواة في النصف العلوي.",
    "User space occupies the lower canonical range; the kernel lives in the higher half.");
  return `<figure class="diagram-card">
    <svg class="diagram-svg" viewBox="0 0 560 220" role="img" aria-labelledby="addr-diagram-title addr-diagram-desc">
      <title id="addr-diagram-title">${esc(title)}</title>
      <desc id="addr-diagram-desc">${esc(desc)}</desc>
      <rect x="28" y="32" width="504" height="70" rx="10" class="d-box d-box-user"></rect>
      <rect x="28" y="118" width="504" height="70" rx="10" class="d-box d-box-kernel"></rect>
      <line x1="28" y1="110" x2="532" y2="110" class="d-divider"></line>
      <text x="52" y="62" class="d-label">User space</text>
      <text x="52" y="84" class="d-sub">0x0000_0000_8000_0000 → 128 GiB</text>
      <text x="52" y="148" class="d-label">Kernel higher half</text>
      <text x="52" y="170" class="d-sub">0xFFFF_8000_0000_0000 → kernel, DPM</text>
      <text x="508" y="72" text-anchor="end" class="d-sub">code · heap · stacks</text>
      <text x="508" y="158" text-anchor="end" class="d-sub">heap · framebuffer</text>
    </svg>
    <figcaption><strong>${esc(title)}</strong><span>${esc(desc)}</span></figcaption>
  </figure>`;
}

function xmlEscape(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;",
  }[ch]));
}

export function feedXml(lang) {
  const feedPrefix = prefix(lang);
  const feedUrl = `${SITE.url}/${feedPrefix}feed.xml`;
  const milestonesUrl = `${SITE.url}/${feedPrefix}milestones/`;
  const title = tr(lang, "سجل المحطات — كيت4", "Milestones — Qet4");
  const description = tr(lang,
    "سجل محطات تطوير نواة كيت4: 29 مرحلة من الإقلاع الأول على QEMU إلى الحزم النقية المثبتة رياضياً.",
    "The Qet4 kernel build log: 29 milestones from the first QEMU boot to formally verified pure packages.");
  const items = [...MILESTONES].reverse().map((m) => {
    const link = `${milestonesUrl}#milestone-${m.n}`;
    const itemTitle = `${m.n} — ${pick(lang, m.title)}`;
    const summary = pick(lang, m.summary);
    const pubDate = new Date(`${m.date}T12:00:00Z`).toUTCString();
    return `    <item>
      <title>${xmlEscape(itemTitle)}</title>
      <link>${xmlEscape(link)}</link>
      <guid isPermaLink="true">${xmlEscape(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${xmlEscape(summary)}</description>
    </item>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(title)}</title>
    <link>${xmlEscape(milestonesUrl)}</link>
    <atom:link href="${xmlEscape(feedUrl)}" rel="self" type="application/rss+xml"></atom:link>
    <description>${xmlEscape(description)}</description>
    <language>${lang}</language>
    <lastBuildDate>${new Date(`${SITE.sourceDate}T12:00:00Z`).toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`;
}

export function evidenceJson() {
  return `${JSON.stringify({
    license: SITE.license,
    sourceDate: SITE.sourceDate,
    sourceUrl: `${SITE.url}/`,
    metrics: {
      productionSyscalls: STATS.syscalls,
      selfTestSyscalls: STATS.selftests,
      syscallAbiConstants: STATS.syscallConstants,
      unitTests: STATS.tests,
      kaniProofHarnesses: STATS.proofs,
      purePackages: STATS.packages,
      engineeringGuides: STATS.docs,
      milestones: STATS.milestones,
    },
    packages: PACKAGE_STATS.map((p) => ({ package: p.pkg, tests: p.tests, kaniProofs: p.kani })),
    verificationScope: {
      kani: "Pure packages, arch, and bootloader",
      bareMetal: "core and assembly rely on unit tests and QEMU integration tests",
    },
    websiteChecks: ["node build.mjs", "pnpm test", "pnpm check", "pnpm test:e2e"],
  }, null, 2)}\n`;
}

export { prefix as localePrefix };
