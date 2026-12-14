import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  TOUR_AUTO_NAV_NARRATION,
  TOUR_STAGE_TRANSITIONS,
  TOUR_TIMINGS,
  TourAppBridge,
  TourMode,
  TourStepId,
  TourUpdateMessage,
} from './tourConfig';
import { extractUserFirstName } from './tourStorage';
import { TourStageTransitionBanner, TourStarOutro } from './components/TahbeerStarMark';
import { TourOpeningStage } from './components/TourOpeningStage';
import {
  SpotlightCoachmarkLayer,
  SpotlightStepPresentation,
  findFirstVisibleElement,
} from './components/SpotlightCoachmarkLayer';
import {
  isCurriculumWalkthroughStep,
  openCurriculumSectionForTour,
  resolveCurriculumTourStep,
} from './curriculumTourSteps';
import {
  isMushafWalkthroughStep,
  resolveMushafTourStep,
} from './mushafTourSteps';

export interface TahbeerReleaseTourProps {
  isOpen: boolean;
  mode?: TourMode;
  userFullName?: string;
  siteName?: string;
  messages?: TourUpdateMessage[];
  bridge?: TourAppBridge;
  onCurriculumWalkthroughReached?: () => void;
  onMushafWalkthroughReached?: () => void;
  onClose: () => void;
}

function usePrefersReducedMotion(): boolean {
  const [prefers, setPrefers] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) {
      setPrefers(false);
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPrefers(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  return prefers;
}

const TahbeerReleaseTourSession: React.FC<TahbeerReleaseTourProps> = ({
  isOpen,
  mode: rawMode,
  userFullName,
  messages,
  bridge,
  onCurriculumWalkthroughReached,
  onMushafWalkthroughReached,
  onClose,
}) => {
  const mode: TourMode =
    rawMode === 'curriculum_only'
      ? 'curriculum_only'
      : rawMode === 'mushaf_only'
        ? 'mushaf_only'
        : 'full';
  const firstName = useMemo(() => extractUserFirstName(userFullName), [userFullName]);
  const reducedMotion = usePrefersReducedMotion();

  const [step, setStep] = useState<TourStepId>(() =>
    mode === 'curriculum_only'
      ? 'curriculum_update_banner'
      : mode === 'mushaf_only'
        ? 'mushaf_update_banner'
        : 'opening'
  );
  const [canSwitchCurriculumStudent, setCanSwitchCurriculumStudent] = useState<boolean>(true);
  const timersRef = useRef<number[]>([]);
  const cancelledRef = useRef<boolean>(false);

  // Keep latest bridge & callbacks in refs so parent App re-renders never cancel or restart active timers
  const bridgeRef = useRef<TourAppBridge | undefined>(bridge);
  bridgeRef.current = bridge;

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const onCurriculumReachedRef = useRef(onCurriculumWalkthroughReached);
  onCurriculumReachedRef.current = onCurriculumWalkthroughReached;
  const curriculumReachedEmittedRef = useRef<boolean>(false);

  const onMushafReachedRef = useRef(onMushafWalkthroughReached);
  onMushafReachedRef.current = onMushafWalkthroughReached;
  const mushafReachedEmittedRef = useRef<boolean>(false);

  const clearAllTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const scheduleTimer = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      if (!cancelledRef.current) {
        fn();
      }
    }, delayMs);
    timersRef.current.push(id);
    return id;
  }, []);

  const cleanupDomFocus = useCallback(() => {
    if (typeof document === 'undefined') return;
    document
      .querySelectorAll('[data-tour-focused="true"], [data-tour-zoom="true"]')
      .forEach((el) => {
        el.removeAttribute('data-tour-focused');
        el.removeAttribute('data-tour-zoom');
      });
  }, []);

  const finishAndClose = useCallback(() => {
    cancelledRef.current = true;
    clearAllTimers();
    cleanupDomFocus();
    onCloseRef.current();
  }, [clearAllTimers, cleanupDomFocus]);

  const handleSkip = useCallback(() => {
    cancelledRef.current = true;
    clearAllTimers();
    cleanupDomFocus();
    onCloseRef.current();
  }, [clearAllTimers, cleanupDomFocus]);

  // Initialize cleanly whenever tour opens
  useEffect(() => {
    if (!isOpen) {
      cancelledRef.current = true;
      clearAllTimers();
      cleanupDomFocus();
      return;
    }

    cancelledRef.current = false;
    curriculumReachedEmittedRef.current = false;
    mushafReachedEmittedRef.current = false;

    if (mode === 'curriculum_only') {
      setStep('curriculum_update_banner');
      openCurriculumSectionForTour(null);
    } else if (mode === 'mushaf_only') {
      setStep('mushaf_update_banner');
    } else {
      setStep('opening');
      // Prepare dashboard underneath the opening veil so Stage 2 reveals the real teacher dashboard immediately
      const activeBridge = bridgeRef.current;
      if (activeBridge) {
        activeBridge.setSelectedCircle(null);
        activeBridge.setSelectedStudent(null);
        activeBridge.setIsMobileMoreOpen(false);
        if (activeBridge.currentView !== 'dashboard') {
          activeBridge.setCurrentView('dashboard');
        }
      }
    }

    return () => {
      cancelledRef.current = true;
      clearAllTimers();
      cleanupDomFocus();
    };
  }, [isOpen, mode, clearAllTimers, cleanupDomFocus]);

  // Mark curriculum walkthrough reached once the user enters any curriculum step
  useEffect(() => {
    if (!isOpen || curriculumReachedEmittedRef.current) return;
    if (isCurriculumWalkthroughStep(step)) {
      curriculumReachedEmittedRef.current = true;
      onCurriculumReachedRef.current?.();
    }
  }, [isOpen, step]);

  // Mark Mushaf walkthrough reached once the user enters any Mushaf step
  useEffect(() => {
    if (!isOpen || mushafReachedEmittedRef.current) return;
    if (isMushafWalkthroughStep(step)) {
      mushafReachedEmittedRef.current = true;
      onMushafReachedRef.current?.();
    }
  }, [isOpen, step]);

  // Helper: advance directly into Stage 4 navigation steps
  const startStage4Navigation = useCallback(() => {
    const activeBridge = bridgeRef.current;
    if (!activeBridge) {
      finishAndClose();
      return;
    }
    if (!activeBridge.isViewAllowed('studentSheets')) {
      setStep('closing_interstitial');
      return;
    }
    if (activeBridge.currentView === 'dashboard') {
      const hasMobileMore = Boolean(findFirstVisibleElement(['[data-tour="mobile-nav-more"]']));
      if (hasMobileMore) {
        setStep('sheets_open_more');
      } else {
        activeBridge.setActiveSidebarCategory('cat_students');
        setStep('sheets_click_item');
      }
      return;
    }
    activeBridge.setActiveSidebarCategory('cat_main');
    setStep('sheets_go_home');
  }, [finishAndClose]);

  // Helper: enter Stage 4 via sparkly transition banner (waits patiently for «متابعة» tap)
  const enterStage4OrNext = useCallback(() => {
    const activeBridge = bridgeRef.current;
    if (!activeBridge) {
      finishAndClose();
      return;
    }
    if (!activeBridge.isViewAllowed('studentSheets')) {
      setStep('closing_interstitial');
      return;
    }
    setStep('transition_to_sheets');
  }, [finishAndClose]);

  // Helper: start Stage 5 interactive step-by-step walkthrough to «إعداد المقررات» (teacher clicks each step themselves)
  const startStage5CurriculumNavigation = useCallback(() => {
    const activeBridge = bridgeRef.current;
    if (!activeBridge) {
      finishAndClose();
      return;
    }
    window.dispatchEvent(new CustomEvent('sms-tour-close-a4-preview'));
    activeBridge.setSelectedCircle(null);
    activeBridge.setSelectedStudent(null);
    activeBridge.setIsMobileMoreOpen(false);

    if (!activeBridge.isViewAllowed('curriculumSetup')) {
      setStep('closing_star_outro');
      return;
    }
    if (activeBridge.currentView === 'curriculumSetup') {
      setStep('closing_curriculum_intro');
      return;
    }

    const hasMobileMore = Boolean(findFirstVisibleElement(['[data-tour="mobile-nav-more"]']));
    if (hasMobileMore) {
      if (activeBridge.currentView === 'dashboard') {
        setStep('closing_open_more');
      } else {
        setStep('closing_go_home');
      }
      return;
    }

    activeBridge.setActiveSidebarCategory('cat_students');
    setStep('closing_click_curriculum');
  }, [finishAndClose]);

  // Helper: proceed from Opening -> Stage 2
  const handleCompleteOpening = useCallback(() => {
    const activeBridge = bridgeRef.current;
    if (!activeBridge) {
      finishAndClose();
      return;
    }
    if (activeBridge.isTeacherRole && activeBridge.hasStudents) {
      setStep('dashboard_flame');
      return;
    }
    if (activeBridge.isViewAllowed('studentTracking')) {
      activeBridge.setActiveSidebarCategory('cat_students');
      setStep('nav_tracking');
      return;
    }
    enterStage4OrNext();
  }, [enterStage4OrNext, finishAndClose]);

  // Helper: proceed from Stage 2 Flame Card -> Tracking Nav
  const handleContinueFromFlame = useCallback(() => {
    const activeBridge = bridgeRef.current;
    if (!activeBridge) {
      finishAndClose();
      return;
    }
    if (activeBridge.isViewAllowed('studentTracking')) {
      activeBridge.setActiveSidebarCategory('cat_students');
      setStep('nav_tracking');
      return;
    }
    enterStage4OrNext();
  }, [enterStage4OrNext, finishAndClose]);

  const currentView = bridge?.currentView;
  const isMobileMoreOpen = bridge?.isMobileMoreOpen;

  // Readiness watcher: Stage 2 (nav_tracking) -> transition_to_tracking -> Stage 3 (tracking_first_student)
  useEffect(() => {
    if (!isOpen || step !== 'nav_tracking') return;
    if (currentView === 'studentTracking') {
      if (bridgeRef.current?.hasStudents) {
        setStep('transition_to_tracking');
      } else {
        enterStage4OrNext();
      }
    }
  }, [isOpen, currentView, step, enterStage4OrNext]);

  // Readiness watcher: Stage 3 (tracking_first_student) -> smart_tracks_overview
  useEffect(() => {
    if (!isOpen || step !== 'tracking_first_student') return;
    if (currentView === 'studentTrackingDetail') {
      setStep('smart_tracks_overview');
    }
  }, [isOpen, currentView, step]);

  // Interactive watcher: smart_mushaf_eye -> smart_mushaf_header once InteractiveMushafModal opens
  useEffect(() => {
    if (!isOpen || step !== 'smart_mushaf_eye') return;
    const interval = window.setInterval(() => {
      if (cancelledRef.current) return;
      if (findFirstVisibleElement(['[data-tour="mushaf-modal-header"]'])) {
        setStep('smart_mushaf_header');
      }
    }, 150);
    return () => window.clearInterval(interval);
  }, [isOpen, step]);

  // Interactive watcher: smart_mushaf_tap_ayah -> smart_mushaf_ayah_range once teacher taps any ayah
  useEffect(() => {
    if (!isOpen || step !== 'smart_mushaf_tap_ayah') return;
    const interval = window.setInterval(() => {
      if (cancelledRef.current) return;
      if (findFirstVisibleElement(['[data-tour="ayah-sheet-body"]'])) {
        setStep('smart_mushaf_ayah_range');
      }
    }, 150);
    return () => window.clearInterval(interval);
  }, [isOpen, step]);

  // Interactive watcher: smart_mushaf_ayah_save -> smart_mushaf_ayah_saved_list once teacher clicks Save
  useEffect(() => {
    if (!isOpen || step !== 'smart_mushaf_ayah_save') return;
    const handleNoteSaved = () => {
      if (cancelledRef.current) return;
      scheduleTimer(() => {
        setStep('smart_mushaf_ayah_saved_list');
      }, reducedMotion ? 40 : 120);
    };
    window.addEventListener('sms-tour-mushaf-note-saved', handleNoteSaved);
    return () => window.removeEventListener('sms-tour-mushaf-note-saved', handleNoteSaved);
  }, [isOpen, step, reducedMotion, scheduleTimer]);

  // Readiness watcher: Stage 4 (sheets_go_home -> sheets_open_more / sheets_click_item)
  useEffect(() => {
    if (!isOpen || step !== 'sheets_go_home') return;
    if (currentView === 'dashboard') {
      const hasMobileMore = Boolean(findFirstVisibleElement(['[data-tour="mobile-nav-more"]']));
      if (hasMobileMore) {
        setStep('sheets_open_more');
      } else {
        bridgeRef.current?.setActiveSidebarCategory('cat_students');
        setStep('sheets_click_item');
      }
    }
  }, [isOpen, currentView, step]);

  // Readiness watcher: Stage 4 (sheets_open_more -> sheets_click_item)
  useEffect(() => {
    if (!isOpen || step !== 'sheets_open_more') return;
    if (isMobileMoreOpen) {
      setStep('sheets_click_item');
    }
  }, [isOpen, isMobileMoreOpen, step]);

  // Readiness watcher: Stage 4 (sheets_click_item -> sheets_search)
  useEffect(() => {
    if (!isOpen || step !== 'sheets_click_item') return;
    if (currentView === 'studentSheets') {
      setStep('sheets_search');
    }
  }, [isOpen, currentView, step]);

  // Readiness watcher: Stage 4 (sheets_open_first -> sheets_table once Mobile A4 viewer opens)
  useEffect(() => {
    if (!isOpen || step !== 'sheets_open_first') return;
    const interval = window.setInterval(() => {
      if (cancelledRef.current) return;
      if (findFirstVisibleElement(['[data-tour="sheets-paper-mobile"]'])) {
        setStep('sheets_table');
      }
    }, 150);
    return () => window.clearInterval(interval);
  }, [isOpen, step]);

  // Readiness watcher: Stage 5 (closing_go_home -> closing_open_more / closing_click_curriculum)
  useEffect(() => {
    if (!isOpen || step !== 'closing_go_home') return;
    if (currentView === 'dashboard') {
      const hasMobileMore = Boolean(findFirstVisibleElement(['[data-tour="mobile-nav-more"]']));
      if (hasMobileMore) {
        setStep('closing_open_more');
      } else {
        bridgeRef.current?.setActiveSidebarCategory('cat_students');
        setStep('closing_click_curriculum');
      }
    }
  }, [isOpen, currentView, step]);

  // Readiness watcher: Stage 5 (closing_open_more -> closing_click_curriculum)
  useEffect(() => {
    if (!isOpen || step !== 'closing_open_more') return;
    if (isMobileMoreOpen) {
      setStep('closing_click_curriculum');
    }
  }, [isOpen, isMobileMoreOpen, step]);

  // Readiness watcher: Stage 5 (closing_click_curriculum -> closing_curriculum_intro)
  useEffect(() => {
    if (!isOpen || step !== 'closing_click_curriculum') return;
    if (currentView === 'curriculumSetup') {
      setStep('closing_curriculum_intro');
    }
  }, [isOpen, currentView, step]);

  // Interactive watcher: closing_curriculum_create -> closing_curriculum_sections once student curriculum is created
  useEffect(() => {
    if (!isOpen || step !== 'closing_curriculum_create') return;
    const interval = window.setInterval(() => {
      if (cancelledRef.current) return;
      if (findFirstVisibleElement(['[data-tour="curriculum-tracks-sections"]'])) {
        openCurriculumSectionForTour(null);
        setStep('closing_curriculum_sections');
      }
    }, 150);
    return () => window.clearInterval(interval);
  }, [isOpen, step]);

  // Interactive watcher: closing_curriculum_open_mem -> closing_curriculum_toggle once Memorization accordion opens
  useEffect(() => {
    if (!isOpen || step !== 'closing_curriculum_open_mem') return;
    const handleSectionToggled = (evt: Event) => {
      if (cancelledRef.current) return;
      const detail = (evt as CustomEvent<{ section: string; open: boolean }>).detail;
      if (detail?.section === 'memorization' && detail.open) {
        setStep('closing_curriculum_toggle');
      }
    };
    window.addEventListener('sms-tour-curriculum-section-toggled', handleSectionToggled);
    return () => window.removeEventListener('sms-tour-curriculum-section-toggled', handleSectionToggled);
  }, [isOpen, step]);

  // Interactive practice watcher: Stage 5 (closing_curriculum_arrows -> closing_curriculum_ready once teacher tries arrows)
  useEffect(() => {
    if (!isOpen || step !== 'closing_curriculum_arrows') return;

    const syncCanSwitch = () => {
      const selectorEl = findFirstVisibleElement(['[data-tour="curriculum-first-student-selector"]']);
      if (selectorEl) {
        setCanSwitchCurriculumStudent(selectorEl.getAttribute('data-can-switch') !== 'false');
      }
    };
    syncCanSwitch();
    const checkTimer = window.setInterval(syncCanSwitch, 180);

    let switched = false;
    const handleStudentSwitched = () => {
      if (switched || cancelledRef.current) return;
      switched = true;
      scheduleTimer(() => {
        setStep('closing_curriculum_ready');
      }, reducedMotion ? 100 : 650);
    };

    window.addEventListener('sms-tour-curriculum-student-switched', handleStudentSwitched);
    return () => {
      window.clearInterval(checkTimer);
      window.removeEventListener('sms-tour-curriculum-student-switched', handleStudentSwitched);
    };
  }, [isOpen, step, reducedMotion, scheduleTimer]);

  // Final celebratory star outro timer (all navigation steps are 100% teacher-driven)
  useEffect(() => {
    if (!isOpen) return;

    if (step === 'closing_star_outro') {
      scheduleTimer(() => {
        finishAndClose();
      }, reducedMotion ? 260 : TOUR_TIMINGS.starOutroMs);
    }

    return () => {
      clearAllTimers();
    };
  }, [isOpen, step, reducedMotion, scheduleTimer, clearAllTimers, finishAndClose]);

  if (!isOpen) return null;

  // 1. Opening Stage
  if (step === 'opening') {
    return (
      <TourOpeningStage
        firstName={firstName}
        reducedMotion={reducedMotion}
        messages={messages}
        onCompleteOpening={handleCompleteOpening}
        onSkip={handleSkip}
      />
    );
  }

  // Inter-stage banners — manual-first with sparkly «متابعة» button so the teacher is never rushed
  if (step === 'curriculum_update_banner') {
    return (
      <TourStageTransitionBanner
        testId="tour-curriculum-update-banner"
        copy={TOUR_STAGE_TRANSITIONS.curriculum_update}
        reducedMotion={reducedMotion}
        onContinue={() => {
          clearAllTimers();
          setStep('closing_curriculum_intro');
        }}
        onSkip={handleSkip}
      />
    );
  }

  if (step === 'mushaf_update_banner') {
    return (
      <TourStageTransitionBanner
        testId="tour-mushaf-update-banner"
        copy={TOUR_STAGE_TRANSITIONS.mushaf_update}
        reducedMotion={reducedMotion}
        onContinue={() => {
          clearAllTimers();
          setStep('smart_mushaf_eye');
        }}
        onSkip={handleSkip}
      />
    );
  }

  if (step === 'transition_to_tracking') {
    return (
      <TourStageTransitionBanner
        testId="tour-transition-to-tracking"
        copy={TOUR_STAGE_TRANSITIONS.to_smart_tracking}
        reducedMotion={reducedMotion}
        onContinue={() => {
          clearAllTimers();
          setStep('tracking_first_student');
        }}
        onSkip={handleSkip}
      />
    );
  }

  if (step === 'transition_to_sheets') {
    return (
      <TourStageTransitionBanner
        testId="tour-transition-to-sheets"
        copy={TOUR_STAGE_TRANSITIONS.to_student_sheets}
        reducedMotion={reducedMotion}
        onContinue={() => {
          clearAllTimers();
          startStage4Navigation();
        }}
        onSkip={handleSkip}
      />
    );
  }

  // 5A. Closing Interstitial ("باقي خطوة عشان تستفيد من الرصد الذكي… جهّز مقررات طلابك")
  if (step === 'closing_interstitial') {
    return (
      <TourStageTransitionBanner
        testId="tour-closing-interstitial"
        copy={TOUR_STAGE_TRANSITIONS.to_curriculum_setup}
        reducedMotion={reducedMotion}
        onContinue={() => {
          clearAllTimers();
          startStage5CurriculumNavigation();
        }}
        onSkip={handleSkip}
      />
    );
  }

  // 5B. Final Star Spin & Shrink Outro (2-phase unmistakable star pop-in -> 540° spin & shrink)
  if (step === 'closing_star_outro') {
    return <TourStarOutro reducedMotion={reducedMotion} />;
  }

  // Spotlight Step Mapping
  let presentation: SpotlightStepPresentation | null = null;
  let onPrimaryAction: (() => void) | undefined;
  let onTargetUnavailable: (() => void) | undefined;

  switch (step) {
    case 'dashboard_flame':
      presentation = {
        stepKey: 'dashboard_flame',
        selectors: ['[data-tour="teacher-flame-card"]'],
        message: 'حضّر طلابك وارصد إنجازهم، وشاهد شعلة عطائك تكتمل. 🔥',
        allowTargetClick: false,
        emphasizeTarget: true,
        primaryActionLabel: 'متابعة الجولة',
        stageIndicator: '٢ / ٥',
        spotlightPadding: 10,
      };
      onPrimaryAction = handleContinueFromFlame;
      onTargetUnavailable = handleContinueFromFlame;
      break;

    case 'nav_tracking':
      presentation = {
        stepKey: 'nav_tracking',
        selectors: [
          '[data-tour="mobile-nav-studentTracking"]',
          '[data-tour="sidebar-nav-studentTracking"]',
        ],
        message: 'انتقل الآن إلى «المتابعة» لتجربة الرصد الذكي مباشرة',
        allowTargetClick: true,
        clickHint: 'اضغط على «المتابعة» للمتابعة',
        stageIndicator: '٢ / ٥',
        spotlightPadding: 6,
      };
      onTargetUnavailable = enterStage4OrNext;
      break;

    case 'tracking_first_student':
      presentation = {
        stepKey: 'tracking_first_student',
        selectors: [
          '[data-tour="tracking-first-student-mobile"]',
          '[data-tour="tracking-first-student-desktop"]',
        ],
        message: 'اختر طالبًا وجرّب الرصد الذكي',
        allowTargetClick: true,
        clickHint: 'اضغط على بطاقة الطالب لفتحه',
        stageIndicator: '٣ / ٥',
        spotlightPadding: 8,
      };
      onTargetUnavailable = enterStage4OrNext;
      break;

    case 'smart_tracks_overview':
      presentation = {
        stepKey: 'smart_tracks_overview',
        selectors: ['[data-tour="smart-mem-card"]'],
        scrollContainerSelector: '[data-tour="smart-tracking-scroll"]',
        message:
          'في الرصد الذكي ٣ مسارات: «الحفظ الجديد» لمقرر اليوم، و«التراكمي» لتثبيت المحفوظ القريب، و«المراجعة القديمة» لمراجعة الأجزاء السابقة.',
        subtext: 'سنشرح لك على «الحفظ الجديد» فقط، والتراكمي والمراجعة القديمة يعملان بنفس الطريقة تمامًا.',
        allowTargetClick: false,
        emphasizeTarget: true,
        primaryActionLabel: 'متابعة الجولة',
        stageIndicator: '٣ / ٥',
        spotlightPadding: 8,
      };
      onPrimaryAction = () => setStep('smart_recitation_status');
      onTargetUnavailable = () => setStep('smart_approve_btn');
      break;

    case 'smart_recitation_status':
      presentation = {
        stepKey: 'smart_recitation_status',
        selectors: ['[data-tour="smart-mem-status"]'],
        scrollContainerSelector: '[data-tour="smart-tracking-scroll"]',
        message:
          'من هنا تحدّد حالة التسميع: «سَمّع» لاعتماد الإنجاز وترحيل المقرر، أو «لم يُسمّع» ليبقى نفس المقرر للجلسة القادمة.',
        allowTargetClick: false,
        zoomTarget: true,
        primaryActionLabel: 'متابعة الجولة',
        stageIndicator: '٣ / ٥',
        spotlightPadding: 6,
      };
      onPrimaryAction = () => setStep('smart_mem_target');
      onTargetUnavailable = () => setStep('smart_mem_target');
      break;

    case 'smart_mem_target':
      presentation = {
        stepKey: 'smart_mem_target',
        selectors: ['[data-tour="smart-mem-target"]'],
        scrollContainerSelector: '[data-tour="smart-tracking-scroll"]',
        message:
          'وهنا «المستهدف» يعرض لك تسميع الطالب المطلوب اليوم (السورة والآيات)، ويوضّح لك كم وجه وسطر يسمّع تلقائيًا.',
        allowTargetClick: false,
        zoomTarget: true,
        primaryActionLabel: 'متابعة الجولة',
        stageIndicator: '٣ / ٥',
        spotlightPadding: 8,
      };
      onPrimaryAction = () => setStep('smart_ayah_stepper');
      onTargetUnavailable = () => setStep('smart_ayah_stepper');
      break;

    case 'smart_ayah_stepper':
      presentation = {
        stepKey: 'smart_ayah_stepper',
        selectors: ['[data-tour="smart-ayah-stepper"]'],
        scrollContainerSelector: '[data-tour="smart-tracking-scroll"]',
        message:
          'إذا المقرر من ٢ إلى ٤ والطالب سمّع إلى ٧، ارفع الرقم بـ«+». وإذا وقف عند ٣، خفّضه بـ«−».',
        allowTargetClick: false,
        zoomTarget: true,
        showAyahStepperDemo: true,
        primaryActionLabel: 'متابعة الجولة',
        stageIndicator: '٣ / ٥',
        spotlightPadding: 6,
      };
      onPrimaryAction = () => setStep('smart_mistakes_stepper');
      onTargetUnavailable = () => setStep('smart_mistakes_stepper');
      break;

    case 'smart_mistakes_stepper':
      presentation = {
        stepKey: 'smart_mistakes_stepper',
        selectors: ['[data-tour="smart-mem-mistakes"]'],
        scrollContainerSelector: '[data-tour="smart-tracking-scroll"]',
        message:
          'ومن عدّاد «الأخطاء» تسجّل عدد أخطاء الطالب بـ«+» أو «−» ليُحتسب التقييم والدرجة تلقائيًا.',
        subtext: 'ونفس هذه الخطوات (سَمّع، المستهدف، الآيات، الأخطاء) تنطبق تمامًا على التراكمي والمراجعة القديمة.',
        allowTargetClick: false,
        zoomTarget: true,
        primaryActionLabel: 'متابعة الجولة',
        stageIndicator: '٣ / ٥',
        spotlightPadding: 6,
      };
      onPrimaryAction = () => setStep('smart_mushaf_eye');
      onTargetUnavailable = () => setStep('smart_mushaf_eye');
      break;

    case 'smart_approve_btn':
      presentation = {
        stepKey: 'smart_approve_btn',
        selectors: ['[data-tour="smart-approve-btn"]'],
        message: 'وأخيرًا زر «اعتماد» يحفظ رصد اليوم ويرحّل مقرر الطالب تلقائيًا للجلسة القادمة.',
        subtext: 'اضغط «متابعة الجولة» للإكمال دون حفظ رصد تجريبي في سجل الطالب.',
        allowTargetClick: false,
        primaryActionLabel: 'متابعة الجولة',
        stageIndicator: '٣ / ٥',
        spotlightPadding: 8,
      };
      onPrimaryAction = () => {
        bridgeRef.current?.setSelectedStudent(null);
        bridgeRef.current?.setCurrentView('studentTracking');
        enterStage4OrNext();
      };
      onTargetUnavailable = () => {
        bridgeRef.current?.setSelectedStudent(null);
        bridgeRef.current?.setCurrentView('studentTracking');
        enterStage4OrNext();
      };
      break;

    case 'sheets_go_home':
      presentation = {
        stepKey: 'sheets_go_home',
        selectors: ['[data-tour="mobile-nav-dashboard"]', '[data-tour="sidebar-nav-dashboard"]'],
        message: 'اضغط أولًا على «الرئيسية» ثم نفتح كشوف الطلاب',
        allowTargetClick: true,
        clickHint: 'اضغط على «الرئيسية»',
        stageIndicator: '٤ / ٥',
        spotlightPadding: 6,
      };
      onTargetUnavailable = () => {
        bridgeRef.current?.setCurrentView('dashboard');
      };
      break;

    case 'sheets_open_more':
      presentation = {
        stepKey: 'sheets_open_more',
        selectors: ['[data-tour="mobile-nav-more"]'],
        message: 'افتح قائمة «المزيد» للوصول إلى «كشوف الطلاب»',
        allowTargetClick: true,
        clickHint: 'اضغط على «المزيد»',
        stageIndicator: '٤ / ٥',
        spotlightPadding: 6,
      };
      onTargetUnavailable = () => {
        bridgeRef.current?.setActiveSidebarCategory('cat_students');
        setStep('sheets_click_item');
      };
      break;

    case 'sheets_click_item':
      presentation = {
        stepKey: 'sheets_click_item',
        selectors: [
          '[data-tour="mobile-more-studentSheets"]',
          '[data-tour="mobile-nav-studentSheets"]',
          '[data-tour="sidebar-nav-studentSheets"]',
        ],
        message: 'اختر «كشوف الطلاب» لعرض كشف كل طالب وطباعته',
        allowTargetClick: true,
        clickHint: 'اضغط على «كشوف الطلاب»',
        stageIndicator: '٤ / ٥',
        spotlightPadding: 6,
      };
      onTargetUnavailable = () => setStep('closing_interstitial');
      break;

    case 'sheets_search':
      presentation = {
        stepKey: 'sheets_search',
        selectors: ['[data-tour="sheets-search-input"]'],
        message: 'من هنا تبحث باسم الطالب لتصل مباشرة إلى كشفه',
        subtext: 'اضغط «متابعة الجولة» للإكمال واستعراض كشف الطالب.',
        allowTargetClick: false,
        primaryActionLabel: 'متابعة الجولة',
        stageIndicator: '٤ / ٥',
        spotlightPadding: 8,
      };
      onPrimaryAction = () => {
        if (!bridgeRef.current?.hasStudents) {
          setStep('closing_interstitial');
          return;
        }
        if (findFirstVisibleElement(['[data-tour="sheets-open-first-btn"]'])) {
          setStep('sheets_open_first');
        } else if (findFirstVisibleElement(['[data-tour="sheets-paper-desktop"]'])) {
          setStep('sheets_table');
        } else {
          setStep('closing_interstitial');
        }
      };
      onTargetUnavailable = () => setStep('closing_interstitial');
      break;

    case 'sheets_open_first':
      presentation = {
        stepKey: 'sheets_open_first',
        selectors: ['[data-tour="sheets-open-first-btn"]'],
        message: 'اضغط لرؤية كشف أول طالب بعرض A4 واضح',
        allowTargetClick: true,
        clickHint: 'اضغط «اضغط لرؤية الكشف»',
        stageIndicator: '٤ / ٥',
        spotlightPadding: 8,
      };
      onTargetUnavailable = () => {
        if (findFirstVisibleElement(['[data-tour="sheets-paper-desktop"]'])) {
          setStep('sheets_table');
        } else {
          setStep('closing_interstitial');
        }
      };
      break;

    case 'sheets_table':
      presentation = {
        stepKey: 'sheets_table',
        selectors: ['[data-tour="sheets-paper-mobile"]', '[data-tour="sheets-paper-desktop"]'],
        message: 'تسميع الطالب ومقرراته، كلها في كشف واحد',
        allowTargetClick: false,
        primaryActionLabel: 'متابعة الجولة',
        stageIndicator: '٤ / ٥',
        spotlightPadding: 8,
      };
      onPrimaryAction = () => {
        window.dispatchEvent(new CustomEvent('sms-tour-close-a4-preview'));
        setStep('closing_interstitial');
      };
      onTargetUnavailable = () => setStep('closing_interstitial');
      break;

    case 'closing_go_home':
      presentation = {
        stepKey: 'closing_go_home',
        selectors: ['[data-tour="mobile-nav-dashboard"]', '[data-tour="sidebar-nav-dashboard"]'],
        message: TOUR_AUTO_NAV_NARRATION.toHome,
        allowTargetClick: true,
        clickHint: 'اضغط على «الرئيسية»',
        stageIndicator: '٥ / ٥',
        spotlightPadding: 6,
      };
      onTargetUnavailable = () => {
        bridgeRef.current?.setCurrentView('dashboard');
      };
      break;

    case 'closing_open_more':
      presentation = {
        stepKey: 'closing_open_more',
        selectors: ['[data-tour="mobile-nav-more"]'],
        message: TOUR_AUTO_NAV_NARRATION.toMore,
        allowTargetClick: true,
        clickHint: 'اضغط على «المزيد»',
        stageIndicator: '٥ / ٥',
        spotlightPadding: 6,
      };
      onTargetUnavailable = () => {
        bridgeRef.current?.setActiveSidebarCategory('cat_students');
        setStep('closing_click_curriculum');
      };
      break;

    case 'closing_click_curriculum':
      presentation = {
        stepKey: 'closing_click_curriculum',
        selectors: [
          '[data-tour="mobile-more-curriculumSetup"]',
          '[data-tour="mobile-nav-curriculumSetup"]',
          '[data-tour="sidebar-nav-curriculumSetup"]',
        ],
        message: TOUR_AUTO_NAV_NARRATION.toCurriculum,
        allowTargetClick: true,
        clickHint: 'اضغط على «إعداد المقررات»',
        stageIndicator: '٥ / ٥',
        spotlightPadding: 6,
      };
      onTargetUnavailable = () => {
        bridgeRef.current?.setIsMobileMoreOpen(false);
        bridgeRef.current?.setCurrentView('curriculumSetup');
        setStep('closing_curriculum_intro');
      };
      break;

    default: {
      const mushafStep = resolveMushafTourStep(step, {
        mode,
        setStep,
      });
      if (mushafStep) {
        presentation = mushafStep.presentation;
        onPrimaryAction = mushafStep.onPrimaryAction;
        onTargetUnavailable = mushafStep.onTargetUnavailable;
        break;
      }

      const curriculumStep = resolveCurriculumTourStep(step, {
        mode,
        canSwitchCurriculumStudent,
        setStep,
      });
      if (!curriculumStep) return null;
      presentation = curriculumStep.presentation;
      onPrimaryAction = curriculumStep.onPrimaryAction;
      onTargetUnavailable = curriculumStep.onTargetUnavailable;
      break;
    }
  }

  if (!presentation) return null;

  return (
    <SpotlightCoachmarkLayer
      step={presentation}
      reducedMotion={reducedMotion}
      onPrimaryAction={onPrimaryAction}
      onSkip={handleSkip}
      onTargetUnavailable={onTargetUnavailable}
      readyTimeoutMs={TOUR_TIMINGS.elementReadyTimeoutMs}
    />
  );
};

/**
 * غلاف الجولة: يفصل الجلسة كليًا عند الإغلاق لضمان بدء كل إعادة تشغيل بحالة نظيفة
 * دون أي مؤقتات أو خطوات متبقية من الجلسة السابقة.
 */
export const TahbeerReleaseTour: React.FC<TahbeerReleaseTourProps> = (props) => {
  if (!props.isOpen) return null;
  return <TahbeerReleaseTourSession {...props} />;
};
