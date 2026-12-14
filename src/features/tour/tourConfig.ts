import type { Dispatch, SetStateAction } from 'react';
import { AppViewId } from '../../app/types';

/**
 * إصدار جولة «جديد تحبير».
 * عند رفع هذا الرقم أو إعادة الضبط من الإعدادات، تظهر الجولة مرة واحدة لكل حساب على نفس المتصفح.
 */
export const TOUR_RELEASE_VERSION = '2026.2';

/**
 * إصدار جولة «إعداد المقررات» التفصيلية.
 * تُعرض تلقائياً مرة واحدة للمستخدمين الذين شاهدوا الجولة الأساسية سابقاً فور دخولهم لصفحة إعداد المقررات،
 * كما تُضمّن تلقائياً داخل الجولة الأساسية للمستخدمين الجدد.
 */
export const CURRICULUM_TOUR_VERSION = '2026.3';

/**
 * إصدار جولة «المصحف التفاعلي» داخل الرصد الذكي.
 * تُعرض تلقائياً مرة واحدة للمستخدمين الذين شاهدوا الجولة الأساسية سابقاً فور دخولهم للرصد الذكي،
 * كما تُضمّن تلقائياً داخل الجولة الأساسية (المرحلة ٣) للمستخدمين الجدد.
 */
export const MUSHAF_TOUR_VERSION = '2026.4';

export type TourMode = 'full' | 'curriculum_only' | 'mushaf_only';

/**
 * عبارات التحديثات الفعلية المعروضة في افتتاح الجولة واحدة تلو الأخرى.
 * يمكنك تعديل النصوص أو إضافة/حذف أي بند من هنا مباشرة دون لمس منطق الجولة.
 */
export interface TourUpdateMessage {
  id: string;
  headline: string;
  detail: string;
}

export const TOUR_UPDATE_MESSAGES: TourUpdateMessage[] = [
  {
    id: 'flame-progress',
    headline: 'شعلة الإنجاز اليومي في واجهة المعلم',
    detail: 'تجمع الرصد والتحضير في مؤشّر واحد رشيق يتقد مع كل طالب تنجزه.',
  },
  {
    id: 'quick-ayah-stepper',
    headline: 'تعديل فوري لآية التوقّف داخل الرصد الذكي',
    detail: 'ارفع الآية أو خفّضها بضغطة (+ / −) لتطابق تسميع الطالب الفعلي في ثوانٍ.',
  },
  {
    id: 'official-student-sheets',
    headline: 'كشوف الطلاب الرسمية في صفحة واحدة',
    detail: 'تسميع الطالب ومقرراته ودرجاته مع بحث سريع وعرض A4 واضح وجاهز للطباعة.',
  },
  {
    id: 'quick-curriculum-setup',
    headline: 'إعداد المقررات السريع بين طلابك',
    detail: 'تنقّل بالأسهم بين الطلاب وجهّز مسارات الحفظ والمراجعة ليعمل الرصد الذكي بدقة.',
  },
];

/**
 * عبارات الانتقال الحماسية بين المحطات الكبرى في الجولة (قابلة للتعديل بحرية).
 */
export interface TourTransitionCopy {
  kicker: string;
  headline: string;
  detail: string;
  actionLabel?: string;
}

export const TOUR_STAGE_TRANSITIONS: Record<
  'to_smart_tracking' | 'to_student_sheets' | 'to_curriculum_setup' | 'mushaf_update' | 'curriculum_update',
  TourTransitionCopy
> = {
  to_smart_tracking: {
    kicker: 'المحطة التالية · الرصد الذكي',
    headline: 'هنا قلب تحبير… الرصد الذكي السريع',
    detail: 'وداعًا للتعديل اليدوي الطويل، كل شيء صار أسرع بضغطة زر.',
    actionLabel: 'متابعة',
  },
  to_student_sheets: {
    kicker: 'المحطة التالية · كشوف الطلاب',
    headline: 'خلّصت الرصد؟ شوف كيف يترتّب كل شيء تلقائيًا',
    detail: 'كشوف رسمية جاهزة للعرض والطباعة بملخّص واضح لكل طالب.',
    actionLabel: 'متابعة',
  },
  to_curriculum_setup: {
    kicker: 'الخطوة الأخيرة · الانطلاقة',
    headline: 'باقي خطوة عشان تستفيد من الرصد الذكي… جهّز مقررات طلابك',
    detail: 'امشِ معنا خطوة بخطوة واضغط بنفسك عشان تعرف مكان «إعداد المقررات» بسهولة.',
    actionLabel: 'ورّني مكانها',
  },
  mushaf_update: {
    kicker: 'تحديث جديد · الرصد الذكي والمصحف التفاعلي',
    headline: 'تم تحديث واجهة الرصد الذكي بإضافة المصحف التفاعلي',
    detail:
      'كمّل هذا العرض السريع عشان تعرف وش الجديد في معاينة المصحف، تعديل المقرر من الآيات، ورصد الأخطاء والملاحظات مباشرة.',
    actionLabel: 'تعرّف على الجديد',
  },
  curriculum_update: {
    kicker: 'تحديث جديد · إعداد المقررات',
    headline: 'تم تحديث واجهة إعداد المقررات لتصبح أسرع وأوضح',
    detail:
      'كمّل هذا العرض السريع عشان تعرف وش الجديد وطريقة ضبط مقررات الحفظ والتراكمي والمراجعة خطوة بخطوة.',
    actionLabel: 'تعرّف على الجديد',
  },
};

/**
 * عبارات التوجيه التفاعلي خطوة بخطوة للوصول إلى «إعداد المقررات» في نهاية الجولة.
 */
export const TOUR_AUTO_NAV_NARRATION = {
  toHome: 'ارجع أولًا إلى «الرئيسية» عشان تشوف طريق الوصول إلى «إعداد المقررات»',
  toMore: 'افتح قائمة «المزيد» للوصول إلى «إعداد المقررات»',
  toCurriculum: 'هذا مكان «إعداد المقررات» — اضغط عليه لفتحه وتجهيز مقررات طلابك',
} as const;

/**
 * توقيتات الحركة والقراءة المريحة (بالملي ثانية) — يتم تصفيرها تلقائياً عند تفعيل تقليل الحركة.
 */
export const TOUR_TIMINGS = {
  starIntroMs: 1200,
  goldLineDrawMs: 1000,
  messageReadMs: 3600,
  sparkBurstMs: 700,
  stageTransitionMs: 4600,
  closingInterstitialMs: 4600,
  starFlightMs: 640,
  coachmarkRevealDelayMs: 560,
  autoNavHomePauseMs: 2650,
  autoNavStepPauseMs: 2650,
  autoNavOpenPauseMs: 2700,
  starOutroMs: 1650,
  elementReadyTimeoutMs: 3200,
} as const;

export type TourStepId =
  | 'opening'
  | 'dashboard_flame'
  | 'nav_tracking'
  | 'transition_to_tracking'
  | 'tracking_first_student'
  | 'smart_tracks_overview'
  | 'smart_recitation_status'
  | 'smart_mem_target'
  | 'smart_ayah_stepper'
  | 'smart_mistakes_stepper'
  | 'mushaf_update_banner'
  | 'smart_mushaf_eye'
  | 'smart_mushaf_header'
  | 'smart_mushaf_theme'
  | 'smart_mushaf_footer'
  | 'smart_mushaf_canvas'
  | 'smart_mushaf_tap_ayah'
  | 'smart_mushaf_ayah_range'
  | 'smart_mushaf_ayah_types'
  | 'smart_mushaf_ayah_words'
  | 'smart_mushaf_ayah_comment'
  | 'smart_mushaf_ayah_save'
  | 'smart_mushaf_ayah_saved_list'
  | 'smart_approve_btn'
  | 'transition_to_sheets'
  | 'sheets_go_home'
  | 'sheets_open_more'
  | 'sheets_click_item'
  | 'sheets_search'
  | 'sheets_open_first'
  | 'sheets_table'
  | 'closing_interstitial'
  | 'closing_go_home'
  | 'closing_open_more'
  | 'closing_click_curriculum'
  | 'curriculum_update_banner'
  | 'closing_curriculum_intro'
  | 'closing_curriculum_create'
  | 'closing_curriculum_sections'
  | 'closing_curriculum_open_mem'
  | 'closing_curriculum_toggle'
  | 'closing_curriculum_mem_dir'
  | 'closing_curriculum_mem_surah'
  | 'closing_curriculum_mem_ayah'
  | 'closing_curriculum_mem_unit'
  | 'closing_curriculum_mem_amount'
  | 'closing_curriculum_cum_dir'
  | 'closing_curriculum_cum_surah'
  | 'closing_curriculum_cum_ayah'
  | 'closing_curriculum_cum_unit'
  | 'closing_curriculum_cum_amount'
  | 'closing_curriculum_rev_track'
  | 'closing_curriculum_rev_dir'
  | 'closing_curriculum_rev_start'
  | 'closing_curriculum_arrows'
  | 'closing_curriculum_ready'
  | 'closing_star_outro';

export interface TourAppBridge {
  currentView: AppViewId;
  setCurrentView: (view: AppViewId) => void;
  setSelectedCircle: (circle: null) => void;
  setSelectedStudent: (student: null) => void;
  isMobileMoreOpen: boolean;
  setIsMobileMoreOpen: Dispatch<SetStateAction<boolean>>;
  setActiveSidebarCategory: (id: string | null) => void;
  isViewAllowed: (viewId: string) => boolean;
  hasStudents: boolean;
  isTeacherRole: boolean;
  liteMode?: boolean;
}

export function getTourUpdateMessages(): TourUpdateMessage[] {
  return TOUR_UPDATE_MESSAGES;
}
