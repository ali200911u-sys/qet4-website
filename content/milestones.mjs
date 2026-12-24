// 29 milestones derived from qet4/website/content/milestones/index.json,
// with a bilingual summary and corrections where later code superseded early claims.

export const MILESTONE_TAGS = {
  all: { ar: "الكل", en: "All" },
  boot: { ar: "الإقلاع", en: "Boot" },
  core: { ar: "النواة", en: "Core" },
  memory: { ar: "الذاكرة", en: "Memory" },
  security: { ar: "الأمان", en: "Security" },
  graphics: { ar: "الرسوميات", en: "Graphics" },
  proof: { ar: "التحقق الرسمي", en: "Formal proof" },
};

export const MILESTONES = [
  {
    n: "01", date: "2026-09-19", tag: "core",
    title: { ar: "الإقلاع وتجريد العتاد", en: "Bootstrapping and hardware abstraction" },
    summary: {
      ar: "أول إقلاع ناجح للنواة على QEMU بلغة Rust في بيئة العتاد المجرد، مع انتقال نقي إلى النمط 64-bit.",
      en: "The first successful boot on QEMU in bare-metal Rust, with a clean transition to 64-bit mode.",
    },
  },
  {
    n: "02", date: "2026-09-19", tag: "memory",
    title: { ar: "إدارة المقاطعات (IDT) والذاكرة الفيزيائية (PMM)", en: "Interrupt table and physical memory manager" },
    summary: {
      ar: "إعداد جدول واصفات المقاطعة لمعالجة استثناءات المعالج وبناء مدير ذاكرة فيزيائية بنمط Bitmap.",
      en: "An interrupt descriptor table for CPU exceptions and a bitmap-based physical frame allocator.",
    },
  },
  {
    n: "03", date: "2026-09-19", tag: "memory",
    title: { ar: "الذاكرة الافتراضية (VMM) ومخصص الكومة", en: "Virtual memory and the kernel heap" },
    summary: {
      ar: "تفعيل الذاكرة الديناميكية للنواة عبر جداول صفحات رباعية المستويات ومخصص كومة بنمط Free-List.",
      en: "Dynamic kernel memory through 4-level paging and a free-list heap allocator.",
    },
  },
  {
    n: "04", date: "2026-09-19", tag: "core",
    title: { ar: "البنية التحتية للنواة الدقيقة", en: "Microkernel infrastructure" },
    summary: {
      ar: "إرساء الأساس: GDT وTSS لوضع المستخدم Ring 3، إعادة برمجة PIC، مؤقت PIT، ومسار نداء نظام فعلي.",
      en: "GDT and TSS for Ring 3, PIC remapping, the PIT timer, and a working syscall path.",
    },
  },
  {
    n: "05", date: "2026-09-19", tag: "core",
    title: { ar: "أول عملية في فضاء المستخدم (Ring 3)", en: "First Ring 3 user-space process" },
    summary: {
      ar: "إطلاق أول برنامج مستقل يعمل في وضع المستخدم المحمي ويتواصل مع النواة عبر نداء نظام.",
      en: "The first independent user-mode program, communicating with the kernel through a real syscall.",
    },
  },
  {
    n: "06", date: "2026-09-19", tag: "core",
    title: { ar: "تبديل السياق وتعدد العمليات", en: "Context switching and multitasking" },
    summary: {
      ar: "تبديل سياق عتادي سريع بين عمليات Ring 3 مستقلة، مع حماية المكدسات ومهمة خمول.",
      en: "Fast hardware context switches between isolated Ring 3 processes, guarded stacks, and an idle task.",
    },
  },
  {
    n: "07", date: "2026-09-19", tag: "core",
    title: { ar: "IPC — تمرير الرسائل بين العمليات", en: "Inter-process communication" },
    summary: {
      ar: "تأسيس العمود الفقري للنواة الصغرى: صناديق بريد ثابتة الحجم لتبادل الرسائل بين العمليات.",
      en: "Fixed-size mailboxes and message passing established as the backbone of the microkernel.",
    },
  },
  {
    n: "08", date: "2026-09-19", tag: "security",
    title: { ar: "التحصين الأمني وسد الثغرات الخمس", en: "Security hardening: five structural fixes" },
    summary: {
      ar: "تدقيق أمني معمق وسد خمس ثغرات هيكلية حرجة في العتاد والبرمجيات (CVE-N1 إلى CVE-N5).",
      en: "A deep security audit closing five critical hardware and software architecture flaws (CVE-N1 to CVE-N5).",
    },
  },
  {
    n: "09", date: "2026-09-20", tag: "core",
    title: { ar: "محمل ELF64 وواجهة النواة المستقرة", en: "ELF64 loader and stable kernel API" },
    summary: {
      ar: "تمكين النواة من تحميل برامج ELF64 المكتوبة بلغة Rust وتشغيلها عبر واجهة نواة مستقرة.",
      en: "ELF64 loading for user programs written in Rust, exposed through a stable kernel interface.",
    },
  },
  {
    n: "10", date: "2026-09-28", tag: "security",
    title: { ar: "خادم الإدخال وسد الديون التقنية", en: "Input server and technical-debt cleanup" },
    summary: {
      ar: "عزل معالجة لوحة المفاتيح في خادم إدخال بمصادقة PID، وعزل FPU/XMM عبر fxsave.",
      en: "Keyboard handling isolated in an input server with PID-authenticated reads; FPU/XMM state isolated via fxsave.",
    },
  },
  {
    n: "11", date: "2026-09-30", tag: "graphics",
    title: { ar: "دعم Framebuffer العريض عبر UEFI", en: "Wide framebuffer support via UEFI" },
    summary: {
      ar: "التخلي عن نمط VGA النصي القديم لصالح شاشة 800×600 بعمق 24-bit عبر UEFI/OVMF مع سجل COM1.",
      en: "Legacy VGA text mode replaced by an 800×600, 24-bit framebuffer via UEFI/OVMF with COM1 serial logging.",
    },
  },
  {
    n: "12", date: "2026-10-03", tag: "graphics",
    title: { ar: "خادم العرض والرسم المباشر", en: "Display server and direct rendering" },
    summary: {
      ar: "معالجة خطأ في جداول فضاء المستخدم للوصول إلى ذاكرة الـ Framebuffer، مع خادم عرض يرسم مباشرة.",
      en: "A user page-table fix grants framebuffer access, letting a user-space display server draw directly.",
    },
  },
  {
    n: "13", date: "2026-10-03", tag: "graphics",
    title: { ar: "مدير النوافذ والواجهة الرسومية", en: "Window compositor" },
    summary: {
      ar: "نظام نوافذ يعمل فوق النواة الصغرى: شريط مهام، ثلاث نوافذ متزامنة، ورسم مستطيلات مباشر.",
      en: "A windowing layer on the microkernel: taskbar, three concurrent windows, and direct rectangle drawing.",
    },
  },
  {
    n: "14", date: "2026-10-16", tag: "security",
    title: { ar: "تشديد أمان النواة ومكافحة سباقات الإقلاع", en: "Kernel hardening and boot-race fixes" },
    summary: {
      ar: "عزل مكدسات النواة عن Ring 3 وتطبيق عشرة فحوصات أمنية صارمة على محمل ELF تشمل GNU_STACK.",
      en: "Kernel stacks isolated from Ring 3, plus 10 strict security checks in the ELF loader including GNU_STACK.",
    },
  },
  {
    n: "15", date: "2026-10-17", tag: "core",
    title: { ar: "التحول الكامل للنواة الصغرى ونظام القدرات", en: "Full microkernel transition and capabilities" },
    summary: {
      ar: "طرد تعريفات الأجهزة بالكامل إلى Ring 3، مع إشعارات ذرية O(1) وتوجيه مقاطعات العتاد للمستخدم.",
      en: "All device drivers moved to Ring 3, with O(1) atomic notifications and user-space hardware IRQ routing.",
    },
  },
  {
    n: "16", date: "2026-10-17", tag: "memory",
    title: { ar: "الذاكرة الافتراضية الديناميكية للتطبيقات (VMAs)", en: "Dynamic user virtual memory (VMAs)" },
    summary: {
      ar: "تطبيقات المستخدم تطلب وتحرر الذاكرة ديناميكياً عبر mmap/munmap مع تتبع مناطق VMA.",
      en: "User applications allocate and release memory through mmap/munmap backed by VMA tracking.",
    },
  },
  {
    n: "17", date: "2026-10-17", tag: "core",
    title: { ar: "تعدد الأنوية الحقيقي (SMP)", en: "Symmetric multiprocessing" },
    summary: {
      ar: "تشغيل أربعة أنوية متزامنة عبر تحليل ACPI MADT، تهيئة Local APIC، وإيقاظ الأنوية بمسار إقلاع 16-bit.",
      en: "Four cores brought up together using ACPI MADT parsing, Local APIC timers, and a 16-bit boot trampoline.",
    },
  },
  {
    n: "18", date: "2026-10-23", tag: "boot",
    title: { ar: "محمل الإقلاع UEFI النقي من الصفر", en: "Pure-Rust UEFI bootloader" },
    summary: {
      ar: "محمل إقلاع UEFI كامل بـ Rust خالص (no_std) بلا حزم خارجية: GOP، ESP، تحميل ELF64، وتسليم BootInfo.",
      en: "A complete no_std UEFI bootloader with zero external crates: GOP graphics, ESP access, ELF64 loading, and BootInfo handoff.",
    },
  },
  {
    n: "19", date: "2026-10-24", tag: "proof",
    title: { ar: "التحقق الرياضي الكامل للبوتلودر بـ Kani", en: "Kani formal verification of the bootloader" },
    summary: {
      ar: "إثبات رياضي لسلامة مسارات البوتلودر ومنع الهلع والالتفاف وتجاوز الحدود. بلغت الحزمة حينها 39 إثباتاً وتضم الآن 43.",
      en: "Formal proofs that bootloader paths cannot panic, overflow, or step out of bounds. The suite held 39 proofs then and has grown to 43.",
    },
  },
  {
    n: "20", date: "2026-10-24", tag: "memory",
    title: { ar: "حزمة qet4_pmm — مدير الذاكرة الفيزيائية النقي", en: "qet4_pmm: pure physical memory manager" },
    summary: {
      ar: "فصل إدارة الذاكرة الفيزيائية إلى حزمة نقية بلا تخصيص داخلي، بمخصص Bitmap وخمسة إثباتات Kani.",
      en: "Physical memory management extracted into a zero-allocation pure package with a bitmap allocator and 5 Kani proofs.",
    },
  },
  {
    n: "21", date: "2026-10-25", tag: "memory",
    title: { ar: "حزمة qet4_heap — مخصص الكومة النقي", en: "qet4_heap: pure kernel heap" },
    summary: {
      ar: "مخصص كومة بلا تسريب لمساحة الحشو، مع دمج ثنائي الاتجاه للكتل المتجاورة وخمسة إثباتات Kani.",
      en: "A heap allocator without the padding leak, using bidirectional coalescing of adjacent blocks and 5 Kani proofs.",
    },
  },
  {
    n: "22", date: "2026-10-25", tag: "memory",
    title: { ar: "حزمة qet4_vmm — تجريد جداول الصفحات عبر Traits", en: "qet4_vmm: hardware-agnostic page tables" },
    summary: {
      ar: "تجريد جداول الصفحات رباعية المستويات خلف سمات نقية ونقلها إلى مكتبة قابلة للتحقق على المضيف.",
      en: "4-level page-table logic abstracted behind pure traits and moved into a host-verifiable library.",
    },
  },
  {
    n: "23", date: "2026-10-25", tag: "core",
    title: { ar: "حزمة qet4_sched — 16 مستوى أولوية وعزل FXSAVE", en: "qet4_sched: 16 priorities and FXSAVE isolation" },
    summary: {
      ar: "فصل سياسة الجدولة عبر 16 مستوى أولوية، آلة حالات صارمة للمهام، ومحاذاة 16 بايت لحفظ FXSAVE.",
      en: "Scheduling policy with 16 priority levels, a strict task state machine, and 16-byte-aligned FXSAVE isolation.",
    },
  },
  {
    n: "24", date: "2026-10-25", tag: "security",
    title: { ar: "حزمة qet4_cap — نظام قدرات CSpace بنمط seL4", en: "qet4_cap: seL4-inspired capabilities" },
    summary: {
      ar: "نظام قدرات نقي يفرض على كل مهمة في فضاء المستخدم سجن صلاحيات محكماً مع تقليص الحقوق.",
      en: "A pure capability system that keeps every user-space task in a least-privilege jail through right attenuation.",
    },
  },
  {
    n: "25", date: "2026-10-25", tag: "core",
    title: { ar: "حزمة qet4_ipc — صناديق بريد حلقية بلا تخصيص", en: "qet4_ipc: zero-allocation ring mailboxes" },
    summary: {
      ar: "قنوات مراسلة FIFO ثابتة الحجم للتراسل الآمن بين العمليات، مع منع الفيضان وخمسة إثباتات Kani.",
      en: "Fixed-size FIFO ring buffers for safe inter-process messaging, with overflow protection and 5 Kani proofs.",
    },
  },
  {
    n: "26", date: "2026-10-25", tag: "security",
    title: { ar: "حزمة qet4_elf — محلل ELF64 الدفاعي", en: "qet4_elf: defensive ELF64 parser" },
    summary: {
      ar: "محلل ELF64 نقي ومثبت رياضياً يعمل بوابة أمنية لتحميل البرامج عبر عشرة صمامات دفاع.",
      en: "A pure, formally verified ELF64 parser acting as a security gate with 10 defense valves.",
    },
  },
  {
    n: "27", date: "2026-10-25", tag: "security",
    title: { ar: "حزمة qet4_syscall — موزع نداءات النظام وحارس الصلاحيات", en: "qet4_syscall: syscall router and capability gate" },
    summary: {
      ar: "توجيه نداءات النظام وتطهير مؤشرات المستخدم وفرض القدرات. توسّعت واجهة ABI الحية لاحقاً إلى 80 نداء إنتاجياً.",
      en: "Syscall routing, user-pointer sanitization, and capability enforcement. The live ABI has since grown to 80 production calls.",
    },
  },
  {
    n: "28", date: "2026-10-25", tag: "core",
    title: { ar: "حزمة qet4_irq — جدول مقاطعات العتاد", en: "qet4_irq: hardware IRQ table" },
    summary: {
      ar: "استخلاص توجيه المقاطعات إلى كائن IrqTable بلا متغيرات عامة وبلا تخصيص، مع حماية صارمة لـ IRQ 0.",
      en: "IRQ routing extracted into a global-free, allocation-free IrqTable with strict IRQ 0 protection.",
    },
  },
  {
    n: "29", date: "2026-10-25", tag: "core",
    title: { ar: "حزمة qet4_sync — SpinlockIrq بلا static mut", en: "qet4_sync: SpinlockIrq without static mut" },
    summary: {
      ar: "أقفال SpinlockIrq ذرية تعطّل المقاطعات محلياً وتستعيدها تلقائياً عبر حارس RAII بلا متغيرات عامة خطرة.",
      en: "Atomic SpinlockIrq primitives that save and restore local interrupt state with an RAII guard and no mutable globals.",
    },
  },
];
