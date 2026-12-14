import { TourMode, TourStepId } from './tourConfig';
import { SpotlightStepPresentation } from './components/SpotlightCoachmarkLayer';

export interface MushafTourStepResolution {
  presentation: SpotlightStepPresentation;
  onPrimaryAction?: () => void;
  onTargetUnavailable?: () => void;
}

export interface MushafTourStepContext {
  mode: TourMode;
  setStep: (next: TourStepId) => void;
}

/**
 * Dispatches an event to open the best available Interactive Mushaf track during the tour.
 */
export function openMushafForTour(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('sms-tour-open-mushaf'));
}

/**
 * Dispatches an event to close the Interactive Mushaf & AyahNoteSheet cleanly.
 */
export function closeMushafForTour(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('sms-tour-close-mushaf'));
}

/**
 * Dispatches an event asking InteractiveMushafModal to open AyahNoteSheet on a representative ayah.
 */
export function selectDemoAyahForTour(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('sms-tour-mushaf-select-demo-ayah'));
}

/**
 * Dispatches an event asking AyahNoteSheet to trigger its save handler during the tour.
 */
export function triggerSaveAyahNoteForTour(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('sms-tour-mushaf-trigger-save'));
}

/**
 * Checks whether a given step belongs to the Smart Tracking Interactive Mushaf walkthrough.
 */
export function isMushafWalkthroughStep(step: TourStepId): boolean {
  return (
    step === 'mushaf_update_banner' ||
    step === 'smart_mushaf_eye' ||
    step === 'smart_mushaf_header' ||
    step === 'smart_mushaf_theme' ||
    step === 'smart_mushaf_footer' ||
    step === 'smart_mushaf_canvas' ||
    step === 'smart_mushaf_tap_ayah' ||
    step === 'smart_mushaf_ayah_range' ||
    step === 'smart_mushaf_ayah_types' ||
    step === 'smart_mushaf_ayah_words' ||
    step === 'smart_mushaf_ayah_comment' ||
    step === 'smart_mushaf_ayah_save' ||
    step === 'smart_mushaf_ayah_saved_list'
  );
}

function stageLabel(mode: TourMode, sectionNum: string): string {
  return mode === 'mushaf_only' ? sectionNum : '٣ / ٥ · المصحف';
}

/**
 * Resolves the spotlight presentation and transitions for all Interactive Mushaf walkthrough steps.
 * Reused identically both inside the main Tahbeer Release Tour (Stage 3) and in standalone update mode.
 */
export function resolveMushafTourStep(
  step: TourStepId,
  ctx: MushafTourStepContext,
): MushafTourStepResolution | null {
  const { mode, setStep } = ctx;

  const finishMushafWalkthrough = () => {
    closeMushafForTour();
    if (mode === 'mushaf_only') {
      setStep('closing_star_outro');
    } else {
      setStep('smart_approve_btn');
    }
  };

  switch (step) {
    case 'smart_mushaf_eye':
      return {
        presentation: {
          stepKey: 'smart_mushaf_eye',
          selectors: [
            '[data-tour="smart-mem-mushaf-eye"]',
            '[data-tour="smart-mushaf-eye-fallback"]',
          ],
          scrollContainerSelector: '[data-tour="smart-tracking-scroll"]',
          message:
            'وقبل ما نعتمد الجلسة… من أيقونة «العين» هذه تفتح المصحف التفاعلي لمعاينة مقرر الطالب أثناء التسميع.',
          subtext:
            'اضغط على أيقونة العين الآن لنستعرض المصحف التفاعلي وميزاته خطوة بخطوة.',
          allowTargetClick: true,
          zoomTarget: true,
          clickHint: 'اضغط على أيقونة العين لفتح المصحف التفاعلي',
          primaryActionLabel: 'افتح المصحف وتابع',
          stageIndicator: stageLabel(mode, '١ / ٣'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => {
          openMushafForTour();
          setStep('smart_mushaf_header');
        },
        onTargetUnavailable: () => {
          openMushafForTour();
          setStep('smart_mushaf_header');
        },
      };

    case 'smart_mushaf_header':
      return {
        presentation: {
          stepKey: 'smart_mushaf_header',
          selectors: ['[data-tour="mushaf-modal-header"]'],
          message:
            'هذا الشريط العلوي للمصحف التفاعلي: يعرض اسم الطالب والمسار الحالي، وعداد أخطاء اليوم، وأزرار تكبير وتصغير الخط والإغلاق.',
          allowTargetClick: false,
          emphasizeTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '١ / ٣'),
          spotlightPadding: 6,
        },
        onPrimaryAction: () => setStep('smart_mushaf_theme'),
        onTargetUnavailable: () => setStep('smart_mushaf_theme'),
      };

    case 'smart_mushaf_theme':
      return {
        presentation: {
          stepKey: 'smart_mushaf_theme',
          selectors: ['[data-tour="mushaf-theme-switcher"]'],
          message:
            'ومن هنا تغيّر لون وخلفية المصحف بما يريح عينك أثناء التسميع: «ورقي» الدافئ، أو «فاتح»، أو «داكن».',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '١ / ٣'),
          spotlightPadding: 6,
        },
        onPrimaryAction: () => setStep('smart_mushaf_footer'),
        onTargetUnavailable: () => setStep('smart_mushaf_footer'),
      };

    case 'smart_mushaf_footer':
      return {
        presentation: {
          stepKey: 'smart_mushaf_footer',
          selectors: ['[data-tour="mushaf-modal-footer"]'],
          message:
            'وفي الشريط السفلي تتنقّل بسرعة بين صفحات المصحف بـ«السابقة» و«التالية»، أو بكتابة رقم الصفحة، أو بالانتقال السريع لأي سورة.',
          subtext:
            'وإذا كان مقرر الطالب يمتد لأكثر من صفحة يظهر لك زر «وجه عشوائي» للاختبار السريع.',
          allowTargetClick: false,
          emphasizeTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '١ / ٣'),
          spotlightPadding: 6,
        },
        onPrimaryAction: () => setStep('smart_mushaf_canvas'),
        onTargetUnavailable: () => setStep('smart_mushaf_canvas'),
      };

    case 'smart_mushaf_canvas':
      return {
        presentation: {
          stepKey: 'smart_mushaf_canvas',
          selectors: ['[data-tour="mushaf-page-canvas"]'],
          scrollContainerSelector: '[data-tour="mushaf-page-scroll"]',
          message:
            'وهنا تظهر صفحة المصحف أمامك وفيها مقرر الطالب بوضوح — التحديد الأخضر وعلامتا «بداية المقرر» و«نهاية المقرر» توضّحان بدقة من أين يبدأ الطالب وأين ينتهي.',
          allowTargetClick: false,
          emphasizeTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '٢ / ٣'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('smart_mushaf_tap_ayah'),
        onTargetUnavailable: finishMushafWalkthrough,
      };

    case 'smart_mushaf_tap_ayah':
      return {
        presentation: {
          stepKey: 'smart_mushaf_tap_ayah',
          selectors: ['[data-tour="mushaf-page-canvas"]'],
          scrollContainerSelector: '[data-tour="mushaf-page-scroll"]',
          message:
            'اضغط الآن على أي آية في الصفحة لتجربة تعديل المقدار أو رصد الأخطاء والملاحظات عليها مباشرة.',
          allowTargetClick: true,
          clickHint: 'اضغط على أي آية داخل المصحف للمتابعة',
          primaryActionLabel: 'افتح مثال آية وتابع',
          stageIndicator: stageLabel(mode, '٢ / ٣'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => {
          selectDemoAyahForTour();
          setStep('smart_mushaf_ayah_range');
        },
        onTargetUnavailable: finishMushafWalkthrough,
      };

    case 'smart_mushaf_ayah_range':
      return {
        presentation: {
          stepKey: 'smart_mushaf_ayah_range',
          selectors: [
            '[data-tour="ayah-sheet-range-adjust"]',
            '[data-tour="ayah-sheet-ayah-text"]',
          ],
          scrollContainerSelector: '[data-tour="ayah-sheet-body"]',
          message:
            'من هنا تقدر تقلّص أو تزيد مقدار الطالب مباشرة بالضغط على الآية التي وقف عندها، ويتحدّث مقرر الجلسة تلقائياً.',
          subtext:
            'إذا ضغطت على آية داخل المقرر يمكنك إيقاف التسميع عندها، وإذا ضغطت على آية بعد المقرر يمكنك تمديد المقدار إليها.',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '٣ / ٣'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('smart_mushaf_ayah_types'),
        onTargetUnavailable: () => setStep('smart_mushaf_ayah_types'),
      };

    case 'smart_mushaf_ayah_types':
      return {
        presentation: {
          stepKey: 'smart_mushaf_ayah_types',
          selectors: ['[data-tour="ayah-sheet-note-types"]'],
          scrollContainerSelector: '[data-tour="ayah-sheet-body"]',
          message:
            'عند رصد ملاحظة على الآية، اختر أولاً النوع: «خطأ» أو «تردد» أو «تنبيه».',
          subtext:
            'مهم: خيار «خطأ» فقط هو الذي يُحسب في عدّاد الأخطاء والدرجة، أما «تردد» و«تنبيه» فهي للعرض فقط في مصحف الطالب ولا يُخصم منها شيء.',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '٣ / ٣'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('smart_mushaf_ayah_words'),
        onTargetUnavailable: () => setStep('smart_mushaf_ayah_words'),
      };

    case 'smart_mushaf_ayah_words':
      return {
        presentation: {
          stepKey: 'smart_mushaf_ayah_words',
          selectors: ['[data-tour="ayah-sheet-words"]'],
          scrollContainerSelector: '[data-tour="ayah-sheet-body"]',
          message:
            'بعد اختيار النوع، تقدر تحدّد الكلمات التي أخطأ أو تردّد فيها الطالب بدقة بضغطة على كل كلمة، أو تتركها بدون تحديد لتُسجّل على كامل الآية.',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '٣ / ٣'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('smart_mushaf_ayah_comment'),
        onTargetUnavailable: () => setStep('smart_mushaf_ayah_comment'),
      };

    case 'smart_mushaf_ayah_comment':
      return {
        presentation: {
          stepKey: 'smart_mushaf_ayah_comment',
          selectors: ['[data-tour="ayah-sheet-comment"]'],
          scrollContainerSelector: '[data-tour="ayah-sheet-body"]',
          message:
            'وهنا تقدر تكتب ملاحظة اختيارية للطالب (مثل تنبيه للتشكيل أو موضع متشابه) لتبقى محفوظة له في مصحفه طوال الدورة.',
          allowTargetClick: false,
          zoomTarget: true,
          primaryActionLabel: 'التالي',
          stageIndicator: stageLabel(mode, '٣ / ٣'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => setStep('smart_mushaf_ayah_save'),
        onTargetUnavailable: () => setStep('smart_mushaf_ayah_save'),
      };

    case 'smart_mushaf_ayah_save':
      return {
        presentation: {
          stepKey: 'smart_mushaf_ayah_save',
          selectors: ['[data-tour="ayah-sheet-save-btn"]'],
          scrollContainerSelector: '[data-tour="ayah-sheet-body"]',
          message:
            'الآن اضغط على الزر الأخضر لحفظ الملاحظة أو تسجيل الخطأ حسب النوع الذي اخترته — ومع كل ضغطة بنوع «خطأ» يزيد عدّاد الأخطاء تلقائياً.',
          subtext:
            'جرّب اضغط على الزر الأخضر الآن لتشاهدها تنزل فوراً في الملاحظات المسجلة أسفله.',
          allowTargetClick: true,
          zoomTarget: true,
          clickHint: 'اضغط على الزر الأخضر لتسجيل الملاحظة',
          primaryActionLabel: 'سجّل مثال وتابع',
          stageIndicator: stageLabel(mode, '٣ / ٣'),
          spotlightPadding: 8,
        },
        onPrimaryAction: () => {
          triggerSaveAyahNoteForTour();
          setStep('smart_mushaf_ayah_saved_list');
        },
        onTargetUnavailable: finishMushafWalkthrough,
      };

    case 'smart_mushaf_ayah_saved_list':
      return {
        presentation: {
          stepKey: 'smart_mushaf_ayah_saved_list',
          selectors: [
            '[data-tour="ayah-sheet-existing-notes"]',
            '[data-tour="ayah-sheet-save-btn"]',
          ],
          scrollContainerSelector: '[data-tour="ayah-sheet-body"]',
          message:
            'ممتاز! هنا تظهر جميع الأخطاء والملاحظات المسجلة على الآية، ويمكنك حذف أي واحدة منها بضغطة على علامة سلة المهملات.',
          subtext:
            'وكل ما تسجّله أو تحذفه أو تعدّله هنا يتحدّث مباشرة وفوراً في واجهة الرصد الذكي للطالب.',
          allowTargetClick: true,
          emphasizeTarget: true,
          clickHint: 'تقدر تحذف المثال من علامة سلة المهملات ثم تنهي العرض',
          primaryActionLabel: mode === 'mushaf_only' ? 'إنهاء العرض' : 'إغلاق المصحف والمتابعة',
          stageIndicator: stageLabel(mode, '٣ / ٣'),
          spotlightPadding: 8,
        },
        onPrimaryAction: finishMushafWalkthrough,
        onTargetUnavailable: finishMushafWalkthrough,
      };

    default:
      return null;
  }
}
