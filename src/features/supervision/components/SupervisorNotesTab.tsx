/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/supervision/components/SupervisorNotesTab
 * قسم "ملاحظات المعلمين":
 * يعرض ملاحظات جلسات التسميع والملاحظات السلوكية وملاحظات المصحف في قائمة زمنية هادئة
 * دون بطاقات مكدسة أو شارات زائدة، مع وصول مباشر لملف الطالب.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft } from 'lucide-react';
import type { Student } from '../../../types';
import type { SupervisionNoteSource, SupervisorNoteItem } from '../types';
import { SupervisorPaginationBar } from './SupervisorPaginationBar';

interface SupervisorNotesTabProps {
  notes: SupervisorNoteItem[];
  isDesktop: boolean;
  onOpenStudentNotes: (student: Student) => void;
  onMarkNoteHandled?: (note: SupervisorNoteItem) => void;
}

const SOURCE_META: Record<
  Exclude<SupervisionNoteSource, 'all'>,
  { label: string; color: string }
> = {
  session: { label: 'جلسة التسميع', color: 'text-[#064E3B]' },
  behavior: { label: 'ملاحظة سلوكية', color: 'text-amber-700' },
  mushaf: { label: 'ملاحظة مصحف', color: 'text-rose-700' },
};

export const SupervisorNotesTab: React.FC<SupervisorNotesTabProps> = ({
  notes,
  isDesktop,
  onOpenStudentNotes,
  onMarkNoteHandled,
}) => {
  const [source, setSource] = useState<SupervisionNoteSource>('all');
  const [currentPage, setCurrentPage] = useState<number>(1);

  const pageSize = isDesktop ? 15 : 10;

  const counts = useMemo(() => {
    const map: Record<SupervisionNoteSource, number> = {
      all: notes.length,
      session: 0,
      behavior: 0,
      mushaf: 0,
    };
    for (const n of notes) map[n.source] += 1;
    return map;
  }, [notes]);

  const filtered = useMemo(
    () => (source === 'all' ? notes : notes.filter((n) => n.source === source)),
    [notes, source],
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [source, notes.length, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pageNotes = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize],
  );

  const filters: Array<{ id: SupervisionNoteSource; label: string }> = [
    { id: 'all', label: 'الكل' },
    { id: 'session', label: 'جلسات التسميع' },
    { id: 'behavior', label: 'سلوكية' },
    { id: 'mushaf', label: 'مصحف' },
  ];

  return (
    <div className="space-y-3" dir="rtl">
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {filters.map((f) => {
          const active = source === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setSource(f.id)}
              className={`shrink-0 min-h-[40px] sm:min-h-[36px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                active
                  ? 'bg-[#064E3B] text-white'
                  : 'bg-white border border-slate-200/90 text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{f.label}</span>
              <span className={active ? 'text-emerald-200 font-mono' : 'text-slate-400 font-mono'}>
                {counts[f.id]}
              </span>
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/90 py-14 px-6 text-center">
          <p className="text-sm font-bold text-slate-600">
            لا توجد ملاحظات مسجلة في هذا النطاق الزمني.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100">
          {pageNotes.map((note) => {
            const meta = SOURCE_META[note.source];
            const canMarkHandled =
              Boolean(onMarkNoteHandled) &&
              Boolean(note.rawNoteId) &&
              (note.source === 'behavior' || note.source === 'mushaf');
            return (
              <div
                key={note.id}
                className="px-4 py-3.5 hover:bg-[#FAF9F6] transition-colors flex items-start justify-between gap-3 first:rounded-t-2xl last:rounded-b-2xl"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] font-bold text-slate-500 tabular-nums">
                    <span className={meta.color}>{meta.label}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-900 font-black">{note.student.fullName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{note.circleName}</span>
                    <span aria-hidden="true">·</span>
                    <span>المعلم: {note.teacherName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{note.date}</span>
                    {typeof note.pointsDelta === 'number' && note.pointsDelta !== 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-mono font-black ${
                            note.pointsDelta > 0 ? 'text-[#064E3B]' : 'text-rose-700'
                          }`}
                        >
                          {note.pointsDelta > 0 ? `+${note.pointsDelta}` : note.pointsDelta} نقطة
                        </span>
                      </>
                    )}
                  </div>

                  {note.title && (
                    <div className="text-xs font-black text-slate-800">{note.title}</div>
                  )}

                  <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                    {note.body}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {canMarkHandled && (
                    <div className="relative group/handled">
                      <button
                        type="button"
                        onClick={() => onMarkNoteHandled?.(note)}
                        aria-label={`تحديد ملاحظة ${note.student.fullName} كـ تم التعامل`}
                        title="تحديد كـ تم التعامل (تبقى الدرجات المخصومة كما هي)"
                        className="min-w-[36px] min-h-[36px] rounded-xl text-emerald-700 bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-200 hover:border-emerald-600 inline-flex items-center justify-center transition-all cursor-pointer active:scale-95"
                      >
                        <Check size={15} strokeWidth={2.5} />
                      </button>
                      <span className="pointer-events-none opacity-0 group-hover/handled:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold whitespace-nowrap shadow-md z-20">
                        تحديد كـ تم التعامل
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenStudentNotes(note.student)}
                    aria-label={`ملاحظات الطالب ${note.student.fullName}`}
                    className="min-h-[36px] px-2.5 rounded-xl text-xs font-bold text-slate-500 hover:text-[#064E3B] hover:bg-emerald-50/70 inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                  >
                    <span className="hidden sm:inline">الملاحظات</span>
                    <ChevronLeft size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SupervisorPaginationBar
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={filtered.length}
        pageSize={pageSize}
        itemLabel="ملاحظة"
        onPageChange={setCurrentPage}
      />
    </div>
  );
};
