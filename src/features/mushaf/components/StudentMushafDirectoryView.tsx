/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/mushaf/components/StudentMushafDirectoryView
 * شاشة اختصار «مصحف الطالب» من القائمة الجانبية و«المزيد»:
 * تتيح البحث عن أي طالب وتصفية الحلقات ثم استعراض مصحفه وأخطائه في الدورة النشطة فقط.
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  Filter,
  Search,
  User,
} from 'lucide-react';
import type { AcademicCycle, Circle, Student } from '../../../types';
import {
  filterMushafNotesForCycle,
  toArabicIndicDigits,
} from '../engine/mushafEngine';
import { StudentMushafReview } from './StudentMushafReview';

interface StudentMushafDirectoryViewProps {
  students: Student[];
  circles: Circle[];
  selectedCircle: Circle | null;
  activeCycle?: AcademicCycle | null;
  isReadOnly?: boolean;
  onUpdateStudent: (student: Student) => void;
}

export const StudentMushafDirectoryView: React.FC<StudentMushafDirectoryViewProps> = ({
  students,
  circles,
  selectedCircle,
  activeCycle,
  isReadOnly = false,
  onUpdateStudent,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [circleFilter, setCircleFilter] = useState<string>('all');
  const [onlyWithNotes, setOnlyWithNotes] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  const circleNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of circles) {
      map.set(c.id, c.name);
    }
    return map;
  }, [circles]);

  const enrichedStudents = useMemo(() => {
    return students
      .filter((s) => !s.isDeleted)
      .map((student) => {
        const cycleNotes = filterMushafNotesForCycle(student.mushafNotes, activeCycle);
        let errorCount = 0;
        let hesitationCount = 0;
        let warningCount = 0;
        for (const n of cycleNotes) {
          if (n.type === 'error') errorCount++;
          else if (n.type === 'hesitation') hesitationCount++;
          else warningCount++;
        }
        return {
          student,
          circleName: student.circleId ? circleNameById.get(student.circleId) || 'بدون حلقة' : 'بدون حلقة',
          errorCount,
          hesitationCount,
          warningCount,
          totalNotes: cycleNotes.length,
        };
      });
  }, [students, activeCycle, circleNameById]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedStudents
      .filter((item) => {
        if (!selectedCircle && circleFilter !== 'all' && item.student.circleId !== circleFilter) {
          return false;
        }
        if (onlyWithNotes && item.totalNotes === 0) {
          return false;
        }
        if (q) {
          const matchesName = item.student.fullName.toLowerCase().includes(q);
          const matchesId = item.student.id.toLowerCase().includes(q);
          const matchesCircle = item.circleName.toLowerCase().includes(q);
          return matchesName || matchesId || matchesCircle;
        }
        return true;
      })
      .sort((a, b) => {
        if (b.totalNotes !== a.totalNotes) return b.totalNotes - a.totalNotes;
        return a.student.fullName.localeCompare(b.student.fullName, 'ar');
      });
  }, [enrichedStudents, selectedCircle, circleFilter, onlyWithNotes, searchQuery]);

  const activeStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? null,
    [students, selectedStudentId],
  );

  const handleDeleteNoteForActiveStudent = (noteId: string) => {
    if (!activeStudent || isReadOnly) return;
    const nextNotes = (activeStudent.mushafNotes || []).filter((n) => n.id !== noteId);
    onUpdateStudent({
      ...activeStudent,
      mushafNotes: nextNotes,
      updatedAt: new Date().toISOString(),
    });
  };

  if (activeStudent) {
    return (
      <div dir="rtl" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedStudentId(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs transition-colors"
          >
            <ArrowRight className="h-4 w-4" />
            <span>العودة لقائمة الطلاب</span>
          </button>

          {activeStudent.circleId && circleNameById.has(activeStudent.circleId) && (
            <span className="rounded-xl bg-[#064E3B]/10 dark:bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-[#064E3B] dark:text-emerald-300">
              {circleNameById.get(activeStudent.circleId)}
            </span>
          )}
        </div>

        <StudentMushafReview
          student={activeStudent}
          activeCycle={activeCycle}
          isReadOnly={isReadOnly}
          onDeleteNote={handleDeleteNoteForActiveStudent}
        />
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-4">
      {/* ترويسة وشريط البحث */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#064E3B] text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                مصحف الطالب
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {activeCycle
                  ? `ابحث عن طالب لاستعراض أخطائه وتنبيهاته في الدورة النشطة (${activeCycle.name})`
                  : 'ابحث عن طالب لاستعراض أخطائه وملاحظات التسميع في المصحف'}
              </p>
            </div>
          </div>

          <span className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 tabular-nums">
            {toArabicIndicDigits(filteredStudents.length)} طالب
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم الطالب أو الحلقة..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800 ps-9 pe-3 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-[#064E3B] focus:outline-none focus:ring-2 focus:ring-[#064E3B]/20"
            />
          </div>

          {!selectedCircle && circles.length > 1 && (
            <select
              value={circleFilter}
              onChange={(e) => setCircleFilter(e.target.value)}
              aria-label="تصفية حسب الحلقة"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAF9F6] dark:bg-slate-800 px-3 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-200 focus:border-[#064E3B] focus:outline-none"
            >
              <option value="all">جميع الحلقات</option>
              {circles.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setOnlyWithNotes((prev) => !prev)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-bold transition-colors ${
              onlyWithNotes
                ? 'bg-[#064E3B] text-white border-[#064E3B]'
                : 'bg-[#FAF9F6] dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <Filter className="h-4 w-4" />
            <span>بها ملاحظات فقط</span>
          </button>
        </div>
      </div>

      {/* قائمة الطلاب */}
      {filteredStudents.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          لا يوجد طلاب مطابقون لخيارات البحث الحالية.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredStudents.map((item) => (
            <button
              key={item.student.id}
              type="button"
              onClick={() => setSelectedStudentId(item.student.id)}
              className="group flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-start shadow-xs hover:border-[#064E3B]/50 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 group-hover:bg-[#064E3B]/10 group-hover:text-[#064E3B] transition-colors">
                    <User className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      {item.student.fullName}
                    </h3>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {item.circleName}
                    </p>
                  </div>
                </div>
                <ChevronLeft className="h-4 w-4 shrink-0 text-slate-400 group-hover:-translate-x-0.5 group-hover:text-[#064E3B] transition-all" />
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold tabular-nums">
                {item.totalNotes === 0 ? (
                  <span className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-0.5 text-emerald-700 dark:text-emerald-300">
                    سجل متقن (بدون ملاحظات)
                  </span>
                ) : (
                  <>
                    {item.errorCount > 0 && (
                      <span className="rounded-lg bg-rose-100 dark:bg-rose-950/60 px-2 py-0.5 text-rose-700 dark:text-rose-300">
                        خطأ: {toArabicIndicDigits(item.errorCount)}
                      </span>
                    )}
                    {item.hesitationCount > 0 && (
                      <span className="rounded-lg bg-violet-100 dark:bg-violet-950/60 px-2 py-0.5 text-violet-700 dark:text-violet-300">
                        تردد: {toArabicIndicDigits(item.hesitationCount)}
                      </span>
                    )}
                    {item.warningCount > 0 && (
                      <span className="rounded-lg bg-sky-100 dark:bg-sky-950/60 px-2 py-0.5 text-sky-700 dark:text-sky-300">
                        تنبيه: {toArabicIndicDigits(item.warningCount)}
                      </span>
                    )}
                  </>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
