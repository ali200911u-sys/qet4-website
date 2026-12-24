// 12 engineering guides, verified against the live kernel source.
// stats.test / stats.kani are counted from #[test] and #[kani::proof] in the snapshot.

const B = (ar, en) => ({ ar, en });

export const DOCS = [
  {
    slug: "bootloader", icon: "boot", source: "bootloader/", error: null,
    tests: 21, kani: 43,
    title: B("محمل الإقلاع UEFI النقي", "Pure-Rust UEFI Bootloader"),
    subtitle: "UEFI Bootloader",
    desc: B(
      "تطبيق UEFI مكتوب من الصفر دون حزم خارجية: يفتح GOP وESP، يحمل ELF64، ويسلّم BootInfo للنواة.",
      "A from-scratch UEFI application with zero external crates: GOP, ESP, ELF64 loading, and the BootInfo handoff."
    ),
    lead: B(
      "في Qet4 لا يوجد GRUB ولا Limine. النواة تقلع عبر محمل UEFI مكتوب بـ Rust خالص (no_std) يتحدث إلى فيرموير UEFI مباشرةً عبر FFI صافٍ واتفاقية extern \"efiapi\".",
      "Qet4 does not use GRUB or Limine. The kernel boots through a pure-Rust (no_std) UEFI loader that talks to firmware directly over raw FFI and the extern \"efiapi\" calling convention."
    ),
    sections: [
      {
        h: B("مسار الإقلاع", "Boot path"),
        list: [
          B("قراءة الـ Framebuffer عبر GOP وجدول ACPI من جداول إعداد الفيرموير قبل الخروج من الخدمات.", "Read the GOP framebuffer and the ACPI tables before leaving boot services."),
          B("فتح قسم النظام EFI (ESP) وتحميل qet4.elf داخل النافذة الفيزيائية 1–32 MiB.", "Open the EFI System Partition and load qet4.elf inside the 1–32 MiB physical window."),
          B("جلب خريطة ذاكرة UEFI ثم استدعاء ExitBootServices مع إعادة المحاولة عند تغيّر MapKey.", "Fetch the UEFI memory map, then call ExitBootServices and retry if the MapKey changed."),
          B("تحويل الوصفات إلى BootInfo ثابتة البنية (repr(C)) والقفز المجرد إلى kernel_main_uefi مع BootInfo في RDI.", "Convert descriptors into a repr(C) BootInfo and make the naked jump to kernel_main_uefi with BootInfo in RDI."),
        ],
      },
      {
        h: B("سلامة الصورة والتحقق", "Image integrity and verification"),
        p: B(
          "يتحقق المحمل من بصمة SHA-256 للنواة المحمّلة بمقارنة ثابتة الزمن مع البصمة المدمجة عند البناء، ويُحظر الإقلاع في الوضع الصارم إذا لم يُضبط أي مرجع تحقق. تتوفر كذلك أدوات تحقق تكميلية بتوقيع Ed25519.",
          "The loader checks the SHA-256 digest of the loaded kernel with a constant-time comparison against the build-embedded approved hash, and strict mode refuses to boot when no verification reference is configured. Complementary Ed25519 verification helpers are also present."
        ),
        p2: B(
          "تغطي 43 فرضية إثبات Kani و21 اختبار وحدة معالجة ترويسات EFI، GOP، تحويل خريطة الذاكرة، تحميل ELF، والخروج من الخدمات.",
          "43 Kani proof harnesses and 21 unit tests cover EFI headers, GOP handling, memory-map translation, ELF loading, and leaving boot services."
        ),
      },
    ],
    apis: ["efi_main", "fill_boot_info", "sanitize_region_against_framebuffer", "verify_kernel_digests", "embedded_approved_kernel_hash", "ed25519_verify"],
  },
  {
    slug: "pmm", icon: "memory", source: "pmm/", error: "PmmError",
    tests: 13, kani: 5,
    title: B("مدير الذاكرة الفيزيائية", "Physical Memory Manager"),
    subtitle: "qet4_pmm",
    desc: B(
      "حزمة نقية بلا حالة عالمية ولا تخصيص ديناميكي، تعتمد Bitmap وتستقبل حالتها من المستدعي.",
      "A pure package with no global state and no dynamic allocation, backed by a caller-owned bitmap."
    ),
    lead: B(
      "qet4_pmm هي الحزمة النقية الوحيدة المسؤولة عن الإطارات الفيزيائية. لا تملك متغيرات static ولا تستدعي المخصص؛ كل الحالة تعيش في FramePool يمرّره المستدعي.",
      "qet4_pmm is the single pure package responsible for physical frames. It owns no static state and calls no allocator; all state lives in a caller-provided FramePool."
    ),
    sections: [
      {
        h: B("محرك Bitmap بزمن O(1)", "Bitmap engine in O(1)"),
        p: B(
          "تُمثَّل كل صفحة 4 KiB ببت واحد في Bitmap، مع Bitmap ثانٍ للإطارات المحجوزة. يستخدم المخصص تعليمة TZCNT عبر trailing_ones للعثور على أول إطار حر دون مسح خطي.",
          "Each 4 KiB page maps to one bitmap bit, with a second bitmap for permanently reserved frames. Allocation uses TZCNT through trailing_ones to find the first free frame without a linear scan."
        ),
        list: [
          B("mark_range_free يبني الخريطة من BootInfo ويحترم مناطق الفيرموير وACPI والـ Framebuffer.", "mark_range_free builds the map from BootInfo and respects firmware, ACPI, and framebuffer regions."),
          B("alloc_below وalloc_contiguous يخدمان قيود العناوين المنخفضة ومخازن DMA المتصلة.", "alloc_below and alloc_contiguous serve low-address constraints and contiguous DMA buffers."),
          B("فحوص المحاذاة والنطاق تمنع أي طلب غير محاذٍ أو خارج النطاق قبل لمس البتات.", "Alignment and range checks reject invalid requests before touching any bits."),
        ],
      },
      {
        h: B("الضمانات والتحقق", "Guarantees and verification"),
        list: [
          B("5 إثباتات Kani: انعدام التخصيص المزدوج، صيانة العدّاد، حتمية O(1)، أمان الالتفاف، واسترجاع 100% من الإطارات.", "5 Kani proofs: no double allocation, counter maintenance, deterministic O(1) lookup, overflow safety, and 100% frame recovery."),
          B("13 اختبار وحدة تغطي التحرير المزدوج، المحاذاة، الحدود، والتخصيص المتصل.", "13 unit tests cover double free, alignment, bounds, and contiguous allocation."),
          B("أخطاء صريحة عبر PmmError: OutOfMemory، DoubleFree، PageReserved، UnalignedAddress، OutOfRange، InvalidSize، NoContiguousRegion.", "Explicit PmmError variants: OutOfMemory, DoubleFree, PageReserved, UnalignedAddress, OutOfRange, InvalidSize, NoContiguousRegion."),
        ],
      },
    ],
    apis: ["FramePool::new", "mark_range_free", "alloc", "alloc_below", "alloc_contiguous", "alloc_contiguous_below", "dealloc", "free_frames", "total_frames"],
  },
  {
    slug: "heap", icon: "layers", source: "heap/", error: "HeapError",
    tests: 13, kani: 5,
    title: B("مخصص الكومة", "Kernel Heap Allocator"),
    subtitle: "qet4_heap",
    desc: B(
      "قائمة حرة بدمج ثنائي الاتجاه تعالج مشكلة تسريب مساحة الحشو وتقلل تفتت الذاكرة.",
      "A free-list allocator with bidirectional coalescing that eliminates the padding leak and reduces fragmentation."
    ),
    lead: B(
      "تستهلك الكتل الصغيرة في المخصصات التقليدية بايتات محاذاة مهدرة. يعالج qet4_heap ذلك برؤوس كتل مضغوطة ودمج فوري للكتل المتجاورة عند كل تحرير.",
      "Small blocks in conventional allocators waste alignment bytes. qet4_heap avoids this with compact block headers and immediate coalescing of adjacent blocks on every free."
    ),
    sections: [
      {
        h: B("الدمج ثنائي الاتجاه", "Bidirectional coalescing"),
        p: B(
          "عند تحرير كتلة يفحص المخصص الكتلة السابقة والكتلة التالية ويدمجهما في كتلة حرة واحدة. تمنع هذه العملية التفتت التدريجي وتضمن أن إعادة تخصيص الحجم الأصلي تنجح دائماً.",
          "When a block is freed the allocator inspects both the previous and next block and merges them into one free block. This prevents gradual fragmentation and guarantees that reallocating the original size succeeds."
        ),
        list: [
          B("HeapAllocator::new يهيئ منطقة كومة متصلة تملكها النواة.", "HeapAllocator::new initializes a contiguous heap region owned by the kernel."),
          B("alloc وdealloc يعيدان أخطاء HeapError صريحة عند الفشل.", "alloc and dealloc return explicit HeapError values on failure."),
          B("لا تداخل مكاني بين الكتل الحية ولا فقدان بايتات عند المحاذاة.", "Live blocks never overlap and no bytes are lost to alignment padding."),
        ],
      },
      {
        h: B("الضمانات والتحقق", "Guarantees and verification"),
        list: [
          B("5 إثباتات Kani: انعدام التداخل، صيانة المحاذاة، بقاء الذاكرة، كمال الدمج، وانعدام تسريب الحشو.", "5 Kani proofs: no overlap, alignment preservation, memory conservation, coalescing completeness, and no padding leak."),
          B("13 اختبار وحدة تشمل التحرير المتكرر، الدمج الكامل، وإعادة الاستخدام.", "13 unit tests include repeated free, full coalescing, and reuse."),
          B("أخطاء صريحة عبر HeapError.", "Failures are surfaced through explicit HeapError values."),
        ],
      },
    ],
    apis: ["HeapAllocator::new", "alloc", "dealloc", "free_bytes"],
  },
  {
    slug: "vmm", icon: "map", source: "vmm/", error: "VmmError",
    tests: 16, kani: 5,
    title: B("الذاكرة الافتراضية", "Virtual Memory Manager"),
    subtitle: "qet4_vmm",
    desc: B(
      "تجريد جداول الصفحات رباعية المستويات خلف سمات نقية FrameAllocator وPhysAccess.",
      "4-level page-table logic abstracted behind the pure FrameAllocator and PhysAccess traits."
    ),
    lead: B(
      "لا تعرف qet4_vmm ما هو CR3 ولا تملك حالة عالمية. يُحقن الوصول الفيزيائي عبر سمات، فيعمل المحرك نفسه على العتاد وعلى المضيف لإثباتاته.",
      "qet4_vmm knows nothing about CR3 and holds no global state. Physical access is injected through traits, so the same engine runs on hardware and on the host for proofs."
    ),
    sections: [
      {
        h: B("خريطة العناوين", "Address-space map"),
        p: B(
          "يفصل فضاء المستخدم (حتى 128 GiB) عن النصف العلوي للنواة. تحدد ثوابت abi/src/layout.rs كل الحدود وتفشل الترجمة إذا اختل ترتيبها.",
          "User space (up to 128 GiB) is separated from the kernel higher half. Constants in abi/src/layout.rs define every boundary and fail compilation if their order breaks."
        ),
        list: [
          B("المستخدم: الكود 0x8000_0000، الكومة 0x8100_0000، initrd 0x8800_0000، المكدس 0x9000_0000–0xA000_0000.", "User: code 0x8000_0000, heap 0x8100_0000, initrd 0x8800_0000, stacks 0x9000_0000–0xA000_0000."),
          B("النواة: DPM 0xFFFF_8000_0000_0000، ربط النواة 0xFFFF_FF80_0000_0000، الـ Framebuffer 0xFFFF_FFF0_0000_0000.", "Kernel: DPM 0xFFFF_8000_0000_0000, kernel mapping 0xFFFF_FF80_0000_0000, framebuffer 0xFFFF_FFF0_0000_0000."),
          B("PageTableEntry حزمة 64-bit تحمل العنوان والأعلام: الحضور، الكتابة، المستخدم، وNX.", "PageTableEntry is a 64-bit wrapper carrying the address and presence, writable, user, and NX flags."),
        ],
      },
      {
        h: B("الحماية والتحقق", "Protection and verification"),
        p: B(
          "تتحقق check_canonical من قانون العنونة الكانونية، وvalidate_user_range من بقاء المدى داخل فضاء المستخدم وعدم اقترابه من النواة. تدعم الواجهة update_flags لتقليص الصلاحيات (W^X) وunmap_page لتحرير الإطارات.",
          "check_canonical enforces canonical addressing and validate_user_range ensures ranges stay inside user space and away from the kernel. The API supports update_flags for W^X enforcement and unmap_page for frame release."
        ),
        p2: B(
          "خمسة إثباتات Kani تغطي حفظ الإزاحة، الكانونية، فصل الأعلام عن العنوان، عزل الامتيازات، وحتمية فك الربط؛ مع 16 اختبار وحدة.",
          "Five Kani proofs cover offset preservation, canonical round-trips, flag/address separation, privilege isolation, and unmap determinism, backed by 16 unit tests."
        ),
      },
    ],
    apis: ["PageTableEntry", "map_page", "translate", "unmap_page", "update_flags", "is_canonical", "validate_user_range", "FrameAllocator", "PhysAccess"],
  },
  {
    slug: "sched", icon: "cpu", source: "sched/", error: "SchedError",
    tests: 15, kani: 5,
    title: B("مجدول العمليات", "Scheduler Policy"),
    subtitle: "qet4_sched",
    desc: B(
      "سياسة جدولة نقية بآلة حالات صارمة و16 مستوى أولوية، مع حفظ سياق FXSAVE بمحاذاة 16 بايت.",
      "Pure scheduling policy with a strict state machine, 16 priority levels, and 16-byte-aligned FXSAVE context handling."
    ),
    lead: B(
      "تفصل qet4_sched قرار الجدولة عن العتاد: لا مقاطعات ولا جداول صفحات، بل سياسة حتمية قابلة للاختبار والإثبات مع سياق معالج معرّف صراحةً.",
      "qet4_sched separates scheduling decisions from hardware: no interrupts and no page tables, only deterministic policy that can be tested and proved, plus an explicit CPU context representation."
    ),
    sections: [
      {
        h: B("آلة الحالات والأولويات", "State machine and priorities"),
        p: B(
          "خمس حالات فقط: Ready وRunning وBlocked وExited وDead. الانتقالات محددة سلفاً وتمنع مثلاً انتقال Blocked إلى Running مباشرة. لكل أولوية طابور Round-Robin خاص؛ 16 مستوى من 0 (الأعلى) إلى 15 (الخمول)، والافتراضي 8. في النواة الحية يعمل المجدول عبر 256 خانة مهمة كحد أقصى ويدعم حتى 8 أنوية مع Local APIC.",
          "Five states only: Ready, Running, Blocked, Exited, and Dead. Transitions are fixed and forbid, for example, Blocked to Running directly. Each priority owns a round-robin queue; levels run from 0 (highest) to 15 (idle) with default 8. The live kernel uses up to 256 task slots and supports up to 8 CPUs with Local APIC."
        ),
        list: [
          B("TaskTable يدير المهام والوصول إليها دون تخصيص ديناميكي.", "TaskTable manages tasks and slot access without dynamic allocation."),
          B("CpuContext وFxsaveArea يمثلان الحفظ والاستعادة لسجلات FPU/SSE.", "CpuContext and FxsaveArea model save and restore for FPU/SSE state."),
          B("ترقية الأولوية محكومة بصلاحية Spawn لمنع Starvation خوادم النظام.", "Priority raises are gated by the Spawn capability to prevent starving system servers."),
        ],
      },
      {
        h: B("الضمانات والتحقق", "Guarantees and verification"),
        list: [
          B("5 إثباتات Kani: حظر Blocked→Running، سيادة الأولوية، عدم تعدد Running، محاذاة FXSAVE، وحدود الجدول.", "5 Kani proofs: Blocked→Running is impossible, priority dominance, at most one Running task, FXSAVE alignment, and table bounds."),
          B("15 اختبار وحدة تغطي الجدولة الدوارة، حالات الخروج، والمهام الخاملة.", "15 unit tests cover round-robin rotation, exit states, and idle tasks."),
        ],
      },
    ],
    apis: ["SchedulerPolicy", "TaskTable::spawn", "set_state", "transition", "pick_next", "highest_ready_priority", "TaskState", "CpuContext", "FxsaveArea"],
  },
  {
    slug: "cap", icon: "shield", source: "cap/", error: "CapError",
    tests: 13, kani: 5,
    title: B("نظام القدرات", "Capability System"),
    subtitle: "qet4_cap",
    desc: B(
      "نموذج أقل صلاحية: كل وصول إلى مورد يتطلب قدرة صريحة قابلة للتفويض والتقليص والسحب.",
      "Least privilege: every resource access requires an explicit capability that can be delegated, attenuated, and revoked."
    ),
    lead: B(
      "بدلاً من أعلام هوية ثابتة، يحمل كل كائن صلاحية قدرة في CSpace. لا يمكن لمهمة أن تفعل شيئاً لم تُمنح قدرته صراحةً، ولا أن تمنح غيرها حقوقاً لا تملكها.",
      "Instead of fixed identity flags, each privileged object is held as a capability in a CSpace. A task cannot act without an explicit grant and cannot delegate rights it does not hold."
    ),
    sections: [
      {
        h: B("CSpace والحقوق", "CSpace and rights"),
        p: B(
          "CSpace جدول ثابت من 128 خانة لكل مهمة. تحمل كل خانة نوع القدرة وحقوقها وهدفها. الحقوق ثلاث بتات: القراءة والكتابة والمنح. التفويض يجري عبر derive (تقليص فقط) أو derive_mint لإنتاج قدرة مشتقة، بينما يسحب revoke/revoke_children القدرة وكل ما تفرّع عنها.",
          "A CSpace is a fixed 128-slot table per task. Each slot stores a capability's type, rights, and target. Rights are three bits: read, write, and grant. Delegation uses derive (attenuation only) or derive_mint to produce a derived capability, while revoke/revoke_children retract a capability and everything derived from it."
        ),
        list: [
          B("ثمانية أنواع معرفة في ABI: Spawn، IRQ، IO، SHM، Endpoint، DeviceMap، Untyped، EndpointObj.", "Eight types are defined in the ABI: Spawn, IRQ, IO, SHM, Endpoint, DeviceMap, Untyped, and EndpointObj."),
          B("منح الحقوق يتحقق دائماً من احتواء حقوق المانح للحقوق المطلوبة.", "Every grant checks that the caller's rights contain the requested rights."),
          B("revoke وrevoke_children يسحبان القدرة وكل ما تفرّع عنها من الفضاء.", "revoke and revoke_children retract a capability and everything derived from it from the space."),
        ],
      },
      {
        h: B("الضمانات والتحقق", "Guarantees and verification"),
        list: [
          B("5 إثباتات Kani: حتمية السحب، احتواء الحقوق، استحالة تصعيد الصلاحيات، عزل الأهداف، وأمان سعة CSpace.", "5 Kani proofs: revocation determinism, rights containment, no privilege escalation, target isolation, and CSpace capacity safety."),
          B("13 اختبار وحدة تشمل القدرات المميزة بالشارات (badged capabilities) والتفويض المتسلسل.", "13 unit tests cover badged capabilities and chained delegation."),
        ],
      },
    ],
    apis: ["CSpace::empty", "grant", "lookup", "revoke", "revoke_children", "derive", "derive_mint", "has_rights", "CapType", "CapError"],
  },
  {
    slug: "ipc", icon: "network", source: "ipc/", error: "IpcError",
    tests: 13, kani: 5,
    title: B("نظام التراسل", "Message Passing"),
    subtitle: "qet4_ipc",
    desc: B(
      "صناديق بريد حلقية FIFO ثابتة الحجم بلا تخصيص ديناميكي: 16 رسالة لكل صندوق و256 بايت كحد أقصى للرسالة.",
      "Fixed-size FIFO ring mailboxes with no dynamic allocation: 16 messages per mailbox and a 256-byte payload ceiling."
    ),
    lead: B(
      "الاتصال بين العمليات هو قلب النواة الصغرى. توفّر qet4_ipc صناديق بريد ثابتة السعة تمنع الفيضان ولا تخصص ذاكرة أثناء الإرسال أو الاستقبال.",
      "Inter-process communication is the heart of the microkernel. qet4_ipc provides fixed-capacity mailboxes that reject overflow and never allocate during send or receive."
    ),
    sections: [
      {
        h: B("الصناديق والمنافذ", "Mailboxes and ports"),
        p: B(
          "Mailbox حلقة ثابتة بحجم 16 رسالة مع رأس وعدّاد. يرفض push عند الامتلاء بدلاً من الكتابة الصامتة فوق رسائل قائمة، ويحمل IpcMessage هوية المرسل لمنع الانتحال. يسجل PortTable ما يصل إلى 128 منفذاً لكل مهمة.",
          "A Mailbox is a fixed 16-message ring with head and count. push rejects overflow instead of silently overwriting queued messages, and IpcMessage carries sender identity to prevent spoofing. PortTable tracks up to 128 ports per task."
        ),
        list: [
          B("في النواة الحية: 256 مهمة و256 نقطة نهاية كحد أقصى.", "In the live kernel: up to 256 tasks and 256 endpoints."),
          B("المسار السريع SYS_FASTPATH_CALL ينقل الوسائط في السجلات دون نسخ.", "The SYS_FASTPATH_CALL fast path transfers arguments in registers without copying."),
          B("WaitSets وFault Reflection وترحيل المنافذ الساخن (freeze/migrate/unfreeze) تبني خدمات قابلة للتحديث.", "WaitSets, fault reflection, and hot port migration (freeze/migrate/unfreeze) enable upgradable services."),
        ],
      },
      {
        h: B("الضمانات والتحقق", "Guarantees and verification"),
        list: [
          B("5 إثباتات Kani: ثبات FIFO، حدود العدّاد، سلامة مؤشر الذيل، انعدام الكتابة الصامتة، وحتمية التصفير.", "5 Kani proofs: FIFO ordering, bounded count, tail-index safety, no silent overwrite, and deterministic clear."),
          B("13 اختبار وحدة تغطي الامتلاء، الفراغ، والالتفاف الحلقي.", "13 unit tests cover full, empty, and wrap-around states."),
        ],
      },
    ],
    apis: ["Mailbox::empty", "push", "pop", "peek", "clear", "IpcMessage::new", "PortTable::bind", "resolve", "unbind", "MAILBOX_QUEUE_SIZE", "MAX_MSG_LEN", "MAX_PORTS"],
  },
  {
    slug: "elf", icon: "file", source: "elf/", error: "ElfError",
    tests: 16, kani: 5,
    title: B("محلل ELF64 الدفاعي", "Defensive ELF64 Parser"),
    subtitle: "qet4_elf",
    desc: B(
      "محلل بلا تخصيص يمرر كل ملف عبر عشرة صمامات أمان قبل أي تحميل.",
      "An allocation-free parser that passes every binary through ten security valves before loading."
    ),
    lead: B(
      "تحميل ملف تنفيذي من المستخدم هو أخطر حدود النواة. لا يثق qet4_elf بأي حقل قادم من الملف، ويستخدم قراءات غير محاذية آمنة وحسابات محمية من الالتفاف.",
      "Loading a user binary is the kernel's riskiest boundary. qet4_elf trusts no field in the file and uses safe unaligned reads and overflow-checked arithmetic."
    ),
    sections: [
      {
        h: B("الصمامات العشرة", "The ten defense valves"),
        p: B(
          "يبدأ التحليل بفحص الحجم الأدنى 64 بايت وبصمة ELF، ثم الفئة 64-bit والتشفير الصغير والمعمارية x86_64، ثم حجم ترويسة البرنامج وسلامة جدول المقاطع بحسابات checked_*.",
          "Parsing begins with a 64-byte minimum size check and the ELF magic, then 64-bit class, little-endian encoding, x86_64 machine type, and program-header size, followed by checked_* table arithmetic."
        ),
        list: [
          B("يرفض p_filesz > p_memsz ويحتوي العناوين الافتراضية داخل نطاق المستخدم المسموح.", "Rejects p_filesz > p_memsz and contains virtual addresses inside the allowed user range."),
          B("يمنع تداخل أي مقطع مع فضاء النواة العلوي.", "Forbids any segment from overlapping the kernel higher half."),
          B("يحد كل مقطع بـ 16 MiB لمنع استنزاف الذاكرة الفيزيائية.", "Caps each segment at 16 MiB to prevent physical memory exhaustion."),
          B("يعيد مصفوفة ثابتة [LoadSegment; 8] داخل ElfInfo بلا تخصيص ديناميكي.", "Returns a fixed [LoadSegment; 8] array inside ElfInfo with no dynamic allocation."),
        ],
      },
      {
        h: B("الضمانات والتحقق", "Guarantees and verification"),
        list: [
          B("5 إثباتات Kani: رفض السحر التالف، احتواء العناوين، حظر فضاء الكرنل، أمان حدود الالتفاف، ومحدودية المقاطع.", "5 Kani proofs: magic rejection, vaddr containment, no kernel-space overlap, overflow-safe bounds, and bounded segments."),
          B("16 اختبار وحدة تغطي PIE وإزاحات الإعادة وتخطيط TLS.", "16 unit tests cover PIE, relocation offsets, and TLS layout."),
        ],
      },
    ],
    apis: ["parse_elf64", "parse_elf64_arch", "parse_elf64_pie", "vaddr_to_file_offset", "find_dynamic_rela", "apply_pie_relative_relocs", "ElfInfo", "LoadSegment"],
  },
  {
    slug: "syscall", icon: "terminal", source: "syscall/", error: "SysError",
    tests: 16, kani: 5,
    title: B("بوابة نداءات النظام", "Syscall Gate"),
    subtitle: "qet4_syscall",
    desc: B(
      "الحزمة النقية المرجعية لتوجيه النداءات وتطهير المؤشرات وفرض القدرات، مقابل موزّع حي يدعم 80 نداءً إنتاجياً.",
      "The pure reference package for syscall routing, pointer sanitization, and capability checks, alongside a live dispatcher for 80 production calls."
    ),
    lead: B(
      "تطبّق qet4_syscall خط أنابيب ثلاثي المراحل: تصنيف النداء، فحص البوابة والقدرات، ثم التوجيه. أما النواة الحية في core/src/syscall/mod.rs فتوزّع 80 نداءً إنتاجياً و3 نداءات اختبار خلف ميزة ABI.",
      "qet4_syscall implements a three-stage pipeline: classify, gate-check capabilities, then route. The live dispatcher in core/src/syscall/mod.rs serves 80 production calls plus 3 self-test calls behind an ABI feature flag."
    ),
    sections: [
      {
        h: B("بوابة المؤشرات والصلاحيات", "Pointer and capability gate"),
        p: B(
          "قبل أن يقرأ المعالج أي مخزن مستخدم أو يكتب فيه، يمر المؤشر عبر sanitize_user_ptr: رفض العناوين غير الكانونية، فحص الالتفاف، والتأكد من بقاء النطاق في فضاء المستخدم بعيداً عن النواة. ثم يُفحص أن المهمة تملك القدرة والحق المطلوبين للعملية.",
          "Before a handler reads or writes user memory, the pointer passes through sanitize_user_ptr: non-canonical addresses are rejected, overflow is checked, and the range must stay inside user space away from the kernel. The task's capability and right are then verified."
        ),
        list: [
          B("أرقام ABI الإنتاجية تغطي 0–84 مع 80 ثابتاً (الفجوات 7، 8، 10، 11، 12 محفوظة).", "Production ABI numbers span 0–84 with 80 constants; gaps 7, 8, 10, 11, and 12 are reserved."),
          B("الأرقام 97–99 هي SYS_FREE_FRAMES وSYS_ARG_ECHO وSYS_GET_SWITCH_COUNT للاختبار الذاتي فقط.", "Numbers 97–99 are SYS_FREE_FRAMES, SYS_ARG_ECHO, and SYS_GET_SWITCH_COUNT for self-tests only."),
          B("النداء المجهول يعيد u64::MAX بدلاً من سلوك غير محدد.", "An unknown call returns u64::MAX instead of undefined behavior."),
        ],
      },
      {
        h: B("الضمانات والتحقق", "Guarantees and verification"),
        list: [
          B("5 إثباتات Kani: رفض المجهول، تطهير مؤشرات الكرنل، أمان الالتفاف، فرض القدرات، وحتمية التوجيه.", "5 Kani proofs: unknown-call rejection, kernel-pointer sanitization, overflow safety, capability enforcement, and dispatch determinism."),
          B("16 اختبار وحدة في الحزمة النقية.", "16 unit tests in the pure package."),
          B("قائمة النداءات الكاملة متاحة في صفحة مرجع النداءات.", "The complete call table is available on the syscall reference page."),
        ],
      },
    ],
    apis: ["classify", "check_gate", "sanitize_user_ptr", "check_user_ptr", "dispatch", "SyscallArgs", "RouteDecision", "SysError"],
  },
  {
    slug: "irq", icon: "bolt", source: "irq/", error: "IrqError",
    tests: 13, kani: 5,
    title: B("جدول المقاطعات", "IRQ Dispatcher"),
    subtitle: "qet4_irq",
    desc: B(
      "IrqTable نقي بلا متغيرات عامة ولا تخصيص، يحمي نبض المؤقت وينظف مقاطعات الشبح.",
      "A pure, allocation-free IrqTable with no mutable globals that protects the timer tick and cleans up ghost IRQs."
    ),
    lead: B(
      "المقاطعات هي الجزء الأكثر تزامناً في النواة. يستخلص qet4_irq توجيهها في كائن IrqTable يمرّره المستدعي، فلا توجد حالة عالمية قابلة للتسابق.",
      "Interrupts are the most concurrent corner of a kernel. qet4_irq extracts their routing into a caller-owned IrqTable, eliminating racy global state."
    ),
    sections: [
      {
        h: B("Mask/ACK ومكافحة الأشباح", "Mask/ACK and ghost cleanup"),
        p: B(
          "تسجيل IRQ 0 ممنوع مطلقاً كي لا تعبث أي عملية بمؤقت النظام. يمر كل خط بدورة حظر وتأكيد حتمية، وعند موت العملية المالكة تُنظف قنواتها تلقائياً فلا تبقى أحداث معلقة إلى مهمة ميتة. في النواة الحية يمكن لسائق المستخدم ربط مقاطعته بنقطة نهاية IPC عبر SYS_IRQ_BIND_ENDPOINT.",
          "Registering IRQ 0 is forbidden so no task can tamper with the system timer. Each line goes through a deterministic mask/ack cycle, and when an owning process dies its channels are cleaned up so no events linger for a dead task. In the live kernel a user-space driver can bind its IRQ to an IPC endpoint via SYS_IRQ_BIND_ENDPOINT."
        ),
        list: [
          B("فهرس IRQ بين 0 و15 يُفحص قبل أي وصول للجدول.", "The IRQ index is checked against 0–15 before any table access."),
          B("UnregisterResult يصف الموارد المحررة عند إلغاء التسجيل.", "UnregisterResult describes what was released on unregistration."),
          B("IrqFired يحمل القناة والحدث إلى مساحة المستخدم.", "IrqFired carries the channel and event toward user space."),
        ],
      },
      {
        h: B("الضمانات والتحقق", "Guarantees and verification"),
        list: [
          B("5 إثباتات Kani: حماية IRQ 0، حدود الفهارس، تنظيف إلغاء التسجيل، دورة الحظر/التأكيد، وعزل القنوات.", "5 Kani proofs: IRQ 0 protection, index bounds, unregister cleanup, mask/unmask cycle, and channel isolation."),
          B("13 اختبار وحدة تغطي إعادة التسجيل والتنظيف.", "13 unit tests cover re-registration and cleanup."),
        ],
      },
    ],
    apis: ["IrqTable::empty", "register", "unregister_slot", "on_interrupt", "ack", "is_registered", "is_masked", "IrqError"],
  },
  {
    slug: "sync", icon: "lock", source: "sync/", error: null,
    tests: 13, kani: 5,
    title: B("أقفال التزامن", "Synchronization Primitives"),
    subtitle: "qet4_sync",
    desc: B(
      "SpinlockIrq يحفظ أعلام المقاطعات ويعطلها محلياً قبل حيازة القفل ثم يستعيدها تلقائياً عبر حارس RAII.",
      "SpinlockIrq saves and disables local interrupts before acquiring a lock, then restores them automatically through an RAII guard."
    ),
    lead: B(
      "لا توجد static mut في qet4_sync. الحالة داخل AtomicBool وUnsafeCell، وعمليات المقاطعات معزولة خلف طبقة cpu تعمل على العتاد وعلى المضيف.",
      "There is no static mut in qet4_sync. State lives inside AtomicBool and UnsafeCell, and interrupt operations sit behind a cpu layer that runs on hardware and on the host."
    ),
    sections: [
      {
        h: B("حارس RAII وتجريد العتاد", "RAII guard and hardware abstraction"),
        p: B(
          "قبل حيازة القفل يُحفظ علم المقاطعات (IF) وتُعطَّل المقاطعات على النواة الحالية، ثم يدور القفل على AtomicBool. عند الخروج من النطاق يحرر SpinlockIrqGuard القفل ويعيد حالة IF المحفوظة، فلا يعيد المستدعي تفعيل المقاطعات يدوياً.",
          "Before taking the lock the interrupt flag (IF) is saved and interrupts are disabled on the current core; the lock then spins on an AtomicBool. When the guard leaves scope, SpinlockIrqGuard releases the lock and restores the saved IF state so callers never re-enable interrupts manually."
        ),
        list: [
          B("lock وtry_lock يعيدان SpinlockIrqGuard.", "lock and try_lock return a SpinlockIrqGuard."),
          B("saved_flags تكشف قيمة RFLAGS المحفوظة للتشخيص.", "saved_flags exposes the saved RFLAGS value for diagnostics."),
          B("التحرير يحدث مرة واحدة عند Drop.", "Release happens exactly once on Drop."),
        ],
      },
      {
        h: B("الضمانات والتحقق", "Guarantees and verification"),
        list: [
          B("5 إثباتات Kani: الاستبعاد المتبادل، استعادة حالة المقاطعات، حتمية try_lock، ثوابت الراية الذرية، والتحرير عند Drop.", "5 Kani proofs: mutual exclusion, interrupt-state restoration, try_lock determinism, atomic-flag invariants, and unlock on Drop."),
          B("13 اختبار وحدة تشمل التنازع والتحرير المتداخل.", "13 unit tests cover contention and nested release."),
        ],
      },
    ],
    apis: ["SpinlockIrq::new", "lock", "try_lock", "is_locked", "SpinlockIrqGuard", "saved_flags"],
  },
  {
    slug: "verification", icon: "check", source: "*/", error: null,
    tests: 193, kani: 106, matrix: true,
    title: B("التحقق الرسمي والأثر", "Formal Verification & Evidence"),
    subtitle: "Kani + Unit Tests",
    desc: B(
      "193 اختبار وحدة و106 فرضيات إثبات Kani معدودة مباشرةً من كود النواة الحالي.",
      "193 unit tests and 106 Kani proof harnesses counted directly from the current kernel source."
    ),
    lead: B(
      "لقطة المصدر الحالية تحتوي 193 دالة #[test] و106 فرضيات #[kani::proof] عبر المكونات النقية. الأرقام هنا معدودة من الكود، لا منقولة عن وثائق مراحل سابقة.",
      "The current source snapshot contains 193 #[test] functions and 106 #[kani::proof] harnesses across the pure components. These figures are counted from code, not copied from older phase documents."
    ),
    sections: [
      {
        h: B("ماذا تُثبت Kani؟", "What Kani proves"),
        p: B(
          "تستكشف Kani كل مسار ممكن في الحزم النقية: الالتفاف الحسابي، تجاوز الحدود، سلامة الفهارس، ثوابت آلات الحالات، والفصل بين المجالات. لا تغطي الإثباتات كود العتاد المباشر في core ولا تعليمات الجمعية، لذا تُدمج مع اختبارات الوحدة والاختبارات التكاملية على QEMU.",
          "Kani explores every feasible path in the pure packages: arithmetic overflow, out-of-bounds access, index safety, state-machine invariants, and domain separation. Proofs do not cover the bare-metal code in core or assembly, so they are combined with unit tests and integration tests on QEMU."
        ),
        list: [
          B("13 مكوناً مشمولاً بالإثبات: bootloader (43)، arch (8)، و11 حزمة نقية × 5 إثباتات.", "13 components have proofs: bootloader (43), arch (8), and 11 pure packages × 5 proofs."),
          B("14 حزمة نقية مشمولة باختبارات الوحدة، من abi (4 اختبارات) إلى vmm وsyscall (16 لكل منهما).", "14 pure packages have unit tests, from abi (4 tests) to vmm and syscall (16 each)."),
        ],
      },
      {
        h: B("الشفافية والنطاق", "Transparency and scope"),
        p: B(
          "تذكر وثائق النواة القديمة أرقاماً سابقة مثل 89 إثباتاً و166 اختباراً و30 نداء نظام. يعتمد هذا الموقع على قراءة الكود الحالي ويتجنب تكرار الادعاءات المتقادمة. إثبات حزمة معزولة يقلل مخاطرها ولا يشكل ضماناً كاملاً للنظام النهائي.",
          "Older kernel documents mention earlier figures such as 89 proofs, 166 tests, and 30 syscalls. This site is based on a direct reading of the current code and avoids repeating stale claims. Proving an isolated package reduces its risk; it is not a complete guarantee for the integrated system."
        ),
      },
    ],
    apis: [],
  },
];

export const PACKAGE_STATS = [
  { pkg: "abi", tests: 4, kani: 0, note: { ar: "عقد ABI المشترك وثوابت syscall وتخطيط العناوين", en: "Shared ABI contract, syscall constants, and layout" } },
  { pkg: "arch", tests: 13, kani: 8, note: { ar: "GDT وTSS وIDT لمعمارية x86_64", en: "GDT, TSS, and IDT for x86_64" } },
  { pkg: "bootloader", tests: 21, kani: 43, note: { ar: "محمل UEFI نقي مع GOP وELF64 وBootInfo", en: "Pure UEFI loader with GOP, ELF64, and BootInfo" } },
  { pkg: "cap", tests: 13, kani: 5, note: { ar: "فضاء قدرات CSpace بتقليص الحقوق", en: "CSpace with right attenuation" } },
  { pkg: "console", tests: 14, kani: 5, note: { ar: "إخراج نصي وعرض إطار مخزن نصي", en: "Text output and framebuffer console primitives" } },
  { pkg: "elf", tests: 16, kani: 5, note: { ar: "محلل ELF64 دفاعي بعشرة صمامات", en: "Defensive ELF64 parser with ten valves" } },
  { pkg: "heap", tests: 13, kani: 5, note: { ar: "مخصص كومة بدمج ثنائي الاتجاه", en: "Heap allocator with bidirectional coalescing" } },
  { pkg: "ipc", tests: 13, kani: 5, note: { ar: "صناديق بريد حلقية ومنافذ ثابتة", en: "Ring mailboxes and fixed port tables" } },
  { pkg: "irq", tests: 13, kani: 5, note: { ar: "جدول مقاطعات نقي يحمي IRQ 0", en: "Pure IRQ table protecting IRQ 0" } },
  { pkg: "pmm", tests: 13, kani: 5, note: { ar: "مدير إطارات فيزيائية بنمط Bitmap", en: "Bitmap physical frame manager" } },
  { pkg: "sched", tests: 15, kani: 5, note: { ar: "سياسة جدولة و16 مستوى أولوية", en: "Scheduling policy with 16 priorities" } },
  { pkg: "sync", tests: 13, kani: 5, note: { ar: "أقفال SpinlockIrq مع حارس RAII", en: "SpinlockIrq with RAII guards" } },
  { pkg: "syscall", tests: 16, kani: 5, note: { ar: "بوابة نداءات وتطهير مؤشرات", en: "Syscall gate and pointer sanitization" } },
  { pkg: "vmm", tests: 16, kani: 5, note: { ar: "جداول صفحات رباعية عبر Traits", en: "4-level page tables behind traits" } },
];
