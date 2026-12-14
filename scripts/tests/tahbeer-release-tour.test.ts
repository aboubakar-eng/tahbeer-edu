import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// Polyfill browser storage & window for Node SSR verification
const localStore = new Map<string, string>();
const sessionStore = new Map<string, string>();

const makeStorage = (map: Map<string, string>) => ({
  getItem: (key: string) => (map.has(key) ? map.get(key)! : null),
  setItem: (key: string, val: string) => {
    map.set(key, String(val));
  },
  removeItem: (key: string) => {
    map.delete(key);
  },
  clear: () => map.clear(),
  key: (i: number) => Array.from(map.keys())[i] ?? null,
  get length() {
    return map.size;
  },
});

if (typeof globalThis.localStorage === 'undefined') {
  (globalThis as any).localStorage = makeStorage(localStore);
}
if (typeof globalThis.sessionStorage === 'undefined') {
  (globalThis as any).sessionStorage = makeStorage(sessionStore);
}
if (typeof globalThis.window === 'undefined') {
  (globalThis as any).window = {
    localStorage: (globalThis as any).localStorage,
    sessionStorage: (globalThis as any).sessionStorage,
    innerWidth: 390,
    innerHeight: 844,
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
    matchMedia: () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  };
}
if (typeof globalThis.CustomEvent === 'undefined') {
  (globalThis as any).CustomEvent = class CustomEvent {
    type: string;
    detail: any;
    constructor(type: string, opts?: { detail?: any }) {
      this.type = type;
      this.detail = opts?.detail;
    }
  };
}

import {
  TOUR_RELEASE_VERSION,
  TOUR_UPDATE_MESSAGES,
  TOUR_STAGE_TRANSITIONS,
  TOUR_AUTO_NAV_NARRATION,
  getTourUpdateMessages,
  hasUserSeenWelcomeReturn,
  markWelcomeReturnSeenForUser,
  hasUserSeenCurriculumTour,
  markCurriculumTourSeenForUser,
  hasUserSeenMushafTour,
  markMushafTourSeenForUser,
  clearSubToursSeenForUser,
  resetWelcomeReturnCelebrationForAllUsers,
  markFreshLoginForWelcomeCelebration,
  consumeFreshLoginForWelcomeCelebration,
  isWelcomeReturnCelebrationEnabled,
  setWelcomeReturnCelebrationEnabled,
  TourOpeningStage,
  TourStageTransitionBanner,
  TourStarOutro,
  TourTypewriterText,
  TahbeerReleaseTour,
  SpotlightCoachmarkLayer,
  computeCoachmarkLayout,
  resolveCurriculumTourStep,
  resolveMushafTourStep,
  isMushafWalkthroughStep,
} from '../../src/features/tour';
import { InteractiveMushafModal } from '../../src/features/mushaf/components/InteractiveMushafModal';
import { MushafPageCanvas } from '../../src/features/mushaf/components/MushafPageCanvas';
import { AyahNoteSheet } from '../../src/features/mushaf/components/AyahNoteSheet';
import { DashboardCirclesView } from '../../src/app/views/DashboardCirclesView';
import { AppMobileNav } from '../../src/app/layout/AppMobileNav';
import { AppSidebar } from '../../src/app/layout/AppSidebar';
import { SmartTrackingSession } from '../../src/features/tracking';
import { CircleSettingsProvider } from '../../src/context/CircleSettingsContext';
import { StudentFollowupSheetsBrowserView } from '../../src/features/reports';
import { CurriculumQuickSetupView } from '../../src/features/students/components/CurriculumQuickSetupView';
import { DEFAULT_CATEGORIES, VIEWS_INFO } from '../../src/config/navigation';
import { Circle, Student, Teacher } from '../../src/types';

let passed = 0;
function runTest(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ✅ [PASS] ${name}`);
  } catch (err) {
    console.error(`  ❌ [FAIL] ${name}`);
    console.error(err);
    process.exit(1);
  }
}

console.log('🚀 بدء اختبارات جولة «جديد تحبير» التفاعلية (الجوال والكمبيوتر)...');

const sampleTeacher: Teacher = {
  id: 'TCH-TOUR-1',
  fullName: 'الشيخ صالح العتيبي',
  name: 'الشيخ صالح العتيبي',
  idNumber: '1022334499',
  username: 'saleh_t',
  phone: '0550001111',
  receiveMessages: true,
  specialization: 'إقراء',
  status: 'active',
  registrationDate: '2026-01-01T00:00:00.000Z',
  role: 'teacher',
};

const sampleCircle: Circle = {
  id: 'CIR-TOUR-1',
  name: 'حلقة النور',
  type: 'تحفيظ',
  ageGroup: 'متوسط',
  teacherId: sampleTeacher.id,
  period: 'العصر',
  createdAt: '2026-01-01T00:00:00.000Z',
};

const sampleStudent: Student = {
  id: 'STU-TOUR-1',
  fullName: 'خالد محمد العلي',
  age: 14,
  language: 'العربية',
  idNumber: '1099887700',
  phone: '0551112222',
  guardianName: 'محمد العلي',
  guardianPhone: '0551112223',
  guardianRelation: 'أب',
  emergencyPhone: '0551112224',
  emergencyRelation: 'أب',
  receiveMessages: true,
  guardianReceiveMessages: true,
  status: 'active',
  circleId: sampleCircle.id,
  period: 'العصر',
  gradeLevel: 'الثالث المتوسط',
  nationality: 'سعودي',
  enrollmentStatus: 'regular',
  registrationDate: '2026-01-01T00:00:00.000Z',
  dailyProgressRecords: [],
  smartPlan: {
    isConfigured: true,
    currentSurah: 78,
    currentAyah: 1,
    targetLinesPerDay: 15,
    memorizationDirection: 'backward',
    cumulativeMode: 'accumulative',
    cumulativeDirection: 'backward',
    cumulativeStartSurah: 114,
    cumulativeStartAyah: 1,
    cumulativeAnchorSurah: 114,
    cumulativeAnchorAyah: 1,
    cumulativeGapDailyLines: 15,
    reviewTrack: 'half_juz',
    reviewDirection: 'backward',
  },
};

runTest('آلية حفظ المشاهدة لكل حساب وإصدار وإعادة الدخول والتخطي', () => {
  localStorage.clear();
  sessionStorage.clear();

  assert.equal(isWelcomeReturnCelebrationEnabled(), true);
  assert.equal(hasUserSeenWelcomeReturn('teacher_1'), false);

  // Fresh login flag is consumed once
  markFreshLoginForWelcomeCelebration();
  assert.equal(consumeFreshLoginForWelcomeCelebration(), true);
  assert.equal(consumeFreshLoginForWelcomeCelebration(), false);

  // Mark seen for teacher_1 (e.g., on finish or skip)
  markWelcomeReturnSeenForUser('teacher_1');
  assert.equal(hasUserSeenWelcomeReturn('teacher_1'), true, 'Re-login on same account & version should not re-show tour');
  assert.equal(hasUserSeenWelcomeReturn('teacher_2'), false, 'Different account on same browser should see tour once');
  assert.equal(hasUserSeenWelcomeReturn('teacher_1', '2026.3'), false, 'New release version should show tour once');

  // Admin reset bumps cohort so everyone sees it on next login
  resetWelcomeReturnCelebrationForAllUsers();
  assert.equal(hasUserSeenWelcomeReturn('teacher_1'), false);

  // Feature toggle
  setWelcomeReturnCelebrationEnabled(false);
  assert.equal(isWelcomeReturnCelebrationEnabled(), false);
  setWelcomeReturnCelebrationEnabled(true);
  assert.equal(isWelcomeReturnCelebrationEnabled(), true);
});

runTest('إعداد عبارات التحديثات القابل للتعديل ومرحلة الافتتاح مع تقليل الحركة', () => {
  const msgs = getTourUpdateMessages();
  assert.ok(msgs.length >= 3, 'Should have editable real update messages');
  assert.equal(msgs, TOUR_UPDATE_MESSAGES);
  assert.ok(TOUR_RELEASE_VERSION.length > 0);

  const openingHtml = renderToStaticMarkup(
    React.createElement(TourOpeningStage, {
      firstName: 'صالح',
      reducedMotion: true,
      onCompleteOpening: () => {},
      onSkip: () => {},
    }),
  );
  assert.ok(openingHtml.includes('أهلًا بك في تحبير بحلّته الجديدة'));
  assert.ok(openingHtml.includes('تخطّي الجولة'), 'Skip button must be visible from the start');
  assert.ok(openingHtml.includes(msgs[0].headline), 'Reduced motion should display first update message immediately');
  assert.ok(openingHtml.includes('<svg'), 'Tahbeer Star SVG should render offline without external images');

  const closedTourHtml = renderToStaticMarkup(
    React.createElement(TahbeerReleaseTour, {
      isOpen: false,
      userFullName: sampleTeacher.fullName,
      onClose: () => {},
    }),
  );
  assert.equal(closedTourHtml, '', 'Closed tour should render nothing');
});

runTest('ربط عناصر الجولة الفعلية على الجوال والكمبيوتر (الشعلة، التنقل، الرصد الذكي، الكشوف، إعداد المقررات)', () => {
  const teacherUser = {
    id: sampleTeacher.id,
    fullName: sampleTeacher.fullName,
    username: sampleTeacher.username!,
    role: 'teacher' as const,
  };

  // 1. Dashboard Flame Card
  const dashHtml = renderToStaticMarkup(
    React.createElement(DashboardCirclesView, {
      activeUser: teacherUser,
      showQuickStats: true,
      circlesToDisplay: [sampleCircle],
      studentsToDisplay: [sampleStudent],
      teachers: [sampleTeacher],
      dashTotalStudentsCount: 1,
      dashStudentPresentCount: 0,
      dashStudentAbsentCount: 0,
      dashStudentAttendancePct: 0,
      dashTotalTeachersCount: 1,
      dashTeacherPresentCount: 1,
      onEditCircle: () => {},
      onManageCircle: () => {},
      onDeleteCircle: () => {},
      onSelectCircle: () => {},
      onOpenCircleReports: () => {},
      liteMode: false,
    }),
  );
  assert.ok(dashHtml.includes('data-tour="teacher-flame-card"'), 'Dashboard should expose Flame Card tour anchor');

  // 2. Mobile Bottom Nav + More Bottom Sheet (studentTracking, dashboard, more, studentSheets, curriculumSetup)
  const mobilePrimary = ['dashboard', 'students', 'attendance', 'studentTracking'].map((id) => ({
    id,
    ...VIEWS_INFO[id],
  }));
  const mobileOverflow = ['studentSheets', 'curriculumSetup'].map((id) => ({
    id,
    ...VIEWS_INFO[id],
  }));
  const mobileNavHtml = renderToStaticMarkup(
    React.createElement(AppMobileNav, {
      selectedCircle: null,
      currentView: 'dashboard',
      setCurrentView: () => {},
      isMobileMoreOpen: true,
      setIsMobileMoreOpen: () => {},
      primaryMobileViews: mobilePrimary,
      overflowMobileViews: mobileOverflow,
      isCurrentViewInOverflow: false,
      primaryCircleViews: [],
      overflowCircleViews: [],
      isCurrentCircleViewInOverflow: false,
    }),
  );
  assert.ok(mobileNavHtml.includes('data-tour="mobile-nav-dashboard"'));
  assert.ok(mobileNavHtml.includes('data-tour="mobile-nav-studentTracking"'));
  assert.ok(mobileNavHtml.includes('data-tour="mobile-nav-more"'));
  assert.ok(mobileNavHtml.includes('data-tour="mobile-more-studentSheets"'));
  assert.ok(mobileNavHtml.includes('data-tour="mobile-more-curriculumSetup"'));

  // 3. Desktop Sidebar (cat_students expanded)
  const sidebarHtml = renderToStaticMarkup(
    React.createElement(AppSidebar, {
      siteName: 'تحبير',
      siteLogo: '',
      activeUser: teacherUser,
      currentView: 'dashboard',
      setCurrentView: () => {},
      sidebarCategories: DEFAULT_CATEGORIES,
      saveSidebarCategories: () => {},
      activeSidebarCategory: 'cat_students',
      setActiveSidebarCategory: () => {},
      setEditingSidebarCategory: () => {},
      isMobileMenuOpen: false,
      setIsMobileMenuOpen: () => {},
      isSidebarCollapsed: false,
      toggleSidebar: () => {},
      isViewAllowed: () => true,
      onReplayReleaseTour: () => {},
      onLogout: () => {},
    }),
  );
  assert.ok(sidebarHtml.includes('data-tour="sidebar-nav-studentTracking"'));
  assert.ok(sidebarHtml.includes('data-tour="sidebar-nav-studentSheets"'));
  assert.ok(sidebarHtml.includes('data-tour="sidebar-nav-curriculumSetup"'));
  assert.ok(sidebarHtml.includes('data-testid="sidebar-replay-tour-btn"'));
  assert.ok(sidebarHtml.includes('إعادة عرض جولة تحبير'));

  // 4. Smart Tracking Session (scroll container, memorization card, Ayah stepper, approve button)
  const smartHtml = renderToStaticMarkup(
    React.createElement(
      CircleSettingsProvider,
      null,
      React.createElement(SmartTrackingSession, {
        student: sampleStudent,
        onUpdateStudent: () => {},
        onBack: () => {},
        studentsList: [sampleStudent],
        year: 1447,
        month: 3,
      }),
    ),
  );
  assert.ok(smartHtml.includes('data-tour="smart-tracking-scroll"'));
  assert.ok(smartHtml.includes('data-tour="smart-mem-card"'));
  assert.ok(smartHtml.includes('data-tour="smart-mem-status"'));
  assert.ok(smartHtml.includes('data-tour="smart-mem-target"'));
  assert.ok(smartHtml.includes('data-tour="smart-ayah-stepper"'));
  assert.ok(smartHtml.includes('data-tour="smart-mem-mistakes"'));
  assert.ok(smartHtml.includes('data-tour="smart-mem-mushaf-eye"'));
  assert.ok(smartHtml.includes('data-tour="smart-approve-btn"'));

  // 5. Student Followup Sheets Browser (search, mobile open button, desktop paper)
  const sheetsHtml = renderToStaticMarkup(
    React.createElement(StudentFollowupSheetsBrowserView, {
      students: [sampleStudent],
      circles: [sampleCircle],
    }),
  );
  assert.ok(sheetsHtml.includes('data-tour="sheets-search-input"'));
  assert.ok(sheetsHtml.includes('data-tour="sheets-open-first-btn"'));
  assert.ok(sheetsHtml.includes('data-tour="sheets-paper-desktop"'));

  // 6. Curriculum Quick Setup View (quick setup card, student selector & arrows)
  const curriculumHtml = renderToStaticMarkup(
    React.createElement(CurriculumQuickSetupView, {
      students: [sampleStudent, { ...sampleStudent, id: 'STU-TOUR-2', fullName: 'سعد عبدالله الحربي' }],
      circles: [sampleCircle],
      onUpdateStudent: () => {},
    }),
  );
  assert.ok(curriculumHtml.includes('data-tour="curriculum-quick-setup-card"'));
  assert.ok(curriculumHtml.includes('data-tour="curriculum-first-student-selector"'));
  assert.ok(curriculumHtml.includes('data-can-switch="true"'));
  assert.ok(curriculumHtml.includes('data-tour="curriculum-student-prev-btn"'));
  assert.ok(curriculumHtml.includes('data-tour="curriculum-student-next-btn"'));
  assert.ok(curriculumHtml.includes('data-tour="curriculum-tracks-sections"'));
  assert.ok(curriculumHtml.includes('data-tour="curriculum-track-toggle"'));
  assert.ok(curriculumHtml.includes('data-tour="curriculum-mem-header"'));
  assert.ok(curriculumHtml.includes('data-tour="curriculum-cum-header"'));
  assert.ok(curriculumHtml.includes('data-tour="curriculum-rev-header"'));
  assert.ok(curriculumHtml.includes('data-tour="curriculum-save-btn"'));

  // 7. Unconfigured student shows Create Curriculum button with tour marker
  const unconfiguredStudent: Student = { ...sampleStudent, id: 'STU-UNCONF-1', smartPlan: undefined };
  const unconfCurriculumHtml = renderToStaticMarkup(
    React.createElement(CurriculumQuickSetupView, {
      students: [unconfiguredStudent],
      circles: [sampleCircle],
      onUpdateStudent: () => {},
    }),
  );
  assert.ok(unconfCurriculumHtml.includes('data-tour="curriculum-create-btn"'));
});

runTest('جولة إعداد المقررات المستقلة (curriculum_only) وتخزين مشاهدتها المستقل', () => {
  localStorage.clear();
  assert.equal(hasUserSeenCurriculumTour('teacher_existing'), false);
  markWelcomeReturnSeenForUser('teacher_existing');
  assert.equal(hasUserSeenWelcomeReturn('teacher_existing'), true);
  assert.equal(
    hasUserSeenCurriculumTour('teacher_existing'),
    false,
    'User who saw old main tour must still see new curriculum tour once',
  );

  const soloTourHtml = renderToStaticMarkup(
    React.createElement(TahbeerReleaseTour, {
      isOpen: true,
      mode: 'curriculum_only',
      userFullName: 'الشيخ صالح',
      onClose: () => {},
    }),
  );
  assert.ok(soloTourHtml.includes('data-testid="tour-curriculum-update-banner"'));
  assert.ok(soloTourHtml.includes('تم تحديث واجهة إعداد المقررات'));

  const memAyahStep = resolveCurriculumTourStep('closing_curriculum_mem_ayah', {
    mode: 'curriculum_only',
    canSwitchCurriculumStudent: true,
    setStep: () => {},
  });
  assert.ok(memAyahStep?.presentation.subtext?.includes('5'));

  markCurriculumTourSeenForUser('teacher_existing');
  assert.equal(hasUserSeenCurriculumTour('teacher_existing'), true);

  // Replay reset clears sub-tours so skipping main tour shows each update banner once again
  markMushafTourSeenForUser('teacher_existing');
  clearSubToursSeenForUser('teacher_existing');
  assert.equal(hasUserSeenCurriculumTour('teacher_existing'), false);
  assert.equal(hasUserSeenMushafTour('teacher_existing'), false);
  assert.equal(hasUserSeenWelcomeReturn('teacher_existing'), true);
});

runTest('جولة المصحف التفاعلي داخل الرصد الذكي (المدمجة والمستقلة mushaf_only) وعناصر المصحف', () => {
  localStorage.clear();
  assert.equal(hasUserSeenMushafTour('teacher_returning'), false);
  markWelcomeReturnSeenForUser('teacher_returning');
  assert.equal(hasUserSeenWelcomeReturn('teacher_returning'), true);
  assert.equal(
    hasUserSeenMushafTour('teacher_returning'),
    false,
    'User who saw old main tour must still see Mushaf update tour once in Smart Tracking',
  );

  // 1. Standalone update mode starts with update announcement banner
  const mushafOnlyHtml = renderToStaticMarkup(
    React.createElement(TahbeerReleaseTour, {
      isOpen: true,
      mode: 'mushaf_only',
      userFullName: 'الشيخ صالح',
      onClose: () => {},
    }),
  );
  assert.ok(mushafOnlyHtml.includes('data-testid="tour-mushaf-update-banner"'));
  assert.ok(mushafOnlyHtml.includes('تم تحديث واجهة الرصد الذكي'));

  // 2. InteractiveMushafModal, MushafPageCanvas, and AyahNoteSheet expose all tour markers
  const mushafModalHtml = renderToStaticMarkup(
    React.createElement(InteractiveMushafModal, {
      isOpen: true,
      onClose: () => {},
      studentName: sampleStudent.fullName,
      title: 'مصحف التسميع — الحفظ الجديد',
      trackType: 'memorization',
      initialPage: 582,
      rangeStartPage: 582,
      rangeEndPage: 582,
      notes: [],
      todayIsoDate: '2026-04-01',
      onAddNote: () => {},
      onDeleteNote: () => {},
    }),
  );
  assert.ok(mushafModalHtml.includes('data-tour="mushaf-modal-header"'));
  assert.ok(mushafModalHtml.includes('data-tour="mushaf-theme-switcher"'));
  assert.ok(mushafModalHtml.includes('data-tour="mushaf-page-scroll"'));
  assert.ok(mushafModalHtml.includes('data-tour="mushaf-modal-footer"'));

  const demoAyah = {
    surahNumber: 78,
    surah: 'سورة النبأ',
    ayahNumber: 2,
    text: 'عَنِ النَّبَإِ الْعَظِيمِ',
    words: ['عَنِ', 'النَّبَإِ', 'الْعَظِيمِ'],
  };
  const canvasHtml = renderToStaticMarkup(
    React.createElement(MushafPageCanvas, {
      page: {
        pageNumber: 582,
        juzNumber: 30,
        surahHeader: 'سورة النبأ',
        ayahs: [demoAyah],
      },
      theme: 'warm',
      fontSizeLevel: 2,
      targetRange: {
        fromSurah: 78,
        fromAyah: 1,
        toSurah: 78,
        toAyah: 10,
        direction: 'forward',
      },
      notes: [],
      onSelectAyah: () => {},
    }),
  );
  assert.ok(canvasHtml.includes('data-tour="mushaf-page-canvas"'));

  const ayahSheetHtml = renderToStaticMarkup(
    React.createElement(AyahNoteSheet, {
      ayah: demoAyah,
      pageNumber: 582,
      trackType: 'memorization',
      targetRange: {
        fromSurah: 78,
        fromAyah: 1,
        toSurah: 78,
        toAyah: 10,
        direction: 'forward',
      },
      existingNotes: [
        {
          id: 'mn-tour-sample',
          surah: 'سورة النبأ',
          surahNumber: 78,
          ayah: 2,
          ayahText: demoAyah.text,
          selectedWords: [],
          teacherComment: 'انتبه للتشكيل',
          pageNumber: 582,
          type: 'error',
          trackType: 'memorization',
          date: '2026-04-01',
          timestamp: '2026-04-01T10:00:00.000Z',
        },
      ],
      onClose: () => {},
      onSaveNote: () => {},
      onDeleteNote: () => {},
      onAdjustTargetRange: () => {},
    }),
  );
  assert.ok(ayahSheetHtml.includes('data-tour="ayah-sheet-body"'));
  assert.ok(ayahSheetHtml.includes('data-tour="ayah-sheet-range-adjust"'));
  assert.ok(ayahSheetHtml.includes('data-tour="ayah-sheet-words"'));
  assert.ok(ayahSheetHtml.includes('data-tour="ayah-sheet-note-types"'));
  assert.ok(ayahSheetHtml.includes('data-tour="ayah-sheet-comment"'));
  assert.ok(ayahSheetHtml.includes('data-tour="ayah-sheet-save-btn"'));
  assert.ok(ayahSheetHtml.includes('data-tour="ayah-sheet-existing-notes"'));
  assert.ok(ayahSheetHtml.includes('data-tour="ayah-sheet-delete-note-btn"'));

  // 3. All 12 walkthrough steps resolve cleanly with proper transitions
  const mushafStepIds = [
    'smart_mushaf_eye',
    'smart_mushaf_header',
    'smart_mushaf_theme',
    'smart_mushaf_footer',
    'smart_mushaf_canvas',
    'smart_mushaf_tap_ayah',
    'smart_mushaf_ayah_range',
    'smart_mushaf_ayah_types',
    'smart_mushaf_ayah_words',
    'smart_mushaf_ayah_comment',
    'smart_mushaf_ayah_save',
    'smart_mushaf_ayah_saved_list',
  ] as const;

  for (const stepId of mushafStepIds) {
    assert.equal(isMushafWalkthroughStep(stepId), true);
    const resolved = resolveMushafTourStep(stepId, {
      mode: 'full',
      setStep: () => {},
    });
    assert.ok(resolved, `Step ${stepId} must resolve`);
  }

  const typesStep = resolveMushafTourStep('smart_mushaf_ayah_types', {
    mode: 'full',
    setStep: () => {},
  });
  assert.ok(typesStep?.presentation.subtext?.includes('يُحسب'), 'Note types step must clarify error-only scoring');

  const savedListStep = resolveMushafTourStep('smart_mushaf_ayah_saved_list', {
    mode: 'full',
    setStep: () => {},
  });
  assert.ok(savedListStep?.presentation.message.includes('سلة المهملات'), 'Saved list step must explain deleting via trash icon');
  assert.ok(savedListStep?.presentation.subtext?.includes('الرصد الذكي'), 'Saved list step must explain live sync to Smart Tracking');

  let afterCommentNext = '';
  resolveMushafTourStep('smart_mushaf_ayah_comment', {
    mode: 'full',
    setStep: (next) => {
      afterCommentNext = next;
    },
  })?.onPrimaryAction?.();
  assert.equal(afterCommentNext, 'smart_mushaf_ayah_save', 'Comment step must advance to Save button step');

  let fullNext = '';
  resolveMushafTourStep('smart_mushaf_ayah_saved_list', {
    mode: 'full',
    setStep: (next) => {
      fullNext = next;
    },
  })?.onPrimaryAction?.();
  assert.equal(fullNext, 'smart_approve_btn', 'Full tour must resume at smart_approve_btn after Mushaf walkthrough');

  let soloNext = '';
  resolveMushafTourStep('smart_mushaf_ayah_saved_list', {
    mode: 'mushaf_only',
    setStep: (next) => {
      soloNext = next;
    },
  })?.onPrimaryAction?.();
  assert.equal(soloNext, 'closing_star_outro', 'Standalone Mushaf tour must end with closing_star_outro');

  markMushafTourSeenForUser('teacher_returning');
  assert.equal(hasUserSeenMushafTour('teacher_returning'), true);
});

runTest('مكوّن الإضاءة يتيح التخطي دائماً ويحمي زر الاعتماد من حفظ رصد تجريبي', () => {
  const spotlightHtml = renderToStaticMarkup(
    React.createElement(SpotlightCoachmarkLayer, {
      step: {
        stepKey: 'smart_approve_btn',
        selectors: ['[data-tour="smart-approve-btn"]'],
        message: 'زر «اعتماد» يحفظ رصد اليوم',
        allowTargetClick: false,
        primaryActionLabel: 'متابعة الجولة',
      },
      reducedMotion: true,
      onPrimaryAction: () => {},
      onSkip: () => {},
    }),
  );
  assert.ok(spotlightHtml.includes('تخطّي الجولة'), 'Spotlight overlay must always render Skip button');
  assert.ok(spotlightHtml.includes('data-testid="tour-spotlight-smart_approve_btn"'));
});

runTest('فواصل التنقل الحماسية بين المحطات وختام نجمة تحبير المتحركة', () => {
  const transitionHtml = renderToStaticMarkup(
    React.createElement(TourStageTransitionBanner, {
      testId: 'tour-transition-to-tracking',
      copy: TOUR_STAGE_TRANSITIONS.to_smart_tracking,
      reducedMotion: false,
      onContinue: () => {},
      onSkip: () => {},
    }),
  );
  assert.ok(transitionHtml.includes(TOUR_STAGE_TRANSITIONS.to_smart_tracking.headline));
  assert.ok(transitionHtml.includes('تخطّي الجولة'));
  assert.ok(transitionHtml.includes('data-testid="tour-transition-continue-btn"'), 'Transition banner should include sparkly continue button');
  assert.ok(transitionHtml.includes('<svg'), 'Transition banner should include Tahbeer Star SVG');

  const typewriterHtml = renderToStaticMarkup(
    React.createElement(TourTypewriterText, {
      text: TOUR_AUTO_NAV_NARRATION.toHome,
      reducedMotion: true,
    }),
  );
  assert.ok(typewriterHtml.includes('إعداد المقررات'), 'Interactive curriculum walkthrough copy should guide the teacher step by step');

  const outroHtml = renderToStaticMarkup(
    React.createElement(TourStarOutro, {
      reducedMotion: false,
    }),
  );
  assert.ok(outroHtml.includes('data-testid="tour-closing-star-outro"'));
  assert.ok(outroHtml.includes('<svg'), 'Finale outro must render the animated Tahbeer Star SVG');
});

runTest('تموضع بطاقة التوجيه بذكاء على الكمبيوتر (بجانب القائمة الجانبية) والجوال (داخل حدود الشاشة)', () => {
  // Desktop RTL right sidebar target -> coachmark docks cleanly to the left of the sidebar item
  const desktopLayout = computeCoachmarkLayout({
    hole: { top: 240, left: 1180, right: 1410, bottom: 292, width: 230, height: 52 },
    viewportW: 1440,
    viewportH: 900,
    popoverHeight: 180,
  });
  assert.equal(desktopLayout.placement, 'left', 'Desktop RTL sidebar target should dock coachmark to the left');
  assert.ok(desktopLayout.left + desktopLayout.width < 1180, 'Coachmark must not overlap desktop sidebar target');

  // Mobile bottom nav target -> coachmark docks cleanly above the bottom bar within viewport bounds
  const mobileLayout = computeCoachmarkLayout({
    hole: { top: 760, left: 260, right: 360, bottom: 828, width: 100, height: 68 },
    viewportW: 390,
    viewportH: 844,
    popoverHeight: 190,
  });
  assert.equal(mobileLayout.placement, 'above', 'Mobile bottom tab target should dock coachmark above');
  assert.ok(mobileLayout.left >= 12 && mobileLayout.left + mobileLayout.width <= 378, 'Mobile coachmark must remain within horizontal safe margins');
  assert.ok(mobileLayout.top >= 58 && mobileLayout.top + 190 <= 760, 'Mobile coachmark must not overlap skip button or bottom target');

  // Regression: tall Ayah stepper coachmark (280px) on a 551x818 screen with hole at y=535..605 MUST dock above and stay strictly on screen
  const tallCardLowerHole = computeCoachmarkLayout({
    hole: { top: 535, left: 16, right: 535, bottom: 605, width: 519, height: 70 },
    viewportW: 551,
    viewportH: 818,
    popoverHeight: 280,
  });
  assert.equal(tallCardLowerHole.placement, 'above', 'Tall coachmark near lower viewport must flip above instead of overflowing bottom');
  assert.ok(tallCardLowerHole.top >= 58, 'Coachmark top must respect skip-button safe area');
  assert.ok(tallCardLowerHole.top + 280 <= 818 - 16, 'Coachmark bottom must remain strictly inside viewport');
  assert.equal(tallCardLowerHole.showCaret, true);

  // Ultra-short landscape viewport: effective height clamped cleanly to maxHeight without clipping off screen
  const shortViewportLayout = computeCoachmarkLayout({
    hole: { top: 180, left: 40, right: 500, bottom: 250, width: 460, height: 70 },
    viewportW: 560,
    viewportH: 380,
    popoverHeight: 340,
  });
  assert.ok(shortViewportLayout.top >= 58);
  assert.ok(shortViewportLayout.top + shortViewportLayout.maxHeight <= 380 - 16);
});

console.log(`\n🎉 اكتملت جميع اختبارات جولة «جديد تحبير» بنجاح (${passed}/${passed})!`);
process.exit(0);
