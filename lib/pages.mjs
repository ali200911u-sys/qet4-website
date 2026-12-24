import { SITE, T, STATS, LICENSE_SUMMARY } from "../content/site.mjs";
import { SYSCALLS, SYSCALL_CATEGORIES } from "../content/syscalls.mjs";
import { MILESTONES, MILESTONE_TAGS } from "../content/milestones.mjs";
import { DOCS, PACKAGE_STATS } from "../content/docs.mjs";
import { LEGAL } from "./legal.mjs";
import { esc, pick, formatDate } from "./util.mjs";
import { icon } from "./icons.mjs";
import { localize } from "./i18n.mjs";
import { breadcrumbs, pageHref, docHref, homeHref } from "./layout.mjs";
import { disclosureSection, bootDiagram, addressDiagram } from "./extra-pages.mjs";

const tr = (lang, ar, en) => localize(lang, ar, en);
const abs = (lang, path = "") => `${SITE.url}${pageHref(lang, path)}`;
const num = (n) => Number(n).toLocaleString("en-US");

function docBySlug(slug) {
  return DOCS.find((d) => d.slug === slug);
}

function breadcrumbFor(lang, items) {
  const list = [{ label: T[lang].homeCrumb, href: homeHref(lang) }, ...items];
  return breadcrumbs(lang, list);
}

function pageHero({ lang, eyebrow, title, lede, crumbs, wide = false }) {
  return `<section class="page-hero">
  <div class="container${wide ? " container-wide" : ""}">
    ${crumbs ? breadcrumbFor(lang, crumbs) : ""}
    <p class="eyebrow eyebrow-sm">${esc(eyebrow)}</p>
    <h1 class="page-title">${title}</h1>
    <p class="page-lede">${esc(lede)}</p>
  </div>
</section>`;
}

function sectionHead(lang, { eyebrow, title, lede, center = false }) {
  return `<div class="section-head${center ? " is-center" : ""}">
    <p class="eyebrow eyebrow-sm">${esc(eyebrow)}</p>
    <h2 class="section-title">${title}</h2>
    ${lede ? `<p class="section-lede">${esc(lede)}</p>` : ""}
  </div>`;
}

function docCard(lang, doc) {
  return `<article class="card doc-card">
    <div class="card-top">
      <span class="card-icon">${icon(doc.icon, 22)}</span>
      <span class="mono doc-pkg">${esc(doc.subtitle)}</span>
    </div>
    <h3 class="card-title"><a class="stretched-link" href="${docHref(lang, doc.slug)}">${esc(pick(lang, doc.title))}</a></h3>
    <p class="card-text">${esc(pick(lang, doc.desc))}</p>
    <p class="card-meta">${doc.tests ? `${num(doc.tests)} ${esc(T[lang].tests)}` : ""}${doc.tests && doc.kani ? " · " : ""}${doc.kani ? `${num(doc.kani)} ${esc(T[lang].proofs)}` : ""}</p>
  </article>`;
}

function milestoneCard(lang, m, href) {
  return `<article class="card milestone-card" data-tag="${esc(m.tag)}">
    <div class="milestone-top">
      <span class="milestone-num mono">#${esc(m.n)}</span>
      <span class="tag-badge tag-${esc(m.tag)}">${esc(pick(lang, MILESTONE_TAGS[m.tag]))}</span>
    </div>
    <h3 class="card-title">${href ? `<a class="stretched-link" href="${href}">${esc(pick(lang, m.title))}</a>` : esc(pick(lang, m.title))}</h3>
    <p class="card-text">${esc(pick(lang, m.summary))}</p>
    <p class="card-meta"><time datetime="${esc(m.date)}">${esc(formatDate(m.date, lang))}</time></p>
  </article>`;
}

function tableWrap(caption, head, rows, cls = "") {
  return `<div class="table-wrap"><table class="data-table${cls ? ` ${cls}` : ""}">
    ${caption ? `<caption>${esc(caption)}</caption>` : ""}
    <thead><tr>${head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

function packageRows(lang, highlight = false) {
  return PACKAGE_STATS.map((p) => `<tr${highlight ? ' data-pkg-row' : ""}>
    <td><code>${esc(p.pkg)}</code></td>
    <td>${esc(pick(lang, p.note))}</td>
    <td class="num-col">${num(p.tests)}</td>
    <td class="num-col">${p.kani ? num(p.kani) : "—"}</td>
  </tr>`).join("");
}

function totalRow(lang) {
  return `<tr class="total-row"><td colspan="2"><strong>${esc(tr(lang, "المجموع (14 حزمة)", "Total (14 packages)"))}</strong></td><td class="num-col"><strong>${num(STATS.tests)}</strong></td><td class="num-col"><strong>${num(STATS.proofs)}</strong></td></tr>`;
}

export function homePage(lang) {
  const featuredStats = ["bootloader", "arch", "pmm", "sched", "cap", "elf", "vmm"]
    .map((name) => PACKAGE_STATS.find((p) => p.pkg === name));
  const recent = [...MILESTONES].slice(-4).reverse();
  const featuredDocs = ["bootloader", "syscall", "cap", "verification"].map(docBySlug);

  const pillars = [
    {
      icon: "shield",
      title: tr(lang, "عزل مفروض بالقدرات", "Capability-enforced isolation"),
      text: tr(lang,
        "كل وصول إلى كائن في النواة يتطلب قدرة صريحة. فضاء قدرات من 128 خانة لكل مهمة يحمل النوع والحقوق، والتفويض يقلّص الحقوق ولا يضاعفها أبداً.",
        "Every access to a kernel object needs an explicit capability. A 128-slot CSpace per task stores type and rights; delegation can only attenuate them, never amplify."),
      href: pageHref(lang, "docs/cap/"),
      link: tr(lang, "نظام القدرات", "Capability system"),
    },
    {
      icon: "layers",
      title: tr(lang, "حزم نقية قابلة للإثبات", "Pure, provable packages"),
      text: tr(lang,
        "الذاكرة والجدولة وIPC وتحليل ELF وتوجيه النداءات في حزم no_std بلا حالة عالمية، تدعمها 193 اختبار وحدة و106 فرضيات إثبات Kani.",
        "Memory, scheduling, IPC, ELF parsing, and syscall routing live in no_std packages with no global state, backed by 193 unit tests and 106 Kani proof harnesses."),
      href: pageHref(lang, "security/"),
      link: tr(lang, "الأمان والتحقق", "Security & verification"),
    },
    {
      icon: "cpu",
      title: tr(lang, "سائقون في Ring 3", "Drivers in Ring 3"),
      text: tr(lang,
        "تعمل تعريفات الأجهزة في فضاء المستخدم وتصل إلى العتاد فقط عبر نداءات وسيطة: ربط MMIO والمقاطعات ومنافذ I/O وDMA وإعدادات PCI.",
        "Device drivers run in user space and reach hardware only through mediated syscalls: MMIO mapping, IRQ binding, port I/O, DMA, and PCI configuration."),
      href: pageHref(lang, "architecture/"),
      link: tr(lang, "المعمارية", "Architecture"),
    },
    {
      icon: "map",
      title: tr(lang, "فضاء عناوين مدروس", "A deliberate address space"),
      text: tr(lang,
        "تفصل جداول الصفحات الرباعية فضاء مستخدم يبلغ 128 GiB عن النصف العلوي للنواة. ثوابت التخطيط تُفحص وقت الترجمة وتُشارك بين المحمل والنواة.",
        "Four-level paging separates a 128 GiB user space from the kernel higher half. Layout constants are checked at compile time and shared by bootloader and kernel."),
      href: pageHref(lang, "docs/vmm/"),
      link: tr(lang, "الذاكرة الافتراضية", "Virtual memory"),
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE.url}/#organization`,
        name: "Qtoom",
        alternateName: "شركة كتوم",
        url: "https://qtoom.com",
        logo: `${SITE.url}/img/icon-512.png`,
        founder: { "@type": "Person", name: "Ameen" },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE.url}/#website`,
        name: "Qet4",
        url: `${SITE.url}/`,
        inLanguage: SITE.langs,
        publisher: { "@id": `${SITE.url}/#organization` },
      },
      {
        "@type": "SoftwareSourceCode",
        name: "Qet4 Microkernel",
        description: tr(lang,
          "نواة صغرى بلغة Rust لمعمارية x86_64 عبر UEFI، بعزل قائم على القدرات ومكونات نقية مثبتة رياضياً.",
          "A capability-based Rust microkernel for x86_64 UEFI with formally verified pure components."),
        programmingLanguage: "Rust",
        runtimePlatform: "x86_64 UEFI",
        license: abs(lang, "license/"),
        author: { "@id": `${SITE.url}/#organization` },
      },
    ],
  };

  const body = `
<section class="hero">
  <div class="container hero-grid">
    <div class="hero-copy">
      <p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>${esc(tr(lang, "نواة صغرى متاحة المصدر · Rust no_std · x86_64 UEFI", "Source-available microkernel · Rust no_std · x86_64 UEFI"))}</p>
      <h1 class="display">${esc(tr(lang, "نواة صغيرة.", "Small kernel."))}<br><span class="grad-text">${esc(tr(lang, "حدود صارمة.", "Strict boundaries."))}</span></h1>
      <p class="lede">${esc(tr(lang,
        "كيت4 نواة صغرى مكتوبة من الصفر بلغة Rust للعتاد المجرد: عزل مفروض بالقدرات، سائقون في فضاء المستخدم، 80 نداء نظام إنتاجياً، وحزم نقية مدعومة ببراهين رياضية.",
        "Qet4 is a microkernel written from scratch in Rust for bare metal: capability-enforced isolation, user-space drivers, 80 production syscalls, and pure packages backed by formal proofs."))}</p>
      <div class="cta-row">
        <a class="btn btn-primary" href="${pageHref(lang, "architecture/")}">${esc(tr(lang, "استكشف المعمارية", "Explore the architecture"))}${icon("arrow", 18, "dir-icon")}</a>
        <a class="btn btn-ghost" href="${pageHref(lang, "syscalls/")}">${esc(tr(lang, "استعرض مرجع النداءات", "Browse the syscall reference"))}</a>
      </div>
      <p class="hero-note">${icon("fingerprint", 16)}<span>${esc(tr(lang,
        "الحقائق هنا مُتحقق منها من لقطة مصدر النواة بتاريخ 20 ديسمبر 2026.",
        "Facts here are verified against the kernel source snapshot of 20 December 2026."))}</span></p>
    </div>
    <aside class="boot-card" aria-label="${esc(tr(lang, "تسلسل الإقلاع", "Boot sequence"))}">
      <div class="boot-head">
        <span class="win-dots" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="mono">qet4 / boot</span>
      </div>
      <ol class="boot-list">
        <li class="boot-item"><span class="boot-num mono">01</span><div><strong>${esc(tr(lang, "برنامج UEFI الثابت", "UEFI firmware"))}</strong><code>GOP · ACPI · ESP</code></div></li>
        <li class="boot-item"><span class="boot-num mono">02</span><div><strong>${esc(tr(lang, "تحميل ELF64", "ELF64 load"))}</strong><code>${esc(tr(lang, "نافذة النواة 1–32 MiB", "1–32 MiB kernel window"))}</code></div></li>
        <li class="boot-item"><span class="boot-num mono">03</span><div><strong>ExitBootServices</strong><code>${esc(tr(lang, "إعادة المحاولة عند تغيّر MapKey", "retry on MapKey change"))}</code></div></li>
        <li class="boot-item"><span class="boot-num mono">04</span><div><strong>kernel_main_uefi</strong><code>Ring 0 · paging · SMP</code></div></li>
      </ol>
      <div class="boot-foot"><span class="mono">BootInfo → RDI</span><span class="pulse" aria-hidden="true"></span></div>
    </aside>
  </div>
  <div class="container">
    <dl class="stat-band">
      <div class="stat"><dt>${esc(tr(lang, "نداء نظام إنتاجي", "Production syscalls"))}</dt><dd>${STATS.syscalls}</dd></div>
      <div class="stat"><dt>${esc(tr(lang, "اختبار وحدة", "Unit tests"))}</dt><dd>${STATS.tests}</dd></div>
      <div class="stat"><dt>${esc(tr(lang, "فرضية إثبات Kani", "Kani proof harnesses"))}</dt><dd>${STATS.proofs}</dd></div>
      <div class="stat"><dt>${esc(tr(lang, "حزمة نقية", "Pure packages"))}</dt><dd>${STATS.packages}</dd></div>
    </dl>
    <p class="stat-note">${esc(tr(lang, "أرقام معدودة من لقطة المصدر الحالية — لا من وثائق مراحل متقادمة.", "Counted from the current source snapshot — not carried over from older phase documents."))}</p>
  </div>
</section>

<section class="section">
  <div class="container">
    ${sectionHead(lang, {
      eyebrow: tr(lang, "أساس التصميم", "Design pillars"),
      title: tr(lang, "عزل بالبناء، لا بالاتفاقيات.", "Isolation by construction, not by convention."),
      lede: tr(lang, "أربعة قرارات معمارية تحدد ما تستطيع النواة رؤيته وما يستطيع أي برنامج فعله.", "Four architectural decisions define what the kernel can see and what any program is allowed to do."),
    })}
    <div class="card-grid card-grid-4">
      ${pillars.map((p) => `<article class="card feature-card">
        <span class="card-icon">${icon(p.icon, 22)}</span>
        <h3 class="card-title">${esc(p.title)}</h3>
        <p class="card-text">${esc(p.text)}</p>
        <a class="card-link" href="${p.href}">${esc(p.link)}${icon("arrow", 15, "dir-icon")}</a>
      </article>`).join("")}
    </div>
  </div>
</section>

<section class="section section-alt">
  <div class="container split">
    <div class="split-copy">
      <p class="eyebrow eyebrow-sm">${esc(tr(lang, "التحقق", "Verification"))}</p>
      <h2 class="section-title">${esc(tr(lang, "أدلة، لا شعارات.", "Evidence, not adjectives."))}</h2>
      <p class="split-lede">${esc(tr(lang,
        "تُقاس الادعاءات على هذا الموقع مقابل كود النواة. تذكر وثائق قديمة في المستودع 89 إثباتاً و166 اختباراً؛ أما اللقطة الحالية فتضم 106 فرضيات إثبات و193 اختبار وحدة.",
        "Claims on this site are measured against the kernel source. Older repository documents cite 89 proofs and 166 tests; the current snapshot contains 106 proof harnesses and 193 unit tests."))}</p>
      <ul class="check-list">
        <li>${icon("check", 17)}<span>${esc(tr(lang, "إثباتات المحمل تغطي ترويسات EFI وGOP وتحويل خريطة الذاكرة وتحميل ELF والخروج من الخدمات.", "Bootloader proofs cover EFI headers, GOP, memory-map translation, ELF loading, and ExitBootServices."))}</span></li>
        <li>${icon("check", 17)}<span>${esc(tr(lang, "الحزم النقية تثبت ثوابت مثل انعدام التخصيص المزدوج، ترتيب FIFO، احتواء الحقوق، والعنونة الكانونية.", "Pure packages prove invariants such as no double allocation, FIFO ordering, rights containment, and canonical addressing."))}</span></li>
        <li>${icon("check", 17)}<span>${esc(tr(lang, "النطاق واضح: Kani يغطي الحزم النقية، بينما تعتمد نواة العتاد المباشر والجمعية على اختبارات الوحدة والتكامل على QEMU.", "Scope is explicit: Kani covers pure packages, while the bare-metal core and assembly rely on unit and QEMU integration tests."))}</span></li>
      </ul>
      <a class="btn btn-ghost" href="${pageHref(lang, "security/")}">${esc(tr(lang, "مصفوفة التحقق الكاملة", "Full verification matrix"))}${icon("arrow", 17, "dir-icon")}</a>
    </div>
    <div class="split-panel">
      <div class="panel-head"><span class="mono">verification / summary</span><span class="badge-soft">${esc(tr(lang, "لقطة المصدر", "Source snapshot"))}</span></div>
      ${tableWrap("", [tr(lang, "المكوّن", "Component"), tr(lang, "اختبارات", "Tests"), "Kani"],
        featuredStats.map((p) => `<tr><td><code>${esc(p.pkg)}</code></td><td class="num-col">${num(p.tests)}</td><td class="num-col">${num(p.kani)}</td></tr>`).join("") +
        `<tr class="total-row"><td><strong>${esc(tr(lang, "كل الحزم", "All packages"))}</strong></td><td class="num-col"><strong>${num(STATS.tests)}</strong></td><td class="num-col"><strong>${num(STATS.proofs)}</strong></td></tr>`,
        "compact-table")}
      <p class="panel-note">${esc(tr(lang, "الجدول الكامل للحزم الأربع عشرة في صفحة المعمارية.", "The full 14-package table is on the architecture page."))}</p>
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="section-head-row">
      ${sectionHead(lang, {
        eyebrow: tr(lang, "سجل التطوير", "Build log"),
        title: tr(lang, "من أول إقلاع إلى حزم نقية.", "From first boot to pure packages."),
        lede: tr(lang, "29 محطة موثقة بين سبتمبر وأكتوبر 2026، من الإقلاع على QEMU إلى التحقق الرياضي للمكونات.", "29 documented milestones between September and October 2026, from booting on QEMU to formally verified components."),
      })}
      <a class="link-more" href="${pageHref(lang, "milestones/")}">${esc(tr(lang, "كل المحطات (29)", "All 29 milestones"))}${icon("arrow", 16, "dir-icon")}</a>
    </div>
    <div class="card-grid card-grid-4">
      ${recent.map((m) => milestoneCard(lang, m, `${pageHref(lang, "milestones/")}#milestone-${m.n}`)).join("")}
    </div>
  </div>
</section>

<section class="section section-alt">
  <div class="container">
    <div class="section-head-row">
      ${sectionHead(lang, {
        eyebrow: tr(lang, "أدلة هندسية", "Engineering guides"),
        title: tr(lang, "اقرأ التصميم، لا العرض التسويقي.", "Read the design, not the pitch."),
        lede: tr(lang, "12 دليلاً هندسياً يشرح كل حزمة وحدودها وضماناتها المثبتة.", "12 engineering guides explain each package, its boundaries, and its proven guarantees."),
      })}
      <a class="link-more" href="${pageHref(lang, "docs/")}">${esc(tr(lang, "كل الأدلة (12)", "All 12 guides"))}${icon("arrow", 16, "dir-icon")}</a>
    </div>
    <div class="card-grid card-grid-4">
      ${featuredDocs.map((d) => docCard(lang, d)).join("")}
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="license-band">
      <div class="license-band-copy">
        <p class="eyebrow eyebrow-sm">${esc(tr(lang, "الترخيص", "License"))}</p>
        <h2 class="section-title">${esc(tr(lang, "المصدر متاح للعرض. وليس مفتوح المصدر.", "Source-available. Not open source."))}</h2>
        <p>${esc(tr(lang,
          "المصدر متاح للفحص البصري فقط بموجب ترخيص Qet4 المخصص. البناء والتشغيل وإعادة التوزيع والاستخدام التجاري تتطلب اتفاقاً منفصلاً من شركة كتوم. النص العربي هو النص الرسمي الحاكم.",
          "The source is available for visual inspection only under the Qet4 Custom License. Building, executing, redistributing, or commercial use requires a separate agreement with Qtoom. The Arabic text is the official governing version."))}</p>
      </div>
      <div class="cta-row">
        <a class="btn btn-primary" href="${pageHref(lang, "license/")}">${esc(tr(lang, "قراءة الترخيص", "Read the license"))}${icon("arrow", 18, "dir-icon")}</a>
        <a class="btn btn-ghost" href="${pageHref(lang, "start/")}">${esc(tr(lang, "البدء", "Getting Started"))}</a>
      </div>
    </div>
  </div>
</section>`;

  return {
    title: tr(lang, "كيت4 — نواة صغرى بلغة Rust بقدرات صريحة", "Qet4 — A capability-based Rust microkernel"),
    description: tr(lang,
      "كيت4 نواة صغرى مكتوبة من الصفر بلغة Rust لبيئة x86_64 UEFI: 80 نداء نظام إنتاجياً، 193 اختباراً، 106 إثباتات Kani، وعزل بالقدرات.",
      "Qet4 is a Rust microkernel for x86_64 UEFI: 80 production syscalls, 193 unit tests, 106 Kani proofs, and capability-enforced isolation."),
    active: "home",
    jsonLd,
    type: "website",
    body,
  };
}

export function architecturePage(lang) {
  const regions = [
    ["نافذة النواة الفيزيائية", "Kernel physical window", "0x0000_0000_0010_0000 – 0x0000_0000_0200_0000", "1–32 MiB · loaded ELF", "نافذة النواة الفيزيائية 1–32 MiB"],
    ["شيفرة المستخدم", "User code", "0x0000_0000_8000_0000", "Program text and entry", "نص البرنامج ونقطة الدخول"],
    ["كومة المستخدم", "User heap", "0x0000_0000_8100_0000", "Low user heap base", "قاعدة كومة المستخدم المنخفضة"],
    ["أرشيف التهيئة (Q4RD)", "InitRD (Q4RD)", "0x0000_0000_8800_0000", "Read-only root task archive", "أرشيف مهمة الجذر للقراءة فقط"],
    ["مكدسات المستخدم", "User stacks", "0x0000_0000_9000_0000 – 0x0000_0000_A000_0000", "256 MiB stack window", "نافذة مكدسات 256 MiB"],
    ["فضاء المستخدم الممتد", "User extended", "0x0000_0001_0000_0000 – 0x0000_0020_0000_0000", "Above the 3–4 GiB gap · 128 GiB ceiling", "فوق فجوة 3–4 GiB · السقف 128 GiB"],
    ["خريطة النواة المباشرة", "Kernel direct map", "0xFFFF_8000_0000_0000", "Physical memory identity window", "نافذة الهوية للذاكرة الفيزيائية"],
    ["قاعدة ربط النواة", "Kernel link base", "0xFFFF_FF80_0000_0000", "Higher-half kernel image", "صورة النواة في النصف العلوي"],
    ["إطار العرض الافتراضي", "Framebuffer virtual", "0xFFFF_FFF0_0000_0000", "Outside user space", "خارج فضاء المستخدم"],
    ["كومة النواة الافتراضية", "Kernel heap virtual", "0xFFFF_FFF1_0000_0000", "Kernel heap region", "منطقة كومة النواة"],
  ];

  const steps = [
    ["01", tr(lang, "GOP framebuffer", "GOP framebuffer"), tr(lang, "تحديد الإطار الخطي قبل الخروج من خدمات الإقلاع.", "Locate the linear framebuffer before leaving boot services.")],
    ["02", tr(lang, "ACPI + ESP", "ACPI + ESP"), tr(lang, "قراءة RSDP وفتح قسم النظام EFI للوصول إلى qet4.elf.", "Read the RSDP and open the EFI System Partition to reach qet4.elf.")],
    ["03", tr(lang, "ELF64 load", "ELF64 load"), tr(lang, "تحليل وتحميل النواة داخل النافذة الفيزيائية 1–32 MiB.", "Parse and load the kernel inside the 1–32 MiB physical window.")],
    ["04", tr(lang, "Memory map", "Memory map"), tr(lang, "جمع وصفات ذاكرة UEFI (حتى 256 منطقة) قبل الخروج.", "Collect UEFI memory descriptors (up to 256 regions) before exit.")],
    ["05", tr(lang, "ExitBootServices", "ExitBootServices"), tr(lang, "مغادرة خدمات الإقلاع مع إعادة المحاولة عند تغيّر MapKey.", "Leave boot services, retrying if the MapKey changes.")],
    ["06", tr(lang, "BootInfo", "BootInfo"), tr(lang, "تحقق SHA-256 ثابت الزمن ثم بناء BootInfo بصيغة repr(C).", "Constant-time SHA-256 verification, then a repr(C) BootInfo.")],
    ["07", tr(lang, "kernel_main_uefi", "kernel_main_uefi"), tr(lang, "قفزة مجردة إلى النواة وBootInfo في RDI: صفحات، كومة، SMP، خدمات.", "Naked jump with BootInfo in RDI: paging, heap, SMP, services.")],
  ];

  const subsystems = [
    ["cpu", tr(lang, "الجدولة وSMP", "Scheduling & SMP"), tr(lang,
      "16 مستوى أولوية (0 فوري، 15 خمول)، آلة حالات بخمس حالات، 256 خانة مهمة، وحتى 8 أنوية مع Local APIC. يُحفظ سياق FXSAVE بمحاذاة 16 بايت.",
      "16 priority levels (0 real-time, 15 idle), a five-state FSM, 256 task slots, and up to 8 CPUs with Local APIC. FXSAVE context is stored 16-byte aligned.")],
    ["memory", tr(lang, "الذاكرة", "Memory"), tr(lang,
      "PMM بنمط Bitmap بإطارات 4 KiB، كومة بدمج ثنائي الاتجاه، وجداول صفحات رباعية المستويات عبر سمتي FrameAllocator وPhysAccess.",
      "Bitmap PMM with 4 KiB frames, a coalescing heap, and 4-level page tables behind the FrameAllocator and PhysAccess traits.")],
    ["network", tr(lang, "التراسل IPC", "IPC"), tr(lang,
      "صناديق بريد حلقية بعمق 16 رسالة و256 بايت للرسالة، 128 منفذاً و256 نقطة نهاية لكل مهمة، مسار سريع في السجلات، وWaitSets وترحيل منافذ ساخن.",
      "Ring mailboxes 16 messages deep with 256-byte payloads, 128 ports and 256 endpoints per task, a register fast path, WaitSets, and hot port migration.")],
    ["shield", tr(lang, "القدرات", "Capabilities"), tr(lang,
      "CSpace بثمانية أنواع قدرات وثلاث بتات حقوق (قراءة، كتابة، منح) في 128 خانة. التفويض عبر derive يقلّص الحقوق فقط، وrevoke يسحب الشجرة كاملة.",
      "CSpace with eight capability types and three rights bits (read, write, grant) in 128 slots. derive only attenuates rights, and revoke retracts the whole subtree.")],
    ["terminal", tr(lang, "نداءات النظام", "Syscalls"), tr(lang,
      "80 نداءً إنتاجياً في النطاق 0–84 مع فجوات محفوظة، و3 نداءات اختبار ذاتي (97–99). التوجيه والتحقق من المؤشرات والقدرات في بوابة واحدة.",
      "80 production calls across 0–84 with reserved gaps, plus 3 self-test calls (97–99). Routing, pointer sanitization, and capability checks pass through one gate.")],
    ["fingerprint", tr(lang, "الثقة والاستمرارية", "Trust & continuity"), tr(lang,
      "تحقق المحمل من بصمة SHA-256 للنواة مع مقارنة ثابتة الزمن، إشارات مع رمز عودة آمن، انعكاس الأخطاء، ولقطات حالة الاتصال مع تراجع.",
      "The bootloader checks the kernel SHA-256 with a constant-time compare; signal-return cookies, fault reflection, and communication snapshots with rollback protect continuity.")],
  ];

  const allRows = packageRows(lang) + totalRow(lang);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: tr(lang, "معمارية نواة كيت4", "Qet4 microkernel architecture"),
    description: tr(lang, "تسلسل الإقلاع، خريطة العناوين، الأنظمة الفرعية، و14 حزمة نقية.", "Boot sequence, address-space map, subsystems, and 14 pure packages."),
    inLanguage: lang,
    mainEntityOfPage: abs(lang, "architecture/"),
    author: { "@type": "Organization", name: "Qtoom" },
    publisher: { "@type": "Organization", name: "Qtoom", logo: { "@type": "ImageObject", url: `${SITE.url}/img/icon-512.png` } },
  };

  const body = `
${pageHero({
  lang,
  crumbs: [{ label: tr(lang, "المعمارية", "Architecture") }],
  eyebrow: tr(lang, "المعمارية", "Architecture"),
  title: tr(lang, "نواة صغيرة تحمل<br><span class=\"grad-text\">حدوداً واضحة.</span>", "A small kernel with<br><span class=\"grad-text\">explicit boundaries.</span>"),
  lede: tr(lang,
    "كيت4 يبقي في Ring 0 إدارة الذاكرة والجدولة والتراسل وفرض القدرات، ويدفع السائقين والخدمات إلى Ring 3. هذه الصفحة تلخص تسلسل الإقلاع، خريطة العناوين، الأنظمة الفرعية، والحزم الأربع عشرة.",
    "Qet4 keeps memory management, scheduling, IPC, and capability enforcement in Ring 0, and pushes drivers and services into Ring 3. This page summarizes the boot path, address-space map, subsystems, and all 14 pure packages."),
})}

<section class="section section-tight">
  <div class="container">
    ${sectionHead(lang, {
      eyebrow: tr(lang, "من الفيرموير إلى النواة", "Firmware to kernel"),
      title: tr(lang, "سبع خطوات إقلاع.", "A seven-step boot path."),
      lede: tr(lang, "لا GRUB ولا Limine: تطبيق UEFI مكتوب من الصفر بلغة Rust خالص (no_std) يتولى الإقلاع ثم يقفز مباشرة إلى النواة.", "No GRUB and no Limine: a from-scratch pure-Rust (no_std) UEFI application owns the boot and jumps straight into the kernel."),
    })}
    <ol class="flow-grid">
      ${steps.map(([n, title, text]) => `<li class="flow-step"><span class="flow-num mono">${n}</span><h3>${esc(title)}</h3><p>${esc(text)}</p></li>`).join("")}
    </ol>
    <div class="diagram-grid">
      ${bootDiagram(lang)}
      ${addressDiagram(lang)}
    </div>
  </div>
</section>

<section class="section section-alt">
  <div class="container">
    ${sectionHead(lang, {
      eyebrow: tr(lang, "الذاكرة", "Memory"),
      title: tr(lang, "فضاء عناوين واحد، حدوده مثبتة وقت الترجمة.", "One address space, boundaries fixed at compile time."),
      lede: tr(lang, "تُعرَّف الثوابت في abi/src/layout.rs وتُفحص بتأكيدات const: أي ترتيب خاطئ للنطاقات يمنع البناء.", "Constants live in abi/src/layout.rs and are checked by const assertions: a wrong region order fails the build."),
    })}
    <div class="card map-card">
      <div class="panel-head"><span class="mono">abi/src/layout.rs</span><span class="badge-soft">${esc(tr(lang, "صفحة 4 KiB", "4 KiB pages"))}</span></div>
      ${tableWrap("", [tr(lang, "المنطقة", "Region"), tr(lang, "العنوان", "Address"), tr(lang, "الغرض", "Purpose")],
        regions.map(([nameAr, nameEn, addr, purposeEn, purposeAr]) => `<tr><td><strong>${esc(tr(lang, nameAr, nameEn))}</strong></td><td><code class="addr">${esc(addr)}</code></td><td>${esc(tr(lang, purposeAr, purposeEn))}</td></tr>`).join(""),
        "spec-table")}
    </div>
  </div>
</section>

<section class="section">
  <div class="container">
    ${sectionHead(lang, {
      eyebrow: tr(lang, "الأنظمة الفرعية", "Subsystems"),
      title: tr(lang, "الآليات التي تُبقي النواة صغيرة.", "The mechanisms that keep the kernel small."),
      lede: tr(lang, "أرقام الحدود أدناه مأخوذة من الكود الحالي مباشرةً، مع تمييز واضح بين الحزم النقية وكود التكامل في core.", "The limits below come straight from the current code, clearly separating pure packages from the integration code in core."),
    })}
    <div class="card-grid card-grid-3">
      ${subsystems.map(([ic, title, text]) => `<article class="card feature-card">
        <span class="card-icon">${icon(ic, 22)}</span>
        <h3 class="card-title">${esc(title)}</h3>
        <p class="card-text">${esc(text)}</p>
      </article>`).join("")}
    </div>
  </div>
</section>

<section class="section section-alt">
  <div class="container">
    ${sectionHead(lang, {
      eyebrow: tr(lang, "الحزم", "Packages"),
      title: tr(lang, "14 حزمة نقية بلا حالة عالمية.", "14 pure packages with no global state."),
      lede: tr(lang, "اختبارات الوحدة وإثباتات Kani معدودة من الكود المصدري لكل حزمة. الحزم النقية لا تملك حالة عالمية ولا تعتمد على بعضها إلا عبر مسارات ABI محددة.", "Unit tests and Kani proofs are counted from each package's source. Pure packages hold no global state and depend on each other only through explicit ABI paths."),
    })}
    <div class="card map-card">
      ${tableWrap("", [tr(lang, "الحزمة", "Package"), tr(lang, "الدور", "Role"), tr(lang, "اختبارات", "Tests"), "Kani"], allRows, "spec-table")}
      <p class="panel-note">${esc(tr(lang, "المكوّن الإضافي غير المعدود أعلاه هو core: كود التكامل الحي الذي يربط الحزم بالعتاد (GDT/IDT/APIC/جداول الصفحات).", "The live integration crate core (GDT/IDT/APIC/page tables wiring the packages to hardware) is not part of the pure-package count above."))}</p>
    </div>
    <div class="cta-row cta-center">
      <a class="btn btn-primary" href="${pageHref(lang, "docs/")}">${esc(tr(lang, "افتح الأدلة الهندسية", "Open the engineering guides"))}${icon("arrow", 18, "dir-icon")}</a>
      <a class="btn btn-ghost" href="${pageHref(lang, "security/")}">${esc(tr(lang, "الأمان والتحقق", "Security & verification"))}</a>
    </div>
  </div>
</section>`;

  return {
    title: tr(lang, "المعمارية — كيت4", "Architecture — Qet4"),
    description: tr(lang,
      "تسلسل إقلاع UEFI، خريطة فضاء العناوين 128 GiB، الجدولة وIPC والقدرات، و14 حزمة نقية في نواة كيت4.",
      "UEFI boot path, the 128 GiB address-space map, scheduling, IPC, capabilities, and 14 pure packages in the Qet4 microkernel."),
    active: "architecture",
    jsonLd,
    type: "article",
    body,
  };
}

export function securityPage(lang) {
  const pillars = [
    ["shield", tr(lang, "وصول عبر قدرات فقط", "Access only through capabilities"), tr(lang,
      "لا أعلام هوية ضمنية: كل مورد يحتاج قدرة في CSpace من 128 خانة. ثمانية أنواع وثلاث بتات حقوق، والتفويض يقلّص الحقوق ولا يضاعفها.",
      "No implicit identity flags: every resource needs a capability in a 128-slot CSpace. Eight types and three rights bits; delegation attenuates rights and never amplifies them.")],
    ["cpu", tr(lang, "سائقون في Ring 3", "Drivers in Ring 3"), tr(lang,
      "السائقون لا يعملون في النواة. يصلون إلى العتاد عبر نداءات محددة: SYS_DEVICE_MAP_MMIO، SYS_IRQ_BIND_ENDPOINT، SYS_PORT_IO، SYS_DMA_ALLOC، وعمليات PCI.",
      "Drivers do not run in the kernel. They reach hardware through specific calls: SYS_DEVICE_MAP_MMIO, SYS_IRQ_BIND_ENDPOINT, SYS_PORT_IO, SYS_DMA_ALLOC, and PCI operations.")],
    ["map", tr(lang, "عزل فضاء العناوين", "Address-space isolation"), tr(lang,
      "جداول صفحات رباعية المستوى لكل مهمة، النواة في النصف العلوي، وفضاء مستخدم حتى 128 GiB. ثوابت التخطيط مؤكدة وقت الترجمة.",
      "Per-task 4-level page tables, the kernel in the higher half, and up to 128 GiB of user space. Layout constants are asserted at compile time.")],
    ["file", tr(lang, "تحليل دفاعي للملفات", "Defensive binary parsing"), tr(lang,
      "يمر ملف ELF64 عبر عشرة صمامات أمان: الحجم، السحر، الفئة والمعمارية، حسابات checked_*، احتواء العناوين، وحظر فضاء النواة وسقف 16 MiB للمقطع.",
      "Every ELF64 file passes ten defense valves: size, magic, class and machine, checked_* arithmetic, address containment, kernel-space exclusion, and a 16 MiB segment cap.")],
    ["terminal", tr(lang, "تطهير حدود النظام", "Hardened syscall boundary"), tr(lang,
      "تُفحص مؤشرات المستخدم ضد اللاعنونة الكانونية والالتفاف وتعدّي حدود المستخدم قبل أي وصول. النداء المجهول يُرفض، والقدرات تُفحص لكل عملية.",
      "User pointers are checked against non-canonical addresses, overflow, and user-range bounds before access. Unknown calls are rejected and capabilities are checked per operation.")],
    ["fingerprint", tr(lang, "سلامة صورة الإقلاع", "Boot image integrity"), tr(lang,
      "يتحقق المحمل من SHA-256 للنواة بمقارنة ثابتة الزمن مع البصمة المدمجة عند البناء، ويرفض الإقلاع الصارم عند غياب مرجع تحقق. يوفّر الكود أيضاً متحقق Ed25519.",
      "The bootloader compares the kernel SHA-256 against the build-embedded hash in constant time and strict mode refuses to boot without a verification reference. An Ed25519 verifier is also present.")],
  ];

  const proofs = {
    abi: tr(lang, "ثوابت ABI وتخطيط العناوين؛ لا فرضيات Kani", "Shared ABI constants and layout; no Kani harnesses"),
    arch: tr(lang, "ثوابت GDT وTSS وIDT", "GDT, TSS, and IDT invariants"),
    bootloader: tr(lang, "ترويسات EFI، GOP، خريطة الذاكرة، تحميل ELF، ExitBootServices", "EFI headers, GOP, memory map, ELF loading, ExitBootServices"),
    cap: tr(lang, "حتمية السحب، احتواء الحقوق، استحالة التصعيد", "Revocation determinism, rights containment, no privilege escalation"),
    console: tr(lang, "ثوابت وظائف العرض النصي والإطار", "Console helper invariants"),
    elf: tr(lang, "رفض السحر، احتواء العناوين، حظر فضاء النواة، أمان الالتفاف", "Magic rejection, vaddr containment, kernel exclusion, overflow safety"),
    heap: tr(lang, "انعدام التداخل، المحاذاة، كمال الدمج، انعدام تسريب الحشو", "No overlap, alignment, coalescing completeness, no padding leak"),
    ipc: tr(lang, "ترتيب FIFO، حدود العدّاد، سلامة الذيل، انعدام الكتابة الصامتة", "FIFO order, bounded count, tail safety, no silent overwrite"),
    irq: tr(lang, "حماية IRQ 0، حدود الفهارس، تنظيف الإلغاء، دورة الحظر/التأكيد", "IRQ 0 protection, index bounds, unregister cleanup, mask/ack"),
    pmm: tr(lang, "انعدام التخصيص المزدوج، العدّادات، O(1)، الالتفاف، استرجاع الإطارات", "No double allocation, counters, O(1), overflow safety, frame recovery"),
    sched: tr(lang, "حظر Blocked→Running، سيادة الأولوية، Running واحد، محاذاة FXSAVE", "Blocked→Running forbidden, priority dominance, single Running, FXSAVE alignment"),
    sync: tr(lang, "الاستبعاد المتبادل، استعادة IF، حتمية try_lock، تحرير Drop", "Mutual exclusion, IF restoration, try_lock determinism, unlock on Drop"),
    syscall: tr(lang, "رفض المجهول، تطهير مؤشرات النواة، فرض القدرات، حتمية التوجيه", "Unknown rejection, kernel-pointer sanitization, capability enforcement, dispatch determinism"),
    vmm: tr(lang, "حفظ الإزاحة، الكانونية، فصل الأعلام، عزل الامتيازات، حتمية فك الربط", "Offset preservation, canonicality, flag/address separation, privilege isolation, unmap determinism"),
  };

  const proofRows = PACKAGE_STATS.map((p) => `<tr>
    <td><code>${esc(p.pkg)}</code></td>
    <td>${esc(proofs[p.pkg] || pick(lang, p.note))}</td>
    <td class="num-col">${num(p.tests)}</td>
    <td class="num-col">${p.kani ? num(p.kani) : "—"}</td>
  </tr>`).join("") + totalRow(lang);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: tr(lang, "الأمان والتحقق في كيت4", "Qet4 security and verification"),
    description: tr(lang, "نموذج العزل بالقدرات، تطهير حدود النظام، ومصفوفة 193 اختباراً و106 إثباتات Kani.", "Capability isolation, hardened syscall boundaries, and a matrix of 193 tests and 106 Kani proofs."),
    inLanguage: lang,
    mainEntityOfPage: abs(lang, "security/"),
    author: { "@type": "Organization", name: "Qtoom" },
    publisher: { "@type": "Organization", name: "Qtoom", logo: { "@type": "ImageObject", url: `${SITE.url}/img/icon-512.png` } },
  };

  const body = `
${pageHero({
  lang,
  crumbs: [{ label: tr(lang, "الأمان", "Security") }],
  eyebrow: tr(lang, "الأمان والتحقق", "Security & verification"),
  title: tr(lang, "الثقة محدودة،<br><span class=\"grad-text\">لا مفترضة.</span>", "Trust is bounded,<br><span class=\"grad-text\">not assumed.</span>"),
  lede: tr(lang,
    "تُبنى حماية كيت4 على حدود صريحة: قدرات بدل صلاحيات ضمنية، سائقون خارج النواة، بوابات تتحقق من كل مؤشر، وبراهين رياضية للمكونات النقية. ونطاق هذه البراهين معلن بصراحة.",
    "Qet4 security rests on explicit boundaries: capabilities instead of implicit privilege, drivers outside the kernel, gates that validate every pointer, and formal proofs for the pure components. The scope of those proofs is stated plainly."),
})}

<section class="section section-tight">
  <div class="container">
    <dl class="stat-band stat-band-compact">
      <div class="stat"><dt>${esc(tr(lang, "اختبار وحدة", "Unit tests"))}</dt><dd>${STATS.tests}</dd></div>
      <div class="stat"><dt>${esc(tr(lang, "فرضية Kani", "Kani harnesses"))}</dt><dd>${STATS.proofs}</dd></div>
      <div class="stat"><dt>${esc(tr(lang, "مكوّن مثبت", "Proven components"))}</dt><dd>13</dd></div>
      <div class="stat"><dt>${esc(tr(lang, "حزمة نقية", "Pure packages"))}</dt><dd>${STATS.packages}</dd></div>
    </dl>
  </div>
</section>

<section class="section">
  <div class="container">
    ${sectionHead(lang, {
      eyebrow: tr(lang, "نموذج الأمان", "Security model"),
      title: tr(lang, "ستة حدود تصنع الفرق.", "Six boundaries that do the work."),
      lede: tr(lang, "كل ادعاء أدناه يقابله مسار كود أو ثابت مذكور بالاسم؛ لا شعارات تسويقية.", "Every claim below maps to named code or constants; no marketing language."),
    })}
    <div class="card-grid card-grid-3">
      ${pillars.map(([ic, title, text]) => `<article class="card feature-card">
        <span class="card-icon">${icon(ic, 22)}</span>
        <h3 class="card-title">${esc(title)}</h3>
        <p class="card-text">${esc(text)}</p>
      </article>`).join("")}
    </div>
  </div>
</section>

<section class="section section-alt">
  <div class="container">
    ${sectionHead(lang, {
      eyebrow: tr(lang, "مصفوفة التحقق", "Verification matrix"),
      title: tr(lang, "ماذا يُثبت، وأين تتوقف البراهين؟", "What is proved, and where proofs stop."),
      lede: tr(lang, "الأعداد التالية معدودة مباشرةً من الكود: كل #[test] وكل #[kani::proof] في الحزم الأربع عشرة.", "The numbers below are counted directly from code: every #[test] and every #[kani::proof] in the 14 packages."),
    })}
    <div class="card map-card">
      ${tableWrap("", [tr(lang, "الحزمة", "Package"), tr(lang, "خصائص مثبتة أو مغطاة", "Proven or covered properties"), tr(lang, "اختبارات", "Tests"), "Kani"], proofRows, "spec-table")}
    </div>
    <div class="callout">
      <span class="callout-icon">${icon("shield", 22)}</span>
      <div>
        <h3>${esc(tr(lang, "نطاق صريح وشفافية", "Explicit scope and transparency"))}</h3>
        <p>${esc(tr(lang,
          "تغطي Kani الحزم النقية ووحدات arch وبوتلودر. لا تثبت كود العتاد المباشر في core ولا تعليمات الجمعية؛ هذه تغطيها اختبارات الوحدة واختبارات التكامل على QEMU. تذكر وثائق النواة القديمة 89 إثباتاً و166 اختباراً، بينما تعرض هذه الصفحة الأرقام الحالية 106 و193.",
          "Kani covers the pure packages, arch, and the bootloader. It does not prove the bare-metal code in core or assembly; those are covered by unit tests and integration runs on QEMU. Older kernel documents cite 89 proofs and 166 tests, while this page reports the current counts: 106 and 193."))}</p>
      </div>
    </div>
    <p class="fine-print">${esc(tr(lang,
      "للإبلاغ عن ثغرة أمنية، اتبع المادة 6 من ترخيص Qet4 عبر القنوات الرسمية لشركة كتوم. الإبلاغ لا يُعد مساهمة ولا يمنح حقاً ملكياً.",
      "To report a vulnerability, follow Article 6 of the Qet4 license through Qtoom's official channels. A report is not a contribution and grants no ownership claim."))} <a href="${pageHref(lang, "license/")}#article-6">${esc(tr(lang, "المادة 6", "Article 6"))}</a></p>
  </div>
</section>
${disclosureSection(lang)}`;

  return {
    title: tr(lang, "الأمان والتحقق — كيت4", "Security & verification — Qet4"),
    description: tr(lang,
      "نموذج أمان كيت4: قدرات صريحة، سائقون في Ring 3، تطهير المؤشرات، 193 اختباراً و106 إثباتات Kani مع نطاق معلن.",
      "Qet4 security model: explicit capabilities, Ring 3 drivers, pointer sanitization, 193 tests, and 106 Kani proofs with a clearly stated scope."),
    active: "security",
    jsonLd,
    type: "article",
    body,
  };
}

export function syscallsPage(lang) {
  const cats = Object.keys(SYSCALL_CATEGORIES).filter((k) => k !== "all");
  const counts = Object.fromEntries(cats.map((c) => [c, SYSCALLS.filter((s) => s.cat === c).length]));
  const prod = SYSCALLS.filter((s) => s.production).length;
  const self = SYSCALLS.length - prod;

  const rows = SYSCALLS.map((s) => {
    const catLabel = pick(lang, SYSCALL_CATEGORIES[s.cat]);
    const desc = tr(lang, s.ar, s.en);
    const search = `${s.num} ${s.name} ${s.ar} ${s.en} ${catLabel} ${desc}`.toLowerCase();
    return `<tr id="syscall-${s.num}" data-syscall data-cat="${esc(s.cat)}" data-search="${esc(search)}">
      <td class="num-col mono">${s.num}</td>
      <td><code class="sc-name">${esc(s.name)}</code>${s.production ? "" : `<span class="selftest-badge">${esc(tr(lang, "اختبار ذاتي", "self-test"))}</span>`}</td>
      <td><span class="chip chip-cat">${esc(catLabel)}</span></td>
      <td>${esc(desc)}</td>
    </tr>`;
  }).join("");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: tr(lang, "مرجع نداءات نظام كيت4", "Qet4 syscall reference"),
    description: tr(lang, "جدول الـ 83 ثابتاً في ABI: 80 نداءً إنتاجياً و3 نداءات اختبار ذاتي.", "The 83 ABI constants: 80 production calls and 3 self-test calls."),
    inLanguage: lang,
    mainEntityOfPage: abs(lang, "syscalls/"),
    author: { "@type": "Organization", name: "Qtoom" },
    publisher: { "@type": "Organization", name: "Qtoom", logo: { "@type": "ImageObject", url: `${SITE.url}/img/icon-512.png` } },
  };

  const body = `
${pageHero({
  lang,
  crumbs: [{ label: tr(lang, "نداءات النظام", "Syscalls") }],
  eyebrow: tr(lang, "مرجع ABI", "ABI reference"),
  title: tr(lang, "83 ثابتاً.<br><span class=\"grad-text\">80 نداءً إنتاجياً.</span>", "83 constants.<br><span class=\"grad-text\">80 production calls.</span>"),
  lede: tr(lang,
    "تعريفات نداءات النظام في abi/src/syscall.rs موزعة على النطاق 0–84 مع خمس فجوات محفوظة (7، 8، 10، 11، 12). الأرقام 97–99 محجوزة لاختبارات ABI الذاتية ولا تُفعّل إلا بميزة abi-selftest.",
    "Syscall definitions in abi/src/syscall.rs span 0–84 with five reserved gaps (7, 8, 10, 11, 12). Numbers 97–99 are ABI self-tests enabled only by the abi-selftest feature."),
})}

<section class="section section-tight">
  <div class="container">
    <dl class="stat-band stat-band-compact">
      <div class="stat"><dt>${esc(tr(lang, "نداء إنتاجي", "Production calls"))}</dt><dd>${prod}</dd></div>
      <div class="stat"><dt>${esc(tr(lang, "نداء اختبار ذاتي", "Self-test calls"))}</dt><dd>${self}</dd></div>
      <div class="stat"><dt>${esc(tr(lang, "فئة", "Categories"))}</dt><dd>${cats.length}</dd></div>
      <div class="stat"><dt>${esc(tr(lang, "أرقام محفوظة", "Reserved gaps"))}</dt><dd>5</dd></div>
    </dl>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="filter-bar" data-syscall-controls>
      <div class="search-field">
        <label class="sr-only" for="syscall-search">${esc(T[lang].searchLabel)}</label>
        ${icon("search", 18)}
        <input id="syscall-search" type="search" placeholder="${esc(T[lang].searchPlaceholder)}" autocomplete="off" spellcheck="false" data-syscall-search>
      </div>
      <div class="chip-row" role="group" aria-label="${esc(T[lang].filterLabel)}">
        <button class="filter-chip is-active" type="button" data-syscall-cat="all" aria-pressed="true">${esc(pick(lang, SYSCALL_CATEGORIES.all))} <span class="chip-count">${SYSCALLS.length}</span></button>
        ${cats.map((c) => `<button class="filter-chip" type="button" data-syscall-cat="${esc(c)}" aria-pressed="false">${esc(pick(lang, SYSCALL_CATEGORIES[c]))} <span class="chip-count">${counts[c]}</span></button>`).join("")}
      </div>
      <p class="filter-status" role="status" aria-live="polite" data-syscall-status>${num(SYSCALLS.length)} ${esc(T[lang].resultsCount)}</p>
    </div>
    <div class="table-wrap">
      <table class="data-table syscall-table" id="syscall-table">
        <caption class="sr-only">${esc(tr(lang, "جدول نداءات النظام في كيت4", "Qet4 syscall table"))}</caption>
        <thead><tr>
          <th scope="col">${esc(T[lang].tableNum)}</th>
          <th scope="col">${esc(T[lang].tableName)}</th>
          <th scope="col">${esc(T[lang].tableCategory)}</th>
          <th scope="col">${esc(T[lang].tableDesc)}</th>
        </tr></thead>
        <tbody data-syscall-body>${rows}</tbody>
      </table>
    </div>
    <p class="empty-state" data-syscall-empty hidden>${esc(T[lang].noResults)}</p>
    <noscript><p class="fine-print">${esc(tr(lang, "يعمل هذا الجدول كاملاً دون JavaScript؛ البحث والتصفية يحتاجان JavaScript.", "The full table works without JavaScript; search and filtering require JavaScript."))}</p></noscript>
    <div class="callout callout-soft">
      <span class="callout-icon">${icon("terminal", 22)}</span>
      <div>
        <h3>${esc(tr(lang, "من الرقم إلى المعالج", "From number to handler"))}</h3>
        <p>${esc(tr(lang,
          "تستقبل core/src/syscall/mod.rs الرقم وست وسائط وتعيد u64. النداء المجهول يعيد u64::MAX. الحزمة النقية qet4_syscall هي المرجع المثبت للتوجيه وتطهير المؤشرات وفحص القدرات، بينما يوزّع الموزّع الحي النداءات الإنتاجية الثمانين والثلاثة الاختبارية.",
          "core/src/syscall/mod.rs takes the number and six arguments and returns a u64; an unknown call returns u64::MAX. The pure qet4_syscall package is the verified reference for routing, pointer sanitization, and capability checks, while the live dispatcher serves all 80 production calls and the 3 self-test calls."))}</p>
      </div>
    </div>
    <div class="cta-row cta-center">
      <a class="btn btn-ghost" href="${pageHref(lang, "docs/syscall/")}">${esc(tr(lang, "دليل بوابة النداءات", "Syscall gate guide"))}${icon("arrow", 17, "dir-icon")}</a>
      <a class="btn btn-ghost" href="${pageHref(lang, "architecture/")}">${esc(tr(lang, "المعمارية", "Architecture"))}</a>
    </div>
  </div>
</section>`;

  return {
    title: tr(lang, "مرجع نداءات النظام — كيت4", "Syscall reference — Qet4"),
    description: tr(lang,
      "قائمة نداءات نظام كيت4 الكاملة: 80 نداءً إنتاجياً في ABI و3 نداءات اختبار ذاتي مع بحث وتصفية.",
      "The complete Qet4 syscall table: 80 production ABI calls and 3 self-test calls, with search and category filters."),
    active: "syscalls",
    jsonLd,
    type: "article",
    extraJs: "syscalls",
    body,
  };
}

export function milestonesPage(lang) {
  const tags = Object.keys(MILESTONE_TAGS).filter((k) => k !== "all");
  const counts = Object.fromEntries(tags.map((tag) => [tag, MILESTONES.filter((m) => m.tag === tag).length]));

  const items = MILESTONES.map((m) => `<li class="timeline-item" id="milestone-${esc(m.n)}" data-milestone data-tag="${esc(m.tag)}">
    <div class="timeline-marker" aria-hidden="true"><span class="mono">${esc(m.n)}</span></div>
    <article class="timeline-card">
      <div class="milestone-top">
        <span class="tag-badge tag-${esc(m.tag)}">${esc(pick(lang, MILESTONE_TAGS[m.tag]))}</span>
        <time datetime="${esc(m.date)}">${esc(formatDate(m.date, lang))}</time>
      </div>
      <h2>${esc(pick(lang, m.title))}</h2>
      <p>${esc(pick(lang, m.summary))}</p>
    </article>
  </li>`).join("");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: tr(lang, "محطات تطوير نواة كيت4", "Qet4 kernel milestones"),
    numberOfItems: MILESTONES.length,
    itemListElement: MILESTONES.map((m, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: pick(lang, m.title),
      description: pick(lang, m.summary),
    })),
  };

  const body = `
${pageHero({
  lang,
  crumbs: [{ label: tr(lang, "المحطات", "Milestones") }],
  eyebrow: tr(lang, "سجل التطوير", "Build log"),
  title: tr(lang, "29 محطة.<br><span class=\"grad-text\">خمسة أسابيع.</span>", "29 milestones.<br><span class=\"grad-text\">Five weeks.</span>"),
  lede: tr(lang,
    "من أول إقلاع على QEMU في 19 سبتمبر 2026 إلى حزم نقية مثبتة رياضياً في 25 أكتوبر 2026. السجل تاريخي: المحطات المبكرة تصف نموذج BIOS/Multiboot2 الأول الذي استُبدل لاحقاً بمحمل UEFI النقي في المحطة 18.",
    "From the first QEMU boot on 19 September 2026 to formally verified pure packages on 25 October 2026. The log is historical: early entries describe the first BIOS/Multiboot2 prototype, later replaced by the pure UEFI bootloader in milestone 18."),
})}

<section class="section">
  <div class="container">
    <div class="filter-bar">
      <div class="chip-row" role="group" aria-label="${esc(T[lang].filterLabel)}">
        <button class="filter-chip is-active" type="button" data-milestone-tag="all" aria-pressed="true">${esc(pick(lang, MILESTONE_TAGS.all))} <span class="chip-count">${MILESTONES.length}</span></button>
        ${tags.map((tag) => `<button class="filter-chip" type="button" data-milestone-tag="${esc(tag)}" aria-pressed="false">${esc(pick(lang, MILESTONE_TAGS[tag]))} <span class="chip-count">${counts[tag]}</span></button>`).join("")}
      </div>
      <p class="filter-status" role="status" aria-live="polite" data-milestone-status>${num(MILESTONES.length)} ${esc(T[lang].resultsCount)}</p>
    </div>
    <ol class="timeline" data-milestone-list>${items}</ol>
    <p class="empty-state" data-milestone-empty hidden>${esc(T[lang].noResults)}</p>
  </div>
</section>`;

  return {
    title: tr(lang, "المحطات — كيت4", "Milestones — Qet4"),
    description: tr(lang,
      "سجل محطات تطوير نواة كيت4: 29 مرحلة من الإقلاع الأول على QEMU إلى الحزم النقية المثبتة رياضياً.",
      "The Qet4 kernel build log: 29 milestones from the first QEMU boot to formally verified pure packages."),
    active: "milestones",
    jsonLd,
    type: "article",
    body,
  };
}

export function docsIndexPage(lang) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: tr(lang, "أدلة نواة كيت4 الهندسية", "Qet4 engineering guides"),
    inLanguage: lang,
    mainEntityOfPage: abs(lang, "docs/"),
    hasPart: DOCS.map((d) => ({ "@type": "TechArticle", headline: pick(lang, d.title), url: abs(lang, `docs/${d.slug}/`) })),
  };

  const body = `
${pageHero({
  lang,
  crumbs: [{ label: tr(lang, "التوثيق", "Documentation") }],
  eyebrow: tr(lang, "التوثيق", "Documentation"),
  title: tr(lang, "12 دليلاً.<br><span class=\"grad-text\">مُتحقق منها من الكود.</span>", "12 guides.<br><span class=\"grad-text\">Verified against code.</span>"),
  lede: tr(lang,
    "كل دليل يشرح حزمة واحدة: تصميمها، حدودها، واجهتها العامة، وضماناتها المثبتة. الأرقام محدثة من لقطة المصدر الحالية وتتجاوز الأرقام المتقادمة في الوثائق القديمة.",
    "Each guide covers one package: its design, boundaries, public surface, and proven guarantees. Figures are current as of the source snapshot and supersede stale numbers in older documents."),
})}

<section class="section section-tight">
  <div class="container">
    <div class="card-grid card-grid-3">
      ${DOCS.map((d) => docCard(lang, d)).join("")}
    </div>
    <div class="callout callout-soft">
      <span class="callout-icon">${icon("book", 22)}</span>
      <div>
        <h3>${esc(tr(lang, "ملاحظة على الترجمة", "A note on translations"))}</h3>
        <p>${esc(tr(lang,
          "النسخة العربية هي الأصل، والنسخ الأخرى ترجمات هندسية للمحتوى نفسه. النص القانوني الرسمي للترخيص متاح بالعربية والإنجليزية في صفحة الترخيص، والنص العربي هو الحاكم.",
          "Arabic is the original language and the other locales are engineering translations of the same content. The official legal text is available in Arabic and English on the license page, where the Arabic version governs."))}</p>
      </div>
    </div>
  </div>
</section>`;

  return {
    title: tr(lang, "التوثيق — كيت4", "Documentation — Qet4"),
    description: tr(lang,
      "أدلة معمارية لنواة كيت4: المحمل، الذاكرة، الجدولة، القدرات، IPC، ELF، النداءات، المقاطعات، التزامن، والتحقق.",
      "Engineering guides for the Qet4 microkernel: bootloader, memory, scheduling, capabilities, IPC, ELF, syscalls, IRQs, sync, and verification."),
    active: "docs",
    jsonLd,
    type: "website",
    body,
  };
}

export function docPage(lang, slug) {
  const index = DOCS.findIndex((d) => d.slug === slug);
  const doc = DOCS[index];
  const prev = DOCS[index - 1];
  const next = DOCS[index + 1];
  const toc = [];
  let matrixHtml = "";
  let sectionsHtml = "";

  doc.sections.forEach((sec, i) => {
    const id = `section-${i + 1}`;
    toc.push({ id, label: pick(lang, sec.h) });
    sectionsHtml += `<section class="doc-section" aria-labelledby="${id}">
      <h2 id="${id}">${esc(pick(lang, sec.h))}</h2>
      ${sec.p ? `<p>${esc(pick(lang, sec.p))}</p>` : ""}
      ${sec.list ? `<ul class="check-list">${sec.list.map((li) => `<li>${icon("check", 17)}<span>${esc(pick(lang, li))}</span></li>`).join("")}</ul>` : ""}
      ${sec.p2 ? `<p>${esc(pick(lang, sec.p2))}</p>` : ""}
    </section>`;
    if (doc.matrix && i === 0) {
      matrixHtml = `<div class="card map-card doc-matrix">
        ${tableWrap("", [tr(lang, "الحزمة", "Package"), tr(lang, "الدور", "Role"), tr(lang, "اختبارات", "Tests"), "Kani"], packageRows(lang) + totalRow(lang), "spec-table")}
      </div>`;
    }
  });

  const apiHtml = doc.apis.length
    ? `<section class="doc-section" aria-labelledby="api-surface">
        <h2 id="api-surface">${esc(tr(lang, "الواجهة البرمجية العامة", "Public API surface"))}</h2>
        <p>${esc(tr(lang, "أسماء الدوال والأنواع المصدّرة من الحزمة كما تظهر في الكود المصدري.", "Exported functions and types exactly as named in the package source."))}</p>
        <ul class="api-list">${doc.apis.map((a) => `<li><code>${esc(a)}</code></li>`).join("")}</ul>
      </section>`
    : "";

  const facts = [
    doc.tests ? `<div><dt>${esc(T[lang].tests)}</dt><dd>${num(doc.tests)}</dd></div>` : "",
    doc.kani ? `<div><dt>Kani</dt><dd>${num(doc.kani)}</dd></div>` : "",
    doc.source ? `<div><dt>${esc(T[lang].source)}</dt><dd><code>${esc(doc.source)}</code></dd></div>` : "",
    doc.error ? `<div><dt>${esc(tr(lang, "نموذج الأخطاء", "Error model"))}</dt><dd><code>${esc(doc.error)}</code></dd></div>` : "",
  ].join("");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: pick(lang, doc.title),
    description: pick(lang, doc.desc),
    inLanguage: lang,
    mainEntityOfPage: abs(lang, `docs/${doc.slug}/`),
    author: { "@type": "Organization", name: "Qtoom" },
    publisher: { "@type": "Organization", name: "Qtoom", logo: { "@type": "ImageObject", url: `${SITE.url}/img/icon-512.png` } },
  };

  const body = `
${pageHero({
  lang,
  crumbs: [{ label: tr(lang, "التوثيق", "Documentation"), href: pageHref(lang, "docs/") }, { label: pick(lang, doc.title) }],
  eyebrow: `${doc.subtitle}${doc.source ? ` · ${doc.source}` : ""}`,
  title: `<span class="title-icon">${icon(doc.icon, 30)}</span>${esc(pick(lang, doc.title))}`,
  lede: pick(lang, doc.lead),
})}

<section class="section section-tight">
  <div class="container doc-layout">
    <aside class="doc-toc">
      <div class="toc-card">
        <p class="toc-title">${esc(tr(lang, "في هذه الصفحة", "On this page"))}</p>
        <ol>
          ${toc.map((item) => `<li><a href="#${item.id}">${esc(item.label)}</a></li>`).join("")}
          ${doc.apis.length ? `<li><a href="#api-surface">${esc(tr(lang, "الواجهة البرمجية", "API surface"))}</a></li>` : ""}
        </ol>
        <dl class="doc-facts">${facts}</dl>
        <a class="back-link" href="${pageHref(lang, "docs/")}">${icon("arrow", 15, "dir-icon")}${esc(T[lang].backToDocs)}</a>
      </div>
    </aside>
    <article class="doc-article">
      <div class="doc-intro">
        <p>${esc(pick(lang, doc.desc))}</p>
      </div>
      ${sectionsHtml}
      ${matrixHtml}
      ${apiHtml}
      <nav class="doc-nav" aria-label="${esc(tr(lang, "التنقل بين الأدلة", "Guide navigation"))}">
        ${prev ? `<a class="doc-nav-link" href="${docHref(lang, prev.slug)}"><span>${esc(T[lang].prevDoc)}</span><strong>${esc(pick(lang, prev.title))}</strong></a>` : "<span></span>"}
        ${next ? `<a class="doc-nav-link is-next" href="${docHref(lang, next.slug)}"><span>${esc(T[lang].nextDoc)}</span><strong>${esc(pick(lang, next.title))}</strong></a>` : "<span></span>"}
      </nav>
    </article>
  </div>
</section>`;

  return {
    title: `${pick(lang, doc.title)} — ${tr(lang, "كيت4", "Qet4")}`,
    description: pick(lang, doc.desc),
    active: "docs",
    jsonLd,
    type: "article",
    body,
  };
}

export function licensePage(lang) {
  const isBase = lang === "ar" || lang === "en";
  const legalDoc = isBase ? LEGAL[lang] : LEGAL.ar;
  const toc = isBase
    ? legalDoc.toc
    : LEGAL.ar.toc.map((item) => {
      const enItem = LEGAL.en.toc.find((entry) => entry.id === item.id);
      return { id: item.id, text: enItem ? tr(lang, item.text, enItem.text) : item.text };
    });
  const legalHtml = isBase ? legalDoc.html : `<div lang="ar" dir="rtl">${LEGAL.ar.html}</div>`;
  const summary = LICENSE_SUMMARY[lang];
  const marker = isBase
    ? tr(lang, "النص الرسمي الكامل", "Full official text")
    : tr(lang, "النص الرسمي الكامل", "Official governing text (Arabic)");
  const sub = tr(lang,
    "النص العربي هو النسخة الرسمية الحاكمة؛ الترجمة الإنجليزية مقدمة للفهم وتخضع للمادة 12-3.",
    "The Arabic text is the official governing version; the English translation is provided for comprehension and is subject to Section 12-3.");
  const lede = isBase
    ? tr(lang,
      "كود نواة كيت4 منشور للشفافية والتحقق النظري بموجب ترخيص Qet4 المخصص (LicenseRef-Custom). هذا ملخص غير ملزم، يليه النص الرسمي الكامل باللغتين.",
      "The Qet4 kernel source is published for transparency and theoretical review under the Qet4 Custom License (LicenseRef-Custom). This is a non-binding summary followed by the complete official text in both languages.")
    : tr(lang,
      "كود نواة كيت4 منشور للشفافية والتحقق النظري بموجب ترخيص Qet4 المخصص (LicenseRef-Custom). هذا ملخص غير ملزم، يليه النص العربي الرسمي الحاكم، بينما تتوفر الترجمة الإنجليزية بشكل منفصل.",
      "The Qet4 kernel source is published for transparency and theoretical review under the Qet4 Custom License (LicenseRef-Custom). This is a non-binding summary followed by the official governing Arabic text; the English translation is available separately.");
  const otherLinks = isBase
    ? (lang === "ar"
      ? `<a class="back-link" href="/en/license/" hreflang="en" lang="en">${esc(tr(lang, "النسخة الإنجليزية الرسمية", "Official English version"))}</a>`
      : `<a class="back-link" href="/license/" hreflang="ar" lang="ar">${esc(tr(lang, "النسخة العربية الرسمية (الحاكمة)", "Official Arabic version (governing)"))}</a>`)
    : `<a class="back-link" href="/license/" hreflang="ar" lang="ar">${esc(tr(lang, "النص العربي الرسمي (الحاكم)", "Official Arabic text (governing)"))}</a>
        <a class="back-link" href="/en/license/" hreflang="en" lang="en">${esc(tr(lang, "النسخة الإنجليزية", "English translation"))}</a>`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: tr(lang, "ترخيص Qet4 المخصص", "Qet4 Custom License"),
    inLanguage: lang,
    mainEntityOfPage: abs(lang, "license/"),
  };

  const body = `
${pageHero({
  lang,
  crumbs: [{ label: tr(lang, "الترخيص", "License") }],
  eyebrow: tr(lang, "الترخيص والقانوني", "License & legal"),
  title: tr(lang, "متاح للعرض.<br><span class=\"grad-text\">وليس مفتوح المصدر.</span>", "Source-available.<br><span class=\"grad-text\">Not open source.</span>"),
  lede,
})}

<section class="section section-tight">
  <div class="container">
    <div class="summary-grid">
      ${summary.map((item) => `<div class="card summary-card"><h2>${esc(item.k)}</h2><p>${esc(item.v)}</p></div>`).join("")}
    </div>
    <div class="callout">
      <span class="callout-icon">${icon("scale", 22)}</span>
      <div>
        <h3>${esc(tr(lang, "اللغة الحاكمة والإفصاح", "Governing language and disclosure"))}</h3>
        <p>${esc(tr(lang,
          "المادة 12-3 تنص على أن النص العربي هو الرسمي والحاكم. يفصح الترخيص أيضاً عن مكتبات وأصول طرف ثالث في libs/ وملف خط محدد برخص مستقلة (Apache-2.0 وMIT وSIL OFL 1.1) لا تشملها الملكية الحصرية لكتوم.",
          "Section 12-3 states that the Arabic text is the official governing version. The license also discloses third-party libraries and a font asset under independent licenses (Apache-2.0, MIT, SIL OFL 1.1) that are excluded from Qtoom's exclusive ownership."))}</p>
      </div>
    </div>
  </div>
</section>

<section class="section section-alt">
  <div class="container legal-layout">
    <aside class="legal-toc">
      <div class="toc-card">
        <p class="toc-title">${esc(tr(lang, "فهرس المواد", "Articles"))}</p>
        <ol>${toc.map((item) => `<li><a href="#${item.id}">${esc(item.text)}</a></li>`).join("")}</ol>
        ${otherLinks}
      </div>
    </aside>
    <article class="doc-article legal-body">
      <p class="eyebrow eyebrow-sm">${esc(marker)} · <code>LicenseRef-Custom</code></p>
      <p class="fine-print">${esc(sub)}</p>
      ${legalHtml}
    </article>
  </div>
</section>`;

  return {
    title: tr(lang, "الترخيص — كيت4", "License — Qet4"),
    description: tr(lang,
      "ترخيص Qet4 المخصص (LicenseRef-Custom): متاح للعرض فقط، وليس مفتوح المصدر. ملخص مترجم والنصان الرسميان بالعربية والإنجليزية.",
      "The Qet4 Custom License (LicenseRef-Custom): source-available, view-only, and not open source. Localized summary and official texts in Arabic and English."),
    active: "license",
    jsonLd,
    type: "article",
    body,
  };
}

export function privacyPage(lang) {
  const updated = "2026-12-20";
  const sections = [
    [tr(lang, "الملخص", "Summary"), tr(lang,
      "موقع qet4.com موقع ثابت. لا يستخدم ملفات تعريف ارتباط، ولا تحليلات، ولا إعلانات، ولا محتوى مضمّناً من أطراف ثالثة، ولا يرسل طلبات شبكة خارجية أثناء التصفح. الخطوط والأنماط والسكربتات والصور كلها مستضافة على qet4.com.",
      "qet4.com is a static website. It uses no cookies, no analytics, no advertising, no embedded third-party content, and makes no external network requests at runtime. Fonts, styles, scripts, and images are all served from qet4.com.")],
    [tr(lang, "التخزين المحلي", "Local storage"), tr(lang,
      "يخزّن الموقع تفضيلاً واحداً في localStorage تحت المفتاح qet4-theme لتذكر اختيارك بين المظهر الداكن والفاتح. لا يُرسل هذا التفضيل إلى أي خادم، ومسح بيانات الموقع يزيله.",
      "The site stores one preference in localStorage under the key qet4-theme to remember your dark or light theme choice. It is never sent to any server, and clearing site data removes it.")],
    [tr(lang, "سجلات الاستضافة", "Hosting logs"), tr(lang,
      "يُقدَّم الموقع كملفات ثابتة عبر مزوّد الاستضافة (Cloudflare Pages). مثل أي مضيف HTTP، قد يعالج المزوّد بيانات وصفية قياسية للطلب (عنوان IP، وكيل المستخدم، المسار المطلوب، الوقت) للتسليم والأمان ومنع إساءة الاستخدام وفق شروطه. لا تجمع Qet4 هذه السجلات مع أي بيانات أخرى ولا تستخدمها للتعريف بالزوار.",
      "The site is delivered as static files by its hosting provider (Cloudflare Pages). Like any HTTP host, the provider may process standard request metadata (IP address, user agent, requested path, timestamp) for delivery, security, and abuse prevention under its own terms. Qtoom does not combine these logs with other data or use them to identify visitors.")],
    [tr(lang, "الروابط الخارجية", "External links"), tr(lang,
      "أي روابط خارجية عند النقر عليها تخضع لسياسات خصوصية تلك المواقع. زيارة هذه الروابط اختيارية ولا تحدث إلا بنقرتك.",
      "Any external links, when clicked, are governed by those sites' privacy policies. Following them is optional and only happens on your click.")],
    [tr(lang, "خياراتك", "Your choices"), tr(lang,
      "يمكنك تعطيل JavaScript؛ يبقى كل المحتوى قابلاً للقراءة والتنقل. البحث والتصفية في جدول النداءات والمحطات وزر تبديل المظهر تحتاج JavaScript فقط.",
      "You can disable JavaScript; all content remains readable and navigable. Only the syscall/milestone filters and the theme toggle require JavaScript.")],
    [tr(lang, "الأمان والتواصل", "Security and contact"), tr(lang,
      "الإبلاغ عن الثغرات يخضع للمادة 6 من ترخيص Qet4 عبر القنوات الرسمية لشركة كتوم. لا يستخدم هذا الموقع أي نماذج إدخال أو تتبّع، ولا يخزّن بيانات زوار.",
      "Vulnerability reports are governed by Article 6 of the Qet4 license via Qtoom's official channels. This site has no input forms or tracking and stores no visitor data.")],
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: tr(lang, "سياسة الخصوصية", "Privacy policy"),
    inLanguage: lang,
    mainEntityOfPage: abs(lang, "privacy/"),
    dateModified: updated,
  };

  const lede = tr(lang,
    "تاريخ السريان: {date}. موقع ثابت مصمم ليجمع أقل قدر ممكن من البيانات: لا شيء تقريباً.",
    "Effective {date}. A static site designed to collect as little as possible: essentially nothing.").replace("{date}", formatDate(updated, lang));

  const body = `
${pageHero({
  lang,
  crumbs: [{ label: tr(lang, "الخصوصية", "Privacy") }],
  eyebrow: tr(lang, "القانوني", "Legal"),
  title: tr(lang, "سياسة الخصوصية", "Privacy policy"),
  lede,
})}

<section class="section section-tight">
  <div class="container prose-article">
    ${sections.map(([h, p]) => `<section class="doc-section"><h2>${esc(h)}</h2><p>${esc(p)}</p></section>`).join("")}
  </div>
</section>`;

  return {
    title: tr(lang, "سياسة الخصوصية — كيت4", "Privacy policy — Qet4"),
    description: tr(lang,
      "سياسة خصوصية موقع qet4.com: لا ملفات تعريف ارتباط، لا تتبّع، لا طلبات خارجية، وتخزين محلي لتفضيل المظهر فقط.",
      "qet4.com privacy policy: no cookies, no tracking, no external requests, and local storage only for the theme preference."),
    active: "privacy",
    jsonLd,
    type: "website",
    body,
  };
}

export function notFoundPage() {
  const messages = {};
  for (const lang of SITE.langs) {
    messages[lang] = {
      title: T[lang].notFoundTitle,
      desc: T[lang].notFoundDesc,
      home: T[lang].notFoundHome,
      docs: T[lang].notFoundDocs,
      dir: T[lang].dir,
      homeHref: homeHref(lang),
      docsHref: pageHref(lang, "docs/"),
    };
  }
  const messagesJson = JSON.stringify(messages)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
  const en = T.en;
  const body = `
<section class="notfound">
  <div class="container notfound-inner">
    <p class="eyebrow eyebrow-sm">Error 404</p>
    <p class="notfound-code mono">404</p>
    <h1 class="page-title" data-404-title>${esc(en.notFoundTitle)}</h1>
    <p class="page-lede" data-404-desc>${esc(en.notFoundDesc)}</p>
    <div class="cta-row cta-center">
      <a class="btn btn-primary" data-404-home href="/">${esc(en.notFoundHome)}</a>
      <a class="btn btn-ghost" data-404-docs href="/docs/">${esc(en.notFoundDocs)}</a>
    </div>
  </div>
</section>
<template id="notfound-messages">${messagesJson}</template>`;
  return {
    title: "404 — Qet4",
    description: "Page not found — Qet4",
    active: "",
    body,
    noindex: true,
  };
}
