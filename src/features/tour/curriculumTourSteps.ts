import { TourMode, TourStepId } from './tourConfig';
import {
  SpotlightStepPresentation,
  findFirstVisibleElement,
} from './components/SpotlightCoachmarkLayer';

export interface CurriculumTourStepResolution {
  presentation: SpotlightStepPresentation;
  onPrimaryAction?: () => void;
  onTargetUnavailable?: () => void;
}

export interface CurriculumTourStepContext {
  mode: TourMode;
  canSwitchCurriculumStudent: boolean;
  setStep: (next: TourStepId) => void;
}

/**
 * Dispatches an accordion open/close request to StudentSmartSetup during the guided tour.
 */
export function openCurriculumSectionForTour(
  section: 'track' | 'memorization' | 'cumulative' | 'review' | null
): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('sms-tour-curriculum-section', {
      detail: { section },
    })
  );
}

/**
 * Checks whether a given step belongs to the detailed Curriculum Setup walkthrough.
 */
export function isCurriculumWalkthroughStep(step: TourStepId): boolean {
  return (
    step === 'curriculum_update_banner' ||
    step === 'closing_curriculum_intro' ||
    step === 'closing_curriculum_create' ||
    step === 'closing_curriculum_sections' ||
    step === 'closing_curriculum_open_mem' ||
    step === 'closing_curriculum_toggle' ||
    step === 'closing_curriculum_mem_dir' ||
    step === 'closing_curriculum_mem_surah' ||
    step === 'closing_curriculum_mem_ayah' ||
    step === 'closing_curriculum_mem_unit' ||
    step === 'closing_curriculum_mem_amount' ||
    step === 'closing_curriculum_cum_dir' ||
    step === 'closing_curriculum_cum_surah' ||
    step === 'closing_curriculum_cum_ayah' ||
    step === 'closing_curriculum_cum_unit' ||
    step === 'closing_curriculum_cum_amount' ||
    step === 'closing_curriculum_rev_track' ||
    step === 'closing_curriculum_rev_dir' ||
    step === 'closing_curriculum_rev_start' ||
    step === 'closing_curriculum_arrows' ||
    step === 'closing_curriculum_ready'
  );
}

function stageLabel(mode: TourMode, sectionNum: string): string {
  return mode === 'curriculum_only' ? sectionNum : '٥ / ٥';
}

/**
 * Resolves the spotlight presentation and transitions for all Curriculum Setup walkthrough steps.
 * Reused identically both inside the main Tahbeer Release Tour (Stage 5) and in standalone mode.
 */
export function resolveCurriculumTourStep(
  step: TourStepId,
  ctx: CurriculumTourStepContext
): CurriculumTourStepResolution | null {
  const { mode, canSwitchCurriculumStudent, setStep } = ctx;

  const enterAfterIntro = () => {
    if (findFirstVisibleElement(['[data-tour="curriculum-create-btn"]'])) {
      setStep('closing_curriculum_create');
      return;
    }
    openCurriculumSectionForTour(null);
    setStep('closing_curriculum_sections');
  };

  const openMemorizationAndContinue = () => {
    openCurriculumSectionForTour('memorization');
    setStep('closing_curriculum_toggle');
  };

  const openCumulativeAndContinue = () => {
    openCurriculumSectionForTour('cumulative');
    setStep('closing_curriculum_cum_dir');
  };

  const openReviewAndContinue = () => {
    openCurriculumSectionForTour('review');
    setStep('closing_curriculum_rev_track');
  };

  const finishSectionsToArrows = () => {
    openCurriculumSectionForTour(null);
    setStep('closing_curriculum_arrows');
  };

  switch (step) {
    case 'closing_curriculum_intro':
      return {
        presentation: {
          stepKey: 'closing_curriculum_intro',
          selectors: [],
          noSpotlight: true,
          message:
            'أهلاً بك في «إعداد المقررات» — هنا نضبط مقررات الطالب الثلاثة (الحفظ، التراكمي، المراجعة) ليعمل الرصد الذكي بدقة وتلقائية.',
          subtext:
            'جولة سريعة وواضحة تشرح لك كل قسم خطوة بخطوة مع مثال عملي.',
          allowTargetClick: false,
          primaryActionLabel: 'ابدأ شرح المقررات',
          stageIndicator: stageLabel(mode, '١ / ٤'),
        },
        onPrimaryAction: enterAfterIntro,
      };

    case 'closing_curriculum_create':
      return {
        presentation: {
          stepKey: 'closing_curriculum_create',
          selectors: ['[data-tour="curriculum-create-btn"]'],
          message:
            'هذا الطالب ليس له مقرر مخصص بعد — اضغط على «إنشاء مقرر للطالب» لتظهر لك المقررات الثلاثة وتبدأ بتجهيزها.',
          allowTargetClick: true,
          zoomTarget: true,
          clickHint: 'اضغط على «إنشاء مقرر للطالب» للمتابعة',
          stageIndicator: stageLabel(mode, '١ / ٤'),
          spotlightPadding: 8,
        },
        onTargetUnavailable: () => {
          openCurriculumSectionForTour(null);
          setStep('closing_curriculum_sections');
        },
      };

    case 'closing_curriculum_sections':
      return {
        presentation: {
          stepKey: 'closing_curriculum_sections',
          selectors: ['[data-tour="curriculum-tracks-sections"]'],
          message:
            'هذه هي أنواع المقررات الثلاثة للطالب: «الحفظ الجديد»، و«التراكمي والتثبيت»، و«المراجعة القديمة».',
          subtext:
            'سنفتحها معك قسماً تلو الآخر لنشرح كل خيار فيها بوضوح.',
          allowTargetClick: false,
          emphasizeTarget: true,
          primaryActionLabel: 'متابعة',
          stageIndicator: stageLabel(mode, '١ / ٤'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('closing_curriculum_open_mem'),
        onTargetUnavailable: () => setStep('closing_curriculum_arrows'),
      };

    case 'closing_curriculum_open_mem':
      return {
        presentation: {
          stepKey: 'closing_curriculum_open_mem',
          selectors: ['[data-tour="curriculum-mem-header"]'],
          message:
            'لنبدأ بقسم «إعداد مقرر الحفظ» — اضغط عليه لفتحه والتعرّف على إعداداته.',
          allowTargetClick: true,
          clickHint: 'اضغط على قسم «إعداد مقرر الحفظ» أو زر المتابعة',
          primaryActionLabel: 'افتحه وتابع',
          stageIndicator: stageLabel(mode, '١ / ٤ · الحفظ'),
          spotlightPadding: 8,
        },
        onPrimaryAction: openMemorizationAndContinue,
        onTargetUnavailable: openMemorizationAndContinue,
      };

    case 'closing_curriculum_toggle':
      return {
        presentation: {
          stepKey: 'closing_curriculum_toggle',
          selectors: ['[data-tour="curriculum-track-toggle"]'],
          message:
            'من زر «مفعّل / معطّل» تتحكم بتفعيل هذا المقرر أو إيقافه للطالب (مثل طالب مراجعة فقط بدون حفظ جديد).',
          subtext:
            'نفس زر التفعيل موجود أيضاً في قسمي التراكمي والمراجعة القديمة.',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '١ / ٤ · الحفظ'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('closing_curriculum_mem_dir'),
        onTargetUnavailable: () => setStep('closing_curriculum_mem_dir'),
      };

    case 'closing_curriculum_mem_dir':
      return {
        presentation: {
          stepKey: 'closing_curriculum_mem_dir',
          selectors: ['[data-tour="curriculum-mem-direction"]'],
          message:
            'من هنا تحدّد اتجاه الحفظ: «تصاعدي» (من الفاتحة إلى الناس) أو «تنازلي» (من الناس إلى الفاتحة).',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '١ / ٤ · الحفظ'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('closing_curriculum_mem_surah'),
        onTargetUnavailable: () => setStep('closing_curriculum_mem_surah'),
      };

    case 'closing_curriculum_mem_surah':
      return {
        presentation: {
          stepKey: 'closing_curriculum_mem_surah',
          selectors: ['[data-tour="curriculum-mem-surah"]'],
          message:
            'اختر من هنا السورة الحالية التي يقف عندها الطالب وسيسمّع منها مقرر الحفظ الجديد.',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '١ / ٤ · الحفظ'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('closing_curriculum_mem_ayah'),
        onTargetUnavailable: () => setStep('closing_curriculum_mem_ayah'),
      };

    case 'closing_curriculum_mem_ayah':
      return {
        presentation: {
          stepKey: 'closing_curriculum_mem_ayah',
          selectors: ['[data-tour="curriculum-mem-ayah"]'],
          message:
            'في خانة «من آية» ضع رقم الآية التي سيبدأ منها الطالب تسميعه القادم، والنظام يحسب النهاية تلقائياً حسب المقدار.',
          subtext:
            'مثال: إذا كان مقرر الطالب الحالي من الآية 5 إلى 20، فضع هنا الرقم (5) فقط.',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '١ / ٤ · الحفظ'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('closing_curriculum_mem_unit'),
        onTargetUnavailable: () => setStep('closing_curriculum_mem_unit'),
      };

    case 'closing_curriculum_mem_unit':
      return {
        presentation: {
          stepKey: 'closing_curriculum_mem_unit',
          selectors: ['[data-tour="curriculum-mem-unit"]'],
          message:
            'من هنا تختار طريقة حساب المقدار اليومي للحفظ: سواء بـ«الأوجه» أو بـ«الأسطر».',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '١ / ٤ · الحفظ'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('closing_curriculum_mem_amount'),
        onTargetUnavailable: () => setStep('closing_curriculum_mem_amount'),
      };

    case 'closing_curriculum_mem_amount':
      return {
        presentation: {
          stepKey: 'closing_curriculum_mem_amount',
          selectors: ['[data-tour="curriculum-mem-amount"]'],
          message:
            'وهنا تكتب مقدار الحفظ اليومي للطالب (مثل: 1 وجه أو 0.5 وجه أو عدد الأسطر) ليبني المحرك مقرر اليوم تلقائياً.',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'القسم التالي: التراكمي',
          stageIndicator: stageLabel(mode, '١ / ٤ · الحفظ'),
          spotlightPadding: 8,
        },
        onPrimaryAction: openCumulativeAndContinue,
        onTargetUnavailable: openCumulativeAndContinue,
      };

    case 'closing_curriculum_cum_dir':
      return {
        presentation: {
          stepKey: 'closing_curriculum_cum_dir',
          selectors: ['[data-tour="curriculum-cum-direction"]'],
          message:
            'الآن نحن في قسم «التراكمي والتثبيت» — من هنا تحدّد اتجاه التراكمي: «تصاعدي» أو «تنازلي».',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '٢ / ٤ · التراكمي'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('closing_curriculum_cum_surah'),
        onTargetUnavailable: () => setStep('closing_curriculum_cum_surah'),
      };

    case 'closing_curriculum_cum_surah':
      return {
        presentation: {
          stepKey: 'closing_curriculum_cum_surah',
          selectors: ['[data-tour="curriculum-cum-surah"]'],
          message:
            'اختر السورة التي وصل لها الطالب في التراكمي، والمحرك يكتشف بداية الحزب تلقائياً دون أن تبحث عنها بنفسك.',
          subtext:
            'مثال: عند اختيار سورة المعارج (تنازلياً)، يبدأ التراكمي تلقائياً من أول الحزب (سورة نوح آية 1).',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '٢ / ٤ · التراكمي'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('closing_curriculum_cum_ayah'),
        onTargetUnavailable: () => setStep('closing_curriculum_cum_ayah'),
      };

    case 'closing_curriculum_cum_ayah':
      return {
        presentation: {
          stepKey: 'closing_curriculum_cum_ayah',
          selectors: ['[data-tour="curriculum-cum-ayah"]'],
          message:
            'بنفس فكرة الحفظ تماماً: ضع هنا الآية التي سيبدأ الطالب تسميعها في مقرره القادم، وتلقائياً يحسب النظام نهاية المقرر من المقدار.',
          subtext:
            'تبدأ القراءة التراكمية من أول الحزب وتنتهي عند (الآية التي وضعتها هنا + مقدار اليوم اليومي).',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '٢ / ٤ · التراكمي'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('closing_curriculum_cum_unit'),
        onTargetUnavailable: () => setStep('closing_curriculum_cum_unit'),
      };

    case 'closing_curriculum_cum_unit':
      return {
        presentation: {
          stepKey: 'closing_curriculum_cum_unit',
          selectors: ['[data-tour="curriculum-cum-unit"]'],
          message:
            'ونفس الفكرة هنا أيضاً: اختر هل تحسب مقدار التراكمي اليومي بـ«الأوجه» أم بـ«الأسطر».',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '٢ / ٤ · التراكمي'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('closing_curriculum_cum_amount'),
        onTargetUnavailable: () => setStep('closing_curriculum_cum_amount'),
      };

    case 'closing_curriculum_cum_amount':
      return {
        presentation: {
          stepKey: 'closing_curriculum_cum_amount',
          selectors: ['[data-tour="curriculum-cum-amount"]'],
          message:
            'وهنا تكتب مقدار الزيادة اليومية في التراكمي (بالأوجه أو بالأسطر) ليحسب النظام نهاية المقرر تلقائياً.',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'القسم التالي: المراجعة القديمة',
          stageIndicator: stageLabel(mode, '٢ / ٤ · التراكمي'),
          spotlightPadding: 8,
        },
        onPrimaryAction: openReviewAndContinue,
        onTargetUnavailable: openReviewAndContinue,
      };

    case 'closing_curriculum_rev_track':
      return {
        presentation: {
          stepKey: 'closing_curriculum_rev_track',
          selectors: ['[data-tour="curriculum-rev-track"]'],
          message:
            'أخيراً قسم «المراجعة القديمة» — اختر مسار المراجعة اليومي: إما «مسار حزب / نصف جزء (10 أوجه)» أو «مسار جزء كامل (20 وجهاً)».',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '٣ / ٤ · المراجعة'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('closing_curriculum_rev_dir'),
        onTargetUnavailable: () => setStep('closing_curriculum_rev_dir'),
      };

    case 'closing_curriculum_rev_dir':
      return {
        presentation: {
          stepKey: 'closing_curriculum_rev_dir',
          selectors: ['[data-tour="curriculum-rev-direction"]'],
          message:
            'من هنا تحدّد «اتجاه دوران المراجعة»: تصاعدياً (من الفاتحة للناس) أو تنازلياً (من الناس للفاتحة).',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '٣ / ٤ · المراجعة'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('closing_curriculum_rev_start'),
        onTargetUnavailable: () => setStep('closing_curriculum_rev_start'),
      };

    case 'closing_curriculum_rev_start':
      return {
        presentation: {
          stepKey: 'closing_curriculum_rev_start',
          selectors: ['[data-tour="curriculum-rev-start"]'],
          message:
            'وفي «نقطة بداية الدوران» اختر المراجعة (الحزب أو الجزء) التي سيبدأ منها الطالب دورته الآن.',
          subtext:
            'تظهر هنا تلقائياً الأحزاب المفعّلة السابقة لموضع التراكمي فقط، وبعد اختيارها لا تنسَ الضغط على «حفظ المقرر».',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'متابعة',
          stageIndicator: stageLabel(mode, '٣ / ٤ · المراجعة'),
          spotlightPadding: 8,
        },
        onPrimaryAction: finishSectionsToArrows,
        onTargetUnavailable: finishSectionsToArrows,
      };

    case 'closing_curriculum_arrows':
      return {
        presentation: {
          stepKey: 'closing_curriculum_arrows',
          selectors: ['[data-tour="curriculum-first-student-selector"]'],
          message:
            'ومن هنا تتنقّل بين طلابك بسرعة بالأسهم («التالي» و«السابق») لإعداد مقرراتهم واحداً تلو الآخر.',
          allowTargetClick: canSwitchCurriculumStudent,
          zoomTarget: true,
          clickHint: canSwitchCurriculumStudent
            ? 'جرّب اضغط على سهم «التالي» للانتقال لطالب آخر'
            : undefined,
          primaryActionLabel: canSwitchCurriculumStudent ? undefined : 'متابعة',
          stageIndicator: stageLabel(mode, '٤ / ٤'),
          spotlightPadding: 8,
        },
        onPrimaryAction: canSwitchCurriculumStudent
          ? undefined
          : () => setStep('closing_curriculum_ready'),
        onTargetUnavailable: () => setStep('closing_curriculum_ready'),
      };

    case 'closing_curriculum_ready':
      return {
        presentation: {
          stepKey: 'closing_curriculum_ready',
          selectors: [
            '[data-tour="curriculum-save-btn"]',
            '[data-tour="curriculum-quick-setup-card"]',
            '[data-tour="curriculum-first-student-selector"]',
          ],
          message:
            'ممتاز! بعد ضبط المقرر اضغط «حفظ المقرر» لينعكس فوراً في المتابعة والرصد الذكي — ابدأ الآن بالتجهيز!',
          allowTargetClick: false,
          emphasizeTarget: true,
          primaryActionLabel: 'ابدأ الآن',
          stageIndicator: stageLabel(mode, '٤ / ٤'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('closing_star_outro'),
        onTargetUnavailable: () => setStep('closing_star_outro'),
      };

    default:
      return null;
  }
}
