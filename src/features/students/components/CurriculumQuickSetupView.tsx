/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/students/components/CurriculumQuickSetupView
 * شاشة الاختصار السريع لـ "إعداد المقررات" للطلبة مع التنقل الفوري بين الطلاب بالأسهم (يمين / يسار).
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Filter,
  Users,
} from 'lucide-react';
import type { Circle, Student, StudentSmartPlan } from '../../../types';
import { StudentSmartSetup } from '../../../components/StudentSmartSetup';

export interface CurriculumQuickSetupViewProps {
  students: Student[];
  circles: Circle[];
  selectedCircle?: Circle | null;
  initialStudent?: Student | null;
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  isReadOnlyArchive?: boolean;
  unsavedGuardRef?: React.MutableRefObject<(() => boolean) | null>;
  onUpdateStudent: (student: Student) => void;
}

function buildDefaultSmartPlan(student: Student): StudentSmartPlan {
  if (student.smartPlan) {
    const isBackward =
      student.smartPlan.memorizationDirection === 'backward' ||
      student.smartPlan.cumulativeDirection === 'backward';
    return {
      ...student.smartPlan,
      reviewDirection:
        student.smartPlan.reviewDirection || (isBackward ? 'backward' : 'forward'),
    };
  }
  return {
    assignedTrack: 'general',
    currentSurah: 78,
    currentAyah: 1,
    targetLinesPerDay: 15,
    cumulativeMode: 'accumulative',
    cumulativeStartSurah: 114,
    cumulativeStartAyah: 1,
    cumulativePagesAccumulated: 0,
    cumulativeCapPages: 10,
    reviewTrack: 'half_juz',
    reviewDirection: 'backward',
    memorizationDirection: 'backward',
    cumulativeDirection: 'backward',
  };
}

export const CurriculumQuickSetupView: React.FC<CurriculumQuickSetupViewProps> = ({
  students,
  circles,
  selectedCircle = null,
  initialStudent = null,
  activeTrackingYear,
  activeTrackingMonth,
  isReadOnlyArchive = false,
  unsavedGuardRef,
  onUpdateStudent,
}) => {
  const [circleFilterId, setCircleFilterId] = useState<string>(() =>
    selectedCircle?.id ? selectedCircle.id : 'all',
  );

  // Sync circle filter if selectedCircle changes externally
  useEffect(() => {
    if (selectedCircle?.id) {
      setCircleFilterId(selectedCircle.id);
    }
  }, [selectedCircle?.id]);

  const activeStudentsPool = useMemo(() => {
    return students.filter((s) => {
      if (!s || s.isDeleted || s.status === 'inactive' || s.enrollmentStatus === 'discontinued') {
        return false;
      }
      if (circleFilterId !== 'all' && s.circleId !== circleFilterId) {
        return false;
      }
      return true;
    });
  }, [students, circleFilterId]);

  const [currentStudentId, setCurrentStudentId] = useState<string>(() => {
    if (initialStudent && activeStudentsPool.some((s) => s.id === initialStudent.id)) {
      return initialStudent.id;
    }
    return activeStudentsPool[0]?.id || '';
  });

  // Ensure currentStudentId always points to a valid student in activeStudentsPool
  useEffect(() => {
    if (activeStudentsPool.length === 0) {
      setCurrentStudentId('');
      return;
    }
    if (!activeStudentsPool.some((s) => s.id === currentStudentId)) {
      setCurrentStudentId(activeStudentsPool[0].id);
    }
  }, [activeStudentsPool, currentStudentId]);

  const currentIndex = useMemo(() => {
    const idx = activeStudentsPool.findIndex((s) => s.id === currentStudentId);
    return idx >= 0 ? idx : 0;
  }, [activeStudentsPool, currentStudentId]);

  const currentStudent = activeStudentsPool[currentIndex] || null;

  const [currentPlan, setCurrentPlan] = useState<StudentSmartPlan>(() =>
    currentStudent ? buildDefaultSmartPlan(currentStudent) : buildDefaultSmartPlan({} as Student),
  );
  const [isSavedToast, setIsSavedToast] = useState(false);

  // Unsaved-changes guard state
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const hasUnsavedChangesRef = useRef(false);
  hasUnsavedChangesRef.current = hasUnsavedChanges;

  const [showDiscardAction, setShowDiscardAction] = useState(false);
  const [unsavedAlertTrigger, setUnsavedAlertTrigger] = useState(0);
  const [unsavedAlertMessage, setUnsavedAlertMessage] = useState<string>(
    'احفظ التغييرات أولاً قبل المغادرة',
  );
  const [isHeaderAlertFlashing, setIsHeaderAlertFlashing] = useState(false);
  const [discardResetKey, setDiscardResetKey] = useState(0);
  const headerFlashTimerRef = useRef<number | null>(null);

  const triggerUnsavedWarning = useCallback((reason: 'leave' | 'student' | 'circle') => {
    setShowDiscardAction(true);
    setUnsavedAlertMessage(
      reason === 'student'
        ? 'احفظ التغييرات أولاً قبل تبديل الطالب'
        : reason === 'circle'
          ? 'احفظ التغييرات أولاً قبل تغيير الحلقة'
          : 'احفظ التغييرات أولاً قبل المغادرة',
    );
    setUnsavedAlertTrigger((prev) => prev + 1);
    setIsHeaderAlertFlashing(true);
    if (headerFlashTimerRef.current) {
      window.clearTimeout(headerFlashTimerRef.current);
    }
    headerFlashTimerRef.current = window.setTimeout(() => {
      setIsHeaderAlertFlashing(false);
      headerFlashTimerRef.current = null;
    }, 850);
  }, []);

  useEffect(() => {
    return () => {
      if (headerFlashTimerRef.current) {
        window.clearTimeout(headerFlashTimerRef.current);
      }
    };
  }, []);

  // Register synchronous navigation guard with App shell
  useEffect(() => {
    if (!unsavedGuardRef) return;
    unsavedGuardRef.current = () => {
      if (isReadOnlyArchive || !hasUnsavedChangesRef.current) {
        return true;
      }
      triggerUnsavedWarning('leave');
      return false;
    };
    return () => {
      if (unsavedGuardRef) {
        unsavedGuardRef.current = null;
      }
    };
  }, [unsavedGuardRef, isReadOnlyArchive, triggerUnsavedWarning]);

  // Warn on browser refresh/close if there are unsaved curriculum edits
  useEffect(() => {
    if (!hasUnsavedChanges || isReadOnlyArchive) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges, isReadOnlyArchive]);

  // Sync plan when switching between students
  useEffect(() => {
    if (currentStudent) {
      setCurrentPlan(buildDefaultSmartPlan(currentStudent));
      setHasUnsavedChanges(false);
      setShowDiscardAction(false);
      setIsHeaderAlertFlashing(false);
    }
  }, [currentStudent?.id, currentStudent?.smartPlan]);

  const handleDirtyChange = useCallback((isDirty: boolean) => {
    setHasUnsavedChanges(isDirty);
    if (!isDirty) {
      setShowDiscardAction(false);
      setIsHeaderAlertFlashing(false);
    }
  }, []);

  const handleDiscardChanges = useCallback(() => {
    if (!currentStudent) return;
    setCurrentPlan(buildDefaultSmartPlan(currentStudent));
    setHasUnsavedChanges(false);
    setShowDiscardAction(false);
    setIsHeaderAlertFlashing(false);
    setUnsavedAlertTrigger(0);
    setDiscardResetKey((prev) => prev + 1);
  }, [currentStudent]);

  const totalStudents = activeStudentsPool.length;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < totalStudents - 1;

  const notifyTourStudentSwitched = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sms-tour-curriculum-student-switched'));
    }
  };

  const guardStudentSwitch = (reason: 'student' | 'circle' = 'student'): boolean => {
    if (!isReadOnlyArchive && hasUnsavedChangesRef.current) {
      triggerUnsavedWarning(reason);
      return false;
    }
    return true;
  };

  const handleGoPrev = () => {
    if (!hasPrev) return;
    if (!guardStudentSwitch('student')) return;
    setCurrentStudentId(activeStudentsPool[currentIndex - 1].id);
    notifyTourStudentSwitched();
  };

  const handleGoNext = () => {
    if (!hasNext) return;
    if (!guardStudentSwitch('student')) return;
    setCurrentStudentId(activeStudentsPool[currentIndex + 1].id);
    notifyTourStudentSwitched();
  };

  const circleNameMap = useMemo(
    () => new Map(circles.map((c) => [c.id, c.name])),
    [circles],
  );

  const currentCircleName =
    (currentStudent?.circleId && circleNameMap.get(currentStudent.circleId)) || 'غير محدد';

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  return (
    <div className="space-y-4 pb-28 lg:pb-10 animate-in fade-in duration-200" dir="rtl">
      {/* شريط التنقل السريع بين الطلاب بالأسهم يمين ويسار */}
      <motion.div
        data-tour="curriculum-quick-setup-card"
        animate={
          isHeaderAlertFlashing && !prefersReducedMotion
            ? { x: [0, -7, 7, -5, 5, -2, 2, 0] }
            : { x: 0 }
        }
        transition={{ duration: 0.42, ease: 'easeInOut' }}
        className={`sticky top-2 z-30 backdrop-blur-md rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-md space-y-3 transition-colors duration-200 ${
          isHeaderAlertFlashing
            ? 'bg-rose-50/95 border-2 border-rose-500 ring-4 ring-rose-500/20'
            : showDiscardAction && hasUnsavedChanges
              ? 'bg-white/95 border-2 border-rose-400/90'
              : 'bg-white/95 border border-slate-200/90'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div
              className={`p-2 rounded-xl border shrink-0 transition-colors ${
                showDiscardAction && hasUnsavedChanges
                  ? 'bg-rose-100 text-rose-700 border-rose-300'
                  : 'bg-emerald-50 text-[#064E3B] border-emerald-200/60'
              }`}
            >
              {showDiscardAction && hasUnsavedChanges ? (
                <AlertTriangle size={20} />
              ) : (
                <Compass size={20} />
              )}
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900">
                إعداد المقررات السريع
              </h2>
              <p
                className={`text-[11px] font-bold transition-colors ${
                  showDiscardAction && hasUnsavedChanges ? 'text-rose-700' : 'text-slate-500'
                }`}
              >
                {showDiscardAction && hasUnsavedChanges
                  ? unsavedAlertMessage
                  : 'تنقّل بين الطلاب بالأسهم لإعداد وتحديث مقرراتهم مباشرة'}
              </p>
            </div>
          </div>

          {/* فلتر الحلقات السريع */}
          {circles.length > 1 && (
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <Filter size={13} className="text-[#064E3B] shrink-0" />
              <select
                value={circleFilterId}
                onChange={(e) => {
                  const nextCircleId = e.target.value;
                  if (nextCircleId === circleFilterId) return;
                  if (!guardStudentSwitch('circle')) return;
                  setCircleFilterId(nextCircleId);
                }}
                aria-label="تصفية حسب الحلقة"
                className="bg-transparent text-xs font-extrabold text-slate-800 outline-none cursor-pointer max-w-[160px] sm:max-w-[220px] truncate"
              >
                <option value="all">كل الحلقات ({students.length})</option>
                {circles.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* شريط الأسهم (يمين = السابق / يسار = التالي) مع اسم الطالب وقائمة القفز السريع */}
        {currentStudent ? (
          <div
            data-tour="curriculum-first-student-selector"
            data-can-switch={totalStudents > 1 ? 'true' : 'false'}
            className="flex items-center justify-between gap-2 bg-slate-50/90 border border-slate-200/80 rounded-2xl p-2 sm:p-2.5"
          >
            {/* زر السهم الأيمن: الطالب السابق */}
            <button
              type="button"
              data-tour="curriculum-student-prev-btn"
              onClick={handleGoPrev}
              disabled={!hasPrev}
              title="الطالب السابق"
              className="h-10 sm:h-11 px-3 sm:px-4 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-[#064E3B]/40 disabled:opacity-35 disabled:pointer-events-none text-slate-800 hover:text-[#064E3B] font-black text-xs flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <ChevronRight size={18} />
              <span className="hidden xs:inline">السابق</span>
            </button>

            {/* بطاقة الطالب الحالي + القائمة المنسدلة للانتقال المباشر */}
            <div className="flex-1 min-w-0 flex flex-col items-center justify-center text-center px-1">
              <div className="flex items-center justify-center gap-2 max-w-full">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#064E3B] text-white font-black text-xs sm:text-sm flex items-center justify-center shrink-0 shadow-2xs">
                  {(currentStudent.fullName || 'ط').trim().charAt(0)}
                </div>
                <select
                  value={currentStudent.id}
                  onChange={(e) => {
                    if (e.target.value !== currentStudent.id) {
                      if (!guardStudentSwitch('student')) return;
                      setCurrentStudentId(e.target.value);
                      notifyTourStudentSwitched();
                    }
                  }}
                  aria-label="اختيار الطالب"
                  className="bg-transparent text-xs sm:text-sm font-black text-slate-900 outline-none cursor-pointer truncate max-w-[170px] sm:max-w-[300px] text-center"
                >
                  {activeStudentsPool.map((s, idx) => (
                    <option key={s.id} value={s.id}>
                      {idx + 1}. {s.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-center gap-2 mt-1 text-[11px] font-bold text-slate-500 flex-wrap">
                <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200/80 text-slate-700 font-black tabular-nums">
                  {currentIndex + 1} من {totalStudents}
                </span>
                <span className="truncate max-w-[150px] sm:max-w-[240px]">
                  حلقة: {currentCircleName}
                </span>
              </div>
            </div>

            {/* زر السهم الأيسر: الطالب التالي */}
            <button
              type="button"
              data-tour="curriculum-student-next-btn"
              onClick={handleGoNext}
              disabled={!hasNext}
              title="الطالب التالي"
              className="h-10 sm:h-11 px-3 sm:px-4 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 hover:border-[#064E3B]/40 disabled:opacity-35 disabled:pointer-events-none text-slate-800 hover:text-[#064E3B] font-black text-xs flex items-center gap-1.5 shadow-2xs active:scale-95 transition-all cursor-pointer shrink-0"
            >
              <span className="hidden xs:inline">التالي</span>
              <ChevronLeft size={18} />
            </button>
          </div>
        ) : null}
      </motion.div>

      {/* إشعار الحفظ */}
      <AnimatePresence>
        {isSavedToast && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-3 bg-emerald-600 text-white text-xs font-black rounded-2xl flex items-center justify-center gap-2 shadow-md"
          >
            <CheckCircle2 size={16} />
            <span>تم حفظ مقرر الطالب ({currentStudent?.fullName}) بنجاح</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* محتوى إعداد المقرر للطالب الحالي */}
      {!currentStudent ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-2xs space-y-2">
          <Users className="mx-auto text-slate-300" size={40} />
          <p className="text-sm font-black text-slate-700">لا يوجد طلاب في هذا النطاق</p>
          <p className="text-xs font-bold text-slate-400">
            اختر حلقة أخرى أو أضف طلاباً للبدء بإعداد المقررات.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-2xs space-y-4">
          <StudentSmartSetup
            key={`${currentStudent.id}-${discardResetKey}`}
            plan={currentPlan}
            hideSaveButton={isReadOnlyArchive}
            onDirtyChange={handleDirtyChange}
            onDiscard={handleDiscardChanges}
            showDiscardButton={showDiscardAction}
            unsavedAlertTrigger={unsavedAlertTrigger}
            unsavedAlertMessage={unsavedAlertMessage}
            onChange={(updatedPlan) => {
              if (isReadOnlyArchive) return;
              setCurrentPlan(updatedPlan);
            }}
            circleId={currentStudent.circleId}
            studentName={currentStudent.fullName}
            onSave={(planToSave) => {
              if (isReadOnlyArchive) return;
              const finalPlan = planToSave || currentPlan;
              setCurrentPlan(finalPlan);
              setHasUnsavedChanges(false);
              setShowDiscardAction(false);
              setIsHeaderAlertFlashing(false);
              setUnsavedAlertTrigger(0);
              onUpdateStudent({
                ...currentStudent,
                smartPlan: finalPlan,
              });
              setIsSavedToast(true);
              setTimeout(() => setIsSavedToast(false), 3000);
            }}
          />
        </div>
      )}
    </div>
  );
};
