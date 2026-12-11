/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/students/components/CurriculumQuickSetupView
 * شاشة الاختصار السريع لـ "إعداد المقررات" للطلبة مع التنقل الفوري بين الطلاب بالأسهم (يمين / يسار).
 */

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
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

  // Sync plan when switching between students
  useEffect(() => {
    if (currentStudent) {
      setCurrentPlan(buildDefaultSmartPlan(currentStudent));
    }
  }, [currentStudent?.id, currentStudent?.smartPlan]);

  const totalStudents = activeStudentsPool.length;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < totalStudents - 1;

  const notifyTourStudentSwitched = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sms-tour-curriculum-student-switched'));
    }
  };

  const handleGoPrev = () => {
    if (hasPrev) {
      setCurrentStudentId(activeStudentsPool[currentIndex - 1].id);
      notifyTourStudentSwitched();
    }
  };

  const handleGoNext = () => {
    if (hasNext) {
      setCurrentStudentId(activeStudentsPool[currentIndex + 1].id);
      notifyTourStudentSwitched();
    }
  };

  const circleNameMap = useMemo(
    () => new Map(circles.map((c) => [c.id, c.name])),
    [circles],
  );

  const currentCircleName =
    (currentStudent?.circleId && circleNameMap.get(currentStudent.circleId)) || 'غير محدد';

  return (
    <div className="space-y-4 pb-24 lg:pb-8 animate-in fade-in duration-200" dir="rtl">
      {/* شريط التنقل السريع بين الطلاب بالأسهم يمين ويسار */}
      <div
        data-tour="curriculum-quick-setup-card"
        className="sticky top-2 z-30 bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-slate-200/90 shadow-md space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-50 text-[#064E3B] border border-emerald-200/60 shrink-0">
              <Compass size={20} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900">
                إعداد المقررات السريع
              </h2>
              <p className="text-[11px] font-bold text-slate-500">
                تنقّل بين الطلاب بالأسهم لإعداد وتحديث مقرراتهم مباشرة
              </p>
            </div>
          </div>

          {/* فلتر الحلقات السريع */}
          {circles.length > 1 && (
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
              <Filter size={13} className="text-[#064E3B] shrink-0" />
              <select
                value={circleFilterId}
                onChange={(e) => setCircleFilterId(e.target.value)}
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
      </div>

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
            key={currentStudent.id}
            plan={currentPlan}
            hideSaveButton={isReadOnlyArchive}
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
