<!-- CODEMAP_FINGERPRINT: cd71de392b4c23a032626860 -->
# الخريطة الهندسية الذكية لمنصة تحبير 2.0 (CODE_MAP.md)

> **مستند مولّد آلياً عبر `ts-morph` (`npm run codemap`).**
> يُستخدم كفهرس مركزي سريع للبحث عن الملفات والدوال والمكونات ومدخلاتها ومخرجاتها قبل إضافة أو تعديل أي كود.

## ملخص المؤشرات الهندسية
- **إجمالي الملفات المفهرسة:** `333`
- **إجمالي الدوال والمكونات والأنواع المصدّرة:** `997`
- **ملفات تتجاوز مؤشر المراجعة (> 300 سطر):** `140` *(تنبيه لمراجعة وحدة المسؤولية SRP وليس تفكيكاً إجبارياً)*
- **البصمة الهيكلية (AST Fingerprint):** `cd71de392b4c23a032626860`

## فهرس النطاقات السريع
- **DesignSystem/Core:** 1 ملف
- **DesignSystem/Primitives:** 15 ملف
- **DesignSystem/Showcase:** 1 ملف
- **DesignSystem/Tokens:** 1 ملف
- **Tooling & Verification:** 17 ملف
- **Server/Backend:** 34 ملف
- **Application/Root:** 58 ملف
- **Application/Shell:** 17 ملف
- **Features/Components:** 54 ملف
- **Features/MasterPortal:** 2 ملف
- **Features/WhatsAppMonitor:** 2 ملف
- **Client/Context:** 2 ملف
- **Core/Engines:** 23 ملف
- **Core/QuranData:** 3 ملف
- **Features/Attendance:** 3 ملف
- **Features/Circles:** 3 ملف
- **Features/Reports:** 18 ملف
- **Features/Settings:** 14 ملف
- **Features/Shared:** 3 ملف
- **Features/Students:** 10 ملف
- **Features/Teachers:** 4 ملف
- **Features/Tracking:** 13 ملف
- **Client/Hooks:** 16 ملف
- **Client/Services:** 7 ملف
- **Core/Engines & Utils:** 12 ملف

---

## النطاق: `DesignSystem/Core`

### `packages/ui/index.ts` — `(23 lines)`
- **المسؤولية:** نقطة التصدير المركزية لنظام تصميم تحبير 2.0 (Tahbeer Emerald Design System).
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

## النطاق: `DesignSystem/Primitives`

### `packages/ui/primitives/Alert.tsx` — `(62 lines)`
- **المسؤولية:** مكون التنبيه الدلالي (Alert) المتوافق مع معايير الوصول (role="alert").
- **الصادرات والدوال (3):**
  - `AlertVariant` **[Type/Interface | L9-L9]**
  - `AlertProps` **[Type/Interface | L11-L15]**
  - `Alert` **[Component | L34-L61]** · Inputs: `({
  className = '',
  variant = 'info',
  title,
  icon,
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element` — رسالة تنبيه سياقية واضحة بدون حواف جانبية سميكة، مع أيقونة وعنوان.

### `packages/ui/primitives/Badge.tsx` — `(58 lines)`
- **المسؤولية:** مكون الوسم الدلالي (Badge) لعرض الحالة مع نص واضح (وليس باللون وحده).
- **الصادرات والدوال (3):**
  - `BadgeVariant` **[Type/Interface | L8-L8]**
  - `BadgeProps` **[Type/Interface | L10-L13]**
  - `Badge` **[Component | L35-L57]** · Inputs: `({
  className = '',
  variant = 'neutral',
  mono = false,
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element` — شارة دلالية مختصرة بسطر واحد (Single-Line).

### `packages/ui/primitives/Button.tsx` — `(94 lines)`
- **المسؤولية:** مكون الزر المعياري (Button) في نظام تصميم تحبير 2.0 (Tahbeer Emerald).
- **الصادرات والدوال (4):**
  - `ButtonVariant` **[Type/Interface | L9-L9]**
  - `ButtonSize` **[Type/Interface | L10-L10]**
  - `ButtonProps` **[Type/Interface | L12-L18]**
  - `Button` **[Component | L45-L91]** · Inputs: `()` $\rightarrow$ Output: `JSX.Element` — زر تفاعلي متوافق مع RTL ومعايير الوصول WCAG AA.

### `packages/ui/primitives/Card.tsx` — `(96 lines)`
- **المسؤولية:** مكون البطاقة الهيكلية (Card) بارتفاع موحد (Single-Elevation Depth) وحدود دقيقة.
- **الصادرات والدوال (7):**
  - `CardProps` **[Type/Interface | L8-L10]**
  - `Card` **[Component | L22-L38]** · Inputs: `()` $\rightarrow$ Output: `JSX.Element` — حاوية بطاقة قياسية بحدود دقيقة دون تداخل بطاقات مكدسة.
  - `CardHeader` **[Component | L41-L49]** · Inputs: `({
  className = '',
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element`
  - `CardTitle` **[Component | L51-L62]** · Inputs: `({
  className = '',
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element`
  - `CardDescription` **[Component | L64-L72]** · Inputs: `({
  className = '',
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element`
  - `CardContent` **[Component | L74-L82]** · Inputs: `({
  className = '',
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element`
  - `CardFooter` **[Component | L84-L95]** · Inputs: `({
  className = '',
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element`

### `packages/ui/primitives/Dialog.tsx` — `(97 lines)`
- **المسؤولية:** مكون النافذة الحوارية المعيارية (Dialog) مع دعم لوحة المفاتيح (Escape) وقارئات الشاشة.
- **الصادرات والدوال (2):**
  - `DialogProps` **[Type/Interface | L9-L17]**
  - `Dialog` **[Component | L29-L96]** · Inputs: `({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  maxWidth = 'md',
}: any)` $\rightarrow$ Output: `JSX.Element` — نافذة منبثقة قياسية متوافقة مع RTL و prefers-reduced-motion.

### `packages/ui/primitives/DropdownMenu.tsx` — `(104 lines)`
- **المسؤولية:** مكون القائمة المنسدلة (Dropdown Menu) المتوافق مع اتجاه RTL ولوحة المفاتيح.
- **الصادرات والدوال (3):**
  - `DropdownMenuItem` **[Type/Interface | L9-L16]**
  - `DropdownMenuProps` **[Type/Interface | L18-L23]**
  - `DropdownMenu` **[Component | L28-L103]** · Inputs: `({
  triggerLabel,
  items,
  align = 'end',
  className = '',
}: any)` $\rightarrow$ Output: `JSX.Element` — قائمة إجراءات منسدلة متوافقة مع قارئات الشاشة واتجاه RTL.

### `packages/ui/primitives/EmptyState.tsx` — `(50 lines)`
- **المسؤولية:** مكون الحالة الفارغة (Empty State) بنصوص عربية موجزة وإجراء أولي واضح.
- **الصادرات والدوال (2):**
  - `EmptyStateProps` **[Type/Interface | L8-L14]**
  - `EmptyState` **[Component | L19-L49]** · Inputs: `({
  title,
  description,
  icon,
  action,
  className = '',
}: any)` $\rightarrow$ Output: `JSX.Element` — حالة فارغة نظيفة خالية من الحشو أو البيانات الوهمية.

### `packages/ui/primitives/FormField.tsx` — `(54 lines)`
- **المسؤولية:** مكون حقل النموذج المتكامل (FormField) الذي يربط التسمية ورسائل التحقق الأمني والوصول.
- **الصادرات والدوال (2):**
  - `FormFieldProps` **[Type/Interface | L9-L17]**
  - `FormField` **[Component | L22-L53]** · Inputs: `({
  id,
  label,
  required = false,
  hint,
  error,
  children,
  className = '',
}: any)` $\rightarrow$ Output: `JSX.Element` — غلاف حقل نموذج قياسي يحافظ على التسمية ورسائل الخطأ ومعايير ARIA.

### `packages/ui/primitives/Input.tsx` — `(81 lines)`
- **المسؤولية:** مكون حقل الإدخال المعياري (Input) المتوافق مع RTL والخصائص المنطقية.
- **الصادرات والدوال (3):**
  - `InputSize` **[Type/Interface | L8-L8]**
  - `InputProps` **[Type/Interface | L10-L16]**
  - `Input` **[Component | L27-L78]** · Inputs: `()` $\rightarrow$ Output: `JSX.Element` — حقل إدخال نصي أو رقمي مع دعم الأيقونات الجانبية وحالات الخطأ.

### `packages/ui/primitives/Label.tsx` — `(40 lines)`
- **المسؤولية:** مكون التسمية التوضيحية للحقول (Label) مع مؤشر الحقل الإلزامي.
- **الصادرات والدوال (2):**
  - `LabelProps` **[Type/Interface | L8-L10]**
  - `Label` **[Component | L15-L37]** · Inputs: `()` $\rightarrow$ Output: `JSX.Element` — تسمية حقل متوافقة مع قارئات الشاشة.

### `packages/ui/primitives/Skeleton.tsx` — `(41 lines)`
- **المسؤولية:** مكون هيكل التحميل المؤقت (Skeleton) المتوافق مع prefers-reduced-motion.
- **الصادرات والدوال (2):**
  - `SkeletonProps` **[Type/Interface | L8-L10]**
  - `Skeleton` **[Component | L22-L40]** · Inputs: `({
  className = 'h-4 w-full',
  rounded = 'md',
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element` — عنصر تحميل هيكلي يحافظ على ثبات أبعاد الواجهة أثناء جلب البيانات.

### `packages/ui/primitives/Table.tsx` — `(108 lines)`
- **المسؤولية:** مكون الجدول المعياري (Table) عالي الكثافة والمتوافق مع RTL وخط IBM Plex Mono للأرقام.
- **الصادرات والدوال (8):**
  - `Table` **[Component | L8-L21]** · Inputs: `({
  className = '',
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element`
  - `TableHeader` **[Component | L23-L37]** · Inputs: `({
  className = '',
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element`
  - `TableBody` **[Component | L39-L47]** · Inputs: `({
  className = '',
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element`
  - `TableRow` **[Component | L49-L63]** · Inputs: `({
  className = '',
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element`
  - `TableHeadProps` **[Type/Interface | L65-L67]**
  - `TableHead` **[Component | L69-L85]** · Inputs: `({
  className = '',
  numeric = false,
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element`
  - `TableCellProps` **[Type/Interface | L87-L89]**
  - `TableCell` **[Component | L91-L107]** · Inputs: `({
  className = '',
  numeric = false,
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element`

### `packages/ui/primitives/Tabs.tsx` — `(108 lines)`
- **المسؤولية:** مكون التبويبات المعياري (Tabs) مع دعم أدوار ARIA (tablist/tab/tabpanel).
- **الصادرات والدوال (7):**
  - `TabsProps` **[Type/Interface | L15-L20]**
  - `Tabs` **[Component | L25-L36]** · Inputs: `({
  value,
  onValueChange,
  children,
  className = '',
}: any)` $\rightarrow$ Output: `JSX.Element` — حاوية تبويبات تفاعلية بسطر واحد.
  - `TabsList` **[Component | L38-L53]** · Inputs: `({
  className = '',
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element`
  - `TabsTriggerProps` **[Type/Interface | L55-L57]**
  - `TabsTrigger` **[Component | L59-L87]** · Inputs: `({
  value,
  className = '',
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element`
  - `TabsContentProps` **[Type/Interface | L89-L91]**
  - `TabsContent` **[Component | L93-L107]** · Inputs: `({
  value,
  className = '',
  children,
  ...props
}: any)` $\rightarrow$ Output: `JSX.Element`

### `packages/ui/primitives/ThemeToggle.tsx` — `(51 lines)`
- **المسؤولية:** مكون تبديل السمة الضوئية (Light / Dark Theme Toggle) لنظام تصميم تحبير 2.0.
- **الصادرات والدوال (2):**
  - `ThemeToggleProps` **[Type/Interface | L10-L14]**
  - `ThemeToggle` **[Component | L19-L50]** · Inputs: `({
  theme,
  onToggle,
  className = '',
}: any)` $\rightarrow$ Output: `JSX.Element` — زر تبديل بين الوضع النهاري (Warm Ivory) والوضع الليلي (Deep Navy).

### `packages/ui/primitives/Toast.tsx` — `(105 lines)`
- **المسؤولية:** نظام الإشعارات الفورية غير المزعجة (Toast) المتوافق مع RTL وقارئات الشاشة.
- **الصادرات والدوال (4):**
  - `ToastTone` **[Type/Interface | L9-L9]**
  - `ToastMessage` **[Type/Interface | L11-L16]**
  - `ToastProvider` **[Component | L29-L89]** · Inputs: `({ children }: any)` $\rightarrow$ Output: `JSX.Element` — مزود الإشعارات الفورية لعرض رسائل التأكيد والأخطاء.
  - `useToast` **[Hook | L94-L104]** · Inputs: `()` $\rightarrow$ Output: `ToastContextValue` — خطاف استدعاء الإشعارات الفورية داخل المكونات.

## النطاق: `DesignSystem/Showcase`

### `packages/ui/showcase/DesignSystemShowcase.tsx` — `[⚠️ REVIEW_SIZE: 339 lines > 300]`
- **المسؤولية:** معرض نظام تصميم تحبير 2.0 (Tahbeer Emerald Showcase) — مخصص لبيئة التطوير فقط.
- **الصادرات والدوال (1):**
  - `DesignSystemShowcase` **[Component | L334-L338]** · Inputs: `({ onExit }: any)` $\rightarrow$ Output: `JSX.Element` — المكون الرئيسي لمعرض نظام التصميم (للتطوير فقط).

## النطاق: `DesignSystem/Tokens`

### `packages/ui/tokens/tokens.ts` — `(62 lines)`
- **المسؤولية:** الرموز التصميمية الدلالية الموحدة لنظام تصميم تحبير 2.0 (Tahbeer Emerald).
- **الصادرات والدوال (7):**
  - `TAHBEER_COLOR_PALETTE` **[Const | L6-L13]**
  - `TAHBEER_TYPOGRAPHY` **[Const | L15-L28]**
  - `TAHBEER_SPACING_SCALE` **[Const | L30-L38]**
  - `TAHBEER_RADII` **[Const | L40-L45]**
  - `TAHBEER_CONTROL_HEIGHTS` **[Const | L47-L51]**
  - `TAHBEER_BREAKPOINTS` **[Const | L53-L59]**
  - `TahbeerThemeMode` **[Type/Interface | L61-L61]**

## النطاق: `Tooling & Verification`

### `scripts/codemap/analyzer.ts` — `[⚠️ REVIEW_SIZE: 392 lines > 300]`
- **المسؤولية:** محرك التحليل الشجري للكود (TypeScript AST Analyzer) باستخدام ts-morph.
- **الصادرات والدوال (5):**
  - `SymbolEntry` **[Type/Interface | L12-L20]**
  - `FileMapEntry` **[Type/Interface | L22-L34]**
  - `BoundaryViolation` **[Type/Interface | L36-L40]**
  - `CodeMapAnalysisResult` **[Type/Interface | L42-L46]**
  - `analyzeWorkspace` **[Function | L262-L391]** · Inputs: `(rootDir: string)` $\rightarrow$ Output: `CodeMapAnalysisResult` — يحلل المشروع بالكامل ويعيد قائمة الملفات والاعتماديات والبصمة الهيكلية.

### `scripts/codemap/generator.ts` — `(205 lines)`
- **المسؤولية:** مولّد الخريطة الهندسية الحية (CODE_MAP.md و DEPENDENCY_MAP.md).
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/codemap/verifier.ts` — `(59 lines)`
- **المسؤولية:** فاحص الخريطة الهندسية للقراءة فقط (Read-Only Verifier — `npm run codemap:check`).
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/tests/e2e-harness.tsx` — `(246 lines)`
- **المسؤولية:** بيئة اختبار معزولة للمتصفح التجريبي (Headless Chromium E2E Harness).
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/tests/e2e-phase5-harness.tsx` — `[⚠️ REVIEW_SIZE: 389 lines > 300]`
- **المسؤولية:** بيئة اختبار متصفح معزولة للمرحلة الخامسة (Phase 5 E2E Harness):
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/tests/engines-equivalence.test.ts` — `[⚠️ REVIEW_SIZE: 506 lines > 300]`
- **المسؤولية:** اختبارات التكافؤ الصارمة (1:1 Equivalence & Parity Tests) للمرحلة الثانية.
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/tests/phase1-unified-tracking.test.ts` — `[⚠️ REVIEW_SIZE: 533 lines > 300]`
- **المسؤولية:** اختبارات المرحلة الأولى (Phase 1): مراجعة وتوحيد بيانات الرصد الذكي ومقررات الطالب:
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/tests/phase2-cycles-archives.test.ts` — `[⚠️ REVIEW_SIZE: 1404 lines > 300]`
- **المسؤولية:** اختبارات المرحلة الثانية (Phase 2): نظام الدورات الأكاديمية المستقلة، الإجازات، الإغلاق الآمن، ووضع استعراض الأرشيف:
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/tests/phase4-modals-settings.test.ts` — `[⚠️ REVIEW_SIZE: 343 lines > 300]`
- **المسؤولية:** اختبارات المرحلة الرابعة (Phase 4): تفكيك AppModals.tsx وتفكيك SettingsView.tsx إلى تبويبات ومكونات مستقلة.
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/tests/phase5-app-tracking.test.ts` — `[⚠️ REVIEW_SIZE: 879 lines > 300]`
- **المسؤولية:** اختبارات المرحلة الخامسة (Phase 5):
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/tests/phase6-server-architecture.test.ts` — `[⚠️ REVIEW_SIZE: 836 lines > 300]`
- **المسؤولية:** اختبارات التكامل الفعلية للمرحلة السادسة (Phase 6 Server Modular Architecture & API Integration Tests).
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/tests/reports-system.test.ts` — `[⚠️ REVIEW_SIZE: 714 lines > 300]`
- **المسؤولية:** اختبارات المرحلة الثالثة (Phase 3): نظام التقارير والشهادات والتصدير (`src/features/reports/`).
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/tests/scoring-baseline.test.ts` — `(296 lines)`
- **المسؤولية:** اختبارات مرجعية (Baseline Characterization Tests) لمحركات الدرجات والأسطر القرآنية.
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/tests/smart-tracking-stages.test.ts` — `[⚠️ REVIEW_SIZE: 577 lines > 300]`
- **المسؤولية:** اختبارات شاملة للمراحل الثلاث:
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/tests/statistics-scoring-unified.test.ts` — `[⚠️ REVIEW_SIZE: 649 lines > 300]`
- **المسؤولية:** اختبارات شاملة لمحرك التقييم الموحد ولوحة الإحصاءات والترتيب والمتابعة (تحبير 2.0):
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/tests/tahbeer-release-tour.test.ts` — `[⚠️ REVIEW_SIZE: 718 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `scripts/tests/ui-design-system.test.ts` — `(185 lines)`
- **المسؤولية:** اختبارات التحقق الفعلي من مكونات ورموز نظام التصميم (PHASE UI-01: Tahbeer Emerald).
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

## النطاق: `Server/Backend`

### `server.ts` — `(149 lines)`
- **المسؤولية:** نقطة الدخول الرئيسية لخادم تحبير 2.0 (Tahbeer 2.0 Server Entrypoint).
- **الصادرات والدوال (2):**
  - `startServer` **[Function | L36-L113]** · Inputs: `()` $\rightarrow$ Output: `auto`
  - `stopServerInstance` **[Function | L115-L137]** · Inputs: `()` $\rightarrow$ Output: `Promise<void>`

### `src/server/app.ts` — `(125 lines)`
- **المسؤولية:** مصنع تهيئة تطبيق الخادم المركزي (Express + Socket.IO + Domain Modules Factory).
- **الصادرات والدوال (2):**
  - `TahbeerServerBundle` **[Type/Interface | L28-L33]**
  - `createTahbeerServerApp` **[Function | L38-L124]** · Inputs: `()` $\rightarrow$ Output: `TahbeerServerBundle` — ينشئ ويهيئ تطبيق Express وخادم HTTP وSocket.IO ويربط جميع مسارات الوحدات المستقلة.

### `src/server/auth.ts` — `(165 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (7):**
  - `UserAccount` **[Type/Interface | L9-L39]**
  - `getStorageDirectory` **[Function | L41-L60]** · Inputs: `()` $\rightarrow$ Output: `string`
  - `getAccountsDbFile` **[Function | L62-L64]** · Inputs: `()` $\rightarrow$ Output: `string`
  - `JWT_SECRET` **[Const | L67-L67]**
  - `userAccounts` **[Hook | L92-L92]** · Inputs: `()` $\rightarrow$ Output: `auto`
  - `loadUserAccounts` **[Function | L95-L147]** · Inputs: `()` $\rightarrow$ Output: `auto`
  - `saveUserAccounts` **[Function | L149-L161]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/server/email.ts` — `[⚠️ REVIEW_SIZE: 537 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (4):**
  - `getMailTransporter` **[Function | L5-L38]** · Inputs: `()` $\rightarrow$ Output: `auto`
  - `sendOtpEmail` **[Function | L40-L252]** · Inputs: `(email: string, username: string, otpCode: string)` $\rightarrow$ Output: `auto`
  - `sendWelcomeEmail` **[Function | L254-L482]** · Inputs: `(email: string, fullName: string, username: string, passWordPlain: string, role: string)` $\rightarrow$ Output: `auto`
  - `sendPasswordChangedEmail` **[Function | L484-L535]** · Inputs: `(email: string, username: string)` $\rightarrow$ Output: `auto`

### `src/server/middlewares/authMiddleware.ts` — `(91 lines)`
- **المسؤولية:** وسطاء التحقق من المصادقة والتفويض وصحة المدخلات (Authentication, Role Authorization & Validation Middlewares).
- **الصادرات والدوال (3):**
  - `requireAuth` **[Function | L15-L67]** · Inputs: `(req: any, res: any, next: any)` $\rightarrow$ Output: `auto` — وسيط التحقق من هوية المستخدم (JWT أو جلسة الشبكة المحلية LAN/Complex Sync المتوافقة مع الواجهة).
  - `requireAdmin` **[Function | L72-L79]** · Inputs: `(req: any, res: any, next: any)` $\rightarrow$ Output: `auto` — وسيط التحقق من صلاحية المشرف العام أو الأدمن حصراً.
  - `handleValidationErrors` **[Function | L84-L90]** · Inputs: `(req: any, res: any, next: any)` $\rightarrow$ Output: `auto` — وسيط معالجة أخطاء التحقق من المدخلات عبر express-validator.

### `src/server/middlewares/rateLimiter.ts` — `(109 lines)`
- **المسؤولية:** وسيط تحديد معدل الطلبات المتدرج (Smart Escalating Rate Limiter) مع استثناء الشبكة المحلية LAN.
- **الصادرات والدوال (3):**
  - `RateLimitData` **[Type/Interface | L6-L11]**
  - `isPrivateOrLocalIp` **[Function | L18-L30]** · Inputs: `(ip: string)` $\rightarrow$ Output: `boolean` — يتحقق مما إذا كان عنوان IP ينتمي إلى الشبكة المحلية الخاصة (LAN / Localhost) لضمان العمل دون حظر داخل المسجد.
  - `createRateLimiter` **[Function | L35-L108]** · Inputs: `(baseWindowMs: number, maxRequests: number, defaultErrorMessage: string)` $\rightarrow$ Output: `auto` — ينشئ وسيط تحديد معدل الطلبات مع عقوبات تصاعدية لعناوين الإنترنت الخارجية واستثناء عناوين LAN المحلية.

### `src/server/modules/archives/archivesRoutes.ts` — `(31 lines)`
- **المسؤولية:** مسارات API لأرشفة الشهر ذرياً مع إنشاء نسخة أمان تلقائية.
- **الصادرات والدوال (1):**
  - `registerArchivesRoutes` **[Function | L14-L30]** · Inputs: `(app: Express, io: SocketIOServer)` $\rightarrow$ Output: `void` — يسجل مسار أرشفة الشهر (`POST /api/admin/archive-month`).

### `src/server/modules/archives/archivesService.ts` — `(170 lines)`
- **المسؤولية:** خدمة إدارة الأرشيف الشهري والتعافي الذاتي وحماية السجلات التاريخية (Archives & Self-Healing Service).
- **الصادرات والدوال (3):**
  - `readAndSelfHealArchives` **[Function | L22-L67]** · Inputs: `()` $\rightarrow$ Output: `any[]` — يقرأ سجلات الأرشيف الشهري مع تفعيل آلية التعافي الذاتي (`archives_safety_backup.json`) إذا فُرّغ الملف بالخطأ.
  - `mergeAndSaveArchivesCollection` **[Function | L72-L110]** · Inputs: `(incomingArchives: any[], io: SocketIOServer)` $\rightarrow$ Output: `any[]` — يدمج مصفوفة أرشيف واردة مع السجلات الحالية دون السماح بمسح الأرشيفات السابقة.
  - `archiveMonthAtomically` **[Function | L115-L169]** · Inputs: `(archive: any, io: SocketIOServer)` $\rightarrow$ Output: `auto` — ينفذ أرشفة الشهر ذرياً مع حفظ لقطة احتياطية وقائية (`SNAP-PREARCHIVE-*`) قبل حفظ الأرشيف.

### `src/server/modules/auth/authAdminService.ts` — `[⚠️ REVIEW_SIZE: 371 lines > 300]`
- **المسؤولية:** خدمات إدارة حسابات المعلمين والمشرفين ومزامنة الحسابات السحابية (Admin User Accounts & Cloud Sync Service).
- **الصادرات والدوال (8):**
  - `listAdminUsers` **[Function | L15-L27]** · Inputs: `()` $\rightarrow$ Output: `auto` — يعيد قائمة جميع حسابات المستخدمين المسجلة في النظام مع إخفاء تجزئة كلمة المرور.
  - `unfreezeUserAccount` **[Function | L32-L55]** · Inputs: `(teacherId: string)` $\rightarrow$ Output: `auto` — يفك تجميد حساب معلم أو مشرف ويصفر عداد المحاولات الخاطئة.
  - `createUserAccountDirectly` **[Function | L60-L111]** · Inputs: `(params: { teacherId: string; username: string; email: string; password: string; role: 'admin' | 't)` $\rightarrow$ Output: `auto` — ينشئ حساب معلم أو مشرف مباشرة من قبل المشرف العام.
  - `initiateAdminAccountSetup` **[Function | L116-L145]** · Inputs: `(params: { teacherId: string; username: string; email: string; password: string; role?: string; })` $\rightarrow$ Output: `auto` — يبدأ إعداد حساب معلم مع إرسال رمز OTP للتأكيد.
  - `confirmAdminAccountSetup` **[Function | L150-L205]** · Inputs: `(teacherId: string, otpCode: string)` $\rightarrow$ Output: `auto` — يؤكد إعداد حساب المعلم عبر رمز OTP ويرسل بريد الترحيب.
  - `updateAdminUserAccount` **[Function | L210-L282]** · Inputs: `(params: { teacherId: string; role?: string; username?: string; email?: string; password?: string; )` $\rightarrow$ Output: `auto` — يحدّث بيانات حساب مستخدم موجود (اسم المستخدم، البريد، كلمة المرور، الدور).
  - `deleteAdminUserAccount` **[Function | L287-L310]** · Inputs: `(teacherId: string)` $\rightarrow$ Output: `auto` — يحذف حساب مستخدم مع حماية حساب المؤسس وحساب المشرف العام الرئيسي.
  - `importUserAccountsFromSync` **[Function | L315-L370]** · Inputs: `(accounts: any[], forceReplace: any)` $\rightarrow$ Output: `number` — يستورد ويدمج حسابات المستخدمين من المزامنة السحابية.

### `src/server/modules/auth/authRoutes.ts` — `[⚠️ REVIEW_SIZE: 436 lines > 300]`
- **المسؤولية:** مسارات API للمصادقة وإدارة الحسابات واستعادة كلمة المرور (Authentication & Admin Users Routes).
- **الصادرات والدوال (1):**
  - `registerAuthRoutes` **[Function | L29-L435]** · Inputs: `(app: Express)` $\rightarrow$ Output: `void` — يسجل جميع مسارات المصادقة (`/api/auth/*`) ومسارات إدارة المستخدمين (`/api/admin/users*`).

### `src/server/modules/auth/authService.ts` — `[⚠️ REVIEW_SIZE: 374 lines > 300]`
- **المسؤولية:** خدمات المصادقة التكيفية، التحقق الثنائي (OTP)، وتحديد الموقع والجهاز (Adaptive Authentication & Device Trust Service).
- **الصادرات والدوال (7):**
  - `FOUNDER_ID` **[Const | L13-L13]**
  - `resolveGeoLocation` **[Function | L18-L43]** · Inputs: `(ip: string)` $\rightarrow$ Output: `Promise<string>` — يستخرج الموقع الجغرافي لعنوان IP مع إعطاء أولوية فورية (0ms) للشبكة المحلية LAN دون الحاجة للإنترنت.
  - `parseUserAgentInfo` **[Function | L48-L59]** · Inputs: `(userAgentStr: string)` $\rightarrow$ Output: `string` — يحلل ترويسة User-Agent لتصنيف نوع الجهاز والمتصفح في سجل الأجهزة الموثوقة.
  - `findUserAccount` **[Function | L64-L78]** · Inputs: `(usernameOrEmail: string)` $\rightarrow$ Output: `UserAccount | undefined` — البحث عن حساب المستخدم باسم المستخدم أو البريد الإلكتروني.
  - `signUserSessionToken` **[Function | L83-L95]** · Inputs: `(user: UserAccount)` $\rightarrow$ Output: `string` — يوقّع رمز JWT لجلسة المستخدم المصادق عليه.
  - `executeAdaptiveLogin` **[Function | L100-L222]** · Inputs: `(params: { username: string; password: string; rememberMe?: boolean; userIp: string; userAgentStr: )` $\rightarrow$ Output: `auto` — ينفذ منطق تسجيل الدخول التكيفي مع حماية تجميد الحساب وتجاوز OTP على الشبكة المحلية LAN.
  - `executeOtpVerification` **[Function | L227-L371]** · Inputs: `(params: { username: string; otpCode: string; rememberMe?: boolean; userIp: string; userAgentStr: s)` $\rightarrow$ Output: `auto` — ينفذ التحقق من رمز OTP مع التبريد التصاعدي وتجميد الحساب بعد 5 محاولات خاطئة.

### `src/server/modules/backup/backupRoutes.ts` — `(180 lines)`
- **المسؤولية:** مسارات API للنسخ الاحتياطي المركزي، اللقطات الاحتياطية (Snapshots)، الاستعادة، والمسح الشامل/الجزئي.
- **الصادرات والدوال (1):**
  - `registerBackupRoutes` **[Function | L18-L179]** · Inputs: `(app: Express, io: SocketIOServer)` $\rightarrow$ Output: `void` — يسجل مسارات النسخ الاحتياطي والاستعادة واللقطات والمسح (`/api/admin/system/*`).

### `src/server/modules/backup/backupService.ts` — `(184 lines)`
- **المسؤولية:** خدمة تجميع النسخ الاحتياطية المركزية وإدارة اللقطات الاحتياطية على القرص (Central Backup & Server Snapshots Service).
- **الصادرات والدوال (4):**
  - `gatherFullServerBackupData` **[Function | L20-L70]** · Inputs: `()` $\rightarrow$ Output: `auto` — يجمع بيانات جميع مجموعات النظام الأساسية وإعدادات المجمع وحسابات المستخدمين في حزمة نسخ احتياطي موحدة.
  - `listServerSnapshots` **[Function | L75-L110]** · Inputs: `()` $\rightarrow$ Output: `auto` — يعيد قائمة اللقطات الاحتياطية المخزنة على الخادم مرتبة من الأحدث للأقدم مع إحصائيات دقيقة.
  - `createServerSnapshot` **[Function | L115-L140]** · Inputs: `(params: { name?: string; customData?: any; exportedPeriods?: any })` $\rightarrow$ Output: `auto` — ينشئ ويحفظ لقطة احتياطية جديدة على قرص الخادم.
  - `saveAutoPreRestoreSnapshot` **[Function | L145-L183]** · Inputs: `()` $\rightarrow$ Output: `auto` — يحفظ نسخة احتياطية تلقائية قبل الاستعادة مع الاحتفاظ بآخر 15 نسخة كحد أقصى.

### `src/server/modules/backup/restoreService.ts` — `[⚠️ REVIEW_SIZE: 673 lines > 300]`
- **المسؤولية:** خدمة الاستعادة الشاملة أو الجزئية حسب الفترات واستعادة الأرشيف والمسح الآمن (Database Restore & System Wipe Service).
- **الصادرات والدوال (1):**
  - `executeServerDatabaseRestore` **[Function | L57-L669]** · Inputs: `(payload: any, io: SocketIOServer)` $\rightarrow$ Output: `auto` — ينفذ استعادة شاملة أو استعادة جزئية مدمجة حسب الفترات (`targetPeriods`) أو استعادة الأرشيف فقط (`restoreArchivesOnly`).

### `src/server/modules/backup/wipeService.ts` — `(282 lines)`
- **المسؤولية:** خدمة المسح الشامل أو الجزئي حسب الفترات مع إنشاء نسخة أمان تلقائية قبل المسح (System Data Wipe Service).
- **الصادرات والدوال (1):**
  - `executeSystemDataWipe` **[Function | L21-L281]** · Inputs: `(options: { targetPeriods?: any; saveBackupBeforeWipe?: boolean }, io: SocketIOServer)` $\rightarrow$ Output: `auto` — ينفذ مسحاً شاملاً أو جزئياً حسب الفترات مع حفظ لقطة أمان تلقائية قبل المسح.

### `src/server/modules/complex/complexRoutes.ts` — `(137 lines)`
- **المسؤولية:** مسارات API للتقويم الهجري، التراخيص وعزل المجمعات، إعدادات الواجهة، والشبكة المحلية (Complex, Time & Network Routes).
- **الصادرات والدوال (1):**
  - `registerComplexRoutes` **[Function | L23-L136]** · Inputs: `(app: Express, io: SocketIOServer)` $\rightarrow$ Output: `void` — يسجل مسارات المجمعات والتراخيص والتقويم الهجري ومعلومات الشبكة المحلية.

### `src/server/modules/complex/complexService.ts` — `(224 lines)`
- **المسؤولية:** خدمات التراخيص وعزل المجمعات والتقويم الهجري المحلي ومعلومات الشبكة المحلية (Complex Licensing, Hijri Time & LAN Network Service).
- **الصادرات والدوال (5):**
  - `fetchHijriDate` **[Function | L18-L86]** · Inputs: `()` $\rightarrow$ Output: `auto` — مزود التقويم الهجري المحلي (أم القرى) بدون إنترنت 100% مع تخزين مؤقت يومي (0ms).
  - `getComplexInfo` **[Function | L91-L117]** · Inputs: `()` $\rightarrow$ Output: `auto` — يجلب بيانات المجمع والترخيص الحالي مع إرفاق إعدادات الدورة الأكاديمية المرتبطة به.
  - `saveComplexInfo` **[Function | L122-L169]** · Inputs: `(body: any, io: SocketIOServer)` $\rightarrow$ Output: `auto` — يحفظ أو يحدّث بيانات ترخيص المجمع أو يفك ارتباطه عند إرسال حالة غير نشطة.
  - `unlinkComplexAndWipeLocalData` **[Function | L174-L192]** · Inputs: `()` $\rightarrow$ Output: `auto` — يفك ارتباط المجمع المحلي ويمسح ملفات JSON المحلية للمجمع.
  - `getLocalNetworkInfo` **[Function | L197-L223]** · Inputs: `()` $\rightarrow$ Output: `auto` — يعيد عناوين الشبكة المحلية (LAN IPv4) لتمكين اتصال الهواتف والأجهزة اللوحية على نفس شبكة المسجد.

### `src/server/modules/cycles/cyclesMigrationService.ts` — `(105 lines)`
- **المسؤولية:** خدمة الترحيل الآلي للأرشيفات الشهرية القديمة إلى دورات أكاديمية مغلقة على الخادم.
- **الصادرات والدوال (2):**
  - `ServerMigrationSummary` **[Type/Interface | L20-L25]**
  - `ensureLegacyArchivesMigratedOnServer` **[Function | L31-L104]** · Inputs: `(io: SocketIOServer)` $\rightarrow$ Output: `ServerMigrationSummary` — يتحقق من وجود أرشيفات شهرية قديمة في التخزين المحلي للخادم ويرحّلها ذرياً (Idempotent)

### `src/server/modules/cycles/cyclesRoutes.ts` — `(121 lines)`
- **المسؤولية:** مسارات API للدورات الأكاديمية المستقلة، الإجازات (المجمع والحلقات)، والإغلاق الآمن للدورة.
- **الصادرات والدوال (1):**
  - `registerCyclesRoutes` **[Function | L19-L120]** · Inputs: `(app: Express, io: SocketIOServer)` $\rightarrow$ Output: `void`

### `src/server/modules/cycles/cyclesService.ts` — `[⚠️ REVIEW_SIZE: 531 lines > 300]`
- **المسؤولية:** خدمة إدارة الدورات الأكاديمية المستقلة والإجازات (الجمعة والسبت + إجازات المجمع والحلقات) وإغلاق الدورة الآمن.
- **الصادرات والدوال (7):**
  - `resolveServerComplexId` **[Function | L40-L56]** · Inputs: `(user: any, requestedComplexId: unknown)` $\rightarrow$ Output: `string`
  - `listCyclesAndHolidays` **[Function | L72-L108]** · Inputs: `(user: any, requestedComplexId: string)` $\rightarrow$ Output: `auto`
  - `createCycleOnServer` **[Function | L110-L194]** · Inputs: `(body: any, user: any, io: SocketIOServer)` $\rightarrow$ Output: `{ status: number; body: any }`
  - `updateCycleOnServer` **[Function | L196-L295]** · Inputs: `(rawCycleId: string, body: any, user: any, io: SocketIOServer)` $\rightarrow$ Output: `{ status: number; body: any }`
  - `addHolidayOnServer` **[Function | L297-L344]** · Inputs: `(body: any, user: any, io: SocketIOServer)` $\rightarrow$ Output: `{ status: number; body: any }`
  - `deleteHolidayOnServer` **[Function | L346-L371]** · Inputs: `(rawHolidayId: string, user: any, io: SocketIOServer)` $\rightarrow$ Output: `{ status: number; body: any }`
  - `closeCycleAtomicallyOnServer` **[Function | L376-L530]** · Inputs: `(rawCycleId: string, body: any, user: any, io: SocketIOServer)` $\rightarrow$ Output: `{ status: number; body: any }` — يغلق الدورة بأمان مع إنشاء نسخة أمان وقائية وأرشفة اللقطة التاريخية الكاملة دون مسح البيانات الأصلية.

### `src/server/modules/data/collectionsRoutes.ts` — `(72 lines)`
- **المسؤولية:** مسارات API لمجموعات البيانات (الطلاب، الحلقات، المعلمين، الحضور، الرصد) والمزامنة الجزئية Delta Sync.
- **الصادرات والدوال (1):**
  - `registerCollectionsRoutes` **[Function | L20-L71]** · Inputs: `(app: Express, io: SocketIOServer)` $\rightarrow$ Output: `void` — يسجل مسارات القراءة والحفظ والمزامنة الجزئية لجميع مجموعات البيانات (`/api/data/:collection`).

### `src/server/modules/data/collectionsService.ts` — `(225 lines)`
- **المسؤولية:** خدمة إدارة مجموعات البيانات الأساسية (الطلاب، الحلقات، المعلمين، الحضور، الرصد) والمزامنة الجزئية Delta Sync.
- **الصادرات والدوال (4):**
  - `getCollectionData` **[Function | L18-L89]** · Inputs: `(rawCollection: string, user: any, queryIds: string)` $\rightarrow$ Output: `auto` — يجلب بيانات مجموعة محددة (`students`, `circles`, `teachers`, `attendance`, `archives`, إلخ)
  - `markCollectionItemsSynced` **[Function | L94-L121]** · Inputs: `(rawCollection: string, ids: any[])` $\rightarrow$ Output: `number` — يحدّث حالة المزامنة (`mark-synced`) لمجموعة من المعرفات داخل مجموعة البيانات.
  - `saveCollectionData` **[Function | L126-L155]** · Inputs: `(rawCollection: string, user: any, body: any, io: SocketIOServer)` $\rightarrow$ Output: `auto` — يحفظ بيانات مجموعة كاملة مع حماية الأرشيف من المسح وتصفية السجلات المحذوفة (`Tombstone Safeguard`) وبث التحديث عبر Socket.IO.
  - `patchCollectionDelta` **[Function | L160-L224]** · Inputs: `(rawCollection: string, user: any, body: any, io: SocketIOServer)` $\rightarrow$ Output: `auto` — ينفذ المزامنة الجزئية (Delta PATCH) للإضافات والتعديلات والحذف دون فقدان تعديلات المستخدمين المتزامنين.

### `src/server/modules/notifications/notificationsRoutes.ts` — `[⚠️ REVIEW_SIZE: 373 lines > 300]`
- **المسؤولية:** نظام الإشعارات الداخلية، التعاميم، الشات العام للمعلمين والمشرفين، وإشعارات الجوال الخلفية (Web Push).
- **الصادرات والدوال (3):**
  - `loadNotifications` **[Function | L29-L32]** · Inputs: `()` $\rightarrow$ Output: `any[]`
  - `saveNotifications` **[Function | L34-L40]** · Inputs: `(items: any[])` $\rightarrow$ Output: `void`
  - `registerNotificationsRoutes` **[Function | L86-L372]** · Inputs: `(app: Express, io: SocketIOServer)` $\rightarrow$ Output: `void` — يسجل مسارات الإشعارات الداخلية والتعاميم والشات العام وإشعارات Web Push (`/api/notifications*`).

### `src/server/modules/notifications/webPushService.ts` — `[⚠️ REVIEW_SIZE: 375 lines > 300]`
- **المسؤولية:** خدمة إشعارات الجوال والخلفية عبر Web Push (VAPID) وإدارة اشتراكات الأجهزة وحالة الكتم.
- **الصادرات والدوال (9):**
  - `StoredPushSubscription` **[Type/Interface | L12-L25]**
  - `isValidPushEndpoint` **[Function | L47-L79]** · Inputs: `(endpoint: unknown)` $\rightarrow$ Output: `endpoint is string` — يتحقق من أن رابط نقطة الإشعار (Push Endpoint) صالح وآمن (HTTPS عام فقط، يمنع الشبكات الداخلية والـ SSRF).
  - `ensureVapidKeys` **[Function | L84-L130]** · Inputs: `()` $\rightarrow$ Output: `VapidKeyPair` — يهيئ أو يولّد مفاتيح VAPID على الخادم فقط دون تعريض المفتاح الخاص للواجهة.
  - `getVapidPublicKey` **[Function | L132-L134]** · Inputs: `()` $\rightarrow$ Output: `string`
  - `loadPushSubscriptions` **[Function | L136-L139]** · Inputs: `()` $\rightarrow$ Output: `StoredPushSubscription[]`
  - `upsertPushSubscription` **[Function | L149-L181]** · Inputs: `(params: { subscription: { endpoint: string; keys: { p256dh: string; auth: string } }; userId: stri)` $\rightarrow$ Output: `StoredPushSubscription`
  - `updatePushMutePreference` **[Function | L183-L210]** · Inputs: `(params: { userId: string; muted: boolean; endpoint?: string; })` $\rightarrow$ Output: `number`
  - `removePushSubscription` **[Function | L212-L222]** · Inputs: `(endpoint: string)` $\rightarrow$ Output: `boolean`
  - `dispatchWebPushForNotification` **[Function | L297-L374]** · Inputs: `(notif: { id: string; senderId: string; senderName: string; senderDeviceId?: string; targetType: s, allNotifs: any[])` $\rightarrow$ Output: `Promise<void>` — يرسل إشعارات Web Push في الخلفية لجميع الأجهزة المشتركة وغير المكتومة فور وصول رسالة جديدة.

### `src/server/modules/parentReports/parentReportsRoutes.ts` — `(201 lines)`
- **المسؤولية:** خدمة ومسارات API لبوابة تقارير أولياء الأمور الرقمية ومزامنة الروابط الآمنة (Parent Reports Portal Service & Routes).
- **الصادرات والدوال (3):**
  - `loadParentReports` **[Function | L16-L27]** · Inputs: `()` $\rightarrow$ Output: `any[]`
  - `saveParentReports` **[Function | L29-L35]** · Inputs: `(reports: any[])` $\rightarrow$ Output: `void`
  - `registerParentReportsRoutes` **[Function | L40-L200]** · Inputs: `(app: Express)` $\rightarrow$ Output: `void` — يسجل مسارات بوابة أولياء الأمور العامة ومسارات الإدارة والمزامنة (`/api/public/parent-report*`, `/api/admin/parent-reports/*`).

### `src/server/modules/permissions/permissionsService.ts` — `(47 lines)`
- **المسؤولية:** خدمة التحقق من صلاحيات الوصول للواجهات والعمليات (Role & User-Level View Permissions Service).
- **الصادرات والدوال (1):**
  - `isViewPermittedForUser` **[Function | L15-L46]** · Inputs: `(user: any, viewId: string)` $\rightarrow$ Output: `boolean` — يتحقق مما إذا كان المستخدم يملك صلاحية الوصول إلى واجهة أو عملية محددة (مثل `attendance`)

### `src/server/modules/tracking/trackingSettingsRoutes.ts` — `(71 lines)`
- **المسؤولية:** مسارات API لإعدادات الشهر الأكاديمي، الخصومات والأوزان، وإعدادات الرصد ومسارات الحلقات.
- **الصادرات والدوال (1):**
  - `registerTrackingSettingsRoutes` **[Function | L20-L70]** · Inputs: `(app: Express, io: SocketIOServer)` $\rightarrow$ Output: `void` — يسجل مسارات إعدادات الدورة الأكاديمية، أوزان التقييم، ومسارات الرصد للحلقات.

### `src/server/modules/tracking/trackingSettingsService.ts` — `[⚠️ REVIEW_SIZE: 362 lines > 300]`
- **المسؤولية:** خدمات إعدادات الدورة الأكاديمية، أوزان الدرجات والخصومات، وإعدادات الرصد ومسارات الحلقات (Academic, Penalties & Circle Tracking Settings Ser
- **الصادرات والدوال (6):**
  - `getAcademicSettings` **[Function | L31-L107]** · Inputs: `(rawComplexId: string)` $\rightarrow$ Output: `auto` — يجلب إعدادات بداية الشهر الأكاديمي والشهر الهجري النشط للمجمع.
  - `saveAcademicSettings` **[Function | L112-L206]** · Inputs: `(body: any, headerComplexId: string, io: SocketIOServer)` $\rightarrow$ Output: `auto` — يحفظ إعدادات الشهر الأكاديمي بأمان دون مسح القيم السابقة غير المرسلة، مع البث الفوري عبر Socket.IO.
  - `getPenaltiesSettings` **[Function | L211-L241]** · Inputs: `(rawComplexId: string)` $\rightarrow$ Output: `auto` — يجلب إعدادات الخصومات وأوزان التقييم للمجمع.
  - `savePenaltiesSettings` **[Function | L246-L297]** · Inputs: `(body: any, headerComplexId: string, io: SocketIOServer)` $\rightarrow$ Output: `auto` — يحفظ إعدادات الخصومات وأوزان التقييم للمجمع ويبثها عبر Socket.IO.
  - `getCircleTrackingSettings` **[Function | L302-L319]** · Inputs: `(rawComplexId: string)` $\rightarrow$ Output: `auto` — يجلب إعدادات الرصد ومسارات الحلقات للمجمع.
  - `saveCircleTrackingSettings` **[Function | L324-L361]** · Inputs: `(body: any, headerComplexId: string, io: SocketIOServer)` $\rightarrow$ Output: `auto` — يحفظ إعدادات الرصد ومسارات الحلقات للمجمع مع دمج التعديلات وبثها عبر Socket.IO.

### `src/server/modules/whatsapp/whatsappEngine.ts` — `[⚠️ REVIEW_SIZE: 968 lines > 300]`
- **المسؤولية:** محرك إدارة جلسات واتساب متعددة المستخدمين، الجدولة الذكية (Smart Pooling)، والطابور المتسلسل مع أولوية المشرف.
- **الصادرات والدوال (2):**
  - `WhatsAppManager` **[Type/Interface | L54-L72]**
  - `createWhatsAppManager` **[Function | L77-L967]** · Inputs: `(io: SocketIOServer)` $\rightarrow$ Output: `WhatsAppManager` — ينشئ مدير جلسات واتساب متعدد المستخدمين ويربطه بأحداث Socket.IO.

### `src/server/modules/whatsapp/whatsappMasking.ts` — `(87 lines)`
- **المسؤولية:** دوال إخفاء البيانات الشخصية وأرقام الهواتف وأسماء المستلمين لحماية الخصوصية (Data Privacy & Masking Utilities).
- **الصادرات والدوال (6):**
  - `maskPhoneNumber` **[Function | L9-L23]** · Inputs: `(phone: unknown)` $\rightarrow$ Output: `string`
  - `maskRecipientName` **[Function | L28-L47]** · Inputs: `(name: unknown)` $\rightarrow$ Output: `string` — يخفي الأسماء التالية للاسم الأول لحماية هوية المستلم (مثل `أحمد م***`).
  - `maskAccount` **[Function | L52-L58]** · Inputs: `(account: any)` $\rightarrow$ Output: `any` — يخفي بيانات حساب واتساب المرتبط قبل بثها عبر Socket.IO أو API.
  - `maskQueueItem` **[Function | L63-L70]** · Inputs: `(item: any)` $\rightarrow$ Output: `any` — يخفي رقم الهاتف واسم المستلم في عنصر طابور الرسائل.
  - `maskQueueArray` **[Function | L75-L78]** · Inputs: `(queue: any[] | undefined)` $\rightarrow$ Output: `any[]` — يخفي مصفوفة عناصر طابور الرسائل بالكامل.
  - `maskHistoryArray` **[Function | L83-L86]** · Inputs: `(history: any[] | undefined)` $\rightarrow$ Output: `any[]` — يخفي مصفوفة سجل الإرسال التاريخي بالكامل.

### `src/server/modules/whatsapp/whatsappRoutes.ts` — `[⚠️ REVIEW_SIZE: 376 lines > 300]`
- **المسؤولية:** مسارات API لإدارة جلسات واتساب، الطوابير، السجل التاريخي، وقوالب الرسائل (WhatsApp & Queue Routes).
- **الصادرات والدوال (1):**
  - `registerWhatsAppRoutes` **[Function | L21-L375]** · Inputs: `(app: Express, io: SocketIOServer, wa: WhatsAppManager)` $\rightarrow$ Output: `void` — يسجل مسارات واتساب، الطابور، السجل التاريخي، وإعدادات القوالب.

### `src/server/modules/whatsapp/whatsappStorage.ts` — `(241 lines)`
- **المسؤولية:** طبقة تخزين واسترجاع إعدادات قوالب واتساب، الطوابير المستمرة، والحسابات المسجلة (WhatsApp Persistence Layer).
- **الصادرات والدوال (12):**
  - `WhatsAppSettings` **[Type/Interface | L11-L27]**
  - `getDefaultWhatsAppSettings` **[Function | L29-L68]** · Inputs: `()` $\rightarrow$ Output: `WhatsAppSettings`
  - `loadRegisteredAccountsFromDisk` **[Function | L70-L89]** · Inputs: `(registeredAccounts: Map<string, { pushname: string; number: string }>)` $\rightarrow$ Output: `void`
  - `saveRegisteredAccountsToDisk` **[Function | L91-L103]** · Inputs: `(registeredAccounts: Map<string, { pushname: string; number: string }>)` $\rightarrow$ Output: `void`
  - `saveQueuesToDisk` **[Function | L105-L115]** · Inputs: `(queues: Map<string, any[]>)` $\rightarrow$ Output: `void`
  - `loadQueuesFromDisk` **[Function | L117-L148]** · Inputs: `(queues: Map<string, any[]>)` $\rightarrow$ Output: `void`
  - `loadWhatsAppSettingsFromDisk` **[Function | L150-L169]** · Inputs: `()` $\rightarrow$ Output: `WhatsAppSettings`
  - `saveWhatsAppSettingsToDisk` **[Function | L171-L181]** · Inputs: `(settings: WhatsAppSettings)` $\rightarrow$ Output: `void`
  - `PortableDispatchItem` **[Type/Interface | L183-L191]**
  - `PortableDispatchBatch` **[Type/Interface | L193-L199]**
  - `savePortableDispatchBatch` **[Function | L201-L227]** · Inputs: `(batch: PortableDispatchBatch)` $\rightarrow$ Output: `void`
  - `getPortableDispatchBatch` **[Function | L229-L239]** · Inputs: `(token: string)` $\rightarrow$ Output: `PortableDispatchBatch | null`

### `src/server/security.ts` — `(59 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (5):**
  - `isValidTeacherId` **[Function | L4-L7]** · Inputs: `(teacherId: unknown)` $\rightarrow$ Output: `teacherId is string`
  - `isAdminTeacher` **[Function | L10-L12]** · Inputs: `(teacherId: string)` $\rightarrow$ Output: `boolean`
  - `sanitizeString` **[Function | L15-L20]** · Inputs: `(str: unknown, maxLength: number)` $\rightarrow$ Output: `string`
  - `parseSpintax` **[Function | L23-L37]** · Inputs: `(text: string)` $\rightarrow$ Output: `string`
  - `validatePhone` **[Function | L40-L58]** · Inputs: `(phone: unknown)` $\rightarrow$ Output: `string | null`

### `src/server/storage/fileStore.ts` — `(135 lines)`
- **المسؤولية:** طبقة التخزين الذري والوصول الآمن لملفات JSON على القرص (Atomic File Storage Layer).
- **الصادرات والدوال (8):**
  - `CORE_SYSTEM_COLLECTIONS` **[Const | L11-L35]**
  - `getDbDir` **[Function | L40-L48]** · Inputs: `()` $\rightarrow$ Output: `string` — يعيد مسار مجلد قاعدة البيانات المحلية (app_data) مع إنشائه تلقائياً إن لم يكن موجوداً.
  - `getBackupsDir` **[Function | L53-L61]** · Inputs: `()` $\rightarrow$ Output: `string` — يعيد مسار مجلد النسخ الاحتياطية (app_data/backups) مع إنشائه تلقائياً.
  - `getArchivesSafetyBackupFile` **[Function | L66-L68]** · Inputs: `()` $\rightarrow$ Output: `string` — يعيد مسار ملف النسخة الاحتياطية الوقائية للأرشيف (archives_safety_backup.json).
  - `readJsonFileSafe` **[Function | L73-L82]** · Inputs: `(filePath: string, fallback: T)` $\rightarrow$ Output: `T` — قراءة ملف JSON بأمان مع إرجاع قيمة افتراضية عند عدم وجود الملف أو تلفه.
  - `writeJsonFileAtomic` **[Function | L87-L95]** · Inputs: `(filePath: string, data: any)` $\rightarrow$ Output: `void` — كتابة ذرية لملف JSON باستخدام ملف مؤقت (.tmp) ثم استبدال ذري (fs.renameSync).
  - `writeJsonAtomicForData` **[Function | L100-L108]** · Inputs: `(filePath: string, data: any)` $\rightarrow$ Output: `void` — كتابة ذرية لملفات البيانات المتزامنة مع لاحقة عشوائية لمنع التعارض عند تعدد الطلبات المتزامنة.
  - `robustDeleteFolder` **[Function | L113-L134]** · Inputs: `(folderPath: string, retries: any, delay: any)` $\rightarrow$ Output: `Promise<void>` — حذف مجلد مع إعادة المحاولة لتجاوز أقفال الملفات المؤقتة (مثل ملفات Chromium).

## النطاق: `Application/Root`

### `src/App.tsx` — `[⚠️ REVIEW_SIZE: 1435 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `App` **[Component | L57-L1434]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/AppComponents.tsx` — `(24 lines)`
- **المسؤولية:** Modular component exports
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/config.ts` — `(11 lines)`
- **المسؤولية:** Global Configuration for Tahbeer SMS Platform
- **الصادرات والدوال (2):**
  - `CLOUD_SYNC_ENABLED` **[Const | L8-L8]** — Global Configuration for Tahbeer SMS Platform
  - `FIREBASE_ENABLED` **[Const | L9-L9]**

### `src/config/navigation.tsx` — `(270 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (3):**
  - `DEFAULT_CATEGORIES` **[Const | L30-L69]**
  - `ViewInfo` **[Type/Interface | L71-L77]**
  - `VIEWS_INFO` **[Const | L79-L269]**

### `src/features/communication/missedRecitationHelper.ts` — `[⚠️ REVIEW_SIZE: 506 lines > 300]`
- **المسؤولية:** محرك مساعد نقي لتحديد الطلاب الذين لم يُتمّوا مقررهم اليومي (حفظ / تراكمي / مراجعة قديمة)
- **الصادرات والدوال (8):**
  - `MissedTrackKey` **[Type/Interface | L39-L39]**
  - `MissedTrackItem` **[Type/Interface | L41-L47]**
  - `StudentMissedRecitationAnalysis` **[Type/Interface | L49-L54]**
  - `DEFAULT_MISSED_RECITATION_TEMPLATE` **[Const | L56-L60]**
  - `MISSED_TRACK_LABELS` **[Const | L62-L66]**
  - `AnalyzeMissedRecitationOptions` **[Type/Interface | L309-L316]**
  - `analyzeStudentMissedRecitationForDate` **[Function | L322-L470]** · Inputs: `({
  student,
  selectedDate,
  attendanceRecords,
  globalCircleSettings,
  circleTracks,
  includeUnrecordedAttendance = false,
}: AnalyzeMissedRecitationOptions)` $\rightarrow$ Output: `StudentMissedRecitationAnalysis | null` — يحلل حالة الطالب في تاريخ محدد ويعيد قائمة المسارات التي لم يُتمّها فقط مع نص مقررها الفعلي.
  - `formatMissedRecitationMessage` **[Function | L475-L505]** · Inputs: `(params: { template?: string; studentName: string; dayName: string; selectedDate: string; circleNam)` $\rightarrow$ Output: `string` — يبني نص الرسالة المخصص للطالب بذكر المقررات التي لم ينجزها فقط مع مقدار/نص المقرر المطلوب عليه بذاك اليوم.

### `src/features/communication/PortableDispatchPortal.tsx` — `[⚠️ REVIEW_SIZE: 481 lines > 300]`
- **المسؤولية:** واجهة إرسال الرسائل المحمولة عبر المتصفح (?dispatch=<token>) بهوية Tahbeer Emerald.
- **الصادرات والدوال (2):**
  - `PortableDispatchPortalProps` **[Type/Interface | L28-L30]**
  - `PortableDispatchPortal` **[Component | L32-L480]** · Inputs: `({ token }: PortableDispatchPortalProps)` $\rightarrow$ Output: `auto`

### `src/features/communication/portableSender.ts` — `[⚠️ REVIEW_SIZE: 915 lines > 300]`
- **المسؤولية:** مولد ملفات وروابط الإرسال المحمولة (Self-Contained HTML & Web Dispatch Generator) بهوية Tahbeer Emerald.
- **الصادرات والدوال (12):**
  - `PortableSenderItem` **[Type/Interface | L6-L14]**
  - `PortableSenderPayload` **[Type/Interface | L16-L23]**
  - `normalizeWhatsAppPhone` **[Function | L25-L36]** · Inputs: `(phone: string | undefined | null)` $\rightarrow$ Output: `string`
  - `formatOfficialWhatsAppSendUri` **[Function | L41-L49]** · Inputs: `(phone: string | undefined | null, message: string)` $\rightarrow$ Output: `string` — الرابط الرسمي المعتمد من واتساب وسفاري وكروم (Universal Link) لفتح المحادثة مع النص الجاهز.
  - `formatDirectWhatsAppAppUri` **[Function | L54-L62]** · Inputs: `(phone: string | undefined | null, message: string)` $\rightarrow$ Output: `string` — رابط البروتوكول المباشر لتطبيق واتساب.
  - `formatUniversalWhatsAppWebUri` **[Function | L67-L69]** · Inputs: `(phone: string | undefined | null, message: string)` $\rightarrow$ Output: `string` — رابط واتساب العالمي القصير (wa.me).
  - `encodeDispatchPayloadToBase64` **[Function | L74-L108]** · Inputs: `(payload: PortableSenderPayload)` $\rightarrow$ Output: `string` — يشفر بيانات الدفعة بصيغة Base64 آمنة لـ UTF-8 لتضمينها في رابط سفاري المباشر (#data=...) دون الاعتماد على الخادم.
  - `decodeDispatchPayloadFromBase64` **[Function | L113-L149]** · Inputs: `(encoded: string)` $\rightarrow$ Output: `PortableSenderPayload | null` — يفك تشفير بيانات الدفعة من رابط سفاري المباشر (#data=...).
  - `buildStandaloneDispatchWebUrl` **[Function | L154-L163]** · Inputs: `(payload: PortableSenderPayload, baseOriginUrl: string)` $\rightarrow$ Output: `string` — يبني رابط ويب كامل يفتح مباشرة في سفاري أو كروم ويحتوي على البيانات مشفرة ذاتياً في الـ Hash (#data=...).
  - `buildStandaloneDispatchHtml` **[Function | L178-L873]** · Inputs: `(payload: PortableSenderPayload)` $\rightarrow$ Output: `string` — يبني ملف HTML تفاعلي مستقل بذاته (Self-Contained HTML).
  - `downloadStandaloneDispatchHtml` **[Function | L878-L890]** · Inputs: `(payload: PortableSenderPayload)` $\rightarrow$ Output: `void` — يحمّل ملف الإرسال التفاعلي بصيغة .html على جهاز المستخدم (جوال أو كمبيوتر).
  - `shareStandaloneDispatchHtml` **[Function | L895-L914]** · Inputs: `(payload: PortableSenderPayload)` $\rightarrow$ Output: `Promise<boolean>` — يشارك ملف الإرسال التفاعلي عبر واجهة المشاركة الأصلية للجوال (Web Share API) إن كانت مدعومة.

### `src/features/communication/PortableSenderModal.tsx` — `[⚠️ REVIEW_SIZE: 373 lines > 300]`
- **المسؤولية:** نافذة رابط الإرسال المباشر لمتصفح الجوال (Safari / Chrome) مع باركود QR وتحميل ملف HTML.
- **الصادرات والدوال (2):**
  - `PortableSenderModalProps` **[Type/Interface | L31-L37]**
  - `PortableSenderModal` **[Component | L39-L372]** · Inputs: `({
  isOpen,
  onClose,
  items,
  batchTitle,
  siteName,
}: PortableSenderModalProps)` $\rightarrow$ Output: `auto`

### `src/features/cycles/CycleFormFields.tsx` — `(283 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (4):**
  - `CycleFormValues` **[Type/Interface | L17-L23]**
  - `CycleFormFieldsProps` **[Type/Interface | L25-L37]**
  - `buildCyclePayloadFromForm` **[Function | L39-L63]** · Inputs: `(values: CycleFormValues)` $\rightarrow$ Output: `{ name: string; startDate: string; durationMethod: CycleDurationMethod; weeksCount?: numbe`
  - `CycleFormFields` **[Component | L65-L282]** · Inputs: `({
  values,
  onChange,
  holidays = [],
  disabled = false,
  compact = false,
  nameTestId = 'cycle-name-input',
  startTestId = 'cycle-start-input',
  endTestId = 'cycle-end-input',
  weeksTestId = 'cycle-weeks-input',
  methodTestId = 'cycle-method-select',
  namePlaceholder = 'مثال: الدورة الأولى — الفصل الأول',
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/cycles/CycleSetupModal.tsx` — `(252 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `CycleSetupModalProps` **[Type/Interface | L25-L52]**
  - `CycleSetupModal` **[Component | L54-L251]** · Inputs: `({
  isOpen,
  mode,
  initialCycle,
  holidays = [],
  onClose,
  onCreateCycle,
  onUpdateCycle,
  onSuccess,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/cycles/CyclesManagementView.tsx` — `[⚠️ REVIEW_SIZE: 665 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `CyclesManagementViewProps` **[Type/Interface | L35-L75]**
  - `CyclesManagementView` **[Component | L82-L664]** · Inputs: `({
  activeCycle,
  closedCycles,
  activeCycleWeeks,
  holidays,
  circles,
  archives,
  isReadOnlyArchive = false,
  activeUserRole,
  onCreateCycle,
  onUpdateCycle,
  onAddHoliday,
  onDeleteHoliday,
  onOpenCloseCycle,
  onEnterArchiveMode,
}: CyclesManagementViewProps)` $\rightarrow$ Output: `auto`

### `src/features/cycles/index.ts` — `(7 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/features/mushaf/components/AyahNoteSheet.tsx` — `[⚠️ REVIEW_SIZE: 481 lines > 300]`
- **المسؤولية:** نافذة التفاعل مع الآية المختارة: تحديد الكلمات، إضافة خطأ/تردد/تنبيه وملاحظة المعلم،
- **الصادرات والدوال (1):**
  - `AyahNoteSheet` **[Component | L124-L480]** · Inputs: `({
  ayah,
  pageNumber,
  targetRange,
  existingNotes,
  isReadOnly = false,
  onClose,
  onSaveNote,
  onDeleteNote,
  onAdjustTargetRange,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/mushaf/components/InteractiveMushafModal.tsx` — `[⚠️ REVIEW_SIZE: 618 lines > 300]`
- **المسؤولية:** نافذة المصحف التفاعلي للمعلم أثناء التسميع (متاحة دون إنترنت، تدعم 604 صفحات، تظليل المقرر،
- **الصادرات والدوال (2):**
  - `InteractiveMushafModalProps` **[Type/Interface | L45-L67]**
  - `InteractiveMushafModal` **[Component | L92-L617]** · Inputs: `({
  isOpen,
  onClose,
  studentName,
  title,
  subtitle,
  trackType,
  initialPage,
  rangeStartPage,
  rangeEndPage,
  targetRange,
  notes,
  todayIsoDate,
  activeCycleId,
  isReadOnly = false,
  onAddNote,
  onDeleteNote,
  onAdjustTargetRange,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/mushaf/components/MushafPageCanvas.tsx` — `(292 lines)`
- **المسؤولية:** مكون عرض صفحة المصحف العثماني بنمط مصحف المدينة المتصل (RTL) مع تظليل نطاق المقرر وألوان الملاحظات.
- **الصادرات والدوال (2):**
  - `MushafFontSizeLevel` **[Type/Interface | L27-L27]**
  - `MushafPageCanvas` **[Component | L131-L291]** · Inputs: `({
  page,
  theme,
  fontSizeLevel,
  targetRange,
  notes,
  onSelectAyah,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/mushaf/components/StudentMushafDirectoryView.tsx` — `(281 lines)`
- **المسؤولية:** شاشة اختصار «مصحف الطالب» من القائمة الجانبية و«المزيد»:
- **الصادرات والدوال (1):**
  - `StudentMushafDirectoryView` **[Component | L35-L280]** · Inputs: `({
  students,
  circles,
  selectedCircle,
  activeCycle,
  isReadOnly = false,
  onUpdateStudent,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/mushaf/components/StudentMushafReview.tsx` — `[⚠️ REVIEW_SIZE: 523 lines > 300]`
- **المسؤولية:** شاشة «مصحف الطالب» بنظام المراجعة على خطوتين (فهرس السور -> آيات السورة -> نافذة تفاصيل الملاحظات)،
- **الصادرات والدوال (1):**
  - `StudentMushafReview` **[Component | L94-L522]** · Inputs: `({
  student,
  activeCycle,
  isReadOnly = false,
  onDeleteNote,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/mushaf/engine/mushafEngine.ts` — `[⚠️ REVIEW_SIZE: 365 lines > 300]`
- **المسؤولية:** محرك دوال نقية للمصحف: تنسيق الأرقام والأسطر، تجميع السور، تحديد نطاق المقرر وتوسيعه/تقليصه،
- **الصادرات والدوال (14):**
  - `BASMALAH_TEXT` **[Const | L23-L23]**
  - `toArabicIndicDigits` **[Function | L30-L32]** · Inputs: `(value: number | string)` $\rightarrow$ Output: `string` — يحوّل الأرقام الإنجليزية إلى أرقام عربية هندية.
  - `formatAyahMarker` **[Function | L37-L39]** · Inputs: `(ayahNumber: number)` $\rightarrow$ Output: `string` — يعيد رقم الآية داخل قوس قرآني مزخرف مثل ﴿١﴾.
  - `formatAyahInlineParts` **[Function | L53-L84]** · Inputs: `(ayah: MushafAyah)` $\rightarrow$ Output: `{ bodyText: string; lastWordWithMarker: string; }` — يبني نص الآية المنسّق مع معالجة كسر الأسطر:
  - `groupPageAyahsBySurah` **[Function | L89-L109]** · Inputs: `(page: MushafPageData)` $\rightarrow$ Output: `MushafSurahGroup[]` — يجمّع آيات الصفحة الواحدة في مجموعات متتالية حسب السورة مع تحديد موضع شريط السورة والبسملة.
  - `compareAyahInDirection` **[Function | L114-L125]** · Inputs: `(aSurah: number, aAyah: number, bSurah: number, bAyah: number, direction: 'forward' | 'backward')` $\rightarrow$ Output: `number` — مقارنة ترتيب آيتين وفق اتجاه السير (تصاعدي 1->114، أو تنازلي بالسور 114->1 مع تصاعد الآيات داخل السورة).
  - `isAyahInTargetRange` **[Function | L130-L151]** · Inputs: `(surahNumber: number, ayahNumber: number, range: MushafTargetRange | null)` $\rightarrow$ Output: `boolean` — يتحقق هل الآية تقع ضمن نطاق مقرر الطالب المحدد لليوم.
  - `getTargetRangeAdjustmentInfo` **[Function | L159-L216]** · Inputs: `(surahNumber: number, ayahNumber: number, range: MushafTargetRange | null)` $\rightarrow$ Output: `TargetRangeAdjustmentInfo` — يحدد الإجراء الذكي لتعديل نطاق التسميع عند النقر على آية في المصحف:
  - `getDominantNoteType` **[Function | L227-L236]** · Inputs: `(notes: MushafNoteItem[])` $\rightarrow$ Output: `MushafNoteType | null`
  - `filterMushafNotesForCycle` **[Function | L241-L263]** · Inputs: `(notes: MushafNoteItem[] | undefined, activeCycle: AcademicCycle | null)` $\rightarrow$ Output: `MushafNoteItem[]` — يعزل ملاحظات المصحف بحيث لا تظهر إلا الملاحظات المنتمية للدورة النشطة الحالية فقط.
  - `buildWordKey` **[Function | L268-L270]** · Inputs: `(index: number, word: string)` $\rightarrow$ Output: `string` — يبني مفتاحاً فريداً للكلمة داخل الآية `${idx}:${word}` ويستخرج نص الكلمة منه.
  - `extractWordFromKey` **[Function | L272-L275]** · Inputs: `(wordKey: string)` $\rightarrow$ Output: `string`
  - `buildStudentMushafSummary` **[Function | L280-L357]** · Inputs: `(notes: MushafNoteItem[])` $\rightarrow$ Output: `StudentSurahNotesSummary[]` — يفهرس ملاحظات الطالب حسب السورة ثم يرتب مواضع الأخطاء تصاعدياً برقم الصفحة ثم رقم الآية.
  - `countScoringErrors` **[Function | L362-L364]** · Inputs: `(notes: MushafNoteItem[])` $\rightarrow$ Output: `number` — يحسب عدّاد الأخطاء الفعلية (`error` فقط) ضمن قائمة ملاحظات، بينما التردد والتنبيه للعرض فقط.

### `src/features/mushaf/index.ts` — `(18 lines)`
- **المسؤولية:** نقطة التصدير العامة لميزة المصحف التفاعلي ومصحف الطالب.
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/features/mushaf/services/mushafDataStore.ts` — `(236 lines)`
- **المسؤولية:** مخزن بيانات المصحف العثماني المحلي (604 صفحات) مع التحميل الكسول والفهرسة الفورية داخل Map
- **الصادرات والدوال (5):**
  - `loadMushafPagesMap` **[Function | L121-L165]** · Inputs: `()` $\rightarrow$ Output: `Promise<Map<number, MushafPageData>>` — يحمّل ملف الـ 604 صفحات محلياً (مرة واحدة فقط) ويفهرسه داخل Map<number, MushafPageData>.
  - `getMushafPageSync` **[Function | L170-L174]** · Inputs: `(pageNumber: number)` $\rightarrow$ Output: `MushafPageData | undefined` — استرجاع صفحة مفردة (1 إلى 604) من الفهرس المحمّل في الذاكرة.
  - `getMushafPagesInRange` **[Function | L179-L192]** · Inputs: `(pagesMap: Map<number, MushafPageData>, startPage: number, endPage: number)` $\rightarrow$ Output: `MushafPageData[]` — استخراج نطاق صفحات محدد [startPage, endPage] من المصحف المفهرس.
  - `findAyahInMushaf` **[Function | L197-L211]** · Inputs: `(pagesMap: Map<number, MushafPageData>, surahNumber: number, ayahNumber: number)` $\rightarrow$ Output: `{ pageNumber: number; ayah: MushafAyah } | null` — البحث عن آية محددة برقم السورة ورقم الآية وإرجاع الصفحة والآية.
  - `getSurahsInPageRange` **[Function | L216-L235]** · Inputs: `(pagesMap: Map<number, MushafPageData>, minPage: number, maxPage: number)` $\rightarrow$ Output: `Array<{ surahNumber: number; surahName: string; firstPage: number }>` — استخراج قائمة السور المتوفرة داخل نطاق صفحات محدد مع أول صفحة لكل سورة في النطاق.

### `src/features/mushaf/types.ts` — `(75 lines)`
- **المسؤولية:** أنواع بيانات المصحف التفاعلي وملاحظات التسميع ومصحف الطالب.
- **الصادرات والدوال (9):**
  - `MushafThemeMode` **[Type/Interface | L13-L13]**
  - `MushafAyah` **[Type/Interface | L15-L21]**
  - `MushafPageData` **[Type/Interface | L23-L28]**
  - `MushafSurahGroup` **[Type/Interface | L30-L36]**
  - `MushafTargetRange` **[Type/Interface | L38-L44]**
  - `TargetRangeAdjustmentKind` **[Type/Interface | L46-L46]**
  - `TargetRangeAdjustmentInfo` **[Type/Interface | L48-L53]**
  - `StudentSurahNotesSummary` **[Type/Interface | L55-L63]**
  - `StudentAyahNoteGroup` **[Type/Interface | L65-L74]**

### `src/features/statistics/components/AcademicMonitoringChart.tsx` — `[⚠️ REVIEW_SIZE: 387 lines > 300]`
- **المسؤولية:** متابعة الأداء الأكاديمي:
- **الصادرات والدوال (1):**
  - `AcademicMonitoringChart` **[Component | L58-L386]** · Inputs: `({
  trackFilter,
  onTrackFilterChange,
  semiDonut,
  timeSeries,
  scopeLabel,
}: AcademicMonitoringChartProps)` $\rightarrow$ Output: `auto`

### `src/features/statistics/components/AttendanceMonitoringChart.tsx` — `[⚠️ REVIEW_SIZE: 313 lines > 300]`
- **المسؤولية:** متابعة المواظبة:
- **الصادرات والدوال (1):**
  - `AttendanceMonitoringChart` **[Component | L67-L312]** · Inputs: `({
  isSingleStudent,
  selectedStudentName,
  circleComparisonData,
  studentStreak,
  totals,
}: AttendanceMonitoringChartProps)` $\rightarrow$ Output: `auto`

### `src/features/statistics/components/BehaviorMonitoringChart.tsx` — `(230 lines)`
- **المسؤولية:** متابعة السلوك:
- **الصادرات والدوال (1):**
  - `BehaviorMonitoringChart` **[Component | L40-L229]** · Inputs: `({
  data,
  isSingleStudent,
  selectedStudentName,
  selectedStudentBehaviorScore,
}: BehaviorMonitoringChartProps)` $\rightarrow$ Output: `auto`

### `src/features/statistics/components/MonitoringSection.tsx` — `[⚠️ REVIEW_SIZE: 378 lines > 300]`
- **المسؤولية:** قسم المتابعة والرسوم البيانية الموحد:
- **الصادرات والدوال (1):**
  - `MonitoringSection` **[Component | L73-L377]** · Inputs: `({
  students,
  circles,
  attendanceRecords,
  archives,
  holidays,
  scope,
  selectedDate,
  selectedYear,
  selectedMonth,
  selectedWeek,
  isCycleMode,
  selectedCycleEntry,
  cyclesInSelectedYear,
  dataset,
  calcMode,
  onCalcModeChange,
  globalCircleSettings,
  getCircleTracks,
  getCircleGeneralSettings,
  penaltiesRevisionKey,
}: MonitoringSectionProps)` $\rightarrow$ Output: `auto`

### `src/features/statistics/components/RankingsSection.tsx` — `[⚠️ REVIEW_SIZE: 686 lines > 300]`
- **المسؤولية:** صفحة الترتيب الموحدة: التبديل بين ترتيب الطلاب وترتيب الحلقات عبر المعايير السبعة
- **الصادرات والدوال (1):**
  - `RankingsSection` **[Component | L63-L685]** · Inputs: `({
  entityMode,
  onEntityModeChange,
  criterion,
  onCriterionChange,
  circleCalcMode,
  onCircleCalcModeChange,
  studentRows,
  circleRows,
  onStudentClick,
  scopeLabel,
}: RankingsSectionProps)` $\rightarrow$ Output: `auto`

### `src/features/statistics/components/StatisticsScopeBar.tsx` — `(221 lines)`
- **المسؤولية:** شريط نطاق التصفية الزمني الموحد (أيام · أسابيع · دورات · سنوات) وأزرار التصدير والتقارير.
- **الصادرات والدوال (1):**
  - `StatisticsScopeBar` **[Component | L41-L220]** · Inputs: `({
  scope,
  onScopeChange,
  selectedDate,
  onDateChange,
  selectedYear,
  onYearChange,
  years,
  selectedMonth,
  onMonthChange,
  selectedCycleId,
  onCycleChange,
  cyclesInSelectedYear,
  isCycleMode,
  selectedWeek,
  onWeekChange,
  availableWeeks,
  timePeriodFilter,
  onTimePeriodChange,
  rankingScope,
  onRankingScopeChange,
  onOpenStatisticalReportModal,
  showExportMenu,
  onToggleExportMenu,
  onExportTextSummary,
  canExportAllPeriods,
}: StatisticsScopeBarProps)` $\rightarrow$ Output: `auto`

### `src/features/statistics/index.ts` — `(16 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/features/statistics/services/statisticsAdapter.ts` — `[⚠️ REVIEW_SIZE: 1039 lines > 300]`
- **المسؤولية:** محول الإحصاءات والترتيب والمتابعة الموحد (Single Source of Truth Adapter).
- **الصادرات والدوال (11):**
  - `RANKING_CRITERIA_OPTIONS` **[Const | L52-L64]**
  - `getCriterionLabel` **[Function | L66-L68]** · Inputs: `(criterion: UnifiedRankingCriterion)` $\rightarrow$ Output: `string`
  - `getStudentScoreForCriterion` **[Function | L70-L90]** · Inputs: `(ev: UnifiedStudentPeriodEvaluation, criterion: UnifiedRankingCriterion)` $\rightarrow$ Output: `number`
  - `buildUnifiedScopeOptions` **[Function | L92-L153]** · Inputs: `(params: { scope: StatisticsTimeScope; selectedDate: string; selectedYear: number; selectedMonth: n)` $\rightarrow$ Output: `EvaluateUnifiedScopeOptions`
  - `computeStatisticsDataset` **[Function | L201-L550]** · Inputs: `(params: { students: Student[]; circles: Circle[]; teachers: Teacher[]; attendanceRecords: Attendan)` $\rightarrow$ Output: `StatisticsComputedDataset`
  - `buildAcademicSemiDonutData` **[Function | L555-L680]** · Inputs: `(params: { studentRows: RankedStudentRow[]; filterCircleId: string; filterStudentId: string; calcMo)` $\rightarrow$ Output: `{ segments: SemiDonutTrackSegment[]; totalDoneFaces: number; totalExpectedFaces: number; o` — استخراج بيانات نصف الدائرة البيانية للمسارات الثلاثة (الحفظ، التراكمي، المراجعة)
  - `buildAcademicTimeSeries` **[Function | L685-L892]** · Inputs: `(params: { students: Student[]; attendanceRecords: AttendanceRecord[]; archives: MonthArchive[]; ho)` $\rightarrow$ Output: `AcademicTimeSeriesPoint[]` — استخراج السلسلة الزمنية للأداء الأكاديمي (الأوجه والنسب) حسب النطاق المختار.
  - `buildMultiCircleAttendanceData` **[Function | L897-L918]** · Inputs: `(params: { circleRows: RankedCircleRow[]; filterCircleId: string; })` $\rightarrow$ Output: `CircleAttendanceComparisonPoint[]` — استخراج بيانات مقارنة المواظبة بين الحلقات (عند عدم اختيار طالب محدد)
  - `buildStudentAttendanceStreakData` **[Function | L930-L968]** · Inputs: `(evaluation: UnifiedStudentPeriodEvaluation | undefined)` $\rightarrow$ Output: `{ points: StudentStreakPoint[]; currentStreak: number; longestStreak: number; }` — استخراج بيانات كستريك (Streak Chart) لمواظبة طالب محدد عبر الأيام الزمنية
  - `buildBehaviorEventDaysData` **[Function | L973-L1034]** · Inputs: `(params: { studentRows: RankedStudentRow[]; filterCircleId: string; filterStudentId: string; })` $\rightarrow$ Output: `{ events: BehaviorChartEventPoint[]; totalDeductions: number; totalAdditions: number; dedu` — استخراج أحداث السلوك لأيام الخصومات والملاحظات الفعلية فقط (دون عرض الأيام الفارغة).
  - `getPenaltiesRevisionKey` **[Function | L1036-L1038]** · Inputs: `()` $\rightarrow$ Output: `string`

### `src/features/statistics/types.ts` — `(166 lines)`
- **المسؤولية:** الأنواع المشتركة لصفحة الإحصاءات والترتيب والمتابعة في تحبير 2.0.
- **الصادرات والدوال (15):**
  - `StatisticsTimeScope` **[Type/Interface | L24-L24]**
  - `MonitoringSubSection` **[Type/Interface | L26-L26]**
  - `AcademicTrackFilter` **[Type/Interface | L28-L28]**
  - `CohortCalculationMode` **[Type/Interface | L30-L30]**
  - `RankingsEntityMode` **[Type/Interface | L32-L32]**
  - `StatisticsMainTab` **[Type/Interface | L34-L41]**
  - `CycleDirectoryEntry` **[Type/Interface | L45-L51]**
  - `RankedStudentRow` **[Type/Interface | L53-L61]**
  - `RankedCircleRow` **[Type/Interface | L63-L73]**
  - `SemiDonutTrackSegment` **[Type/Interface | L75-L84]**
  - `AcademicTimeSeriesPoint` **[Type/Interface | L86-L101]**
  - `CircleAttendanceComparisonPoint` **[Type/Interface | L103-L112]**
  - `StudentStreakPoint` **[Type/Interface | L114-L122]**
  - `BehaviorChartEventPoint` **[Type/Interface | L124-L137]**
  - `StatisticsComputedDataset` **[Type/Interface | L139-L165]**

### `src/features/supervision/components/MobileFilterSheet.tsx` — `(209 lines)`
- **المسؤولية:** نافذة سفلية مدمجة للفلاتر على الجوال لتوفير ارتفاع الشاشة الأولى وإبقاء التصفح سلساً بيد واحدة.
- **الصادرات والدوال (1):**
  - `MobileFilterSheet` **[Component | L31-L208]** · Inputs: `({
  isOpen,
  onClose,
  scope,
  onChangeScope,
  selectedDate,
  onChangeDate,
  selectedCircleId,
  onChangeCircleId,
  circles,
  searchQuery,
  onChangeSearchQuery,
  unit,
  onChangeUnit,
  onReset,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/supervision/components/StruggleCategoryFilter.tsx` — `(69 lines)`
- **المسؤولية:** غلاف متخصص لتصفية أسباب التعثر يعتمد على المكون الموحد SupervisionCategoryFilter.
- **الصادرات والدوال (2):**
  - `STRUGGLE_CATEGORY_LABELS` **[Const | L13-L22]**
  - `StruggleCategoryFilter` **[Component | L41-L68]** · Inputs: `({
  category,
  counts,
  isDesktop,
  onChange,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/supervision/components/SupervisionCategoryFilter.tsx` — `[⚠️ REVIEW_SIZE: 340 lines > 300]`
- **المسؤولية:** مكون تصفية موحّد لأقسام متابعة المشرف (التقدم والمتعثرون):
- **الصادرات والدوال (2):**
  - `SupervisionFilterOption` **[Type/Interface | L15-L20]**
  - `SupervisionCategoryFilter` **[Component | L67-L339]** · Inputs: `({
  value,
  allOption,
  options,
  isDesktop,
  tone,
  triggerLabel,
  sheetTitle,
  sheetSubtitle,
  activeGroupLabel,
  unitLabel = 'طالب',
  onChange,
}: SupervisionCategoryFilterProps<T>)` $\rightarrow$ Output: `auto`

### `src/features/supervision/components/SupervisorCirclesTab.tsx` — `(246 lines)`
- **المسؤولية:** قسم "الحلقات والمعلمون":
- **الصادرات والدوال (1):**
  - `SupervisorCirclesTab` **[Component | L45-L245]** · Inputs: `({
  rows,
  scope,
  isDesktop,
  onInspectCircle,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/supervision/components/SupervisorDetailOverlay.tsx` — `[⚠️ REVIEW_SIZE: 516 lines > 300]`
- **المسؤولية:** لوحة التفاصيل الكاملة: تظهر كـ Side Drawer من اليسار على الكمبيوتر،
- **الصادرات والدوال (2):**
  - `SupervisorDetailTarget` **[Type/Interface | L28-L31]**
  - `SupervisorDetailOverlay` **[Component | L87-L227]** · Inputs: `({
  target,
  isDesktop,
  scope,
  unit,
  onClose,
  onFilterByCircle,
  onOpenStudentProfile,
  onOpenStudentSheet,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/supervision/components/SupervisorNotesTab.tsx` — `(201 lines)`
- **المسؤولية:** قسم "ملاحظات المعلمين":
- **الصادرات والدوال (1):**
  - `SupervisorNotesTab` **[Component | L33-L200]** · Inputs: `({
  notes,
  isDesktop,
  onOpenStudentNotes,
  onMarkNoteHandled,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/supervision/components/SupervisorPaginationBar.tsx` — `(72 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `SupervisorPaginationBar` **[Component | L20-L71]** · Inputs: `({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  itemLabel = 'عنصر',
  onPageChange,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/supervision/components/SupervisorProgressTab.tsx` — `[⚠️ REVIEW_SIZE: 396 lines > 300]`
- **المسؤولية:** قسم "التقدم والأوجه":
- **الصادرات والدوال (1):**
  - `SupervisorProgressTab` **[Component | L113-L395]** · Inputs: `({
  rows,
  summary,
  scope,
  unit,
  isDesktop,
  onInspectStudent,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/supervision/components/SupervisorStrugglingTab.tsx` — `(221 lines)`
- **المسؤولية:** قسم "المتعثرون ومقدار التعثر":
- **الصادرات والدوال (1):**
  - `SupervisorStrugglingTab` **[Component | L43-L220]** · Inputs: `({
  rows,
  scope: _scope,
  unit,
  isDesktop,
  onInspectStudent,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/supervision/hooks/useIsDesktopViewport.ts` — `(39 lines)`
- **المسؤولية:** خطاف خفيف لتمييز عرض الكمبيوتر (>= 768px) عن عرض الجوال (< 768px) لتقديم تجربتين مخصصتين.
- **الصادرات والدوال (1):**
  - `useIsDesktopViewport` **[Hook | L13-L38]** · Inputs: `()` $\rightarrow$ Output: `boolean`

### `src/features/supervision/hooks/useSupervisorFollowupData.ts` — `[⚠️ REVIEW_SIZE: 808 lines > 300]`
- **المسؤولية:** يجمع بيانات شاشة "متابعة المشرف" بالاعتماد الكامل على المحرك الموحد الموجود
- **الصادرات والدوال (2):**
  - `UseSupervisorFollowupDataParams` **[Type/Interface | L51-L70]**
  - `useSupervisorFollowupData` **[Hook | L127-L807]** · Inputs: `(params: UseSupervisorFollowupDataParams)` $\rightarrow$ Output: `auto`

### `src/features/supervision/index.ts` — `(25 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/features/supervision/SupervisorFollowupView.tsx` — `[⚠️ REVIEW_SIZE: 894 lines > 300]`
- **المسؤولية:** شاشة "متابعة المشرف" بتجربتين مخصصتين:
- **الصادرات والدوال (3):**
  - `SupervisorReturnSnapshot` **[Type/Interface | L54-L62]**
  - `SupervisorFollowupViewProps` **[Type/Interface | L64-L84]**
  - `SupervisorFollowupView` **[Component | L109-L893]** · Inputs: `({
  students,
  circles,
  teachers,
  attendanceRecords,
  teacherRecords,
  activeCycle,
  activeCycleWeeks,
  holidays = [],
  trackingYear,
  trackingMonth,
  academicMonthStartDate,
  manualTrackingEnabled,
  onOpenStudentProfile,
  onOpenStudentSheet,
  onOpenStudentNotes,
  onUpdateStudent,
  initialReturnSnapshot,
  onSaveReturnSnapshot,
  onConsumeReturnSnapshot,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/supervision/types.ts` — `(140 lines)`
- **المسؤولية:** أنواع البيانات الخاصة بشاشة "متابعة المشرف" (مبنية مباشرة فوق مخرجات المحرك الموحد دون أي محرك حسابي جديد).
- **الصادرات والدوال (10):**
  - `SupervisionScope` **[Type/Interface | L21-L21]**
  - `SupervisionTab` **[Type/Interface | L22-L22]**
  - `DeficitDisplayUnit` **[Type/Interface | L23-L23]**
  - `StudentDailyStatus` **[Type/Interface | L25-L31]**
  - `StruggleCategory` **[Type/Interface | L33-L41]**
  - `SupervisionNoteSource` **[Type/Interface | L43-L43]**
  - `SupervisorCircleRow` **[Type/Interface | L45-L70]**
  - `SupervisorStudentRow` **[Type/Interface | L72-L92]**
  - `SupervisorNoteItem` **[Type/Interface | L94-L106]**
  - `SupervisorPulseSummary` **[Type/Interface | L108-L139]**

### `src/features/tour/components/SpotlightCoachmarkLayer.tsx` — `[⚠️ REVIEW_SIZE: 1076 lines > 300]`
- **المسؤولية:** CSS selectors in priority order (first visible matching element wins)
- **الصادرات والدوال (4):**
  - `SpotlightStepPresentation` **[Type/Interface | L15-L49]**
  - `SpotlightCoachmarkLayerProps` **[Type/Interface | L51-L59]**
  - `findFirstVisibleElement` **[Function | L79-L95]** · Inputs: `(selectors: string[])` $\rightarrow$ Output: `HTMLElement | null`
  - `SpotlightCoachmarkLayer` **[Component | L388-L1075]** · Inputs: `({
  step,
  reducedMotion,
  onPrimaryAction,
  onSkip,
  onTargetUnavailable,
  readyTimeoutMs = 3200,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/tour/components/TahbeerStarMark.tsx` — `[⚠️ REVIEW_SIZE: 639 lines > 300]`
- **المسؤولية:** نجمة تحبير الهندسية (SVG محلي يعمل بالكامل بدون إنترنت).
- **الصادرات والدوال (10):**
  - `TahbeerStarMarkProps` **[Type/Interface | L6-L9]**
  - `TahbeerStarMark` **[Component | L14-L81]** · Inputs: `({
  className = '',
  size = 64,
}: any)` $\rightarrow$ Output: `JSX.Element` — نجمة تحبير الهندسية (SVG محلي يعمل بالكامل بدون إنترنت).
  - `TourTypewriterTextProps` **[Type/Interface | L83-L89]**
  - `TourTypewriterText` **[Component | L94-L144]** · Inputs: `({
  text,
  reducedMotion = false,
  speedMs = 34,
  startDelayMs = 120,
  className = '',
}: any)` $\rightarrow$ Output: `JSX.Element` — نص يظهر بالكتابة التدريجية السلسة لإضفاء طمأنينة وهدوء أثناء التنقل التلقائي.
  - `GoldenSparkBurstProps` **[Type/Interface | L146-L149]**
  - `GoldenSparkBurst` **[Component | L154-L250]** · Inputs: `({
  active,
  reducedMotion = false,
}: any)` $\rightarrow$ Output: `JSX.Element` — انفجار شرارات ذهبية متعدد الطبقات مع موجة ضوئية متسعة عند ضغط أزرار المتابعة.
  - `TourStageTransitionBannerProps` **[Type/Interface | L252-L260]**
  - `TourStageTransitionBanner` **[Component | L265-L550]** · Inputs: `({
  testId,
  copy,
  reducedMotion,
  autoAdvanceMs,
  onContinue,
  onSkip,
}: any)` $\rightarrow$ Output: `JSX.Element` — فاصل حركي سينمائي هادئ بين المحطات الكبرى مع زر «متابعة» متوهج ينطلق بشرارات ذهبية عند الضغط.
  - `TourStarOutroProps` **[Type/Interface | L552-L554]**
  - `TourStarOutro` **[Component | L559-L638]** · Inputs: `({ reducedMotion }: any)` $\rightarrow$ Output: `JSX.Element` — ختام الجولة: تظهر نجمة تحبير بوضوح في المنتصف، ثم تدور بنعومة وتصغر حتى تختفي مع شرارات خفيفة ويزول التعتيم.

### `src/features/tour/components/TourGuidePath.tsx` — `[⚠️ REVIEW_SIZE: 350 lines > 300]`
- **المسؤولية:** Maximum outer height allowed inside the live viewport safe area
- **الصادرات والدوال (7):**
  - `TourHoleRect` **[Type/Interface | L6-L13]**
  - `StarFlightState` **[Type/Interface | L15-L21]**
  - `CoachmarkPlacement` **[Type/Interface | L23-L23]**
  - `CoachmarkLayout` **[Type/Interface | L25-L36]**
  - `resolveCoachmarkWidth` **[Function | L38-L46]** · Inputs: `(viewportW: number)` $\rightarrow$ Output: `number`
  - `computeCoachmarkLayout` **[Function | L52-L204]** · Inputs: `(params: { hole: TourHoleRect | null; viewportW: number; viewportH: number; popoverHeight: number; )` $\rightarrow$ Output: `CoachmarkLayout` — يحسب أفضل موضع لبطاقة التوجيه على الجوال والكمبيوتر دون حجب العنصر المستهدف
  - `TourGuidedEyePath` **[Component | L210-L349]** · Inputs: `({ flight, viewportW, viewportH }: any)` $\rightarrow$ Output: `JSX.Element` — مسار ضوئي ذهبي مقوّس + نجمة تحبير المنزلقة التي تقود عين المعلم

### `src/features/tour/components/TourOpeningStage.tsx` — `[⚠️ REVIEW_SIZE: 682 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `TourOpeningStageProps` **[Type/Interface | L11-L17]**
  - `TourOpeningStage` **[Component | L21-L681]** · Inputs: `({
  firstName,
  reducedMotion,
  messages,
  onCompleteOpening,
  onSkip,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/tour/curriculumTourSteps.ts` — `[⚠️ REVIEW_SIZE: 473 lines > 300]`
- **المسؤولية:** Dispatches an accordion open/close request to StudentSmartSetup during the guided tour.
- **الصادرات والدوال (5):**
  - `CurriculumTourStepResolution` **[Type/Interface | L7-L11]**
  - `CurriculumTourStepContext` **[Type/Interface | L13-L17]**
  - `openCurriculumSectionForTour` **[Function | L22-L31]** · Inputs: `(section: 'track' | 'memorization' | 'cumulative' | 'review' | null)` $\rightarrow$ Output: `void` — Dispatches an accordion open/close request to StudentSmartSetup during the guided tour.
  - `isCurriculumWalkthroughStep` **[Function | L36-L60]** · Inputs: `(step: TourStepId)` $\rightarrow$ Output: `boolean` — Checks whether a given step belongs to the detailed Curriculum Setup walkthrough.
  - `resolveCurriculumTourStep` **[Function | L70-L472]** · Inputs: `(step: TourStepId, ctx: CurriculumTourStepContext)` $\rightarrow$ Output: `CurriculumTourStepResolution | null` — Resolves the spotlight presentation and transitions for all Curriculum Setup walkthrough steps.

### `src/features/tour/index.ts` — `(28 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/features/tour/mushafTourSteps.ts` — `[⚠️ REVIEW_SIZE: 345 lines > 300]`
- **المسؤولية:** Dispatches an event to open the best available Interactive Mushaf track during the tour.
- **الصادرات والدوال (8):**
  - `MushafTourStepResolution` **[Type/Interface | L4-L8]**
  - `MushafTourStepContext` **[Type/Interface | L10-L13]**
  - `openMushafForTour` **[Function | L18-L21]** · Inputs: `()` $\rightarrow$ Output: `void` — Dispatches an event to open the best available Interactive Mushaf track during the tour.
  - `closeMushafForTour` **[Function | L26-L29]** · Inputs: `()` $\rightarrow$ Output: `void` — Dispatches an event to close the Interactive Mushaf & AyahNoteSheet cleanly.
  - `selectDemoAyahForTour` **[Function | L34-L37]** · Inputs: `()` $\rightarrow$ Output: `void` — Dispatches an event asking InteractiveMushafModal to open AyahNoteSheet on a representative ayah.
  - `triggerSaveAyahNoteForTour` **[Function | L42-L45]** · Inputs: `()` $\rightarrow$ Output: `void` — Dispatches an event asking AyahNoteSheet to trigger its save handler during the tour.
  - `isMushafWalkthroughStep` **[Function | L50-L66]** · Inputs: `(step: TourStepId)` $\rightarrow$ Output: `boolean` — Checks whether a given step belongs to the Smart Tracking Interactive Mushaf walkthrough.
  - `resolveMushafTourStep` **[Function | L76-L344]** · Inputs: `(step: TourStepId, ctx: MushafTourStepContext)` $\rightarrow$ Output: `MushafTourStepResolution | null` — Resolves the spotlight presentation and transitions for all Interactive Mushaf walkthrough steps.

### `src/features/tour/TahbeerReleaseTour.tsx` — `[⚠️ REVIEW_SIZE: 988 lines > 300]`
- **المسؤولية:** غلاف الجولة: يفصل الجلسة كليًا عند الإغلاق لضمان بدء كل إعادة تشغيل بحالة نظيفة
- **الصادرات والدوال (2):**
  - `TahbeerReleaseTourProps` **[Type/Interface | L29-L39]**
  - `TahbeerReleaseTour` **[Component | L984-L987]** · Inputs: `(props: any)` $\rightarrow$ Output: `JSX.Element` — غلاف الجولة: يفصل الجلسة كليًا عند الإغلاق لضمان بدء كل إعادة تشغيل بحالة نظيفة

### `src/features/tour/tourConfig.ts` — `(211 lines)`
- **المسؤولية:** إصدار جولة «جديد تحبير».
- **الصادرات والدوال (13):**
  - `TOUR_RELEASE_VERSION` **[Const | L8-L8]** — إصدار جولة «جديد تحبير».
  - `CURRICULUM_TOUR_VERSION` **[Const | L15-L15]** — إصدار جولة «إعداد المقررات» التفصيلية.
  - `MUSHAF_TOUR_VERSION` **[Const | L22-L22]** — إصدار جولة «المصحف التفاعلي» داخل الرصد الذكي.
  - `TourMode` **[Type/Interface | L24-L24]**
  - `TourUpdateMessage` **[Type/Interface | L30-L34]** — عبارات التحديثات الفعلية المعروضة في افتتاح الجولة واحدة تلو الأخرى.
  - `TOUR_UPDATE_MESSAGES` **[Const | L36-L57]**
  - `TourTransitionCopy` **[Type/Interface | L62-L67]** — عبارات الانتقال الحماسية بين المحطات الكبرى في الجولة (قابلة للتعديل بحرية).
  - `TOUR_STAGE_TRANSITIONS` **[Const | L69-L105]**
  - `TOUR_AUTO_NAV_NARRATION` **[Const | L110-L114]** — عبارات التوجيه التفاعلي خطوة بخطوة للوصول إلى «إعداد المقررات» في نهاية الجولة.
  - `TOUR_TIMINGS` **[Const | L119-L133]** — توقيتات الحركة والقراءة المريحة (بالملي ثانية) — يتم تصفيرها تلقائياً عند تفعيل تقليل الحركة.
  - `TourStepId` **[Type/Interface | L135-L192]**
  - `TourAppBridge` **[Type/Interface | L194-L206]**
  - `getTourUpdateMessages` **[Function | L208-L210]** · Inputs: `()` $\rightarrow$ Output: `TourUpdateMessage[]`

### `src/features/tour/tourStorage.ts` — `(173 lines)`
- **المسؤولية:** Extracts the teacher/user's first name cleanly (e.g. "محمد عبدالله" -> "محمد").
- **الصادرات والدوال (17):**
  - `extractUserFirstName` **[Function | L30-L42]** · Inputs: `(rawName: string | null)` $\rightarrow$ Output: `string` — Extracts the teacher/user's first name cleanly (e.g. "محمد عبدالله" -> "محمد").
  - `isWelcomeReturnCelebrationEnabled` **[Function | L44-L48]** · Inputs: `()` $\rightarrow$ Output: `boolean`
  - `setWelcomeReturnCelebrationEnabled` **[Function | L50-L58]** · Inputs: `(enabled: boolean)` $\rightarrow$ Output: `void`
  - `getWelcomeReturnCohortVersion` **[Function | L60-L63]** · Inputs: `()` $\rightarrow$ Output: `string`
  - `resetWelcomeReturnCelebrationForAllUsers` **[Function | L65-L75]** · Inputs: `()` $\rightarrow$ Output: `void`
  - `markFreshLoginForWelcomeCelebration` **[Function | L77-L80]** · Inputs: `()` $\rightarrow$ Output: `void`
  - `consumeFreshLoginForWelcomeCelebration` **[Function | L82-L90]** · Inputs: `()` $\rightarrow$ Output: `boolean`
  - `buildWelcomeSeenStorageKey` **[Function | L92-L98]** · Inputs: `(userKey: string, releaseVersion: string)` $\rightarrow$ Output: `string`
  - `hasUserSeenWelcomeReturn` **[Function | L100-L106]** · Inputs: `(userKey: string, releaseVersion: string)` $\rightarrow$ Output: `boolean`
  - `markWelcomeReturnSeenForUser` **[Function | L108-L114]** · Inputs: `(userKey: string, releaseVersion: string)` $\rightarrow$ Output: `void`
  - `buildCurriculumTourSeenStorageKey` **[Function | L116-L122]** · Inputs: `(userKey: string, curriculumVersion: string)` $\rightarrow$ Output: `string`
  - `hasUserSeenCurriculumTour` **[Function | L124-L130]** · Inputs: `(userKey: string, curriculumVersion: string)` $\rightarrow$ Output: `boolean`
  - `markCurriculumTourSeenForUser` **[Function | L132-L138]** · Inputs: `(userKey: string, curriculumVersion: string)` $\rightarrow$ Output: `void`
  - `buildMushafTourSeenStorageKey` **[Function | L140-L146]** · Inputs: `(userKey: string, mushafVersion: string)` $\rightarrow$ Output: `string`
  - `hasUserSeenMushafTour` **[Function | L148-L154]** · Inputs: `(userKey: string, mushafVersion: string)` $\rightarrow$ Output: `boolean`
  - `markMushafTourSeenForUser` **[Function | L156-L162]** · Inputs: `(userKey: string, mushafVersion: string)` $\rightarrow$ Output: `void`
  - `clearSubToursSeenForUser` **[Function | L168-L172]** · Inputs: `(userKey: string)` $\rightarrow$ Output: `void` — يعيد تصفير علامة مشاهدة عروض التحديث الفرعية (إعداد المقررات + المصحف في الرصد الذكي)

### `src/firebase.ts` — `(211 lines)`
- **المسؤولية:** Helper function to fetch a parent report by its unique token from Firestore
- **الصادرات والدوال (10):**
  - `FIREBASE_ENABLED` **[Const | L5-L5]**
  - `getParentReportByToken` **[Function | L26-L41]** · Inputs: `(token: string)` $\rightarrow$ Output: `auto` — Helper function to fetch a parent report by its unique token from Firestore
  - `uploadReportToFirestore` **[Function | L47-L83]** · Inputs: `(linkPayload: any)` $\rightarrow$ Output: `auto` — Helper function to upload/sync a parent report snapshot object to Firestore
  - `getAllParentReportsFromFirestore` **[Function | L88-L102]** · Inputs: `()` $\rightarrow$ Output: `Promise<Record<string, any>>` — Helper function to fetch all parent reports from Firestore (to merge view stats)
  - `recordReportOpenInFirestore` **[Function | L107-L126]** · Inputs: `(token: string)` $\rightarrow$ Output: `auto` — Record a report view/open event directly in Firestore doc
  - `updateReportStatusInFirestore` **[Function | L131-L139]** · Inputs: `(token: string, status: 'active' | 'inactive')` $\rightarrow$ Output: `auto` — Update link status (active/inactive) in Firestore
  - `updateReportExpiryInFirestore` **[Function | L144-L152]** · Inputs: `(token: string, expiryDate: string)` $\rightarrow$ Output: `auto` — Update link expiry date in Firestore
  - `deleteReportFromFirestore` **[Function | L157-L165]** · Inputs: `(token: string)` $\rightarrow$ Output: `auto` — Delete link from Firestore
  - `subscribeAllParentReportsFromFirestore` **[Function | L171-L176]** · Inputs: `(_onData: (reportsMap: Record<string, any>) => void)` $\rightarrow$ Output: `auto` — Collection-wide real-time listener disabled to prevent Firestore read/write quota depletion.
  - `subscribeParentReportByToken` **[Function | L181-L208]** · Inputs: `(token: string, onData: (data: any) => void, onError: (err: any) => void)` $\rightarrow$ Output: `auto` — Subscribe in real-time to updates for a parent report token.

### `src/main.tsx` — `(113 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/types.ts` — `[⚠️ REVIEW_SIZE: 786 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (15):**
  - `SidebarCategory` **[Type/Interface | L6-L10]**
  - `MoveStudentsModalProps` **[Type/Interface | L12-L32]**
  - `CloseMonthModalProps` **[Type/Interface | L34-L51]**
  - `StudentModalProps` **[Type/Interface | L53-L58]**
  - `StudentCircleHistoryEntry` **[Type/Interface | L62-L73]**
  - `Student` **[Type/Interface | L75-L123]**
  - `MushafNoteItem` **[Type/Interface | L128-L144]**
  - `QuranBlock` **[Type/Interface | L150-L163]**
  - `CurriculumSegment` **[Type/Interface | L165-L176]**
  - `TrackDefinition` **[Type/Interface | L180-L195]**
  - `CircleTracksConfig` **[Type/Interface | L197-L202]**
  - `StudentSmartPlan` **[Type/Interface | L204-L269]**
  - `CircleTrackingSettings` **[Type/Interface | L271-L281]**
  - `VerseRangeRef` **[Type/Interface | L283-L293]**
  - `UnifiedTrackSnapshot` **[Type/Interface | L295-L306]**

### `src/vite-env.d.ts` — `(11 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

## النطاق: `Application/Shell`

### `src/app/components/ArchiveModeBanner.tsx` — `(62 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `ArchiveModeBannerProps` **[Type/Interface | L5-L8]**
  - `ArchiveModeBanner` **[Component | L10-L61]** · Inputs: `({
  archive,
  onExitArchiveMode,
}: ArchiveModeBannerProps)` $\rightarrow$ Output: `auto`

### `src/app/hooks/useAppAcademicState.ts` — `[⚠️ REVIEW_SIZE: 842 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `UseAppAcademicStateOptions` **[Type/Interface | L39-L87]**
  - `useAppAcademicState` **[Hook | L89-L841]** · Inputs: `(options: UseAppAcademicStateOptions)` $\rightarrow$ Output: `auto`

### `src/app/hooks/useAppAuthAndGates.ts` — `(194 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `UseAppAuthAndGatesOptions` **[Type/Interface | L7-L9]**
  - `useAppAuthAndGates` **[Hook | L11-L193]** · Inputs: `({ onLogoutResetView }: UseAppAuthAndGatesOptions)` $\rightarrow$ Output: `auto`

### `src/app/hooks/useAppCloudSync.ts` — `(94 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `useAppCloudSync` **[Hook | L4-L93]** · Inputs: `(isArchiveMode: any)` $\rightarrow$ Output: `auto`

### `src/app/hooks/useAppNavigation.ts` — `[⚠️ REVIEW_SIZE: 540 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `UseAppNavigationOptions` **[Type/Interface | L20-L33]**
  - `useAppNavigation` **[Hook | L35-L539]** · Inputs: `({
  activeUser,
  permissions,
  hasFeature,
  selectedCircle,
  setSelectedCircle,
  circleActiveTab,
  setCircleActiveTab,
  isManageCircleModalOpen,
  setIsManageCircleModalOpen,
  onOpenAddStudent,
  onViewChanged,
  canLeaveView,
}: UseAppNavigationOptions)` $\rightarrow$ Output: `auto`

### `src/app/hooks/useAppStudentsDirectory.ts` — `[⚠️ REVIEW_SIZE: 659 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `UseAppStudentsDirectoryOptions` **[Type/Interface | L8-L20]**
  - `useAppStudentsDirectory` **[Hook | L22-L658]** · Inputs: `({
  students,
  studentsToDisplay,
  teachers,
  circles,
  studentRecords,
  setStudentRecords,
  attendanceDate,
  activeTrackingYear,
  activeTrackingMonth,
  updateMultipleStudents,
  isArchiveMode = false,
}: UseAppStudentsDirectoryOptions)` $\rightarrow$ Output: `auto`

### `src/app/index.ts` — `(18 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/app/layout/AppAccessGates.tsx` — `(204 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `AppAccessGateProps` **[Type/Interface | L18-L36]**
  - `renderAppAccessGate` **[Function | L38-L203]** · Inputs: `(props: AppAccessGateProps)` $\rightarrow$ Output: `React.ReactElement | null`

### `src/app/layout/AppHeader.tsx` — `[⚠️ REVIEW_SIZE: 369 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `AppHeaderProps` **[Type/Interface | L25-L55]**
  - `AppHeader` **[Component | L57-L368]** · Inputs: `({
  hideOnMobile,
  currentView,
  selectedCircle,
  activeUser,
  teachers,
  systemHijriDate,
  academicMonthStartDate,
  activeTrackingYear,
  activeTrackingMonth,
  globalPeriodFilter,
  setGlobalPeriodFilter,
  liteMode,
  toggleLiteMode,
  syncSuccessMsg,
  syncError,
  isPushing,
  isPulling,
  onPushToCloud,
  onPullFromCloud,
  onOpenMobileMenu,
  onOpenAddTeacher,
  onOpenCloseMonth,
  onOpenAddCircle,
  onOpenCsvImport,
  onOpenAddStudent,
  activeCycle,
  activeCycleWeeks = [],
  isArchiveMode = false,
}: AppHeaderProps)` $\rightarrow$ Output: `auto`

### `src/app/layout/AppMobileNav.tsx` — `(237 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `AppMobileNavProps` **[Type/Interface | L9-L22]**
  - `AppMobileNav` **[Component | L24-L236]** · Inputs: `({
  selectedCircle,
  currentView,
  setCurrentView,
  isMobileMoreOpen,
  setIsMobileMoreOpen,
  primaryMobileViews,
  overflowMobileViews,
  isCurrentViewInOverflow,
  primaryCircleViews,
  overflowCircleViews,
  isCurrentCircleViewInOverflow,
  activeCircleOverflowItem,
}: AppMobileNavProps)` $\rightarrow$ Output: `auto`

### `src/app/layout/AppSidebar.tsx` — `[⚠️ REVIEW_SIZE: 343 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `AppSidebarProps` **[Type/Interface | L20-L39]**
  - `AppSidebar` **[Component | L41-L342]** · Inputs: `({
  siteName,
  siteLogo,
  activeUser,
  daysRemaining,
  currentView,
  setCurrentView,
  sidebarCategories,
  saveSidebarCategories,
  activeSidebarCategory,
  setActiveSidebarCategory,
  setEditingSidebarCategory,
  isMobileMenuOpen,
  setIsMobileMenuOpen,
  isSidebarCollapsed,
  toggleSidebar,
  isViewAllowed,
  onReplayReleaseTour,
  onLogout,
}: AppSidebarProps)` $\rightarrow$ Output: `auto`

### `src/app/modals/AppShellModals.tsx` — `[⚠️ REVIEW_SIZE: 1199 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `AppShellModalsProps` **[Type/Interface | L56-L213]**
  - `AppShellModals` **[Component | L215-L1198]** · Inputs: `(props: AppShellModalsProps)` $\rightarrow$ Output: `auto`

### `src/app/services/studentStatsResolver.ts` — `[⚠️ REVIEW_SIZE: 677 lines > 300]`
- **المسؤولية:** محرك تجميع إحصاءات الطالب (يومي / أسبوعي / شهري / سنوي) مع التخزين المؤقت والبحث في الأرشيف.
- **الصادرات والدوال (3):**
  - `ResolveStudentStatsContext` **[Type/Interface | L34-L42]**
  - `StudentStatsOptions` **[Type/Interface | L44-L57]**
  - `resolveStudentStats` **[Function | L63-L676]** · Inputs: `(ctx: ResolveStudentStatsContext, student: Student, targetPeriod: 'daily' | 'week' | 'month' | 'year', options: StudentStatsOptions)` $\rightarrow$ Output: `auto` — محرك تجميع إحصاءات الطالب (يومي / أسبوعي / شهري / سنوي) مع التخزين المؤقت والبحث في الأرشيف.

### `src/app/types.ts` — `(91 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (9):**
  - `AppViewId` **[Type/Interface | L3-L31]**
  - `CircleActiveTab` **[Type/Interface | L33-L33]**
  - `CommCenterTab` **[Type/Interface | L35-L42]**
  - `StudentDetailsTab` **[Type/Interface | L44-L44]**
  - `ActiveUser` **[Type/Interface | L46-L52]**
  - `DeleteConfirmState` **[Type/Interface | L54-L60]**
  - `DownloadDataFields` **[Type/Interface | L62-L72]**
  - `MobileNavViewItem` **[Type/Interface | L74-L81]**
  - `CircleMobileItem` **[Type/Interface | L83-L90]**

### `src/app/views/AppViewRouter.tsx` — `[⚠️ REVIEW_SIZE: 881 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `AppViewRouterProps` **[Type/Interface | L62-L213]**
  - `AppViewRouter` **[Component | L215-L880]** · Inputs: `(props: AppViewRouterProps)` $\rightarrow$ Output: `auto`

### `src/app/views/DashboardCirclesView.tsx` — `[⚠️ REVIEW_SIZE: 530 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `DashboardCirclesViewProps` **[Type/Interface | L20-L45]**
  - `DashboardCirclesView` **[Component | L47-L529]** · Inputs: `({
  activeUser,
  showQuickStats,
  circlesToDisplay,
  studentsToDisplay,
  teachers,
  dashTotalStudentsCount,
  dashStudentPresentCount,
  dashStudentAbsentCount,
  dashStudentAttendancePct,
  dashTotalTeachersCount,
  dashTeacherPresentCount,
  onEditCircle,
  onManageCircle,
  onDeleteCircle,
  onSelectCircle,
  onOpenCircleReports,
  isReadOnlyArchive = false,
  attendanceDate,
  studentRecords = [],
  holidays = [],
  liteMode = false,
  onStartStudentTracking,
  onOpenTrackingView,
  onOpenAttendanceView,
}: DashboardCirclesViewProps)` $\rightarrow$ Output: `auto`

### `src/app/views/StudentsAndTeachersDirectoryView.tsx` — `[⚠️ REVIEW_SIZE: 960 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `StudentsAndTeachersDirectoryViewProps` **[Type/Interface | L30-L96]**
  - `StudentsAndTeachersDirectoryView` **[Component | L98-L959]** · Inputs: `(props: StudentsAndTeachersDirectoryViewProps)` $\rightarrow$ Output: `auto`

## النطاق: `Features/Components`

### `src/components/AbsencesView.tsx` — `[⚠️ REVIEW_SIZE: 511 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `AbsencesView` **[Component | L21-L509]** · Inputs: `({ 
  circles, 
  students, 
  records, 
  attendanceDate,
  setAttendanceDate 
}: { circles: Circle[], students: Student[], records: AttendanceRecord[], attendanceDate: str)` $\rightarrow$ Output: `auto`

### `src/components/AccessCodesModal.tsx` — `(171 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `AccessCodesModal` **[Component | L13-L170]** · Inputs: `({ isOpen, onClose, siteName }: AccessCodesModalProps)` $\rightarrow$ Output: `auto`

### `src/components/AppModals.tsx` — `(41 lines)`
- **المسؤولية:** واجهة توافق خلفية (Compatibility Facade) بعد تفكيك النوافذ المنبثقة في المرحلة الرابعة
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/components/ArchivesView.tsx` — `[⚠️ REVIEW_SIZE: 897 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `ArchivesView` **[Component | L29-L895]** · Inputs: `({
  archives,
  onRename,
  onDelete,
  onUpdateArchive,
  onBack,
  circles,
  teachers,
  activeUserRole,
  onEnterArchiveMode,
  isArchiveMode = false,
  activeArchiveId = null,
}: { archives: MonthArchive[]; onRename: (id: string, newName: string) => void; onDelete: (id)` $\rightarrow$ Output: `auto`

### `src/components/AttendanceView.tsx` — `[⚠️ REVIEW_SIZE: 1607 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (3):**
  - `AttendanceView` **[Component | L44-L884]** · Inputs: `({
  students,
  records,
  attendanceDate,
  setAttendanceDate,
  markAttendance,
  bulkMarkAttendance,
  onResetClick,
  hideReset,
  circles,
  activeCycle,
  holidays,
  isReadOnly = false,
}: { students: Student[]; records: any[]; attendanceDate: string; setAttendanceDate: (d: stri)` $\rightarrow$ Output: `auto`
  - `StudentTrackingTable` **[Component | L887-L1398]** · Inputs: `({
  data,
  onChange,
  year,
  month,
  cycleWeeks,
  isReadOnly = false,
}: { data: Record<string, string>; onChange: (key: string, value: string) => void; year?: num)` $\rightarrow$ Output: `auto`
  - `StudentTrackingDetailView` **[Component | L1401-L1605]** · Inputs: `({
  student,
  studentsList = [],
  onChangeStudent,
  onUpdateStudent,
  onBack,
  year,
  month,
  cycleWeeks,
  isReadOnly = false,
}: { student: Student; studentsList?: Student[]; onChangeStudent?: (s: Student) => void; onUp)` $\rightarrow$ Output: `auto`

### `src/components/BatchPerformanceReportModal.tsx` — `(6 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/components/BellNotificationsSystem.tsx` — `[⚠️ REVIEW_SIZE: 1778 lines > 300]`
- **المسؤولية:** Synthesizes a clear, pleasant notification sound using Web Audio API
- **الصادرات والدوال (3):**
  - `SiteNotificationMessage` **[Type/Interface | L38-L51]**
  - `playNotificationChime` **[Function | L71-L122]** · Inputs: `(priority: 'normal' | 'important' | 'urgent')` $\rightarrow$ Output: `auto` — Synthesizes a clear, pleasant notification sound using Web Audio API
  - `BellNotificationsSystem` **[Component | L124-L1777]** · Inputs: `({
  activeUser,
  teachers
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/BrandComponents.tsx` — `(177 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (3):**
  - `BaraaLogo` **[Component | L4-L62]** · Inputs: `({
  className = "h-12 w-12",
  tealColor = "#225867",
  goldColor = "#D8962D",
}: { className?: string; tealColor?: string; goldColor?: string; })` $\rightarrow$ Output: `auto`
  - `BrandBadge` **[Component | L64-L134]** · Inputs: `()` $\rightarrow$ Output: `auto`
  - `ComplexLogo` **[Component | L136-L175]** · Inputs: `({
  className = "w-10 h-10",
  fallbackClassName = "w-8 h-8",
  alt = "شعار المجمع",
}: { className?: string; fallbackClassName?: string; alt?: string; })` $\rightarrow$ Output: `auto`

### `src/components/CircleDetailView.tsx` — `[⚠️ REVIEW_SIZE: 695 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `CircleDetailView` **[Component | L28-L554]** · Inputs: `({
  circle,
  teacher,
  teachers,
  students,
  onBack,
  onManageCircle,
  onAddStudent,
  attendanceRecords,
  attendanceDate,
  setAttendanceDate,
  markAttendance,
  bulkMarkAttendance,
  onStudentClick,
  updateStudent,
  onSendSchedulesShortcut,
  activeTab: propActiveTab,
  setActiveTab: propSetActiveTab,
  activeUserRole,
  canViewAttendance = true,
  canViewTracks = true,
  canViewTracking = true,
  canViewStudents = true,
  activeCycle,
  holidays,
  isReadOnlyArchive = false,
  onOpenCurriculumSetup,
}: { circle: Circle; teacher: Teacher | null; teachers: Teacher[]; students: Student[]; onBac)` $\rightarrow$ Output: `auto`
  - `CircleCard` **[Component | L557-L693]** · Inputs: `({
  circle,
  teacherName,
  studentCount,
  onEdit,
  onManage,
  onDelete,
  onClick,
  onReports,
}: { circle: Circle; teacherName: string; studentCount: number; onEdit?: () => void; onManage)` $\rightarrow$ Output: `React.JSX.Element`

### `src/components/CircleTrackingSettingsPanel.tsx` — `[⚠️ REVIEW_SIZE: 506 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `CircleTrackingSettingsPanel` **[Component | L24-L505]** · Inputs: `()` $\rightarrow$ Output: `JSX.Element`

### `src/components/CircleTracksManager.tsx` — `[⚠️ REVIEW_SIZE: 2035 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `CircleTracksManager` **[Component | L47-L1968]** · Inputs: `({
  circle,
  students,
  onUpdateStudent,
  onBulkUpdateStudents,
  onClose,
}: any)` $\rightarrow$ Output: `JSX.Element`
  - `AllCirclesTracksView` **[Component | L1970-L2033]** · Inputs: `({ circles, students, onUpdateStudent, selectedCircleId: initialId, onSelectCircle }: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/CloseMonthModal.tsx` — `(278 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `CloseMonthModal` **[Component | L18-L276]** · Inputs: `({
  onClose,
  onConfirm,
  currentTrackingMonth,
  currentTrackingYear,
  activeCycle,
  onCloseActiveCycle,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/CommonUI.tsx` — `[⚠️ REVIEW_SIZE: 616 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (13):**
  - `NavItem` **[Component | L29-L70]** · Inputs: `()` $\rightarrow$ Output: `JSX.Element`
  - `MobileNavItem` **[Component | L72-L109]** · Inputs: `()` $\rightarrow$ Output: `JSX.Element`
  - `ActionButton` **[Component | L111-L134]** · Inputs: `({
  icon,
  color,
  onClick,
  tooltip,
}: { icon: React.ReactNode; color: string; onClick: (e: React.MouseEvent) => void; tooltip: s)` $\rightarrow$ Output: `auto`
  - `StatCard` **[Component | L137-L211]** · Inputs: `({
  label,
  value,
  icon,
  bgColor,
  customValue,
  unit,
  subText,
  iconBgColor,
  iconColor,
}: { label: string; value?: number | string; icon: React.ReactNode; bgColor?: string; customV)` $\rightarrow$ Output: `auto`
  - `WelcomeBanner` **[Component | L213-L303]** · Inputs: `({
  userName,
  userRole,
  siteName,
}: { userName?: string; userRole?: string; siteName?: string; })` $\rightarrow$ Output: `auto`
  - `SummaryCard` **[Component | L315-L349]** · Inputs: `({
  icon,
  label,
  value,
  sub,
  unit,
}: { icon: React.ReactNode; label: string; value: number; sub: string; unit?: string; })` $\rightarrow$ Output: `auto`
  - `AchievementMetric` **[Component | L351-L390]** · Inputs: `({
  label,
  value,
  expected,
  color,
  icon,
  suffix = "وجه",
  hideExpected = false,
}: { label: string; value: number; expected?: number; color: string; icon: React.ReactNode; s)` $\rightarrow$ Output: `auto`
  - `StatMini` **[Component | L392-L412]** · Inputs: `({
  label,
  value,
  isPercentage = true,
}: { label: string; value: number | string; isPercentage?: boolean; })` $\rightarrow$ Output: `auto`
  - `ProgressLine` **[Component | L415-L454]** · Inputs: `({
  label,
  actual,
  target,
  unit,
  color,
}: { label: string; actual: number; target: number; unit: string; color: string; })` $\rightarrow$ Output: `auto`
  - `AttendanceButton` **[Component | L457-L495]** · Inputs: `({
  active,
  onClick,
  icon,
  label,
  color,
}: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; color: "emer)` $\rightarrow$ Output: `auto`
  - `StatBadge` **[Component | L497-L514]** · Inputs: `({
  color,
  label,
  value,
}: { color: string; label: string; value: number; })` $\rightarrow$ Output: `auto`
  - `DetailItem` **[Component | L517-L552]** · Inputs: `({
  label,
  value,
  highlight,
  copyable = false,
}: { label: string; value: string; highlight?: string; copyable?: boolean; })` $\rightarrow$ Output: `auto`
  - `ViewSkeletonLoader` **[Component | L560-L614]** · Inputs: `({ title = "جاري تحميل البيانات..." }: { title?: string })` $\rightarrow$ Output: `auto`

### `src/components/CommunicationCenter.tsx` — `[⚠️ REVIEW_SIZE: 3342 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `CommunicationCenter` **[Component | L93-L1137]** · Inputs: `({
  students,
  allStudents = [],
  teachers, 
  circles, 
  attendanceRecords,
  archives, 
  onUpdateTeacher,
  initialTab,
  setInitialTab,
  initialTeacherId,
  setInitialTeacherId,
  initialCircleId,
  setInitialCircleId,
  initialSelectedStudentIds,
  setInitialSelectedStudentIds,
  activeUserRole,
  activeUserTeacherId,
  activeTrackingYear,
  activeTrackingMonth,
  calculateStudentStats,
  manualTrackingEnabled
}: CommunicationCenterProps)` $\rightarrow$ Output: `auto`

### `src/components/ComplexActivationModal.tsx` — `[⚠️ REVIEW_SIZE: 835 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `ComplexActivationModal` **[Component | L54-L834]** · Inputs: `({
  isOpen,
  siteName,
  onActivated
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/ComplexSuspendedScreen.tsx` — `(240 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `ComplexSuspendedScreen` **[Component | L24-L239]** · Inputs: `({
  siteName,
  complexId,
  suspensionReason,
  subscriptionReason,
  refreshStatus,
  onOpenMaster,
  onUnlink,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/ConnectionManager.tsx` — `(193 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `WhatsAppConnection` **[Type/Interface | L8-L15]**
  - `ConnectionManager` **[Component | L17-L192]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/components/CsvStudentsImportModal.tsx` — `(2 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/components/DataCorrectionView.tsx` — `[⚠️ REVIEW_SIZE: 414 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `DataCorrectionView` **[Component | L17-L413]** · Inputs: `({ students, circles, updateStudent, records, setRecords, activeYear, activeMonth }: DataCorrectionViewProps)` $\rightarrow$ Output: `auto`

### `src/components/DigitalReports.tsx` — `(3 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/components/ExpensesView.tsx` — `[⚠️ REVIEW_SIZE: 639 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `ExpensesView` **[Component | L19-L638]** · Inputs: `({ 
  activeTrackingYear, 
  activeTrackingMonth, 
  students, 
  updateMultipleStudents, 
  archives, 
  setArchives 
}: ExpensesViewProps)` $\rightarrow$ Output: `auto`

### `src/components/FeesView.tsx` — `[⚠️ REVIEW_SIZE: 1262 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `FeesView` **[Component | L27-L1261]** · Inputs: `({ 
  students, 
  updateStudent, 
  updateMultipleStudents, 
  circles, 
  activeTrackingYear, 
  activeTrackingMonth,
  archives,
  setArchives
}: FeesViewProps)` $\rightarrow$ Output: `auto`

### `src/components/ForgotPasswordModal.tsx` — `(132 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `ForgotPasswordModal` **[Component | L9-L131]** · Inputs: `({ onClose }: ForgotPasswordModalProps)` $\rightarrow$ Output: `auto`

### `src/components/FormField.tsx` — `(22 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `FormField` **[Component | L3-L21]** · Inputs: `({
  label,
  children,
  required = false,
}: { label: string; children: React.ReactNode; required?: boolean; })` $\rightarrow$ Output: `auto`

### `src/components/GraphicalCharts.tsx` — `(212 lines)`
- **المسؤولية:** واجهة المتابعة والرسوم البيانية الموحدة في تحبير 2.0 (Tahbeer Emerald).
- **الصادرات والدوال (1):**
  - `GraphicalCharts` **[Component | L55-L211]** · Inputs: `()` $\rightarrow$ Output: `JSX.Element`

### `src/components/GroupChallengesView.tsx` — `[⚠️ REVIEW_SIZE: 680 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `GroupChallengesView` **[Component | L41-L679]** · Inputs: `({ students, archives }: GroupChallengesViewProps)` $\rightarrow$ Output: `auto`

### `src/components/LandingView.tsx` — `(235 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `LandingView` **[Component | L10-L233]** · Inputs: `({ onGoToLogin }: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/LoginView.tsx` — `[⚠️ REVIEW_SIZE: 660 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `LoginView` **[Component | L107-L657]** · Inputs: `({
  onLogin,
  onSuccessLogin,
}: { onLogin: (u: string, p: string) => void; onSuccessLogin?: (user: any) => void; })` $\rightarrow$ Output: `auto`

### `src/components/ManualTrackingView.tsx` — `[⚠️ REVIEW_SIZE: 1302 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `ManualTrackingView` **[Component | L48-L913]** · Inputs: `({
  students,
  circles,
  updateStudent,
  manualTrackingEnabled,
  setManualTrackingEnabled,
  currentYear,
  currentMonth,
  activeCycle,
  holidays = [],
  cycleWeeks,
  isReadOnlyArchive = false,
}: ManualTrackingViewProps)` $\rightarrow$ Output: `auto`

### `src/components/MoveStudentsModal.tsx` — `(242 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `MoveStudentsModal` **[Component | L8-L241]** · Inputs: `({
  isOpen,
  onClose,
  search,
  setSearch,
  circleFilter,
  setCircleFilter,
  circles,
  filteredStudents,
  selectedStudents,
  setSelectedStudents,
  handleSelectAll,
  handleSelectStudent,
  targetCircleId,
  setTargetCircleId,
  targetPeriod,
  setTargetPeriod,
  transferDate,
  setTransferDate,
  onConfirm
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/MushafViewerModal.tsx` — `[⚠️ REVIEW_SIZE: 867 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `MushafViewerModalProps` **[Type/Interface | L22-L37]**
  - `MushafViewerModal` **[Component | L39-L866]** · Inputs: `({
  isOpen,
  onClose,
  title,
  displayText,
  startPage,
  endPage,
  initialPage,
  trackType = "memorization"
}: MushafViewerModalProps)` $\rightarrow$ Output: `auto`

### `src/components/NetworkStatusWidget.tsx` — `[⚠️ REVIEW_SIZE: 352 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `getEffectiveOnlineStatus` **[Function | L5-L10]** · Inputs: `()` $\rightarrow$ Output: `boolean`
  - `NetworkStatusWidget` **[Component | L12-L351]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/components/ParentReportView.tsx` — `(3 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/components/PenaltiesSettingsView.tsx` — `[⚠️ REVIEW_SIZE: 492 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `PenaltiesSettingsView` **[Component | L7-L490]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/components/PeriodSelect.tsx` — `[⚠️ REVIEW_SIZE: 447 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (5):**
  - `getStoredPeriods` **[Function | L6-L34]** · Inputs: `()` $\rightarrow$ Output: `string[]`
  - `addStoredPeriod` **[Function | L36-L53]** · Inputs: `(newPeriod: string)` $\rightarrow$ Output: `auto`
  - `deleteStoredPeriod` **[Function | L55-L72]** · Inputs: `(periodToDelete: string)` $\rightarrow$ Output: `auto`
  - `renameStoredPeriod` **[Function | L74-L94]** · Inputs: `(oldName: string, newName: string)` $\rightarrow$ Output: `auto`
  - `PeriodSelect` **[Component | L108-L446]** · Inputs: `({
  value,
  onChange,
  allowAll = false,
  allLabel = "كل الفترات",
  allowNone = false,
  noneLabel = "بدون فترة",
  className = "",
  showDelete = true,
  showEdit = true,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/PermissionsSettingsView.tsx` — `[⚠️ REVIEW_SIZE: 456 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `PermissionsSettingsView` **[Component | L20-L455]** · Inputs: `({ onBack }: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/PrivacyComponents.tsx` — `(136 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `PrivacyUnlockModal` **[Component | L6-L107]** · Inputs: `({ onClose }: { onClose: () => void })` $\rightarrow$ Output: `JSX.Element`
  - `PrivacyWrapper` **[Component | L109-L135]** · Inputs: `({ children }: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/ProfileSettings.tsx` — `[⚠️ REVIEW_SIZE: 1637 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `ProfileSettings` **[Component | L78-L1636]** · Inputs: `({ 
  activeUser, 
  teachers = [], 
  onLogout, 
  onUpdateUserLocal, 
  onDeleteTeacherAccount, 
  onUpdateTeacherRole,
  onUpdateTeacherAccount
}: ProfileSettingsProps)` $\rightarrow$ Output: `auto`

### `src/components/ProgramsView.tsx` — `[⚠️ REVIEW_SIZE: 1785 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `ProgramsView` **[Component | L51-L297]** · Inputs: `({ students, circles, activeUser }: ProgramsViewProps)` $\rightarrow$ Output: `auto`

### `src/components/RecycleBinView.tsx` — `(172 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `RecycleBinView` **[Component | L17-L171]** · Inputs: `({
  students,
  teachers,
  circles,
  updateStudent,
  updateTeacher,
  updateCircle,
  permanentDeleteStudent,
  permanentDeleteTeacher,
  permanentDeleteCircle
}: RecycleBinViewProps)` $\rightarrow$ Output: `auto`

### `src/components/SettingsPrivacySection.tsx` — `[⚠️ REVIEW_SIZE: 334 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `SettingsPrivacySection` **[Component | L6-L114]** · Inputs: `()` $\rightarrow$ Output: `JSX.Element`

### `src/components/SettingsView.tsx` — `(9 lines)`
- **المسؤولية:** واجهة توافق خلفية (Compatibility Facade) بعد تفكيك الإعدادات في المرحلة الرابعة
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/components/SmartTrackingSession.tsx` — `(7 lines)`
- **المسؤولية:** واجهة توافق خلفية (Compatibility Facade) لجلسة الرصد الذكي.
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/components/StatisticalReportModal.tsx` — `(2 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/components/StatisticsView.tsx` — `[⚠️ REVIEW_SIZE: 1153 lines > 300]`
- **المسؤولية:** صفحة الإحصاءات والترتيب والمتابعة الموحدة في تحبير 2.0.
- **الصادرات والدوال (2):**
  - `StatisticsView` **[Component | L94-L1029]** · Inputs: `({
  students,
  circles,
  teachers,
  attendanceRecords,
  teacherRecords,
  archives,
  period,
  setPeriod,
  onStudentClick,
  activeUserRole,
  activeUserTeacherId,
  manualTrackingEnabled,
  activeTrackingMonth,
  activeTrackingYear,
  calculateStudentStats,
  cycles = [],
  activeCycle = null,
  holidays = [],
}: StatisticsViewProps)` $\rightarrow$ Output: `auto`
  - `FeesStatistics` **[Component | L1031-L1152]** · Inputs: `({
  students = [],
  selectedYear,
  selectedMonth,
}: { students: any[]; archives?: any[]; selectedYear: number; selectedMonth: number; period?:)` $\rightarrow$ Output: `auto`

### `src/components/StudentDetailFullView.tsx` — `[⚠️ REVIEW_SIZE: 1209 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `StudentDetailTab` **[Type/Interface | L39-L47]**
  - `StudentDetailFullView` **[Component | L80-L1208]** · Inputs: `({
  student,
  students,
  records,
  circles,
  teachers,
  markAttendance,
  onUpdateStudent,
  onUpdateMultipleStudents,
  onSelectStudent,
  onBack,
  backLabel = "العودة إلى الحلقة",
  onEdit,
  hideEditBtn,
  archiveDate,
  initialTab = "info",
  activeTrackingYear,
  activeTrackingMonth,
  activeUserRole,
  circleName,
  activeCycle,
  holidays,
  cycleWeeks,
  isReadOnlyArchive = false,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/StudentModal.tsx` — `[⚠️ REVIEW_SIZE: 493 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `StudentModal` **[Component | L11-L492]** · Inputs: `({ student, circles = [], onClose, onSave }: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/StudentSchedulesView.tsx` — `[⚠️ REVIEW_SIZE: 894 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `StudentSchedulesView` **[Component | L29-L363]** · Inputs: `({
  students,
  teacher,
  onUpdateStudent,
  selectedIds,
  setSelectedIds,
  waStatus,
  waAccount,
  waLoading,
  onSendSchedules,
  senderId,
  setSenderId,
  teachers,
  queue,
  onClearQueue,
}: { students: Student[]; teacher: Teacher | null; onUpdateStudent: (student: Student) => voi)` $\rightarrow$ Output: `auto`
  - `WeeklyScheduleEditor` **[Component | L365-L892]** · Inputs: `({
  student,
  onSave,
}: { student: Student; onSave: (updatedStudent: Student) => void; })` $\rightarrow$ Output: `auto`

### `src/components/StudentSmartSetup.tsx` — `[⚠️ REVIEW_SIZE: 2532 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `StudentSmartSetup` **[Component | L147-L2531]** · Inputs: `({
  plan,
  onChange,
  studentId,
  circleId,
  studentName,
  onSave,
  isSaving = false,
  hideSaveButton = false,
  onDirtyChange,
  onDiscard,
  showDiscardButton = false,
  initialDirty = false,
  unsavedAlertTrigger = 0,
  unsavedAlertMessage = 'احفظ التغييرات أولاً قبل المغادرة',
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/StudentTrackingWrapper.tsx` — `(53 lines)`
- **المسؤولية:** StudentTrackingWrapper:
- **الصادرات والدوال (2):**
  - `StudentTrackingWrapperProps` **[Type/Interface | L7-L21]**
  - `StudentTrackingWrapper` **[Component | L29-L52]** · Inputs: `(props: StudentTrackingWrapperProps)` $\rightarrow$ Output: `auto` — StudentTrackingWrapper:

### `src/components/SystemMaintenanceGate.tsx` — `(185 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `SystemMaintenanceGate` **[Component | L29-L184]** · Inputs: `({
  checkResult,
  onRecheck
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/TeacherRecordingStats.tsx` — `[⚠️ REVIEW_SIZE: 1465 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `StatCategoryType` **[Type/Interface | L15-L15]**
  - `TeacherRecordingStats` **[Component | L57-L1464]** · Inputs: `({
  students: propStudents,
  circles,
  teachers,
  attendanceRecords: propAttendanceRecords = [],
  archives = [],
  selectedYear,
  selectedMonth,
  selectedWeek: initialSelectedWeek,
  period,
  manualTrackingEnabled,
  activeTrackingMonth,
  activeTrackingYear,
  onStudentClick,
  selectedCycle,
  selectedCycleWeeks,
  selectedCycleArchive,
  calculateStudentStats,
}: TeacherRecordingStatsProps)` $\rightarrow$ Output: `auto`

### `src/components/TeachersListView.tsx` — `[⚠️ REVIEW_SIZE: 688 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `TeachersListView` **[Component | L23-L314]** · Inputs: `({
  teachers,
  loading,
  onEdit,
  onDeleteConfirm,
  onShowDetails,
  onSetupAccount,
  onDeleteAccount,
}: { teachers: Teacher[]; loading: boolean; onEdit: (t: Teacher) => void; onDeleteConfirm: (t)` $\rightarrow$ Output: `auto`
  - `TeacherAttendanceView` **[Component | L317-L686]** · Inputs: `({
  teachers,
  records,
  attendanceDate,
  setAttendanceDate,
  markAttendance,
  bulkMarkAttendance,
  onResetClick,
}: { teachers: Teacher[]; records: any[]; attendanceDate: string; setAttendanceDate: (d: stri)` $\rightarrow$ Output: `auto`

### `src/components/WelcomeReturnCelebrationModal.tsx` — `(78 lines)`
- **المسؤولية:** غلاف متوافق عكسياً يعرض جولة «جديد تحبير» التفاعلية الكاملة
- **الصادرات والدوال (2):**
  - `WelcomeReturnCelebrationModalProps` **[Type/Interface | L35-L45]**
  - `WelcomeReturnCelebrationModal` **[Component | L51-L77]** · Inputs: `({
  isOpen,
  mode = 'full',
  userFullName,
  siteName,
  messages,
  tourBridge,
  onCurriculumWalkthroughReached,
  onMushafWalkthroughReached,
  onClose,
}: any)` $\rightarrow$ Output: `JSX.Element` — غلاف متوافق عكسياً يعرض جولة «جديد تحبير» التفاعلية الكاملة

## النطاق: `Features/MasterPortal`

### `src/components/master-portal/TahbeerMasterDashboard.tsx` — `[⚠️ REVIEW_SIZE: 2139 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `TahbeerMasterDashboard` **[Component | L62-L2138]** · Inputs: `({ onExit }: any)` $\rightarrow$ Output: `JSX.Element`

### `src/components/master-portal/TahbeerMasterDashboardStub.tsx` — `(37 lines)`
- **المسؤولية:** Placeholder stub for TahbeerMasterDashboard in client/distribution builds.
- **الصادرات والدوال (1):**
  - `TahbeerMasterDashboard` **[Component | L8-L34]** · Inputs: `({ onExit }: any)` $\rightarrow$ Output: `JSX.Element` — Placeholder stub for TahbeerMasterDashboard in client/distribution builds.

## النطاق: `Features/WhatsAppMonitor`

### `src/components/sending-monitor/FloatingSendingTracker.tsx` — `(105 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `FloatingSendingTracker` **[Component | L6-L104]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/components/sending-monitor/SendingMonitor.tsx` — `[⚠️ REVIEW_SIZE: 337 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `SendingMonitor` **[Component | L8-L41]** · Inputs: `()` $\rightarrow$ Output: `auto`

## النطاق: `Client/Context`

### `src/context/CircleSettingsContext.tsx` — `[⚠️ REVIEW_SIZE: 540 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (7):**
  - `DEFAULT_CIRCLE_TRACKS` **[Const | L6-L31]**
  - `DEFAULT_TRACKING_SETTINGS` **[Const | L33-L41]**
  - `CircleSettingsContextType` **[Type/Interface | L43-L63]**
  - `CircleGeneralSettings` **[Type/Interface | L65-L69]**
  - `getInitialCircleTracks` **[Function | L77-L114]** · Inputs: `(circleId: string)` $\rightarrow$ Output: `TrackDefinition[]`
  - `CircleSettingsProvider` **[Component | L116-L511]** · Inputs: `({ children }: any)` $\rightarrow$ Output: `JSX.Element`
  - `useCircleSettings` **[Hook | L513-L539]** · Inputs: `()` $\rightarrow$ Output: `CircleSettingsContextType`

### `src/context/FeatureFlagsContext.tsx` — `(164 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `FeatureFlagsProvider` **[Component | L40-L139]** · Inputs: `({ children }: any)` $\rightarrow$ Output: `JSX.Element`
  - `useFeatureFlags` **[Hook | L141-L163]** · Inputs: `()` $\rightarrow$ Output: `FeatureFlagsContextValue`

## النطاق: `Core/Engines`

### `src/core/engines/calendar/academicCycles.ts` — `(198 lines)`
- **المسؤولية:** Academic Cycle & School Weeks Engine
- **الصادرات والدوال (6):**
  - `clearSchoolWeeksCache` **[Function | L15-L17]** · Inputs: `()` $\rightarrow$ Output: `auto` — Clears the memoized school weeks cache when cycle start date changes.
  - `getSchoolWeeksFromDate` **[Function | L22-L48]** · Inputs: `(startDateStr: string)` $\rightarrow$ Output: `auto` — Computes 4 consecutive 7-day school weeks starting from startDateStr.
  - `getSchoolWeeksInMonth` **[Function | L53-L80]** · Inputs: `(year: number, month: number, customStartDate: string)` $\rightarrow$ Output: `auto` — Resolves the 4 academic weeks for a given cycle/month using explicit customStartDate or saved start date.
  - `inferStartDateFromAttendance` **[Function | L85-L105]** · Inputs: `(attendance: any[])` $\rightarrow$ Output: `string | undefined` — Infers the Sunday start date (YYYY-MM-DD) from the earliest attendance record in a snapshot.
  - `getCurrentAcademicWeek` **[Function | L111-L144]** · Inputs: `(_year: number, _month: number, customStartDate: string)` $\rightarrow$ Output: `number` — Returns the current academic week number (1, 2, 3, or 4)
  - `resetStudentCurrentMonthRecords` **[Function | L150-L197]** · Inputs: `(student: any, year: number, month: number, customStartDate: string)` $\rightarrow$ Output: `any` — Resets a student's memorization, cumulative, and review records for the current 4-week academic cycle,

### `src/core/engines/calendar/cycleArchiveBuilder.ts` — `(224 lines)`
- **المسؤولية:** محرك بناء اللقطة التاريخية الكاملة عند إغلاق الدورة واستخراج عرض القراءة فقط دون تعديل البيانات الأصلية.
- **الصادرات والدوال (4):**
  - `BuildCycleArchiveParams` **[Type/Interface | L24-L41]**
  - `buildCycleArchiveSnapshot` **[Function | L85-L160]** · Inputs: `(params: BuildCycleArchiveParams)` $\rightarrow$ Output: `{ archive: MonthArchive; closedCycle: AcademicCycle; }` — يبني أرشيف دورة تاريخي كامل غير قابل للتعديل دون مسح السجلات الأصلية.
  - `ArchiveReadOnlyProjection` **[Type/Interface | L162-L173]**
  - `resolveArchiveViewProjection` **[Function | L179-L223]** · Inputs: `(archive: MonthArchive, fallbackCircles: Circle[], fallbackTeachers: Teacher[])` $\rightarrow$ Output: `ArchiveReadOnlyProjection` — يستخرج بيانات العرض القابلة للقراءة فقط من أرشيف دورة أو أرشيف شهري قديم

### `src/core/engines/calendar/cyclesEngine.ts` — `[⚠️ REVIEW_SIZE: 569 lines > 300]`
- **المسؤولية:** محرك الدورات الأكاديمية المستقلة، توليد الأسابيع الديناميكية، واحتساب العطل والإجازات (الجمعة والسبت + إجازات المجمع والحلقات).
- **الصادرات والدوال (31):**
  - `CycleDurationMethodOption` **[Type/Interface | L18-L22]**
  - `CYCLE_DURATION_METHODS` **[Const | L24-L35]**
  - `CycleDurationPresetOption` **[Type/Interface | L37-L42]**
  - `CYCLE_DURATION_PRESETS` **[Const | L44-L52]**
  - `normalizeIsoDateOnly` **[Function | L54-L72]** · Inputs: `(input: string)` $\rightarrow$ Output: `string`
  - `parseIsoDateLocal` **[Function | L74-L79]** · Inputs: `(isoDate: string)` $\rightarrow$ Output: `Date`
  - `formatIsoDateLocal` **[Function | L81-L83]** · Inputs: `(date: Date)` $\rightarrow$ Output: `string`
  - `addDaysToIsoDate` **[Function | L85-L90]** · Inputs: `(isoDate: string, days: number)` $\rightarrow$ Output: `string`
  - `enumerateIsoDates` **[Function | L92-L108]** · Inputs: `(startDate: string, endDate: string)` $\rightarrow$ Output: `string[]`
  - `isFridayOrSaturday` **[Function | L113-L118]** · Inputs: `(isoDate: string)` $\rightarrow$ Output: `boolean` — الجمعة (5) والسبت (6) عطلة نهاية الأسبوع الافتراضية.
  - `computeCycleEndDateFromWeeks` **[Function | L120-L128]** · Inputs: `(startDate: string, weeksCount: number)` $\rightarrow$ Output: `string`
  - `inferWeeksCountFromRange` **[Function | L130-L138]** · Inputs: `(startDate: string, endDate: string)` $\rightarrow$ Output: `number`
  - `mapWeeksCountToPreset` **[Function | L140-L149]** · Inputs: `(weeksCount: number)` $\rightarrow$ Output: `CycleDurationPreset`
  - `inferWeeksCountFromPreset` **[Function | L151-L156]** · Inputs: `(preset: CycleDurationPreset)` $\rightarrow$ Output: `number | null`
  - `computeCycleEndDateFromPreset` **[Function | L158-L173]** · Inputs: `(startDate: string, preset: CycleDurationPreset, customEndDate: string)` $\rightarrow$ Output: `string`
  - `resolveCycleEndDate` **[Function | L178-L210]** · Inputs: `(input: { startDate: string; durationMethod?: CycleDurationMethod; weeksCount?: number; durationPr)` $\rightarrow$ Output: `string` — نقطة موحدة وقابلة للتوسع لحساب تاريخ نهاية الدورة حسب طريقة التحديد المختارة.
  - `getCycleWeeksCount` **[Function | L212-L220]** · Inputs: `(cycle: Pick<AcademicCycle, 'startDate' | 'endDate' | 'weeksCount'> | null | undefined)` $\rightarrow$ Output: `number`
  - `getCycleActualYear` **[Function | L240-L250]** · Inputs: `(cycle: Pick<AcademicCycle, 'createdAt' | 'startDate'> | null | undefined)` $\rightarrow$ Output: `number` — يعيد السنة الفعلية التي أُنشئت بها الدورة (ميلادياً، مثل 2026).
  - `getArchiveActualYear` **[Function | L255-L272]** · Inputs: `(archive: Pick<MonthArchive, 'cycleSnapshot' | 'startDate' | 'timestamp' | 'trackingYear'> | null | )` $\rightarrow$ Output: `number` — يعيد السنة الفعلية للأرشيف التاريخي (تُستخرج من تاريخ إنشاء الدورة أو تاريخ الأرشيف).
  - `sortCyclesOldestFirst` **[Function | L277-L287]** · Inputs: `(cycles: T[])` $\rightarrow$ Output: `T[]` — ترتيب الدورات من الأقدم إلى الأحدث اعتماداً على تاريخ الإنشاء (createdAt) ثم البداية.
  - `sortArchivesOldestFirst` **[Function | L292-L298]** · Inputs: `(archives: T[])` $\rightarrow$ Output: `T[]` — ترتيب الأرشيف من الأقدم إلى الأحدث اعتماداً على تاريخ إنشاء الدورة أو وقت الأرشفة.
  - `validateCycleDateRange` **[Function | L300-L319]** · Inputs: `(startDate: string, endDate: string)` $\rightarrow$ Output: `{ valid: boolean; error?: string; totalDays: number }`
  - `doesHolidayApplyToDate` **[Function | L321-L338]** · Inputs: `(holiday: HolidayEntry, dateStr: string, circleId: string)` $\rightarrow$ Output: `boolean`
  - `getHolidayForDate` **[Function | L340-L351]** · Inputs: `(dateStr: string, holidays: HolidayEntry[], circleId: string)` $\rightarrow$ Output: `HolidayEntry | null`
  - `getDayOffReason` **[Function | L353-L377]** · Inputs: `(dateStr: string, holidays: HolidayEntry[], circleId: string)` $\rightarrow$ Output: `{ isOff: boolean; reasonType: 'weekend' | 'holiday' | null; label: string | null }`
  - `isCycleWorkingDay` **[Function | L379-L387]** · Inputs: `(dateStr: string, holidays: HolidayEntry[], circleId: string)` $\rightarrow$ Output: `boolean`
  - `generateCycleWeeks` **[Function | L392-L435]** · Inputs: `(startDate: string, endDate: string, holidays: HolidayEntry[], circleId: string)` $\rightarrow$ Output: `CycleWeek[]` — يولد أسابيع الدورة تلقائياً من تاريخ البداية حتى النهاية مهما كان عددها (2، 4، 6، 12، 16+ أسبوعاً).
  - `ResolvedCycleDateContext` **[Type/Interface | L437-L444]**
  - `resolveCycleWeekForDate` **[Function | L449-L484]** · Inputs: `(dateStr: string, cycle: Pick<AcademicCycle, 'id' | 'startDate' | 'endDate' | 'holidays'> | null | undefined, extraHolidays: HolidayEntry[], circleId: string)` $\rightarrow$ Output: `ResolvedCycleDateContext` — يربط التاريخ بالدورة وأسبوعها الفعلي وحالة الدوام/الإجازة.
  - `getActiveCycleWeekNumber` **[Function | L489-L502]** · Inputs: `(dateStr: string, cycle: Pick<AcademicCycle, 'id' | 'startDate' | 'endDate' | 'holidays'> | null | undefined, extraHolidays: HolidayEntry[])` $\rightarrow$ Output: `number` — يعيد رقم الأسبوع الحالي للدورة (1..N) مع التقييد بين الأسبوع الأول والأخير لواجهة العرض.
  - `createAcademicCycleRecord` **[Function | L504-L568]** · Inputs: `(input: { id?: string; name: string; startDate: string; endDate?: string; durationMethod?: CycleDu)` $\rightarrow$ Output: `AcademicCycle`

### `src/core/engines/calendar/hijriCalendar.ts` — `(119 lines)`
- **المسؤولية:** Hijri & Gregorian Calendar Engine (Umm al-Qura)
- **الصادرات والدوال (5):**
  - `ACADEMIC_MONTHS` **[Const | L9-L9]**
  - `formatLocalDate` **[Function | L27-L32]** · Inputs: `(d: Date)` $\rightarrow$ Output: `string` — Formats a Date instance into local YYYY-MM-DD string.
  - `isWeekendDay` **[Function | L37-L50]** · Inputs: `(dateStr: string)` $\rightarrow$ Output: `boolean` — Checks whether a YYYY-MM-DD date falls on a weekend day (Friday=5 or Saturday=6).
  - `getHijriParts` **[Function | L55-L85]** · Inputs: `(date: string | Date | number)` $\rightarrow$ Output: `auto` — Extracts 0-indexed Hijri month, day, and year using Umm al-Qura calendar.
  - `getGregorianFromHijri` **[Function | L90-L118]** · Inputs: `(year: number, month: number, day: number)` $\rightarrow$ Output: `Date` — Approximates and resolves the exact Gregorian Date for a given Hijri (year, 0-indexed month, day).

### `src/core/engines/calendar/index.ts` — `(83 lines)`
- **المسؤولية:** Barrel export for Calendar & Academic Cycles Engines.
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/core/engines/calendar/legacyArchiveMigration.ts` — `(264 lines)`
- **المسؤولية:** محرك الترحيل الآلي الآمن (Idempotent) لتحويل الأرشيفات الشهرية القديمة إلى دورات أكاديمية مغلقة وأرشيف دورات.
- **الصادرات والدوال (4):**
  - `LegacyArchiveMigrationInput` **[Type/Interface | L18-L22]**
  - `LegacyArchiveMigrationResult` **[Type/Interface | L24-L29]**
  - `inferLegacyArchiveDateRange` **[Function | L93-L134]** · Inputs: `(archive: MonthArchive, now: Date)` $\rightarrow$ Output: `{ startDate: string; endDate: string }` — يستنتج تاريخ البداية والنهاية الفعليين للأرشيف استناداً إلى التواريخ المسجلة فعلياً داخله.
  - `migrateLegacyArchivesAndCycles` **[Function | L140-L263]** · Inputs: `(input: LegacyArchiveMigrationInput)` $\rightarrow$ Output: `LegacyArchiveMigrationResult` — يحوّل أي أرشيفات شهرية قديمة إلى أرشيفات دورات مغلقة مع إنشاء سجل الدورة المقابل لها

### `src/core/engines/calendar/studentCircleHistory.ts` — `(220 lines)`
- **المسؤولية:** محرك توثيق تاريخ انضمام الطالب للحلقة وسجل انتقالاته بين الحلقات عبر الفترات والدورات.
- **الصادرات والدوال (4):**
  - `normalizeStudentJoinAndHistory` **[Function | L25-L71]** · Inputs: `(student: Student, options: { circleName?: string; fallbackDate?: string; now?: Date })` $\rightarrow$ Output: `Student` — يضمن وجود `joinCircleDate` وسجل انضمام مبدئي إذا كان الطالب منضماً لحلقة عند الإنشاء.
  - `recordStudentCircleMembershipChange` **[Function | L76-L150]** · Inputs: `(previousStudent: Student, nextCircleId: string | undefined, options: { nextCircleName?: string; previousCircleName?: string; nextPeriod?: string; changeDate?: )` $\rightarrow$ Output: `Pick<Student, 'circleId' | 'joinCircleDate' | 'circleHistory' | 'period'>` — يسجل انتقال الطالب بين الحلقات (إغلاق الفترة السابقة بتاريخ اليوم السابق للانتقال وفتح سجل جديد).
  - `resolveStudentCircleAtDate` **[Function | L155-L187]** · Inputs: `(student: Pick<Student, 'circleId' | 'joinCircleDate' | 'registrationDate' | 'circleHistory'>, dateStr: string)` $\rightarrow$ Output: `string | undefined` — يحدد الحلقة التي كان ينتمي إليها الطالب في تاريخ محدد بدقة استناداً إلى سجل انتقالاته.
  - `getStudentCircleIntervalsInRange` **[Function | L189-L219]** · Inputs: `(student: Pick<Student, 'id' | 'circleId' | 'joinCircleDate' | 'circleHistory' | 'period'>, startDate: string, endDate: string)` $\rightarrow$ Output: `StudentCircleHistoryEntry[]`

### `src/core/engines/data/dataIndexing.ts` — `(180 lines)`
- **المسؤولية:** Centralized Data Processing & Caching Engine ("Compute Once, Cache Often")
- **الصادرات والدوال (9):**
  - `AttendanceIndex` **[Type/Interface | L12-L16]**
  - `getAttendanceIndex` **[Function | L24-L70]** · Inputs: `(records: AttendanceRecord[])` $\rightarrow$ Output: `AttendanceIndex` — Builds or retrieves a cached O(1) index for any AttendanceRecord[] reference.
  - `getRecordsForStudentO1` **[Function | L75-L77]** · Inputs: `(records: AttendanceRecord[], studentId: string)` $\rightarrow$ Output: `AttendanceRecord[]` — Returns attendance records for a student in O(1) using WeakMap cache.
  - `getRecordsForDateO1` **[Function | L82-L85]** · Inputs: `(records: AttendanceRecord[], date: string)` $\rightarrow$ Output: `AttendanceRecord[]` — Returns attendance records for a specific date in O(1) using WeakMap cache.
  - `buildStudentStatsCacheKey` **[Function | L93-L113]** · Inputs: `(student: Student, studentAtt: AttendanceRecord[], period: string, year: number, month: number, week: number, dateStr: string, customStartDate: string, archivesLen: number, penaltiesSig: string)` $\rightarrow$ Output: `string`
  - `getCachedStudentStats` **[Function | L115-L117]** · Inputs: `(key: string)` $\rightarrow$ Output: `any | undefined`
  - `setCachedStudentStats` **[Function | L119-L128]** · Inputs: `(key: string, value: any)` $\rightarrow$ Output: `void`
  - `clearStudentStatsCache` **[Function | L130-L132]** · Inputs: `()` $\rightarrow$ Output: `void`
  - `buildEntityMaps` **[Function | L145-L179]** · Inputs: `(circles: Circle[], teachers: Teacher[], students: Student[])` $\rightarrow$ Output: `auto` — Builds fast lookup Maps for Circles and Teachers

### `src/core/engines/data/index.ts` — `(19 lines)`
- **المسؤولية:** Barrel export for Data Indexing & Caching Engines.
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/core/engines/index.ts` — `(13 lines)`
- **المسؤولية:** Central Entry Point for Tahbeer 2.0 Core Calculation & Data Engines (`src/core/engines`).
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/core/engines/quran/curriculumSegments.ts` — `(267 lines)`
- **المسؤولية:** Quran Curriculum & Smart Segments Engine
- **الصادرات والدوال (3):**
  - `calculateTargetSegment` **[Function | L34-L143]** · Inputs: `(startSurah: number, startAyah: number, targetLines: number, direction: 'forward' | 'backward')` $\rightarrow$ Output: `CurriculumSegment` — Computes the recommended daily curriculum segment for a student,
  - `getQuranBlockEnd` **[Function | L149-L169]** · Inputs: `(surah: number, ayah: number, direction: 'forward' | 'backward')` $\rightarrow$ Output: `{ endSurah: number; endAyah: number; blockName: string; blockId: string }` — Gets the standard Quran Block / Hizb boundary for cumulative consolidation.
  - `calculateCumulativeSegment` **[Function | L177-L266]** · Inputs: `(plan: StudentSmartPlan, todayTargetSegment: CurriculumSegment)` $\rightarrow$ Output: `CurriculumSegment` — Computes the cumulative segment based on the student's mode:

### `src/core/engines/quran/index.ts` — `(46 lines)`
- **المسؤولية:** Barrel export for Quran Lines, Curriculum, Plan Progression, and Weekly Targets Engines.
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/core/engines/quran/mushafLines.ts` — `(283 lines)`
- **المسؤولية:** Madinah Mushaf 15-Line Layout & Physical Line Counting Engine
- **الصادرات والدوال (10):**
  - `AyahCoordinate` **[Type/Interface | L19-L24]**
  - `getAyahCoordinate` **[Function | L30-L50]** · Inputs: `(surahNumber: number, ayahNumber: number)` $\rightarrow$ Output: `AyahCoordinate` — Returns physical page and line coordinate for any given Ayah
  - `calculateLinesBetween` **[Function | L59-L128]** · Inputs: `(fromSurah: number, fromAyah: number, toSurah: number, toAyah: number)` $\rightarrow$ Output: `number` — Calculates the exact physical line count between two Ayah coordinates
  - `linesToPages` **[Function | L133-L135]** · Inputs: `(lines: number)` $\rightarrow$ Output: `number` — Converts lines count to Mushaf pages (15 lines = 1 page).
  - `pagesToLines` **[Function | L141-L144]** · Inputs: `(pages: number)` $\rightarrow$ Output: `number` — Converts Mushaf pages (including fractional pages like 0.25, 0.5, 1.5, 5) to lines (15 lines = 1 page).
  - `parseArabicDecimalInput` **[Function | L150-L158]** · Inputs: `(raw: string)` $\rightarrow$ Output: `number` — Normalizes Arabic-Indic/Persian numerals and comma decimal separators before parsing a decimal input.
  - `linesToFriendlyPages` **[Function | L165-L175]** · Inputs: `(lines: number)` $\rightarrow$ Output: `number` — Converts a Mushaf line count to a clean teacher-friendly page display value so standard
  - `getNextAyah` **[Function | L182-L208]** · Inputs: `(surahNumber: number, ayahNumber: number, direction: 'forward' | 'backward')` $\rightarrow$ Output: `{ surah: number; ayah: number }` — Returns the next contiguous Ayah in the Quran according to direction:
  - `formatQuranSegmentText` **[Function | L213-L230]** · Inputs: `(fromSurah: number, fromAyah: number, toSurah: number, toAyah: number)` $\rightarrow$ Output: `string` — Returns a human-friendly Arabic text for a Quran passage.
  - `calculateSegmentLines` **[Function | L247-L282]** · Inputs: `(startSurah: number, startAyah: number, currSurah: number, currAyah: number, _direction: 'forward' | 'backward')` $\rightarrow$ Output: `number` — Calculates continuous recited lines between two points taking into account progression direction.

### `src/core/engines/quran/planProgression.ts` — `[⚠️ REVIEW_SIZE: 980 lines > 300]`
- **المسؤولية:** Smart Plan Progression & Review Block Rotation Engine
- **الصادرات والدوال (9):**
  - `getNextReviewBlock` **[Function | L34-L58]** · Inputs: `(currentBlockId: string, trackType: ReviewTrackType, direction: 'forward' | 'backward', allowedBlockIds: string[])` $\rightarrow$ Output: `QuranBlock | undefined` — Returns the next review block in sequence (circular loop),
  - `createDefaultSmartPlan` **[Function | L63-L103]** · Inputs: `(circleSettings: CircleTrackingSettings, startSurah: number, startAyah: number, direction: 'forward' | 'backward')` $\rightarrow$ Output: `StudentSmartPlan` — Default plan factory for a student if none exists.
  - `advanceStudentPlan` **[Function | L113-L464]** · Inputs: `(currentPlan: StudentSmartPlan, completedSegment: CurriculumSegment, options: { completedCumulativeSegment?: CurriculumSegment; isManualOverride?: boolean; customNextSu)` $\rightarrow$ Output: `{ updatedPlan: StudentSmartPlan; gapClosed: boolean; closedPagesCount: number; promotedToR` — Advances the student's curriculum plan upon teacher approval:
  - `resolveWeeklyConsolidatedOldReviewBlock` **[Function | L473-L860]** · Inputs: `(params: { studentPlan: StudentSmartPlan; records: DailyProgressRecord[]; selectedDateIso: string; )` $\rightarrow$ Output: `QuranBlock | undefined` — Resolves the weekly consolidated Old Review block for the Thursday consolidation day
  - `resolveNextMemorizationStart` **[Function | L869-L898]** · Inputs: `(reachedSurah: number, reachedAyah: number, direction: 'forward' | 'backward')` $\rightarrow$ Output: `{ currentSurah: number; currentAyah: number; clampedReachedAyah: number; movedToNextSurah:` — يحوّل «آخر آية أنجزها الطالب» في سورة معينة (0..عدد آيات السورة)
  - `deriveLastReachedFromPlan` **[Function | L903-L913]** · Inputs: `(currentSurah: number, currentAyah: number)` $\rightarrow$ Output: `{ reachedSurah: number; reachedAyah: number }` — يستخرج «آخر آية وصل لها الطالب» من نقطة البداية المخزنة في خطة الطالب (`currentSurah`, `currentAyah`).
  - `hasConfiguredSmartPlan` **[Function | L919-L925]** · Inputs: `(student: { smartPlan?: StudentSmartPlan } | null)` $\rightarrow$ Output: `boolean` — يحدد ما إذا كان لدى الطالب مقرر مخصص ومُعدّ فعلياً.
  - `resolveStudentSmartPlan` **[Function | L931-L957]** · Inputs: `(student: { smartPlan?: StudentSmartPlan } | null, circleSettings: CircleTrackingSettings)` $\rightarrow$ Output: `StudentSmartPlan` — المصدر الموحد لقراءة خطة الطالب مع استنساخ نظيف وتطبيع اتجاه المراجعة،
  - `clampDirectMemorizationStart` **[Function | L963-L979]** · Inputs: `(surahNumber: number, ayahNumber: number)` $\rightarrow$ Output: `{ currentSurah: number; currentAyah: number; maxAyahs: number }` — يضبط السورة وآية البداية المباشرة للمقرر ضمن النطاق الصحيح للسورة (من 1 إلى عدد آياتها)

### `src/core/engines/quran/weeklyTargets.ts` — `[⚠️ REVIEW_SIZE: 371 lines > 300]`
- **المسؤولية:** Weekly Targets & Smart Track Quotas Engine
- **الصادرات والدوال (5):**
  - `StudentWeeklyTargetResult` **[Type/Interface | L20-L33]**
  - `getCircleRecitationSettings` **[Function | L53-L117]** · Inputs: `(circleId: string, passedSettings: any)` $\rightarrow$ Output: `{ workingDaysPerWeek: number; enableWeeklyConsolidation: boolean; trackingMode: 'smart' | ` — Helper to resolve a circle's recitation days and weekly consolidation protocol
  - `isMemorizationOffDay` **[Function | L124-L156]** · Inputs: `(dateOrDayIndex: string | number, circleId: string, passedSettings: any)` $\rightarrow$ Output: `boolean` — Determines whether a given date (YYYY-MM-DD) or weekday index (0=Sun .. 4=Thu)
  - `calculateStudentWeeklyTarget` **[Function | L165-L300]** · Inputs: `(student: Student, circleSettings: CircleTrackingSettings & { enableWeeklyConsolidation?: boolean }, customCircleTracks: TrackDefinition[])` $\rightarrow$ Output: `StudentWeeklyTargetResult` — Weekly Target Resolver:
  - `calculateStudentSmartStats` **[Function | L305-L370]** · Inputs: `(student: Student, weeklyRecords: DailyProgressRecord[], circleSettings: CircleTrackingSettings)` $\rightarrow$ Output: `{ weeklyMemorizationTarget: number; weeklyReviewTarget: number; actualMemorizedPages: numb` — Computes weekly student target and achievement statistics.

### `src/core/engines/scoring/cohortScoring.ts` — `[⚠️ REVIEW_SIZE: 589 lines > 300]`
- **المسؤولية:** Cohort & Circle Summary Scoring Engine
- **الصادرات والدوال (5):**
  - `calculateCircleAverage` **[Function | L37-L122]** · Inputs: `(circleStudents: Student[], dateList: string[], attendanceRecords: AttendanceRecord[], progressRecords: DailyProgressRecord[], customSettings: ScoringPenaltiesSettings, calcMode: 'all_students' | 'attendees_only', todayStr: string)` $\rightarrow$ Output: `{ averageScore: number; totalRegularStudentsCount: number; activeAttendeesCount: number; }` — Calculates the Circle Average score for a single date or a list of dates.
  - `calculateUnifiedWeekCohortSummary` **[Function | L128-L229]** · Inputs: `(params: { year: number; month: number; weekNum: number; students?: Student[]; attendanceRecords?: )` $\rightarrow$ Output: `UnifiedCohortSummary` — Centralized, unified calculation for a cohort's weekly performance (both all-students and attendees-only),
  - `calculateUnifiedMonthCohortSummary` **[Function | L235-L362]** · Inputs: `(params: { year: number; month: number; students?: Student[]; attendanceRecords?: AttendanceRecord[)` $\rightarrow$ Output: `UnifiedCohortSummary` — Centralized, unified calculation for a cohort's monthly performance (both all-students and attendees-only),
  - `calculateUnifiedCycleWeekCohortSummary` **[Function | L367-L485]** · Inputs: `(params: { cycle: Pick<AcademicCycle, 'id' | 'startDate' | 'endDate' | 'createdAt' | 'holidays'>; w)` $\rightarrow$ Output: `UnifiedCohortSummary` — يحسب ملخص المجمع أو الحلقة لأسبوع محدد داخل الدورة الأكاديمية.
  - `calculateUnifiedCycleCohortSummary` **[Function | L490-L588]** · Inputs: `(params: { cycle: Pick<AcademicCycle, 'id' | 'startDate' | 'endDate' | 'createdAt' | 'holidays'>; s)` $\rightarrow$ Output: `UnifiedCohortSummary` — يحسب ملخص المجمع أو الحلقة للدورة الأكاديمية كاملة مهما كان عدد أسابيعها.

### `src/core/engines/scoring/dailyScoring.ts` — `(227 lines)`
- **المسؤولية:** Daily Student Composite Scoring Engine
- **الصادرات والدوال (1):**
  - `calculateDailyStudentScore` **[Function | L22-L226]** · Inputs: `(student: Student, dateStr: string, attendanceRecords: AttendanceRecord[], progressRecords: DailyProgressRecord[], customSettings: ScoringPenaltiesSettings)` $\rightarrow$ Output: `DailyScoreResult` — Calculates a student's single daily composite score (0-100%) for a given date.

### `src/core/engines/scoring/index.ts` — `(66 lines)`
- **المسؤولية:** Barrel export for Unified Results & Scoring Engines.
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/core/engines/scoring/periodScoring.ts` — `[⚠️ REVIEW_SIZE: 693 lines > 300]`
- **المسؤولية:** Period Student Scoring Engine (Week, Month, and Annual Aggregates)
- **الصادرات والدوال (5):**
  - `calculateStudentWeekScore` **[Function | L48-L233]** · Inputs: `(student: Student, year: number, month: number, weekNum: number, attendanceRecords: AttendanceRecord[], progressRecords: DailyProgressRecord[], customSettings: ScoringPenaltiesSettings, customStartDate: string)` $\rightarrow$ Output: `WeekScoreResult` — Calculates a student's score for a specific academic week.
  - `calculateStudentMonthScore` **[Function | L239-L336]** · Inputs: `(student: Student, year: number, month: number, attendanceRecords: AttendanceRecord[], progressRecords: DailyProgressRecord[], customSettings: ScoringPenaltiesSettings, customStartDate: string)` $\rightarrow$ Output: `MonthScoreResult` — Calculates a student's score for a specific academic month.
  - `calculateStudentYearScore` **[Function | L341-L458]** · Inputs: `(student: Student, year: number, archives: MonthArchive[], attendanceRecords: AttendanceRecord[], progressRecords: DailyProgressRecord[], customSettings: ScoringPenaltiesSettings)` $\rightarrow$ Output: `{ year: number; compositeScore: number; monthlyScores: Array<{ monthIndex: number; monthNa` — Calculates a student's annual score across all 12 months.
  - `calculateStudentCycleWeekScore` **[Function | L463-L604]** · Inputs: `(student: Student, cycleWeek: CycleWeek, attendanceRecords: AttendanceRecord[], progressRecords: DailyProgressRecord[], customSettings: ScoringPenaltiesSettings)` $\rightarrow$ Output: `WeekScoreResult` — يحسب نتيجة الطالب لأسبوع دورة أكاديمية واحد مع احترام أيام الدوام والعطل والإجازات.
  - `calculateStudentCycleScore` **[Function | L609-L692]** · Inputs: `(student: Student, cycle: Pick<AcademicCycle, 'id' | 'startDate' | 'endDate' | 'createdAt' | 'holidays'> & { weeksSn, attendanceRecords: AttendanceRecord[], progressRecords: DailyProgressRecord[], holidays: HolidayEntry[], customSettings: ScoringPenaltiesSettings)` $\rightarrow$ Output: `MonthScoreResult` — يحسب نتيجة الطالب الكاملة عبر جميع أسابيع الدورة الأكاديمية (1..N).

### `src/core/engines/scoring/scoringConfigAndIndexes.ts` — `(269 lines)`
- **المسؤولية:** Scoring Settings & Fast O(1) WeakMap Record Indexing Engine
- **الصادرات والدوال (12):**
  - `ScoringPenaltiesSettings` **[Type/Interface | L12-L20]**
  - `DailyScoreResult` **[Type/Interface | L22-L34]**
  - `WeekScoreResult` **[Type/Interface | L36-L67]**
  - `MonthScoreResult` **[Type/Interface | L69-L86]**
  - `UnifiedCohortSummary` **[Type/Interface | L88-L100]**
  - `aggregatePeriodScore` **[Function | L105-L110]** · Inputs: `(scores: number[])` $\rightarrow$ Output: `number` — Calculates the rounded arithmetic mean of valid numeric scores.
  - `clearScoringSettingsCache` **[Function | L116-L119]** · Inputs: `()` $\rightarrow$ Output: `void`
  - `loadScoringSettings` **[Function | L131-L160]** · Inputs: `()` $\rightarrow$ Output: `ScoringPenaltiesSettings` — Loads scoring weights and penalty settings with a 1.5s TTL cache.
  - `getStudentAttendanceFast` **[Function | L171-L208]** · Inputs: `(attendanceRecords: AttendanceRecord[], studentId: string)` $\rightarrow$ Output: `AttendanceRecord[]` — Retrieves attendance records for a specific student using O(1) WeakMap indexing.
  - `getStudentAttendanceForDateFast` **[Function | L213-L225]** · Inputs: `(attendanceRecords: AttendanceRecord[], studentId: string, dateStr: string)` $\rightarrow$ Output: `AttendanceRecord | undefined` — Retrieves a student's attendance record for a specific YYYY-MM-DD date in O(1).
  - `getProgressRecordForDateFast` **[Function | L230-L247]** · Inputs: `(progressRecords: DailyProgressRecord[] | undefined, dateStr: string)` $\rightarrow$ Output: `DailyProgressRecord | undefined` — Retrieves a progress record for a specific YYYY-MM-DD date in O(1).
  - `getStudentStateSignature` **[Function | L252-L268]** · Inputs: `(student: Student, studentAtt: AttendanceRecord[], progressRecords: DailyProgressRecord[], customStartDate: string)` $\rightarrow$ Output: `string` — Builds a deterministic cache signature for a student's current scoring state.

### `src/core/engines/scoring/unifiedEvaluation.ts` — `[⚠️ REVIEW_SIZE: 1484 lines > 300]`
- **المسؤولية:** محرك التقييم الموحد في تحبير 2.0 (Single Source of Truth)
- **الصادرات والدوال (15):**
  - `UnifiedPenaltiesSettings` **[Type/Interface | L39-L50]**
  - `UnifiedBehaviorEvent` **[Type/Interface | L52-L60]**
  - `UnifiedAttendanceDayPoint` **[Type/Interface | L62-L67]**
  - `UnifiedStudentPeriodEvaluation` **[Type/Interface | L69-L105]**
  - `UnifiedRankingCriterion` **[Type/Interface | L107-L114]**
  - `UnifiedCircleEvaluation` **[Type/Interface | L116-L135]**
  - `EvaluateUnifiedScopeContext` **[Type/Interface | L137-L149]**
  - `EvaluateUnifiedScopeOptions` **[Type/Interface | L151-L165]**
  - `loadUnifiedPenaltiesSettings` **[Function | L173-L216]** · Inputs: `(override: Partial<UnifiedPenaltiesSettings>)` $\rightarrow$ Output: `UnifiedPenaltiesSettings`
  - `getUnifiedPenaltiesSignature` **[Function | L218-L221]** · Inputs: `(override: Partial<UnifiedPenaltiesSettings>)` $\rightarrow$ Output: `string`
  - `getEffectiveStudentJoinDate` **[Function | L223-L228]** · Inputs: `(student: Pick<Student, 'joinCircleDate' | 'registrationDate'>)` $\rightarrow$ Output: `string`
  - `isStudentOnLeaveForDate` **[Function | L230-L240]** · Inputs: `(student: Student, dateStr: string)` $\rightarrow$ Output: `boolean`
  - `resolveBehaviorRangeSummary` **[Function | L242-L309]** · Inputs: `(student: Student, startDate: string, endDate: string, joinDate: string)` $\rightarrow$ Output: `{ behaviorScore: number; positiveNotes: number; negativeNotes: number; netBehaviorPoints: `
  - `evaluateStudentUnifiedPeriod` **[Function | L951-L1312]** · Inputs: `(ctx: EvaluateUnifiedScopeContext, student: Student, options: EvaluateUnifiedScopeOptions)` $\rightarrow$ Output: `UnifiedStudentPeriodEvaluation` — المحرك الموحد لتقييم الطالب في أي نطاق زمني (يومي / أسبوعي / دورة أو شهر / سنة).
  - `evaluateUnifiedCohortCircles` **[Function | L1317-L1483]** · Inputs: `(params: { circles: Circle[]; students: Student[]; evaluationsByStudentId: Map<string, UnifiedStude)` $\rightarrow$ Output: `UnifiedCircleEvaluation[]` — تجميع درجات الحلقات عبر المعايير السبعة من نفس مصدر تقييم الطلاب الموحد.

### `src/core/engines/tracking/index.ts` — `(9 lines)`
- **المسؤولية:** Barrel entry point for Tahbeer 2.0 Tracking Data Engines (`src/core/engines/tracking`).
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/core/engines/tracking/unifiedProgressRecord.ts` — `[⚠️ REVIEW_SIZE: 552 lines > 300]`
- **المسؤولية:** محرك السجل اليومي الموحد للرصد (Unified Daily Progress Record Engine)
- **الصادرات والدوال (10):**
  - `normalizeProgressDate` **[Function | L31-L34]** · Inputs: `(dateInput: string)` $\rightarrow$ Output: `string` — Normalizes any ISO or timestamp string to YYYY-MM-DD.
  - `buildVerseRangeRefFromSegment` **[Function | L39-L71]** · Inputs: `(segment: CurriculumSegment, direction: 'forward' | 'backward')` $\rightarrow$ Output: `VerseRangeRef` — Builds a canonical VerseRangeRef from a CurriculumSegment, ensuring consistent line/page metrics.
  - `buildVerseRangeRefFromBlock` **[Function | L77-L98]** · Inputs: `(block: QuranBlock)` $\rightarrow$ Output: `VerseRangeRef` — Builds a canonical VerseRangeRef from a QuranBlock using physical Mushaf line counting
  - `BuildUnifiedRecordParams` **[Type/Interface | L100-L140]**
  - `buildUnifiedDailyProgressRecord` **[Function | L151-L351]** · Inputs: `(params: BuildUnifiedRecordParams)` $\rightarrow$ Output: `DailyProgressRecord` — Builds a schemaVersion 2 DailyProgressRecord storing independent targets, completed amounts,
  - `upsertDailyProgressRecord` **[Function | L356-L393]** · Inputs: `(records: DailyProgressRecord[], incoming: DailyProgressRecord)` $\rightarrow$ Output: `DailyProgressRecord[]` — Inserts or updates a DailyProgressRecord without creating duplicate records for the same date.
  - `removeDailyProgressRecord` **[Function | L398-L410]** · Inputs: `(records: DailyProgressRecord[], recordId: string, dateIso: string)` $\rightarrow$ Output: `DailyProgressRecord[]` — Removes a DailyProgressRecord by ID or normalized date without touching other dates.
  - `hasNewerProgressRecords` **[Function | L415-L425]** · Inputs: `(records: DailyProgressRecord[], dateIso: string)` $\rightarrow$ Output: `boolean` — Returns true if the student has any progress record strictly newer than the given date.
  - `extractUnifiedTracks` **[Function | L431-L535]** · Inputs: `(record: DailyProgressRecord)` $\rightarrow$ Output: `UnifiedTrackingTracks` — Extracts normalized UnifiedTrackingTracks from either a v2 or legacy v1 DailyProgressRecord.
  - `normalizeDailyProgressRecord` **[Function | L541-L551]** · Inputs: `(record: DailyProgressRecord)` $\rightarrow$ Output: `DailyProgressRecord` — Normalizes any DailyProgressRecord (v1 or v2) to expose canonical date and `tracks`

## النطاق: `Core/QuranData`

### `src/data/quranBlocks.ts` — `[⚠️ REVIEW_SIZE: 1005 lines > 300]`
- **المسؤولية:** Standard Ajza' (30 Parts) of the Holy Quran
- **الصادرات والدوال (11):**
  - `QURAN_AJZAA` **[Const | L8-L399]** — Standard Ajza' (30 Parts) of the Holy Quran
  - `ALL_HALF_JUZ_BLOCKS` **[Const | L550-L572]** — Common Half-Juz Blocks (أنصاف الأجزاء - 60 حزباً بالآية الدقيقة)
  - `POPULAR_HALF_JUZ_BLOCKS` **[Const | L574-L574]**
  - `ALL_AHZAB_BLOCKS` **[Const | L579-L597]** — Standard 60 Ahzab (الأحزاب الستون)
  - `getDirectionalBlockBounds` **[Function | L631-L670]** · Inputs: `(block: Pick<QuranBlock, 'startSurah' | 'startAyah' | 'endSurah' | 'endAyah'> & { id?: string }, direction: 'forward' | 'backward')` $\rightarrow$ Output: `{ startSurah: number; startAyah: number; endSurah: number; endAyah: number }` — Resolves the directional start and end (Surah, Ayah) for a QuranBlock
  - `formatBackwardBlock` **[Function | L675-L725]** · Inputs: `(block: QuranBlock)` $\rightarrow$ Output: `QuranBlock` — Helper to format block titles and verse bounds in backward/descending mode (from An-Nas upwards to Al-Fatihah)
  - `getQuranBlocksByTrack` **[Function | L738-L777]** · Inputs: `(trackType: 'juz' | 'half_juz' | 'hizb' | 'rub', direction: 'forward' | 'backward')` $\rightarrow$ Output: `QuranBlock[]` — Helper to fetch blocks by track type with direction awareness (cached once per track+direction for O(1) reuse):
  - `getBlockById` **[Function | L810-L812]** · Inputs: `(blockId: string)` $\rightarrow$ Output: `QuranBlock | undefined` — Find block by ID across all Quran blocks
  - `getBlocksCoveredByRange` **[Function | L820-L872]** · Inputs: `(fromSurah: number, fromAyah: number, toSurah: number, toAyah: number, direction: 'forward' | 'backward', trackType: 'juz' | 'half_juz' | 'hizb' | 'rub')` $\rightarrow$ Output: `QuranBlock[]` — Automatically discovers all Quran review blocks (Half-Juz / Ahzab) that have been
  - `findBlockContainingAyah` **[Function | L878-L925]** · Inputs: `(surah: number, ayah: number, trackType: 'juz' | 'half_juz' | 'hizb' | 'rub', direction: 'forward' | 'backward')` $\rightarrow$ Output: `{ block: QuranBlock; index: number } | undefined` — Finds which Quran block contains a specific (surah, ayah) given a track type and direction.
  - `resolveCumulativeReviewStatus` **[Function | L943-L1003]** · Inputs: `(plan: { cumulativeStartSurah?: number; cumulativeStartAyah?: number; cumulativeCurrentEndSurah?:)` $\rightarrow$ Output: `{ currentCumulativeBlock: QuranBlock; currentCumulativeBlockId: string; currentCumulativeB` — Resolves the student's exact cumulative block and all unlocked review blocks.

### `src/data/quranLayout.ts` — `(47 lines)`
- **المسؤولية:** Quran Physical Layout Data & Coordinates
- **الصادرات والدوال (4):**
  - `VerseLayoutEntry` **[Type/Interface | L7-L12]**
  - `QURAN_LAYOUT` **[Const | L14-L14]**
  - `getSurahHeaderLines` **[Function | L22-L39]** · Inputs: `(surah: number)` $\rightarrow$ Output: `{ page: number; lines: number[] } | undefined` — Header and Basmalah lines for each surah start in the physical Mushaf.
  - `getAyahLayout` **[Function | L44-L46]** · Inputs: `(surah: number, ayah: number)` $\rightarrow$ Output: `VerseLayoutEntry | undefined` — Returns physical layout entry for given surah and ayah.

### `src/data/quranMetadata.ts` — `(189 lines)`
- **المسؤولية:** Canonical metadata for the 114 Surahs of the Holy Quran
- **الصادرات والدوال (8):**
  - `SurahMeta` **[Type/Interface | L6-L14]** — Canonical metadata for the 114 Surahs of the Holy Quran
  - `QURAN_SURAHS` **[Const | L16-L131]**
  - `TOTAL_QURAN_PAGES` **[Const | L133-L133]**
  - `LINES_PER_PAGE` **[Const | L134-L134]**
  - `getSurahByNumber` **[Function | L139-L141]** · Inputs: `(surahNumber: number)` $\rightarrow$ Output: `SurahMeta | undefined` — Returns Surah metadata by surah number (1-114).
  - `isValidSurahAndAyah` **[Function | L146-L150]** · Inputs: `(surahNumber: number, ayahNumber: number)` $\rightarrow$ Output: `boolean` — Validates if surah and ayah are within canonical range.
  - `estimatePageForAyah` **[Function | L155-L164]** · Inputs: `(surahNumber: number, ayahNumber: number)` $\rightarrow$ Output: `number` — High-accuracy estimation of the page in Madinah Mushaf for any given Ayah.
  - `getSurahsForPageRange` **[Function | L169-L188]** · Inputs: `(startPage: number, endPage: number)` $\rightarrow$ Output: `{ startSurah: SurahMeta; endSurah: SurahMeta; }` — Returns the start and end Surah metadata that overlap with a given page range.

## النطاق: `Features/Attendance`

### `src/features/attendance/modals/index.ts` — `(3 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/features/attendance/modals/InternalCloseMonthModal.tsx` — `(184 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `_InternalCloseMonthModal` **[Function | L7-L183]** · Inputs: `({
  onClose,
  onConfirm,
  currentTrackingMonth,
  currentTrackingYear
}: { onClose: () => void; onConfirm: (name: string, isResetOnly: boolean, newStartDate: strin)` $\rightarrow$ Output: `auto`

### `src/features/attendance/modals/ResetAttendanceModal.tsx` — `(237 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `ResetAttendanceModal` **[Component | L7-L236]** · Inputs: `({
  currentDate,
  onClose,
  onReset,
}: { currentDate?: string; onClose: () => void; onReset: (start?: string, end?: string) => vo)` $\rightarrow$ Output: `auto`

## النطاق: `Features/Circles`

### `src/features/circles/modals/CircleModal.tsx` — `(223 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `CircleModal` **[Component | L12-L222]** · Inputs: `({
  circle,
  circles,
  onClose,
  onSave,
}: { circle: Circle | null; circles?: Circle[]; onClose: () => void; onSave: (data: any) => v)` $\rightarrow$ Output: `auto`

### `src/features/circles/modals/index.ts` — `(3 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/features/circles/modals/ManageCircleModal.tsx` — `(182 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `ManageCircleModal` **[Component | L10-L181]** · Inputs: `({
  circle,
  teachers,
  students,
  circles,
  onClose,
  onSave,
}: { circle: Circle; teachers: Teacher[]; students: Student[]; circles: Circle[]; onClose: ())` $\rightarrow$ Output: `auto`

## النطاق: `Features/Reports`

### `src/features/reports/components/BulkFollowupSheetsPdfModal.tsx` — `[⚠️ REVIEW_SIZE: 509 lines > 300]`
- **المسؤولية:** نافذة اختيار وتحميل كشوف متابعة الطلاب (PDF / HTML منسق متعدد الصفحات)
- **الصادرات والدوال (2):**
  - `BulkFollowupSheetsPdfModalProps` **[Type/Interface | L42-L57]**
  - `BulkFollowupSheetsPdfModal` **[Component | L59-L508]** · Inputs: `({
  isOpen,
  onClose,
  students,
  circles,
  attendanceRecords,
  activeCycle,
  activeCycleWeeks,
  holidays,
  archive,
  trackingYear,
  trackingMonth,
  academicMonthStartDate,
  customCircleTracks,
  defaultSelectedCircleId = 'all',
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/reports/components/StudentFollowupSheetView.tsx` — `[⚠️ REVIEW_SIZE: 1718 lines > 300]`
- **المسؤولية:** واجهة عرض وطباعة "كشف متابعة الطالب" الرسمي المطابق لنموذج مجمع البراء بن مالك القرآني،
- **الصادرات والدوال (9):**
  - `StudentFollowupSheetViewProps` **[Type/Interface | L146-L165]**
  - `openFollowupSheetsPrintHtmlWindow` **[Function | L224-L398]** · Inputs: `(sheetsHtmlPages: string[], docTitle: string, bannerText: any)` $\rightarrow$ Output: `auto` — فتح نافذة HTML منسقة بنفس تنسيق الكشف الرسمي تماماً (كشف واحد أو عدة كشوف كل كشف في صفحة مستقلة)
  - `StudentFollowupSheetPaperProps` **[Type/Interface | L400-L403]**
  - `StudentFollowupSheetPaper` **[Component | L408-L686]** · Inputs: `React.FC<StudentFollowupSheetPaperProps>` $\rightarrow$ Output: `JSX.Element` — ورقة الكشف الرسمية القابلة لإعادة الاستخدام سواء للعرض المباشر أو للتوليد المتعدد (PDF / HTML)
  - `StudentFollowupSheetView` **[Component | L886-L1079]** · Inputs: `React.FC<StudentFollowupSheetViewProps>` $\rightarrow$ Output: `JSX.Element`
  - `StudentFollowupSheetsBrowserViewProps` **[Type/Interface | L1087-L1098]**
  - `StudentFollowupSheetsBrowserView` **[Component | L1100-L1414]** · Inputs: `({
  students,
  circles,
  attendanceRecords,
  activeCycle,
  activeCycleWeeks,
  holidays,
  trackingYear,
  trackingMonth,
  academicMonthStartDate,
  customCircleTracks,
}: any)` $\rightarrow$ Output: `JSX.Element`
  - `ArchiveCycleFollowupSheetsBrowserProps` **[Type/Interface | L1421-L1426]**
  - `ArchiveCycleFollowupSheetsBrowser` **[Component | L1428-L1717]** · Inputs: `({ archive, circles, allowedCircleIds = null, onBack }: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/reports/digital-reports/DigitalReports.tsx` — `[⚠️ REVIEW_SIZE: 2305 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `DigitalReports` **[Component | L71-L2304]** · Inputs: `({ 
  students,
  attendanceRecords,
  archives, 
  circles, 
  onSend, 
   
  activeTrackingYear, 
  activeTrackingMonth, 
  calculateStudentStats,
  manualTrackingEnabled,
  weeklyTemplate,
  monthlyTemplate,
  monthlyMessageExcellent,
  monthlyMessageGood,
  monthlyMessageWeak,
  digitalReportTemplate = ''
}: DigitalReportsProps)` $\rightarrow$ Output: `auto`

### `src/features/reports/exporters/csvExporter.ts` — `(101 lines)`
- **المسؤولية:** CSV & Text Report Exporter & Parser (`src/features/reports/exporters/csvExporter.ts`)
- **الصادرات والدوال (6):**
  - `buildUtf8CsvContent` **[Function | L15-L23]** · Inputs: `(headers: string[], rows: Array<Array<string | number>>)` $\rightarrow$ Output: `string` — Builds a UTF-8 BOM CSV string (`\uFEFF`) so Arabic text opens cleanly in Microsoft Excel.
  - `triggerFileDownload` **[Function | L28-L43]** · Inputs: `(content: string, filename: string, mimeType: string)` $\rightarrow$ Output: `void` — Triggers a browser file download for any text or CSV payload.
  - `formatAttendanceStatusArabic` **[Function | L48-L54]** · Inputs: `(status: string)` $\rightarrow$ Output: `string` — Maps an attendance status code to its standard Arabic display label.
  - `buildStudentAttendanceCsv` **[Function | L59-L67]** · Inputs: `(records: AttendanceRecord[])` $\rightarrow$ Output: `string` — Generates the exact CSV content for a student's attendance history.
  - `downloadStudentAttendanceCsv` **[Function | L72-L81]** · Inputs: `(studentFullName: string, records: AttendanceRecord[], dateIso: string)` $\rightarrow$ Output: `string` — Downloads a student's attendance history as a `.csv` file.
  - `buildCircleQuickReportText` **[Function | L86-L100]** · Inputs: `(circle: Circle, students: Student[], type: 'weekly' | 'monthly')` $\rightarrow$ Output: `string` — Builds the formatted text summary for a circle's weekly or monthly report (`ReportCircleModal`).

### `src/features/reports/exporters/index.ts` — `(26 lines)`
- **المسؤولية:** Barrel export for Report Exporters (PDF, Image, CSV, and Text).
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/features/reports/exporters/pdfExporter.ts` — `[⚠️ REVIEW_SIZE: 326 lines > 300]`
- **المسؤولية:** Lazy PDF & Image Export Service (`src/features/reports/exporters/pdfExporter.ts`)
- **الصادرات والدوال (7):**
  - `ElementPdfExportOptions` **[Type/Interface | L10-L16]**
  - `sanitizeCssColorString` **[Function | L107-L160]** · Inputs: `(input: string, allowCanvas: any)` $\rightarrow$ Output: `string` — Replaces unsupported CSS color functions (`oklch`, `oklab`, `color-mix`, `color`, `lch`, `lab`, `hwb`)
  - `sanitizeOklchInClonedDoc` **[Function | L210-L260]** · Inputs: `(clonedDoc: Document)` $\rightarrow$ Output: `void` — Sanitizes Tailwind v4 `oklch(...)` / `oklab(...)` / `color-mix(...)` rules in a cloned document
  - `buildElementPdfConfig` **[Function | L265-L285]** · Inputs: `(options: ElementPdfExportOptions)` $\rightarrow$ Output: `auto` — Builds the exact html2pdf configuration object used across student discipline & detail reports.
  - `exportDomElementToPdf` **[Function | L290-L306]** · Inputs: `(element: HTMLElement, options: ElementPdfExportOptions)` $\rightarrow$ Output: `Promise<void>` — Dynamically imports `html2pdf.js` only when the user clicks "Export PDF" and saves the DOM element.
  - `loadHtml2CanvasLazy` **[Function | L311-L314]** · Inputs: `()` $\rightarrow$ Output: `auto` — Dynamically loads `html2canvas` on demand for image/snapshot generation.
  - `loadJsPdfLazy` **[Function | L319-L325]** · Inputs: `()` $\rightarrow$ Output: `auto` — Dynamically loads `jsPDF` and `jspdf-autotable` on demand.

### `src/features/reports/index.ts` — `(16 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/features/reports/metrics/customStudentReportEngine.ts` — `[⚠️ REVIEW_SIZE: 1441 lines > 300]`
- **المسؤولية:** محرك حساب التقرير الإحصائي الثالث: "تقرير أداء وتقييم الطلاب المخصص".
- **الصادرات والدوال (15):**
  - `CustomReportTimeMode` **[Type/Interface | L41-L41]**
  - `CustomReportSortBy` **[Type/Interface | L43-L49]**
  - `CycleWeeksSelection` **[Type/Interface | L51-L54]**
  - `ResolvedReportCycleEntry` **[Type/Interface | L56-L62]**
  - `CustomStudentReportConfig` **[Type/Interface | L64-L96]**
  - `CustomStudentReportRow` **[Type/Interface | L98-L142]**
  - `CustomStudentCircleGroup` **[Type/Interface | L144-L175]**
  - `CustomStudentReportDataset` **[Type/Interface | L177-L207]**
  - `createDefaultCustomStudentReportConfig` **[Function | L209-L261]** · Inputs: `(params: { availableCycles: ResolvedReportCycleEntry[]; circles: Circle[]; todayIso?: string; })` $\rightarrow$ Output: `CustomStudentReportConfig`
  - `resolveAvailableReportCycles` **[Function | L266-L337]** · Inputs: `(params: { cycles?: AcademicCycle[]; activeCycle?: AcademicCycle | null; archives?: MonthArchive[];)` $\rightarrow$ Output: `ResolvedReportCycleEntry[]` — استخراج قائمة الدورات المتاحة (الحالية والمؤرشفة) مع أسابيع كل دورة.
  - `mergeUnifiedEvaluations` **[Function | L343-L596]** · Inputs: `(student: Student, evaluations: UnifiedStudentPeriodEvaluation[], penalties: UnifiedPenaltiesSettings)` $\rightarrow$ Output: `UnifiedStudentPeriodEvaluation` — دمج تقييمات متعددة مستخرجة من `evaluateStudentUnifiedPeriod` (مثلاً عبر عدة أسابيع أو عدة دورات)
  - `computeCustomizedPillarScores` **[Function | L602-L722]** · Inputs: `(ev: UnifiedStudentPeriodEvaluation, config: CustomStudentReportConfig, penalties: UnifiedPenaltiesSettings)` $\rightarrow$ Output: `{ customAcademicScore: number | null; customOverallScore: number | null; selectedTotalPage` — حساب الدرجة الأكاديمية المخصصة والدرجة الإجمالية المخصصة بناءً على المسارات والمحاور التي اختارها المستخدم،
  - `buildCustomReportTimeScopeLabel` **[Function | L727-L756]** · Inputs: `(config: CustomStudentReportConfig, availableCycles: ResolvedReportCycleEntry[])` $\rightarrow$ Output: `string` — بناء وصف نصي واضح للنطاق الزمني المختار في التقرير.
  - `evaluateCustomStudentReport` **[Function | L761-L1304]** · Inputs: `(params: { students: Student[]; circles: Circle[]; teachers: Teacher[]; attendanceRecords: Attendan)` $\rightarrow$ Output: `CustomStudentReportDataset` — الدالة الرئيسية لحساب بيانات التقرير المخصص للطلاب (التقرير الإحصائي الثالث).
  - `formatCustomStudentReportText` **[Function | L1309-L1440]** · Inputs: `(dataset: CustomStudentReportDataset, config: CustomStudentReportConfig)` $\rightarrow$ Output: `string` — توليد نص التقرير الإحصائي الثالث القابل للنسخ أو المشاركة عبر الواتساب.

### `src/features/reports/metrics/studentFollowupSheetEngine.ts` — `[⚠️ REVIEW_SIZE: 746 lines > 300]`
- **المسؤولية:** محرك كشف متابعة الطالب الرسمي (لدورة نشطة أو دورة مؤرشفة):
- **الصادرات والدوال (5):**
  - `FollowupDayRow` **[Type/Interface | L49-L68]**
  - `FollowupWeekBlock` **[Type/Interface | L70-L78]**
  - `StudentFollowupSheetData` **[Type/Interface | L80-L93]**
  - `BuildStudentFollowupSheetInput` **[Type/Interface | L95-L110]**
  - `buildStudentFollowupSheetData` **[Function | L352-L745]** · Inputs: `(input: BuildStudentFollowupSheetInput)` $\rightarrow$ Output: `StudentFollowupSheetData` — Builds the complete Student Follow-up Sheet Data (كشف متابعة الطالب)

### `src/features/reports/metrics/studentReportMetrics.ts` — `(286 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `getStudentReportMetrics` **[Function | L13-L285]** · Inputs: `(student: Student, selectedDate: string, selectedWeek: number, reportType: "daily" | "weekly" | "monthly" | "annual", stats: any, circleSettings: any, circleTracks: any[])` $\rightarrow$ Output: `auto`

### `src/features/reports/modals/BatchPerformanceReportModal.tsx` — `[⚠️ REVIEW_SIZE: 1584 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `BatchPerformanceReportModalProps` **[Type/Interface | L40-L56]**
  - `BatchPerformanceReportModal` **[Component | L58-L1583]** · Inputs: `({
  isOpen,
  onClose,
  selectedStudents,
  circles,
  teachers,
  attendanceRecords,
  activeTrackingYear = 1447,
  activeTrackingMonth = 0,
  siteName = "مجمع تحبير القرآنية",
  siteLogo,
  calculateStudentStats
}: BatchPerformanceReportModalProps)` $\rightarrow$ Output: `auto`

### `src/features/reports/modals/CertificateModal.tsx` — `(4 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `CertificateModal` **[Component | L1-L3]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/features/reports/modals/CsvStudentsImportModal.tsx` — `[⚠️ REVIEW_SIZE: 528 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `CsvStudentsImportModal` **[Component | L76-L527]** · Inputs: `({
  isOpen,
  onClose,
  existingStudents,
  onImportSuccess,
  defaultComplexId = 'moga_mtnslh14_3yzr_3610fdce'
}: CsvStudentsImportModalProps)` $\rightarrow$ Output: `auto`

### `src/features/reports/modals/CustomStudentsReportSection.tsx` — `[⚠️ REVIEW_SIZE: 1597 lines > 300]`
- **المسؤولية:** واجهة إعداد ومعاينة وتصدير التقرير الإحصائي الثالث: "تقرير أداء وتقييم الطلاب المخصص".
- **الصادرات والدوال (2):**
  - `CustomStudentsReportSectionProps` **[Type/Interface | L49-L60]**
  - `CustomStudentsReportSection` **[Component | L62-L1596]** · Inputs: `({
  circles = [],
  students = [],
  teachers = [],
  attendanceRecords = [],
  archives = [],
  cycles = [],
  activeCycle = null,
  holidays = [],
  activeTrackingYear,
  activeTrackingMonth,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/reports/modals/ExportOptionsModal.tsx` — `(109 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `DailyReportExportOptions` **[Type/Interface | L5-L13]**
  - `ExportOptionsModal` **[Component | L15-L108]** · Inputs: `({
  options,
  onChange,
  onClose,
  onExport,
}: { options: DailyReportExportOptions; onChange: (options: any) => void; onClose: () => void)` $\rightarrow$ Output: `auto`

### `src/features/reports/modals/ReportCircleModal.tsx` — `(83 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `ReportCircleModal` **[Component | L7-L82]** · Inputs: `({
  circle,
  students,
  records: _records,
  onClose,
}: { circle: Circle; students: Student[]; records: AttendanceRecord[]; onClose: () => void; a)` $\rightarrow$ Output: `auto`

### `src/features/reports/modals/StatisticalReportModal.tsx` — `[⚠️ REVIEW_SIZE: 1786 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `StatisticalReportModal` **[Component | L61-L1785]** · Inputs: `({
  isOpen,
  onClose,
  circles,
  students: propStudents,
  teachers,
  attendanceRecords: propAttendanceRecords,
  teacherRecords = [],
  archives = [],
  cycles = [],
  activeCycle = null,
  holidays = [],
  activeTrackingYear,
  activeTrackingMonth,
  calculateStudentStats,
}: StatisticalReportModalProps)` $\rightarrow$ Output: `auto`

### `src/features/reports/parent-portal/ParentReportView.tsx` — `[⚠️ REVIEW_SIZE: 827 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `ParentReportView` **[Component | L144-L826]** · Inputs: `({ token }: ParentReportViewProps)` $\rightarrow$ Output: `auto`

## النطاق: `Features/Settings`

### `src/features/settings/hooks/useSettingsBackupAndMaintenance.ts` — `[⚠️ REVIEW_SIZE: 1578 lines > 300]`
- **المسؤولية:** خطاف مسؤول عن النسخ الاحتياطي، الاستعادة، التصدير (JSON/HTML/CSV)، تصفير سجلات التسميع، والمسح الشامل للبيانات.
- **الصادرات والدوال (1):**
  - `useSettingsBackupAndMaintenance` **[Hook | L23-L1577]** · Inputs: `(students: Student[], alerts: SettingsAlertCallbacks)` $\rightarrow$ Output: `auto`

### `src/features/settings/hooks/useSettingsCloudSync.ts` — `(215 lines)`
- **المسؤولية:** خطاف مسؤول عن المزامنة السحابية (الرفع الشامل، السحب الآمن، الطوارئ، وتنظيف شواهد الحذف المؤقت).
- **الصادرات والدوال (1):**
  - `useSettingsCloudSync` **[Hook | L15-L214]** · Inputs: `(alerts: SettingsAlertCallbacks)` $\rightarrow$ Output: `auto`

### `src/features/settings/hooks/useSettingsIdentityAndAcademic.ts` — `(251 lines)`
- **المسؤولية:** خطاف مسؤول عن الهوية البصرية (اسم وشعار المجمع)، إعدادات التقويم والدورة الأكاديمية، وإعدادات صفحة الزوار.
- **الصادرات والدوال (2):**
  - `UseSettingsIdentityAndAcademicParams` **[Type/Interface | L14-L23]**
  - `useSettingsIdentityAndAcademic` **[Hook | L25-L250]** · Inputs: `({
  setSiteLogo,
  academicMonthStartDate,
  setAcademicMonthStartDate,
  activeTrackingMonth,
  activeTrackingYear,
  setActiveTrackingMonth,
  setActiveTrackingYear,
  alerts,
}: UseSettingsIdentityAndAcademicParams)` $\rightarrow$ Output: `auto`

### `src/features/settings/index.ts` — `(12 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/features/settings/modals/BackupRestoreModals.tsx` — `[⚠️ REVIEW_SIZE: 359 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `BackupRestoreModalsProps` **[Type/Interface | L18-L20]**
  - `BackupRestoreModals` **[Component | L22-L358]** · Inputs: `({ backup }: BackupRestoreModalsProps)` $\rightarrow$ Output: `auto`

### `src/features/settings/modals/MaintenanceModals.tsx` — `[⚠️ REVIEW_SIZE: 739 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `MaintenanceModalsProps` **[Type/Interface | L19-L21]**
  - `MaintenanceModals` **[Component | L23-L738]** · Inputs: `({ backup }: MaintenanceModalsProps)` $\rightarrow$ Output: `auto`

### `src/features/settings/SettingsView.tsx` — `(269 lines)`
- **المسؤولية:** الشاشة الرئيسية لإعدادات النظام مقسّمة إلى تبويبات ومكونات مستقلة وفق مبدأ المسؤولية الواحدة.
- **الصادرات والدوال (1):**
  - `SettingsView` **[Component | L51-L268]** · Inputs: `({
  siteName,
  setSiteName,
  siteLogo,
  setSiteLogo,
  academicMonthStartDate,
  setAcademicMonthStartDate,
  activeTrackingMonth,
  activeTrackingYear,
  setActiveTrackingMonth,
  setActiveTrackingYear,
  students,
  initialTab = "general",
  activeCycle,
  activeCycleWeeks,
  holidays,
  onCreateCycle,
  onUpdateCycle,
  onOpenCyclesManagement,
}: SettingsViewProps)` $\rightarrow$ Output: `auto`

### `src/features/settings/tabs/BackupRestoreTab.tsx` — `[⚠️ REVIEW_SIZE: 623 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `BackupRestoreTabProps` **[Type/Interface | L30-L32]**
  - `BackupRestoreTab` **[Component | L34-L622]** · Inputs: `({ backup }: BackupRestoreTabProps)` $\rightarrow$ Output: `auto`

### `src/features/settings/tabs/CloudSyncTab.tsx` — `[⚠️ REVIEW_SIZE: 419 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `CloudSyncTabProps` **[Type/Interface | L21-L23]**
  - `CloudSyncTab` **[Component | L25-L418]** · Inputs: `({ cloud }: CloudSyncTabProps)` $\rightarrow$ Output: `auto`

### `src/features/settings/tabs/ComplexSecurityTab.tsx` — `(275 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `ComplexSecurityTabProps` **[Type/Interface | L23-L31]**
  - `ComplexSecurityTab` **[Component | L33-L274]** · Inputs: `({
  complexId,
  isActivated,
  complexCopied,
  handleCopyComplexCode,
  setShowPermissions,
  setShowUnlinkModal,
  setShowAccessCodesModal,
}: ComplexSecurityTabProps)` $\rightarrow$ Output: `auto`

### `src/features/settings/tabs/DangerZoneTab.tsx` — `(107 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `DangerZoneTabProps` **[Type/Interface | L4-L6]**
  - `DangerZoneTab` **[Component | L8-L106]** · Inputs: `({ backup }: DangerZoneTabProps)` $\rightarrow$ Output: `auto`

### `src/features/settings/tabs/GeneralIdentityTab.tsx` — `[⚠️ REVIEW_SIZE: 763 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `GeneralIdentityTabProps` **[Type/Interface | L43-L96]**
  - `GeneralIdentityTab` **[Component | L98-L762]** · Inputs: `({
  siteName,
  setSiteName,
  siteLogo,
  setSiteLogo,
  identity,
  showSuccess,
  showError,
  activeCycle,
  activeCycleWeeks = [],
  holidays = [],
  onCreateCycle,
  onUpdateCycle,
  onOpenCyclesManagement,
}: GeneralIdentityTabProps)` $\rightarrow$ Output: `auto`

### `src/features/settings/types.ts` — `(101 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (6):**
  - `SettingsTabId` **[Type/Interface | L10-L16]**
  - `DataPayload` **[Type/Interface | L18-L31]**
  - `DataSnapshot` **[Type/Interface | L33-L46]**
  - `ActiveDatabaseStats` **[Type/Interface | L48-L55]**
  - `SettingsViewProps` **[Type/Interface | L57-L94]**
  - `SettingsAlertCallbacks` **[Type/Interface | L96-L100]**

### `src/features/settings/utils/backupStorageUtils.ts` — `(245 lines)`
- **المسؤولية:** دوال مساعدة نقية للتعامل مع التخزين المحلي والنسخ الاحتياطي وتجميع الأرشيف وإعدادات العميل.
- **الصادرات والدوال (6):**
  - `safeSetLocalStorage` **[Function | L9-L22]** · Inputs: `(key: string, value: string)` $\rightarrow$ Output: `void`
  - `readLocalCollection` **[Function | L24-L53]** · Inputs: `(col: string, legacyKey: string)` $\rightarrow$ Output: `any[]`
  - `clearPendingSyncForCollections` **[Function | L55-L72]** · Inputs: `(targetCols: string[])` $\rightarrow$ Output: `void`
  - `extractOrSynthesizeArchivesFromPayload` **[Function | L74-L182]** · Inputs: `(payload: any, wrapperTimestamp: string)` $\rightarrow$ Output: `any[]`
  - `getActiveDatabaseStats` **[Function | L184-L215]** · Inputs: `(students: any[], circles: any[])` $\rightarrow$ Output: `ActiveDatabaseStats`
  - `gatherClientLocalStorageSettings` **[Function | L217-L244]** · Inputs: `()` $\rightarrow$ Output: `Record<string, any>`

## النطاق: `Features/Shared`

### `src/features/shared/modals/ConfirmDialog.tsx` — `(78 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `ConfirmDialog` **[Component | L7-L77]** · Inputs: `({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "تأكيد",
  type = "danger",
}: { isOpen: boolean; onClose: () => void; onConfirm: () => void; title: string; message: str)` $\rightarrow$ Output: `auto`

### `src/features/shared/modals/EditCategoryModal.tsx` — `(155 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `EditCategoryModal` **[Component | L11-L154]** · Inputs: `({
  category,
  categories,
  onClose,
  onSave,
}: { category: SidebarCategory; categories: SidebarCategory[]; onClose: () => void; onSave: ()` $\rightarrow$ Output: `auto`

### `src/features/shared/modals/index.ts` — `(3 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

## النطاق: `Features/Students`

### `src/features/students/components/CurriculumQuickSetupView.tsx` — `[⚠️ REVIEW_SIZE: 498 lines > 300]`
- **المسؤولية:** شاشة الاختصار السريع لـ "إعداد المقررات" للطلبة مع التنقل الفوري بين الطلاب بالأسهم (يمين / يسار).
- **الصادرات والدوال (2):**
  - `CurriculumQuickSetupViewProps` **[Type/Interface | L25-L35]**
  - `CurriculumQuickSetupView` **[Component | L37-L497]** · Inputs: `({
  students,
  circles,
  selectedCircle = null,
  initialStudent = null,
  activeTrackingYear,
  activeTrackingMonth,
  isReadOnlyArchive = false,
  unsavedGuardRef,
  onUpdateStudent,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/students/components/SiblingManagement.tsx` — `[⚠️ REVIEW_SIZE: 566 lines > 300]`
- **المسؤولية:** Builds the atomic list of updated students when linking 2+ students together as siblings.
- **الصادرات والدوال (6):**
  - `generateSiblingGroupId` **[Function | L14-L21]** · Inputs: `()` $\rightarrow$ Output: `string`
  - `buildBatchLinkSiblingsUpdates` **[Function | L27-L55]** · Inputs: `(allStudents: Student[], selectedIds: string[])` $\rightarrow$ Output: `Student[]` — Builds the atomic list of updated students when linking 2+ students together as siblings.
  - `ConfirmLinkSiblingsModalProps` **[Type/Interface | L57-L64]**
  - `ConfirmLinkSiblingsModal` **[Component | L66-L166]** · Inputs: `({
  isOpen,
  selectedStudents,
  circles = [],
  onConfirm,
  onEditSelection,
  onCancelAll,
}: any)` $\rightarrow$ Output: `JSX.Element`
  - `StudentSiblingsSectionProps` **[Type/Interface | L168-L177]**
  - `StudentSiblingsSection` **[Component | L179-L565]** · Inputs: `({
  student,
  students = [],
  circles = [],
  isReadOnly = false,
  compact = false,
  onUpdateStudent,
  onUpdateMultipleStudents,
  onSelectStudent,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/students/components/StudentEvaluationTab.tsx` — `[⚠️ REVIEW_SIZE: 349 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `StudentEvaluationTab` **[Component | L59-L348]** · Inputs: `({
  student,
  records,
  activeCycle,
  holidays = [],
  cycleWeeks,
  activeTrackingYear,
  activeTrackingMonth,
  archiveDate,
  isReadOnlyArchive = false,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/students/components/StudentNotesTab.tsx` — `[⚠️ REVIEW_SIZE: 659 lines > 300]`
- **المسؤولية:** تبويب "سجل السلوك والملاحظات" داخل ملف الطالب:
- **الصادرات والدوال (3):**
  - `StudentNotesFilter` **[Type/Interface | L30-L30]**
  - `StudentNotesTabProps` **[Type/Interface | L32-L38]**
  - `StudentNotesTab` **[Component | L56-L658]** · Inputs: `({
  student,
  onUpdateStudent,
  activeTrackingYear,
  activeTrackingMonth,
  isReadOnlyArchive = false,
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/students/components/UnconfiguredCurriculumCard.tsx` — `(74 lines)`
- **المسؤولية:** بطاقة الحالة الفارغة عند عدم وجود مقرر مخصص للطالب بعد،
- **الصادرات والدوال (2):**
  - `UnconfiguredCurriculumCardProps` **[Type/Interface | L12-L17]**
  - `UnconfiguredCurriculumCard` **[Component | L19-L73]** · Inputs: `({
  studentName,
  onCreate,
  isReadOnly = false,
  actionLabel = 'إنشاء مقرر للطالب',
}: any)` $\rightarrow$ Output: `JSX.Element`

### `src/features/students/modals/ChangeStudentStatusModal.tsx` — `(150 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `ChangeStudentStatusModal` **[Component | L10-L149]** · Inputs: `({
  isOpen,
  onClose,
  selectedStudents,
  students,
  onApplyStatus,
}: { isOpen: boolean; onClose: () => void; selectedStudents: string[]; students: Student[]; o)` $\rightarrow$ Output: `auto`

### `src/features/students/modals/DetailsModal.tsx` — `[⚠️ REVIEW_SIZE: 2525 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `DetailsModal` **[Component | L20-L2524]** · Inputs: `({
  students,
  student,
  records,
  circles,
  teachers,
  markAttendance,
  onUpdateStudent,
  onUpdateMultipleStudents,
  onClose,
  onEdit,
  hideEditBtn,
  archiveDate,
  archiveStartDate,
  initialTab,
  activeTrackingYear,
  activeTrackingMonth,
  activeUserRole,
  cycleWeeks,
  isReadOnly = false,
}: { students?: Student[]; student: Student; records: any[]; circles: Circle[]; teachers: Tea)` $\rightarrow$ Output: `auto`

### `src/features/students/modals/index.ts` — `(5 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/features/students/modals/StudentModalDeprecated.tsx` — `(284 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `_StudentModal_Deprecated` **[Function | L8-L283]** · Inputs: `({ student, onClose, onSave }: StudentModalProps)` $\rightarrow$ Output: `auto`

### `src/features/students/modals/StudentStatsModal.tsx` — `[⚠️ REVIEW_SIZE: 686 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `StudentStatsModal` **[Component | L16-L685]** · Inputs: `({
  students,
  student,
  circles,
  attendanceRecords = [],
  archives = [],
  period = "month",
  initialTab = "recitation",
  onClose,
  activeTrackingYear,
  activeTrackingMonth,
  activeUserRole,
}: { students?: Student[]; student: Student; circles: Circle[]; attendanceRecords: Attendance)` $\rightarrow$ Output: `auto`

## النطاق: `Features/Teachers`

### `src/features/teachers/modals/index.ts` — `(4 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/features/teachers/modals/TeacherDetailsModal.tsx` — `[⚠️ REVIEW_SIZE: 631 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `TeacherDetailsModal` **[Component | L12-L630]** · Inputs: `({
  teacher,
  records,
  markAttendance,
  onClose,
  onEdit,
  onUpdateTeacher,
  activeTrackingYear,
  activeTrackingMonth,
  activeUserRole,
}: { teacher: Teacher; records: any[]; markAttendance: ( date: string, id: string, status: At)` $\rightarrow$ Output: `auto`

### `src/features/teachers/modals/TeacherModal.tsx` — `(226 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `TeacherModal` **[Component | L11-L225]** · Inputs: `({
  teacher,
  onClose,
  onSave,
  existingTeachers = [],
}: { teacher: Teacher | null; onClose: () => void; onSave: (data: Partial<Teacher>) => void; )` $\rightarrow$ Output: `auto`

### `src/features/teachers/modals/TeacherSetupModal.tsx` — `[⚠️ REVIEW_SIZE: 325 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `TeacherSetupModal` **[Component | L13-L324]** · Inputs: `({
  teacher,
  onClose,
  onAccountSaved,
}: { teacher: Teacher; onClose: () => void; onAccountSaved: (t: Teacher) => void; })` $\rightarrow$ Output: `auto`

## النطاق: `Features/Tracking`

### `src/features/tracking/components/CumulativeTrackCard.tsx` — `[⚠️ REVIEW_SIZE: 461 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `CumulativeTrackCardProps` **[Type/Interface | L17-L44]**
  - `CumulativeTrackCard` **[Component | L46-L460]** · Inputs: `({
  studentPlan,
  cumApproved,
  setCumApproved,
  cumEditMode,
  setCumEditMode,
  cumMistakes,
  setCumMistakes,
  currentCumulativeSegment,
  plannedEndAyah,
  quickEndAyah,
  onStepEndAyah,
  onResetQuickEndAyah,
  currentCumulativeBlockName,
  manualCumStartSurah,
  setManualCumStartSurah,
  manualCumStartAyah,
  setManualCumStartAyah,
  manualCumEndSurah,
  setManualCumEndSurah,
  manualCumEndAyah,
  setManualCumEndAyah,
  onOpenMushaf,
  onStartNextHizb,
  onSaveEdit,
  onCancelEdit,
  onRestoreAuto,
}: CumulativeTrackCardProps)` $\rightarrow$ Output: `auto`

### `src/features/tracking/components/MemorizationTrackCard.tsx` — `[⚠️ REVIEW_SIZE: 483 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `MemorizationTrackCardProps` **[Type/Interface | L16-L42]**
  - `MemorizationTrackCard` **[Component | L44-L482]** · Inputs: `({
  studentPlan,
  isMemEnabled,
  memApproved,
  setMemApproved,
  memEditMode,
  setMemEditMode,
  memMistakes,
  setMemMistakes,
  currentMemorizationSegment,
  plannedEndAyah,
  quickEndAyah,
  onStepEndAyah,
  onResetQuickEndAyah,
  manualStartSurah,
  setManualStartSurah,
  manualStartAyah,
  setManualStartAyah,
  manualEndSurah,
  setManualEndSurah,
  manualEndAyah,
  setManualEndAyah,
  onOpenMushaf,
  onSaveEdit,
  onCancelEdit,
  onRestoreAuto,
}: MemorizationTrackCardProps)` $\rightarrow$ Output: `auto`

### `src/features/tracking/components/RecordedSessionView.tsx` — `(172 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `RecordedSessionViewProps` **[Type/Interface | L6-L14]**
  - `RecordedSessionView` **[Component | L16-L171]** · Inputs: `({
  recordForSelectedDate,
  isSelectedToday,
  currentDateInfo,
  onStartEditing,
  onDeleteSession,
  onGoToToday,
  isReadOnlyArchive = false,
}: RecordedSessionViewProps)` $\rightarrow$ Output: `auto`

### `src/features/tracking/components/ReviewTrackCard.tsx` — `(246 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `ReviewTrackCardProps` **[Type/Interface | L6-L20]**
  - `ReviewTrackCard` **[Component | L22-L245]** · Inputs: `({
  availableReviewBlocks,
  currentReviewBlock,
  currentCumulativeBlockName,
  selectedReviewBlockId,
  setSelectedReviewBlockId,
  reviewApproved,
  setReviewApproved,
  revEditMode,
  setRevEditMode,
  revMistakes,
  setRevMistakes,
  onOpenMushaf,
  onNotifyToast,
}: ReviewTrackCardProps)` $\rightarrow$ Output: `auto`

### `src/features/tracking/components/SessionOverlays.tsx` — `(203 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `SessionOverlaysProps` **[Type/Interface | L8-L29]**
  - `SessionOverlays` **[Component | L31-L202]** · Inputs: `({
  studentName,
  selectedDateIso,
  activeCycleId,
  isReadOnlyArchive = false,
  isSubmitting,
  toastMessage,
  onCloseToast,
  showDeleteConfirmModal,
  onCloseDeleteModal,
  onConfirmDelete,
  mushafModalState,
  onCloseMushafModal,
  mushafNotes,
  onAddMushafNote,
  onDeleteMushafNote,
  onAdjustMushafTargetRange,
}: SessionOverlaysProps)` $\rightarrow$ Output: `auto`

### `src/features/tracking/components/SmartTrackingFooter.tsx` — `(272 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `SmartTrackingFooterProps` **[Type/Interface | L13-L39]**
  - `SmartTrackingFooter` **[Component | L41-L271]** · Inputs: `({
  recordForSelectedDate,
  isEditingSession,
  setIsEditingSession,
  isSelectedToday,
  currentDateInfo,
  currentIndex,
  totalStudents,
  studentsList,
  onChangeStudent,
  isSubmitting,
  memApproved,
  cumApproved,
  reviewApproved,
  memMistakes,
  cumMistakes,
  revMistakes,
  currentMemorizationSegment,
  currentCumulativeSegment,
  currentReviewBlock,
  availableReviewBlocksCount,
  onGoToToday,
  onStartEditing,
  onSaveEditedSession,
  onApproveSession,
  isReadOnlyArchive = false,
}: SmartTrackingFooterProps)` $\rightarrow$ Output: `auto`

### `src/features/tracking/components/SmartTrackingHeader.tsx` — `(84 lines)`
- **المسؤولية:** الشريط العلوي لجلسة الرصد الذكي (إغلاق، التبديل للرصد الكلاسيكي، والتنقل السريع بين الطلاب).
- **الصادرات والدوال (1):**
  - `SmartTrackingHeader` **[Component | L18-L83]** · Inputs: `({
  currentIndex,
  totalStudents,
  onBack,
  onSwitchToClassic,
  onNavigate,
  isReadOnlyArchive = false,
}: SmartTrackingHeaderProps)` $\rightarrow$ Output: `auto`

### `src/features/tracking/components/StudentProfileBanner.tsx` — `[⚠️ REVIEW_SIZE: 508 lines > 300]`
- **المسؤولية:** بطاقة بيانات الطالب ومؤشرات المسار ومحدد الأسبوع الأكاديمي والتقويم المنبثق.
- **الصادرات والدوال (1):**
  - `StudentProfileBanner` **[Component | L64-L507]** · Inputs: `({
  student,
  studentPlan,
  trackInfo,
  effectiveLinesTarget,
  weeklyTotalTargetPages,
  compactCumulativeText,
  cumulativeDisplayText,
  currentActualWeek,
  selectedWeekNum,
  onSelectWeek,
  cycleWeeks,
  dateCycleContext,
  selectedDateIso,
  onSelectDateIso,
  isSelectedToday,
  isSelectedFuture,
  currentDateInfo,
  hasNewerDate,
  recordForSelectedDate,
  recordsByDateMap,
  showCalendarPicker,
  setShowCalendarPicker,
  calNavYear,
  setCalNavYear,
  calNavMonth,
  setCalNavMonth,
  onPrevCalMonth,
  onNextCalMonth,
  onGoToOlderDate,
  onGoToNewerDate,
  onGoToTodayDate,
  onExitEditMode,
  holidays = [],
}: StudentProfileBannerProps)` $\rightarrow$ Output: `auto`

### `src/features/tracking/hooks/useSmartTrackingSession.ts` — `[⚠️ REVIEW_SIZE: 1865 lines > 300]`
- **المسؤولية:** الخطاف الرئيسي لإدارة حالة ومنطق جلسة الرصد الذكي (الحفظ، التراكمي، المراجعة، التقويم، الاعتماد، والتعديل).
- **الصادرات والدوال (1):**
  - `useSmartTrackingSession` **[Hook | L68-L1864]** · Inputs: `({
  student,
  studentsList = [],
  onChangeStudent,
  onUpdateStudent,
  onBack,
  year,
  month,
  targetWeek,
  activeCycle = null,
  holidays = [],
  isReadOnlyArchive = false,
}: SmartTrackingSessionProps)` $\rightarrow$ Output: `auto`

### `src/features/tracking/index.ts` — `(13 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/features/tracking/services/smartTrackingService.ts` — `[⚠️ REVIEW_SIZE: 1370 lines > 300]`
- **المسؤولية:** خدمات نقية لحساب وبناء سجلات جلسة الرصد الذكي وتحديث بيانات الطالب والحضور
- **الصادرات والدوال (20):**
  - `GREGORIAN_MONTHS` **[Const | L45-L48]**
  - `ARABIC_DAYS_FULL` **[Const | L50-L50]**
  - `ARABIC_DAYS_SHORT` **[Const | L51-L51]**
  - `formatLocalDateIso` **[Function | L53-L55]** · Inputs: `(d: Date)` $\rightarrow$ Output: `string`
  - `isSmartTrackingOffDate` **[Function | L60-L72]** · Inputs: `(dateIso: string, holidays: HolidayEntry[], circleId: string)` $\rightarrow$ Output: `boolean` — Returns true if the given date (YYYY-MM-DD) is a weekend (Friday/Saturday) or a cycle/global holiday.
  - `resolveNearestWorkingDateIso` **[Function | L78-L108]** · Inputs: `(dateIso: string, holidays: HolidayEntry[], circleId: string)` $\rightarrow$ Output: `string` — Snaps a date (YYYY-MM-DD) to the nearest valid working day (skipping Fridays, Saturdays, and cycle holidays).
  - `stepWorkingDateIso` **[Function | L114-L145]** · Inputs: `(fromDateIso: string, direction: -1 | 1, holidays: HolidayEntry[], circleId: string)` $\rightarrow$ Output: `string` — Steps backward (-1) or forward (+1) from `fromDateIso` to the next working day,
  - `getDisplayDateInfo` **[Function | L147-L178]** · Inputs: `(dateInput: string | Date | undefined)` $\rightarrow$ Output: `DisplayDateInfo`
  - `resolveTrackBadgeInfo` **[Function | L180-L261]** · Inputs: `(studentPlan: StudentSmartPlan, circleTracks: TrackDefinition[])` $\rightarrow$ Output: `TrackBadgeInfo`
  - `resolveEffectiveLinesTarget` **[Function | L263-L285]** · Inputs: `(studentPlan: StudentSmartPlan, circleTracks: TrackDefinition[], circleSettings: CircleTrackingSettings)` $\rightarrow$ Output: `number`
  - `buildCompactCumulativeText` **[Function | L287-L298]** · Inputs: `(segment: CurriculumSegment)` $\rightarrow$ Output: `string`
  - `computeWeeklyConsolidatedReview` **[Function | L300-L507]** · Inputs: `(isOffDay: boolean, records: DailyProgressRecord[], selectedDateObj: Date, rawDayOfWeek: number, workingDays: number)` $\rightarrow$ Output: `auto`
  - `buildAutoAttendanceRecord` **[Function | L634-L675]** · Inputs: `(attendanceRecordsList: AttendanceRecord[], studentId: string, selectedDateIso: string, attendanceStatus: AttendanceSessionStatus, curYear: number, curMonth: number, nowIso: string, cycleContext: { cycleId?: string; cycleWeekNum?: number })` $\rightarrow$ Output: `{ newAttRecord: AttendanceRecord; nextList: AttendanceRecord[] }`
  - `ApproveSessionParams` **[Type/Interface | L677-L713]**
  - `buildApprovedSessionPayload` **[Function | L715-L837]** · Inputs: `(params: ApproveSessionParams)` $\rightarrow$ Output: `auto`
  - `EditSessionParams` **[Type/Interface | L839-L868]**
  - `buildEditedSessionPayload` **[Function | L870-L991]** · Inputs: `(params: EditSessionParams)` $\rightarrow$ Output: `auto`
  - `buildDeletedSessionPayload` **[Function | L993-L1056]** · Inputs: `(student: Student, recordForSelectedDate: DailyProgressRecord, selectedDateIso: string, selectedWeekNum: number, year: number, month: number, now: Date)` $\rightarrow$ Output: `Student`
  - `HistoricalDatePreview` **[Type/Interface | L1058-L1068]**
  - `resolveHistoricalDatePreview` **[Function | L1144-L1368]** · Inputs: `(params: { studentPlan: StudentSmartPlan; records: DailyProgressRecord[]; selectedDateIso: string; )` $\rightarrow$ Output: `HistoricalDatePreview` — On-demand (single-date) historical curriculum preview when the teacher clicks an

### `src/features/tracking/SmartTrackingSession.tsx` — `[⚠️ REVIEW_SIZE: 369 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `SmartTrackingSession` **[Component | L17-L368]** · Inputs: `(props: SmartTrackingSessionProps)` $\rightarrow$ Output: `auto`

### `src/features/tracking/types.ts` — `(65 lines)`
- **المسؤولية:** أنواع وواجهات جلسة الرصد الذكي (SmartTrackingSession) دون أي تغيير في عقود البيانات.
- **الصادرات والدوال (7):**
  - `SmartTrackingSessionProps` **[Type/Interface | L8-L21]**
  - `AttendanceSessionStatus` **[Type/Interface | L23-L23]**
  - `RecitationRating` **[Type/Interface | L24-L24]**
  - `MushafModalState` **[Type/Interface | L26-L41]**
  - `SessionToastMessage` **[Type/Interface | L43-L47]**
  - `TrackBadgeInfo` **[Type/Interface | L49-L54]**
  - `DisplayDateInfo` **[Type/Interface | L56-L64]**

## النطاق: `Client/Hooks`

### `src/hooks/useAcademicCycles.ts` — `[⚠️ REVIEW_SIZE: 453 lines > 300]`
- **المسؤولية:** خطاف إدارة الدورات الأكاديمية المستقلة، الإجازات (الجمعة والسبت + المجمع/الحلقات)، والإغلاق الآمن للدورة.
- **الصادرات والدوال (6):**
  - `UseAcademicCyclesOptions` **[Type/Interface | L59-L62]**
  - `CreateCycleInput` **[Type/Interface | L64-L72]**
  - `UpdateCycleInput` **[Type/Interface | L74-L81]**
  - `AddHolidayInput` **[Type/Interface | L83-L90]**
  - `CloseCyclePayload` **[Type/Interface | L92-L108]**
  - `useAcademicCycles` **[Hook | L110-L452]** · Inputs: `(options: UseAcademicCyclesOptions)` $\rightarrow$ Output: `auto`

### `src/hooks/useArchives.ts` — `(47 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `useArchives` **[Hook | L5-L46]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/hooks/useAttendance.ts` — `(239 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `UseAttendanceOptions` **[Type/Interface | L14-L19]**
  - `useAttendance` **[Hook | L21-L238]** · Inputs: `(options: UseAttendanceOptions)` $\rightarrow$ Output: `auto`

### `src/hooks/useChallenges.ts` — `(36 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `useChallenges` **[Hook | L5-L35]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/hooks/useCircles.ts` — `(46 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `useCircles` **[Hook | L6-L45]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/hooks/useComputedData.ts` — `(76 lines)`
- **المسؤولية:** Hook providing memoized entity maps, role-filtered collections, and O(1) attendance indexes.
- **الصادرات والدوال (1):**
  - `useComputedData` **[Hook | L21-L75]** · Inputs: `({
  students,
  circles,
  teachers,
  studentRecords,
  activeViewRole,
  currentUserId,
}: UseComputedDataParams)` $\rightarrow$ Output: `auto`

### `src/hooks/useExpenses.ts` — `(37 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `useExpenses` **[Hook | L5-L36]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/hooks/useLandingSettings.ts` — `(67 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `LandingSettings` **[Type/Interface | L4-L18]**
  - `useLandingSettings` **[Hook | L20-L66]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/hooks/usePermissions.ts` — `(78 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `PermissionsConfig` **[Type/Interface | L8-L11]**
  - `usePermissions` **[Hook | L13-L77]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/hooks/usePrivacyMode.ts` — `(145 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `updatePrivacySettingsInFirestore` **[Function | L15-L42]** · Inputs: `(settings: { enabled?: boolean; password?: string; duration?: string; })` $\rightarrow$ Output: `auto`
  - `usePrivacyMode` **[Hook | L44-L144]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/hooks/usePrograms.ts` — `(140 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `ProgramAdjustment` **[Type/Interface | L10-L22]**
  - `usePrograms` **[Hook | L24-L139]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/hooks/useSendingTracker.ts` — `(110 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (3):**
  - `QueueMessage` **[Type/Interface | L6-L19]**
  - `BatchStats` **[Type/Interface | L21-L32]**
  - `useSendingTracker` **[Hook | L34-L109]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/hooks/useSharedDB.ts` — `[⚠️ REVIEW_SIZE: 396 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `useSharedDB` **[Hook | L24-L395]** · Inputs: `(collection: string, defaultSamples: T[])` $\rightarrow$ Output: `auto`

### `src/hooks/useStudents.ts` — `[⚠️ REVIEW_SIZE: 418 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (2):**
  - `UseStudentsOptions` **[Type/Interface | L18-L21]**
  - `useStudents` **[Hook | L155-L417]** · Inputs: `(options: UseStudentsOptions)` $\rightarrow$ Output: `auto`

### `src/hooks/useTeacherAttendance.ts` — `(118 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `useTeacherAttendance` **[Hook | L12-L117]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/hooks/useTeachers.ts` — `(79 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `useTeachers` **[Hook | L24-L78]** · Inputs: `()` $\rightarrow$ Output: `auto`

## النطاق: `Client/Services`

### `src/services/academicCalendarSync.ts` — `(279 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (4):**
  - `AcademicSettings` **[Type/Interface | L14-L20]**
  - `saveAcademicSettings` **[Function | L34-L129]** · Inputs: `(settings: AcademicSettings)` $\rightarrow$ Output: `Promise<void>` — Saves academic calendar settings to both Local Server (Laptop) and Firebase Firestore (Cloud),
  - `loadAcademicSettings` **[Function | L134-L199]** · Inputs: `(targetComplexId: string | null)` $\rightarrow$ Output: `Promise<AcademicSettings | null>` — Loads academic settings from server or cloud on startup.
  - `subscribeToAcademicSettings` **[Function | L217-L278]** · Inputs: `(onUpdate: (settings: AcademicSettings) => void)` $\rightarrow$ Output: `() => void` — Subscribes to real-time changes from both Socket.IO (Local Server LAN) and Firestore (Cloud).

### `src/services/accessCodesService.ts` — `(144 lines)`
- **المسؤولية:** Service to generate and verify access codes for Complex joining
- **الصادرات والدوال (4):**
  - `AccessCodeItem` **[Type/Interface | L9-L17]**
  - `verifyAndConsumeAccessCode` **[Function | L19-L79]** · Inputs: `(complexCode: string, accessCode: string)` $\rightarrow$ Output: `Promise<{ success: boolean; error?: string; role?: string }>`
  - `generateAccessCode` **[Function | L81-L112]** · Inputs: `(complexCode: string, role: 'teacher' | 'supervisor' | 'device')` $\rightarrow$ Output: `Promise<AccessCodeItem>`
  - `getAccessCodes` **[Function | L114-L143]** · Inputs: `(complexCode: string)` $\rightarrow$ Output: `Promise<AccessCodeItem[]>`

### `src/services/cloudDirectSync.ts` — `(74 lines)`
- **المسؤولية:** Cloud Direct Sync and Error Handling Utilities
- **الصادرات والدوال (5):**
  - `handleFirestoreError` **[Function | L10-L12]** · Inputs: `(error: any, context: string)` $\rightarrow$ Output: `void`
  - `isFirestoreQuotaExceeded` **[Function | L14-L18]** · Inputs: `(error: any)` $\rightarrow$ Output: `boolean`
  - `isCloudWebMode` **[Function | L20-L23]** · Inputs: `()` $\rightarrow$ Output: `boolean`
  - `saveCollectionDirectToCloud` **[Function | L25-L61]** · Inputs: `(collectionName: string, items: any[], deletes: string[])` $\rightarrow$ Output: `Promise<boolean>`
  - `listenToCollectionDirectFromCloud` **[Function | L68-L73]** · Inputs: `(_collectionName: string, _callback: (items: T[]) => void)` $\rightarrow$ Output: `() => void` — Cloud direct realtime listener disabled permanently.

### `src/services/cloudSync.ts` — `[⚠️ REVIEW_SIZE: 924 lines > 300]`
- **المسؤولية:** Independent push for system settings, user accounts, and academic calendar
- **الصادرات والدوال (7):**
  - `pushSettings` **[Function | L104-L255]** · Inputs: `(force: boolean)` $\rightarrow$ Output: `Promise<boolean>` — Independent push for system settings, user accounts, and academic calendar
  - `pushToCloud` **[Function | L264-L441]** · Inputs: `(forcePushAll: boolean)` $\rightarrow$ Output: `Promise<boolean>` — 1. Ultra-Fast Dirty Queue Push (Delta Push)
  - `pullFromCloud` **[Function | L451-L734]** · Inputs: `(forceReplace: boolean, ignoreWatermark: boolean)` $\rightarrow$ Output: `auto` — 2. Delta Pull (Smart Download)
  - `performCloudSync` **[Function | L736-L738]** · Inputs: `()` $\rightarrow$ Output: `auto`
  - `countTombstonesToCleanup` **[Function | L745-L776]** · Inputs: `(days: number)` $\rightarrow$ Output: `Promise<{ count: number; breakdown: Record<string, number> }>` — 🔒 TASK 1 REQUIREMENT:
  - `cleanupTombstones` **[Function | L784-L829]** · Inputs: `(days: number)` $\rightarrow$ Output: `Promise<{ success: boolean; deletedCount: number }>` — 🔒 TASK 1 REQUIREMENT:
  - `forceUploadAllToFirebase` **[Function | L835-L923]** · Inputs: `()` $\rightarrow$ Output: `Promise<{ success: boolean; totalUploaded: number; collectionsCount: number }>` — Force uploads ALL existing local data across all collections, system settings,

### `src/services/dataProcessor.ts` — `(21 lines)`
- **المسؤولية:** Compatibility Facade for `src/services/dataProcessor.ts` -> `src/core/engines/data`
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/services/dirtyQueue.ts` — `(81 lines)`
- **المسؤولية:** Local Dirty Queue for End-of-Shift Cloud Batch Sync
- **الصادرات والدوال (6):**
  - `DirtyQueueItem` **[Type/Interface | L7-L13]** — Local Dirty Queue for End-of-Shift Cloud Batch Sync
  - `getDirtyQueue` **[Function | L17-L27]** · Inputs: `()` $\rightarrow$ Output: `DirtyQueueItem[]`
  - `saveDirtyQueue` **[Function | L29-L34]** · Inputs: `(queue: DirtyQueueItem[])` $\rightarrow$ Output: `void`
  - `markManyDirty` **[Function | L36-L63]** · Inputs: `(collectionName: string, items: (string | { id: string; op?: 'upsert' | 'delete' })[])` $\rightarrow$ Output: `void`
  - `removeDirtyItems` **[Function | L65-L76]** · Inputs: `(itemsToRemove: { coll?: string; collection?: string; id: string }[])` $\rightarrow$ Output: `void`
  - `initDirtyQueueFromLocalCache` **[Function | L78-L80]** · Inputs: `(_collections: string[])` $\rightarrow$ Output: `void`

### `src/services/offlineSyncQueue.ts` — `(205 lines)`
- **المسؤولية:** Offline Sync Queue & Anti-Reversion Persistence Engine
- **الصادرات والدوال (13):**
  - `OfflineMutation` **[Type/Interface | L9-L17]**
  - `getLocalCacheForCollection` **[Function | L60-L74]** · Inputs: `(collectionName: string)` $\rightarrow$ Output: `T[] | null`
  - `setLocalCacheForCollection` **[Function | L76-L90]** · Inputs: `(collectionName: string, items: T[])` $\rightarrow$ Output: `void`
  - `getPendingSyncQueue` **[Function | L92-L102]** · Inputs: `()` $\rightarrow$ Output: `OfflineMutation[]`
  - `savePendingSyncQueue` **[Function | L104-L114]** · Inputs: `(queue: OfflineMutation[])` $\rightarrow$ Output: `void`
  - `enqueuePendingMutation` **[Function | L116-L134]** · Inputs: `(collection: string, upserts: any[], deletes: string[])` $\rightarrow$ Output: `void`
  - `getPendingCountForCollection` **[Function | L136-L140]** · Inputs: `(collectionName: string)` $\rightarrow$ Output: `number`
  - `getPendingCount` **[Function | L142-L144]** · Inputs: `()` $\rightarrow$ Output: `number`
  - `processPendingSyncQueue` **[Function | L146-L186]** · Inputs: `()` $\rightarrow$ Output: `Promise<{ processed: number; remaining: number }>`
  - `getOfflineQueue` **[Function | L189-L191]** · Inputs: `()` $\rightarrow$ Output: `OfflineMutation[]`
  - `enqueueOfflineMutation` **[Function | L193-L195]** · Inputs: `(mutation: Omit<OfflineMutation, 'id' | 'timestamp'>)` $\rightarrow$ Output: `void`
  - `processOfflineQueue` **[Function | L197-L199]** · Inputs: `()` $\rightarrow$ Output: `Promise<{ processed: number; remaining: number }>`
  - `syncPendingLocalToFirestore` **[Function | L201-L204]** · Inputs: `()` $\rightarrow$ Output: `Promise<{ success: boolean; pushedCount: number; count: number }>`

## النطاق: `Core/Engines & Utils`

### `src/utils/adminPermissionsGuard.ts` — `(97 lines)`
- **المسؤولية:** حارس صلاحيات المشرف العام (admin): يضمن أن حساب المشرف العام الرئيسي
- **الصادرات والدوال (5):**
  - `GuardedUserLike` **[Type/Interface | L8-L15]**
  - `PermissionEntryLike` **[Type/Interface | L17-L21]**
  - `isProtectedGeneralSupervisorId` **[Function | L33-L36]** · Inputs: `(id: string | null)` $\rightarrow$ Output: `boolean` — يتحقق مما إذا كان المعرف يخص حساب المشرف العام المحمي.
  - `isProtectedGeneralSupervisor` **[Function | L42-L54]** · Inputs: `(user: GuardedUserLike | null)` $\rightarrow$ Output: `boolean` — يتحقق مما إذا كان الحساب يخص المشرف العام الرئيسي (`admin`) أو المالك/الأدمن الأعلى،
  - `sanitizePermissionsForGeneralSupervisor` **[Function | L60-L96]** · Inputs: `(permissions: T[], knownUsers: GuardedUserLike[])` $\rightarrow$ Output: `{ sanitized: T[]; changed: boolean; removedIds: string[] }` — ينقّي مصفوفة الصلاحيات من أي تخصيص فردي يستهدف حساب المشرف العام المحمي

### `src/utils/api.ts` — `(120 lines)`
- **المسؤولية:** 🔒 Safe Network Client wrapper to avoid altering read-only browser properties.
- **الصادرات والدوال (1):**
  - `apiFetch` **[Function | L9-L119]** · Inputs: `(input: RequestInfo | URL, init: RequestInit)` $\rightarrow$ Output: `Promise<Response>` — 🔒 Safe Network Client wrapper to avoid altering read-only browser properties.

### `src/utils/complexManager.ts` — `[⚠️ REVIEW_SIZE: 1063 lines > 300]`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (24):**
  - `DEFAULT_PLAN_FEATURES` **[Const | L12-L37]**
  - `STORAGE_KEY_EXPLICITLY_UNLINKED` **[Const | L51-L51]**
  - `getDeviceFingerprint` **[Function | L56-L80]** · Inputs: `()` $\rightarrow$ Output: `string` — Generates or retrieves a persistent, stable device fingerprint for this host machine.
  - `checkIfDeviceBanned` **[Function | L85-L111]** · Inputs: `(phone: string)` $\rightarrow$ Output: `Promise<{ banned: boolean; reason?: string }>` — Checks if the current device or phone number is in the blacklisted devices registry.
  - `getComplexId` **[Function | L116-L120]** · Inputs: `()` $\rightarrow$ Output: `string | null` — Retrieves the currently active complex ID.
  - `getComplexStatus` **[Function | L125-L133]** · Inputs: `()` $\rightarrow$ Output: `'active' | 'inactive' | 'pending_approval' | 'suspended'` — Retrieves the activation status of the complex.
  - `getComplexPlan` **[Function | L138-L143]** · Inputs: `()` $\rightarrow$ Output: `ComplexPlanTier` — Retrieves the current plan tier of the complex.
  - `getComplexFeatures` **[Function | L148-L158]** · Inputs: `()` $\rightarrow$ Output: `ComplexFeatures` — Retrieves the local features map for the complex.
  - `getSubscriptionExpiresAt` **[Function | L163-L166]** · Inputs: `()` $\rightarrow$ Output: `string | null` — Retrieves the subscription expiration date (ISO string YYYY-MM-DD).
  - `getComplexSuspensionReason` **[Function | L171-L174]** · Inputs: `()` $\rightarrow$ Output: `string | null` — Retrieves the suspension reason if complex is suspended.
  - `isSubscriptionActive` **[Function | L180-L230]** · Inputs: `()` $\rightarrow$ Output: `{ active: boolean; reason?: string; daysRemaining?: number }` — Checks whether the subscription is active and has not expired (runs completely OFFLINE).
  - `isComplexLinked` **[Function | L235-L239]** · Inputs: `()` $\rightarrow$ Output: `boolean` — Determines whether a complex has been linked / created on this device.
  - `isComplexActive` **[Function | L244-L248]** · Inputs: `()` $\rightarrow$ Output: `boolean` — Determines whether the complex has been properly activated with a unique code.
  - `generateUniqueComplexCode` **[Function | L253-L272]** · Inputs: `(prefix: string)` $\rightarrow$ Output: `string` — Generates an unbreakable, cryptographically unique collision-proof code for the complex.
  - `clearLocalComplexData` **[Function | L278-L315]** · Inputs: `()` $\rightarrow$ Output: `Promise<void>` — Wipes all local database collection files on the local server and cleans browser storage,
  - `submitComplexRegistrationRequest` **[Function | L320-L427]** · Inputs: `(req: ComplexRegistrationRequest)` $\rightarrow$ Output: `Promise<{ complexId: string; status: 'active' | 'pending_approval' }>` — Submits a new complex registration request to Firebase with status: 'pending_approval'.
  - `listenToComplexStatus` **[Function | L432-L495]** · Inputs: `(complexId: string, onUpdate: (complex: ComplexInfo) => void)` $\rightarrow$ Output: `() => void` — Listens for real-time changes to the complex's status (approvals, feature toggles, suspensions).
  - `activateComplex` **[Function | L500-L600]** · Inputs: `(code: string, siteName: string, options: { plan?: ComplexPlanTier; features?: ComplexFeatures; subscriptionExpiresAt?: string; })` $\rightarrow$ Output: `Promise<{ success: boolean; complexInfo: ComplexInfo }>` — Activates the site directly with a code and metadata.
  - `verifyAndConnectExistingComplex` **[Function | L605-L744]** · Inputs: `(code: string)` $\rightarrow$ Output: `Promise<{ success: boolean; name?: string; status?: string }>` — Verifies an existing complex code and connects this device to it directly (local-first when CLOUD_SYNC_ENABLED is false).
  - `checkComplexExists` **[Function | L749-L814]** · Inputs: `(code: string)` $\rightarrow$ Output: `Promise<{ success: boolean; name: string; status: string; plan?: string; supervisorName?: ` — Checks if a complex exists and is active. In local mode (!CLOUD_SYNC_ENABLED), resolves directly from local server/storage.
  - `verifyAndConnectWithAccessCode` **[Function | L819-L860]** · Inputs: `(complexCode: string, accessCode: string)` $\rightarrow$ Output: `Promise<{ success: boolean; name: string; status: string }>` — Connects this device to an existing complex. When CLOUD_SYNC_ENABLED is false, connects directly without requiring an access code.
  - `unlinkComplex` **[Function | L865-L906]** · Inputs: `()` $\rightarrow$ Output: `Promise<void>` — Disconnects / unlinks the current device from the complex and resets activation.
  - `syncComplexInfoFromServer` **[Function | L911-L1009]** · Inputs: `()` $\rightarrow$ Output: `Promise<string | null>` — Initializes and synchronizes complex ID on application bootstrap.
  - `syncComplexStats` **[Function | L1017-L1062]** · Inputs: `(complexId: string)` $\rightarrow$ Output: `Promise<{ studentsCount: number; teachersCount: number; circlesCount: number; supervisorsC` — Highly scalable stats synchronizer:

### `src/utils/date.ts` — `(22 lines)`
- **المسؤولية:** Compatibility Facade for `src/utils/date.ts` -> `src/core/engines/calendar`
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/utils/imageSecurity.ts` — `(157 lines)`
- **المسؤولية:** Utility for validating and sanitizing uploaded image files.
- **الصادرات والدوال (2):**
  - `ALLOWED_IMAGE_TYPES` **[Const | L7-L15]** — Utility for validating and sanitizing uploaded image files.
  - `validateAndProcessImageFile` **[Function | L17-L156]** · Inputs: `(file: File)` $\rightarrow$ Output: `Promise<string>`

### `src/utils/localAuth.ts` — `(87 lines)`
- **المسؤولية:** Local Authentication and Server Configuration Utilities
- **الصادرات والدوال (3):**
  - `getStoredServerUrl` **[Function | L7-L27]** · Inputs: `()` $\rightarrow$ Output: `string`
  - `setStoredServerUrl` **[Function | L29-L41]** · Inputs: `(url: string)` $\rightarrow$ Output: `void`
  - `attemptLocalLogin` **[Function | L43-L86]** · Inputs: `(username: string, password: string)` $\rightarrow$ Output: `any`

### `src/utils/phone.ts` — `(17 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `formatWhatsAppLink` **[Function | L1-L16]** · Inputs: `(phone: string | undefined | null, message: string)` $\rightarrow$ Output: `auto`

### `src/utils/quranLinesEngine.ts` — `(32 lines)`
- **المسؤولية:** Compatibility Facade for `src/utils/quranLinesEngine.ts` -> `src/core/engines/quran`
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/utils/scoringEngine.ts` — `(47 lines)`
- **المسؤولية:** Compatibility Facade for `src/utils/scoringEngine.ts` -> `src/core/engines/scoring`
- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*

### `src/utils/seed100.ts` — `(271 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (1):**
  - `seed100Students` **[Function | L4-L270]** · Inputs: `()` $\rightarrow$ Output: `auto`

### `src/utils/versionManager.ts` — `(180 lines)`
- **المسؤولية:** وحدة برمجية ضمن منصة تحبير
- **الصادرات والدوال (12):**
  - `CURRENT_APP_VERSION` **[Const | L11-L11]**
  - `MAX_OFFLINE_GRACE_DAYS` **[Const | L12-L12]**
  - `STORAGE_KEY_LAST_HEARTBEAT` **[Const | L14-L14]**
  - `STORAGE_KEY_CACHED_LATEST_VERSION` **[Const | L15-L15]**
  - `STORAGE_KEY_CACHED_MIN_VERSION` **[Const | L16-L16]**
  - `STORAGE_KEY_CACHED_UPDATE_NOTES` **[Const | L17-L17]**
  - `STORAGE_KEY_CACHED_RELEASE_URL` **[Const | L18-L18]**
  - `VersionCheckResult` **[Type/Interface | L20-L31]**
  - `compareVersions` **[Function | L36-L48]** · Inputs: `(v1: string, v2: string)` $\rightarrow$ Output: `number` — Semver compare: returns 1 if v1 > v2, -1 if v1 < v2, 0 if equal
  - `getLastHeartbeatTime` **[Function | L53-L64]** · Inputs: `()` $\rightarrow$ Output: `number` — Gets the timestamp of the last successful online heartbeat check
  - `recordHeartbeatSuccess` **[Function | L69-L73]** · Inputs: `()` $\rightarrow$ Output: `void` — Records a fresh successful heartbeat timestamp
  - `verifyAppVersionAndHeartbeat` **[Function | L78-L179]** · Inputs: `()` $\rightarrow$ Output: `Promise<VersionCheckResult>` — Performs full version verification and heartbeat checking against Firebase & Server/GitHub

### `src/utils/webPushClient.ts` — `(265 lines)`
- **المسؤولية:** أداة العميل لتسجيل اشتراك Web Push ومزامنة حالة كتم إشعارات الجوال في الخلفية والعداد الأحمر على أيقونة التطبيق.
- **الصادرات والدوال (9):**
  - `WebPushSyncStatus` **[Type/Interface | L8-L15]**
  - `WebPushSyncResult` **[Type/Interface | L17-L20]**
  - `getOrCreatePushDeviceId` **[Function | L27-L43]** · Inputs: `()` $\rightarrow$ Output: `string` — يعيد معرّفاً فريداً للجهاز/المتصفح الحالي حتى تصل إشعارات الخلفية لجوال المستخدم حتى لو أرسل من نفس الحساب على جهاز آخر.
  - `syncAppIconBadge` **[Function | L48-L60]** · Inputs: `(unreadCount: number)` $\rightarrow$ Output: `Promise<void>` — يحدّث الرقم الأحمر (App Icon Badge) على أيقونة التطبيق الخارجية في شاشة الآيفون والأندرويد والكمبيوتر.
  - `isIosBrowserWithoutStandalone` **[Function | L62-L71]** · Inputs: `()` $\rightarrow$ Output: `boolean`
  - `isWebPushSupported` **[Function | L73-L81]** · Inputs: `()` $\rightarrow$ Output: `boolean`
  - `getNotificationPermissionState` **[Function | L83-L86]** · Inputs: `()` $\rightarrow$ Output: `NotificationPermission | 'unsupported'`
  - `syncPushSubscription` **[Function | L137-L224]** · Inputs: `(params: { userId: string; username?: string; role: 'teacher' | 'supervisor' | 'admin'; muted: bool)` $\rightarrow$ Output: `Promise<WebPushSyncResult>` — يزامن اشتراك Web Push للجهاز الحالي مع الخادم ويطلب إذن الإشعارات عند الحاجة.
  - `setServerPushMuted` **[Function | L229-L264]** · Inputs: `(params: { userId: string; muted: boolean; })` $\rightarrow$ Output: `Promise<boolean>` — يحدّث حالة كتم إشعارات الجوال الخلفية على الخادم مباشرة عند الضغط على زر الصوت.
