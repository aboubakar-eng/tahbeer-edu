/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/students/components/StudentNotesTab
 * تبويب "سجل السلوك والملاحظات" داخل ملف الطالب:
 * يقسّم الملاحظات إلى (ملاحظات واردة) و(تم التعامل) مع تصفية فورية،
 * وزر أخضر بعلامة صح لتحديد الملاحظة كـ "تم التعامل" دون التأثير على الدرجات المخصومة.
 */

import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Edit,
  Inbox,
  MessageSquare,
  PlusCircle,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import type { BehaviorNote, Student } from '../../../types';
import { ConfirmDialog } from '../../shared/modals';

export type StudentNotesFilter = 'all' | 'incoming' | 'handled';

export interface StudentNotesTabProps {
  student: Student;
  onUpdateStudent?: (student: Student) => void;
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  isReadOnlyArchive?: boolean;
}

function formatArabicNoteDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  const hijriDate = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
  const gregorianDate = new Intl.DateTimeFormat('ar-SA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(d);
  return `${hijriDate} | ${gregorianDate}م`;
}

export const StudentNotesTab: React.FC<StudentNotesTabProps> = ({
  student,
  onUpdateStudent,
  activeTrackingYear,
  activeTrackingMonth,
  isReadOnlyArchive = false,
}) => {
  const [filter, setFilter] = useState<StudentNotesFilter>('all');
  const [isCreatingNote, setIsCreatingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(null);
  const [noteToDelete, setNoteToDelete] = useState<string | null>(null);
  const [newNote, setNewNote] = useState<{
    title: string;
    description: string;
    pointsDeducted: number | string;
    image?: string;
    type?: 'positive' | 'negative';
    date: string;
  }>({
    title: '',
    description: '',
    pointsDeducted: 0,
    image: '',
    type: 'positive',
    date: new Date().toISOString().split('T')[0],
  });

  const allNotes = student.behaviorNotes || [];

  const { incomingNotes, handledNotes } = useMemo(() => {
    const incoming: BehaviorNote[] = [];
    const handled: BehaviorNote[] = [];
    for (const note of allNotes) {
      if (note.handled) {
        handled.push(note);
      } else {
        incoming.push(note);
      }
    }
    return { incomingNotes: incoming, handledNotes: handled };
  }, [allNotes]);

  const handleToggleHandled = (
    e: React.MouseEvent,
    noteId: string,
    markHandled: boolean,
  ) => {
    e.stopPropagation();
    if (isReadOnlyArchive || !onUpdateStudent) return;
    // تحديث حالة المعالجة فقط دون أي مساس بقيمة pointsDeducted المخصومة
    onUpdateStudent({
      ...student,
      behaviorNotes: allNotes.map((n) =>
        n.id === noteId
          ? {
              ...n,
              handled: markHandled,
              handledAt: markHandled ? new Date().toISOString() : undefined,
            }
          : n,
      ),
    });
  };

  const handleDownloadSingleNote = (e: React.MouseEvent, note: BehaviorNote) => {
    e.stopPropagation();
    let singleText = `*اسم الطالب:* ${student.fullName}\n\n`;
    singleText += `*عنوان الملاحظة:* ${note.title}\n`;
    singleText += `*الحالة:* ${note.handled ? 'تم التعامل' : 'واردة'}\n`;
    singleText += `*التاريخ:* ${note.date ? formatArabicNoteDate(note.date) : 'غير محدد'}\n`;
    singleText += `*التفاصيل:*\n\`${note.description || 'لا يوجد'}\`\n`;
    singleText += `*نقاط السلوك:* ${note.pointsDeducted !== 0 ? Math.abs(note.pointsDeducted) : 0}\n\n`;
    singleText += `تم الارسال بواسطة النظام\n--`;

    if (navigator.share) {
      navigator
        .share({
          title: `ملاحظة الطالب ${student.fullName}`,
          text: singleText,
        })
        .catch(console.error);
    } else {
      const blob = new Blob([singleText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ملاحظة_${student.fullName}_${note.title}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleDownloadNotes = () => {
    const positiveNotes = allNotes.filter((n) => n.pointsDeducted >= 0);
    const negativeNotes = allNotes.filter((n) => n.pointsDeducted < 0);

    let text = `*اسم الطالب:* ${student.fullName}\n\n`;

    if (positiveNotes.length > 0) {
      text += `*الملاحظات الايجابية:*\n`;
      positiveNotes.forEach((note) => {
        text += `*عنوان الملاحظة:* ${note.title}\n`;
        text += `*الحالة:* ${note.handled ? 'تم التعامل' : 'واردة'}\n`;
        text += `*التاريخ:* ${note.date ? formatArabicNoteDate(note.date) : 'غير محدد'}\n`;
        text += `*التفاصيل:*\n\`${note.description || 'لا يوجد'}\`\n`;
        text += `*نقاط السلوك:* ${note.pointsDeducted !== 0 ? Math.abs(note.pointsDeducted) : 0}\n\n`;
      });
      text += '------\n\n';
    }

    if (negativeNotes.length > 0) {
      text += `*الملاحظات السلبية:*\n`;
      negativeNotes.forEach((note) => {
        text += `*عنوان الملاحظة:* ${note.title}\n`;
        text += `*الحالة:* ${note.handled ? 'تم التعامل' : 'واردة'}\n`;
        text += `*التاريخ:* ${note.date ? formatArabicNoteDate(note.date) : 'غير محدد'}\n`;
        text += `*التفاصيل:*\n\`${note.description || 'لا يوجد'}\`\n`;
        text += `*نقاط السلوك:* ${note.pointsDeducted !== 0 ? Math.abs(note.pointsDeducted) : 0}\n\n`;
      });
      text += '------\n\n';
    }

    text += `*مجموع الملاحظات الايجابية:* ${positiveNotes.length}\n`;
    text += `*مجموع الملاحظات السلبية:* ${negativeNotes.length}\n\n`;
    text += `تم الارسال بواسطة النظام\n--`;

    if (navigator.share) {
      navigator
        .share({
          title: `ملاحظات الطالب ${student.fullName}`,
          text,
        })
        .catch(console.error);
    } else {
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ملاحظات_${student.fullName}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const resetForm = () => {
    setIsCreatingNote(false);
    setEditingNoteId(null);
    setNewNote({
      title: '',
      description: '',
      pointsDeducted: 0,
      image: '',
      type: 'positive',
      date: new Date().toISOString().split('T')[0],
    });
  };

  const handleSaveNote = () => {
    if (!onUpdateStudent || !newNote.title) return;
    const numericPoints = parseInt(String(newNote.pointsDeducted), 10) || 0;
    if (editingNoteId) {
      onUpdateStudent({
        ...student,
        behaviorNotes: allNotes.map((n) =>
          n.id === editingNoteId
            ? {
                ...n,
                title: newNote.title,
                description: newNote.description,
                date: newNote.date || n.date,
                pointsDeducted: numericPoints,
                type: numericPoints < 0 ? 'negative' : 'positive',
              }
            : n,
        ),
      });
    } else {
      const created: BehaviorNote = {
        id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : Math.random().toString(36).substring(2, 11),
        title: newNote.title,
        description: newNote.description,
        image: newNote.image || '',
        pointsDeducted: numericPoints,
        type: numericPoints < 0 ? 'negative' : 'positive',
        date: newNote.date || new Date().toISOString(),
        trackingYear: activeTrackingYear,
        trackingMonth: activeTrackingMonth,
        handled: false,
      };
      onUpdateStudent({
        ...student,
        behaviorNotes: [created, ...allNotes],
      });
    }
    resetForm();
  };

  const renderNoteCard = (note: BehaviorNote) => {
    const isExpanded = expandedNoteId === note.id;
    const isPositive = note.pointsDeducted >= 0;
    const isHandled = Boolean(note.handled);

    return (
      <div
        key={note.id}
        className={`rounded-2xl p-4 shadow-2xs relative border transition-colors ${
          isHandled
            ? 'bg-emerald-50/30 border-emerald-200/70'
            : 'bg-white border-slate-200/80'
        }`}
      >
        <div
          className={`absolute top-0 right-0 w-1.5 h-full rounded-r-2xl ${
            isHandled
              ? 'bg-emerald-600/70'
              : isPositive
                ? 'bg-emerald-500'
                : 'bg-rose-500'
          }`}
        />

        <div
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-2 cursor-pointer"
          onClick={() => setExpandedNoteId(isExpanded ? null : note.id)}
        >
          <div className="flex-1 min-w-0">
            <h4 className="font-black text-slate-800 text-sm flex flex-wrap items-center gap-2">
              <span>{note.title}</span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-md font-black ${
                  isPositive
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border border-rose-200'
                }`}
              >
                {isPositive ? 'إيجابية' : 'سلبية'}{' '}
                {note.pointsDeducted !== 0
                  ? `(${note.pointsDeducted > 0 ? `+${note.pointsDeducted}` : note.pointsDeducted} نقطة)`
                  : ''}
              </span>
              {isHandled ? (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md font-black bg-emerald-100 text-emerald-800 border border-emerald-200/80">
                  <CheckCircle2 size={11} />
                  <span>تم التعامل</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md font-black bg-amber-50 text-amber-800 border border-amber-200/80">
                  <Inbox size={11} />
                  <span>ملاحظة واردة</span>
                </span>
              )}
            </h4>
            <p className="text-xs text-slate-400 font-bold mt-1 flex items-center gap-1">
              <Clock size={12} />
              <span>{note.date ? formatArabicNoteDate(note.date) : 'غير محدد'}</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
            {!isReadOnlyArchive && onUpdateStudent && !isHandled && (
              <div className="relative group/handled">
                <button
                  type="button"
                  onClick={(e) => handleToggleHandled(e, note.id, true)}
                  aria-label="تحديد كملاحظة تم التعامل معها"
                  title="تحديد كـ تم التعامل (تبقى الدرجات المخصومة كما هي)"
                  className="p-2 text-emerald-700 bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-200 hover:border-emerald-600 rounded-xl transition-all cursor-pointer active:scale-95"
                >
                  <Check size={15} strokeWidth={2.5} />
                </button>
                <span className="pointer-events-none opacity-0 group-hover/handled:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold whitespace-nowrap shadow-md z-20">
                  تحديد كـ تم التعامل
                </span>
              </div>
            )}

            {!isReadOnlyArchive && onUpdateStudent && isHandled && (
              <div className="relative group/restore">
                <button
                  type="button"
                  onClick={(e) => handleToggleHandled(e, note.id, false)}
                  aria-label="إرجاع إلى الملاحظات الواردة"
                  title="إرجاع إلى الملاحظات الواردة"
                  className="p-2 text-slate-500 hover:text-amber-700 bg-white hover:bg-amber-50 border border-slate-200 hover:border-amber-200 rounded-xl transition-all cursor-pointer active:scale-95"
                >
                  <RotateCcw size={14} />
                </button>
                <span className="pointer-events-none opacity-0 group-hover/restore:opacity-100 transition-opacity duration-150 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold whitespace-nowrap shadow-md z-20">
                  إرجاع إلى الملاحظات الواردة
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={(e) => handleDownloadSingleNote(e, note)}
              className="p-2 text-slate-400 hover:text-slate-700 bg-slate-50 border border-slate-100 rounded-xl cursor-pointer"
              title="تحميل الملاحظة"
            >
              <Download size={14} />
            </button>
            {!isReadOnlyArchive && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsCreatingNote(true);
                    setEditingNoteId(note.id);
                    setNewNote({
                      title: note.title,
                      description: note.description,
                      pointsDeducted: note.pointsDeducted,
                      image: note.image || '',
                      type: note.type || (note.pointsDeducted < 0 ? 'negative' : 'positive'),
                      date: note.date || new Date().toISOString().split('T')[0],
                    });
                  }}
                  className="p-2 text-slate-400 hover:text-indigo-600 bg-slate-50 border border-slate-100 rounded-xl cursor-pointer"
                  title="تعديل الملاحظة"
                >
                  <Edit size={14} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setNoteToDelete(note.id);
                  }}
                  className="p-2 text-slate-400 hover:text-rose-600 bg-slate-50 border border-slate-100 rounded-xl cursor-pointer"
                  title="حذف الملاحظة"
                >
                  <Trash2 size={14} />
                </button>
              </>
            )}
            <div className="p-2 text-slate-400 bg-slate-50 rounded-xl">
              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </div>
          </div>
        </div>

        {isExpanded && note.description && (
          <div className="mt-3 pt-3 border-t border-slate-100 pr-2">
            <p className="text-xs text-slate-700 font-medium whitespace-pre-wrap leading-relaxed">
              {note.description}
            </p>
          </div>
        )}
      </div>
    );
  };

  const filterTabs: Array<{ id: StudentNotesFilter; label: string; count: number }> = [
    { id: 'all', label: 'الكل', count: allNotes.length },
    { id: 'incoming', label: 'ملاحظات واردة', count: incomingNotes.length },
    { id: 'handled', label: 'تم التعامل', count: handledNotes.length },
  ];

  return (
    <div className="space-y-4 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50/80 rounded-2xl border border-slate-100">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-white rounded-xl flex items-center justify-center text-indigo-600 shadow-2xs shrink-0">
            <MessageSquare size={20} />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-800">سجل السلوك والملاحظات</h3>
            <p className="text-xs text-slate-500 font-bold">
              استعراض الملاحظات الواردة والتي تم التعامل معها ونقاط التميز أو الخصم
            </p>
          </div>
        </div>

        {!isCreatingNote && (
          <div className="flex items-center gap-2 flex-wrap">
            {allNotes.length > 0 && (
              <button
                type="button"
                onClick={handleDownloadNotes}
                className="flex items-center gap-1.5 bg-white text-slate-700 border border-slate-200 px-3.5 py-2 rounded-xl text-xs font-bold hover:bg-slate-50 shadow-2xs cursor-pointer"
              >
                <Download size={14} />
                <span>تحميل الملاحظات</span>
              </button>
            )}
            {!isReadOnlyArchive && (
              <button
                type="button"
                onClick={() => setIsCreatingNote(true)}
                className="flex items-center gap-1.5 bg-indigo-600 text-white px-4 py-2 rounded-xl text-xs font-black shadow-2xs hover:bg-indigo-700 active:scale-95 cursor-pointer"
              >
                <PlusCircle size={14} />
                <span>إضافة ملاحظة</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* شريط التصفية بين الملاحظات الواردة وتم التعامل */}
      {allNotes.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {filterTabs.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums ${
                  active
                    ? 'bg-[#064E3B] text-white'
                    : 'bg-white border border-slate-200/90 text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{item.label}</span>
                <span className={active ? 'text-emerald-200 font-mono' : 'text-slate-400 font-mono'}>
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {isCreatingNote && (
        <div className="bg-slate-50/70 border-2 border-indigo-100 rounded-2xl p-5 shadow-2xs space-y-4">
          <h4 className="font-black text-slate-800 text-xs flex items-center gap-2">
            <MessageSquare size={16} className="text-indigo-600" />
            {editingNoteId ? 'تعديل الملاحظة' : 'إضافة ملاحظة جديدة'}
          </h4>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                عنوان الملاحظة
              </label>
              <input
                type="text"
                value={newNote.title}
                onChange={(e) => setNewNote({ ...newNote, title: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-700 text-xs outline-none focus:border-indigo-500 transition-all"
                placeholder="مثل: تأخر متكرر، إنجاز متميز..."
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">التاريخ</label>
              <input
                type="date"
                value={newNote.date?.split('T')[0] || new Date().toISOString().split('T')[0]}
                onChange={(e) => setNewNote({ ...newNote, date: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-700 text-xs outline-none focus:border-indigo-500 transition-all"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-500 mb-1">
                نقاط السلوك (أو خصم)
              </label>
              <input
                type="number"
                value={newNote.pointsDeducted === 0 ? '' : newNote.pointsDeducted}
                onChange={(e) => {
                  const val = e.target.value;
                  setNewNote({
                    ...newNote,
                    pointsDeducted: val === '' || val === '-' ? val : parseInt(val, 10) || 0,
                  });
                }}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-700 text-xs outline-none focus:border-indigo-500 transition-all text-left"
                placeholder="0"
                dir="ltr"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              التفاصيل والوصف
            </label>
            <textarea
              value={newNote.description}
              onChange={(e) => setNewNote({ ...newNote, description: e.target.value })}
              className="w-full h-24 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 resize-none outline-none focus:border-indigo-500 transition-all"
              placeholder="اكتب تفاصيل الملاحظة بالتفصيل..."
            />
          </div>

          <div className="flex gap-2 justify-end pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 rounded-xl text-slate-600 font-bold hover:bg-slate-200 text-xs cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleSaveNote}
              disabled={!newNote.title}
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white font-black hover:bg-indigo-700 shadow-2xs text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save size={14} />
              <span>حفظ الملاحظة</span>
            </button>
          </div>
        </div>
      )}

      {allNotes.length === 0 && !isCreatingNote ? (
        <div className="py-16 text-center text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl">
          <MessageSquare className="mx-auto mb-2 text-slate-300" size={36} />
          <p className="font-black text-sm text-slate-600 mb-1">لا توجد ملاحظات مسجلة</p>
          <p className="text-xs text-slate-400">
            يمكنك إضافة ملاحظات سلوكية أو توجيهية للطالب بسهولة.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {(filter === 'all' || filter === 'incoming') && (
            <section className="space-y-2.5">
              {filter === 'all' && (
                <div className="flex items-center justify-between px-1">
                  <h4 className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                    <Inbox size={14} className="text-amber-600" />
                    <span>ملاحظات واردة</span>
                    <span className="text-[11px] font-mono text-slate-400">
                      ({incomingNotes.length})
                    </span>
                  </h4>
                </div>
              )}
              {incomingNotes.length === 0 ? (
                filter === 'incoming' && (
                  <div className="py-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                    <CheckCircle2 className="mx-auto mb-2 text-emerald-500/60" size={32} />
                    <p className="font-black text-xs text-slate-600">
                      لا توجد ملاحظات واردة بانتظار التعامل
                    </p>
                  </div>
                )
              ) : (
                <div className="space-y-2.5">{incomingNotes.map(renderNoteCard)}</div>
              )}
            </section>
          )}

          {(filter === 'all' || filter === 'handled') && (
            <section className="space-y-2.5">
              {filter === 'all' && handledNotes.length > 0 && (
                <div className="flex items-center justify-between px-1 pt-2 border-t border-slate-100">
                  <h4 className="text-xs font-black text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-emerald-600" />
                    <span>تم التعامل</span>
                    <span className="text-[11px] font-mono text-emerald-600/80">
                      ({handledNotes.length})
                    </span>
                  </h4>
                </div>
              )}
              {handledNotes.length === 0 ? (
                filter === 'handled' && (
                  <div className="py-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl">
                    <CheckCircle2 className="mx-auto mb-2 text-slate-300" size={32} />
                    <p className="font-black text-xs text-slate-600">
                      لا توجد ملاحظات في قسم «تم التعامل» بعد
                    </p>
                  </div>
                )
              ) : (
                <div className="space-y-2.5">{handledNotes.map(renderNoteCard)}</div>
              )}
            </section>
          )}
        </div>
      )}

      <ConfirmDialog
        isOpen={!!noteToDelete}
        onClose={() => setNoteToDelete(null)}
        onConfirm={() => {
          if (onUpdateStudent && noteToDelete) {
            onUpdateStudent({
              ...student,
              behaviorNotes: allNotes.filter((n) => n.id !== noteToDelete),
            });
          }
          setNoteToDelete(null);
        }}
        title="تأكيد حذف الملاحظة"
        message="هل أنت متأكد من حذف هذه الملاحظة السلوكية أو التوجيهية وتعديلات نقاطها؟"
        confirmText="نعم، احذف الملاحظة"
        type="danger"
      />
    </div>
  );
};
