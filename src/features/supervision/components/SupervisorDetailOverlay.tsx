/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/supervision/components/SupervisorDetailOverlay
 * لوحة التفاصيل الكاملة: تظهر كـ Side Drawer من اليسار على الكمبيوتر،
 * وكـ Bottom Sheet ينزلق للأعلى على الجوال، لعرض كامل تفاصيل الحلقة أو الطالب دون ازدحام الشاشة الرئيسية.
 */

import React, { useEffect } from 'react';
import {
  ChevronLeft,
  Clock,
  FileText,
  User,
  X,
} from 'lucide-react';
import type { AttendanceStatus, Student } from '../../../types';
import { pagesToLines } from '../../../core/engines/quran';
import type {
  DeficitDisplayUnit,
  StruggleCategory,
  SupervisionScope,
  SupervisorCircleRow,
  SupervisorStudentRow,
} from '../types';

export type SupervisorDetailTarget =
  | { type: 'circle'; data: SupervisorCircleRow }
  | { type: 'student'; data: SupervisorStudentRow }
  | null;

interface SupervisorDetailOverlayProps {
  target: SupervisorDetailTarget;
  isDesktop: boolean;
  scope: SupervisionScope;
  unit: DeficitDisplayUnit;
  onClose: () => void;
  onFilterByCircle: (circleId: string) => void;
  onOpenStudentProfile: (student: Student) => void;
  onOpenStudentSheet: (student: Student) => void;
}

const ATTENDANCE_TEXT: Record<AttendanceStatus | 'unrecorded', { label: string; color: string }> = {
  present: { label: 'حاضر', color: 'text-[#064E3B]' },
  late: { label: 'متأخر', color: 'text-amber-700' },
  absent: { label: 'غائب', color: 'text-rose-700' },
  excused: { label: 'بعذر', color: 'text-sky-700' },
  unrecorded: { label: 'غير محضّر', color: 'text-slate-500' },
};

const STRUGGLE_LABELS: Record<Exclude<StruggleCategory, 'all'>, string> = {
  mem_deficit: 'عجز في الحفظ الجديد',
  cum_deficit: 'عجز في التراكمي',
  rev_deficit: 'عجز في المراجعة القديمة',
  present_no_recitation: 'حاضر ولم يُسمّع',
  absent_issue: 'غياب',
  high_mistakes: 'كثرة الأخطاء',
  unconfigured_plan: 'خطة الطالب غير مُعدّة',
};

function formatMeasure(pages: number, unit: DeficitDisplayUnit): string {
  const lines = pagesToLines(pages);
  if (unit === 'lines') return `${lines} سطر`;
  if (unit === 'pages') return `${pages} وجه`;
  return `${pages} وجه · ${lines} سطر`;
}

function formatTimeArabic(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
}

function ThinProgressBar({ pct }: { pct: number }) {
  const safe = Math.min(100, Math.max(0, pct));
  const tone =
    safe >= 85 ? 'bg-[#064E3B]' : safe >= 50 ? 'bg-[#C5A46D]' : 'bg-rose-600';
  return (
    <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${safe}%` }} />
    </div>
  );
}

export const SupervisorDetailOverlay: React.FC<SupervisorDetailOverlayProps> = ({
  target,
  isDesktop,
  scope,
  unit,
  onClose,
  onFilterByCircle,
  onOpenStudentProfile,
  onOpenStudentSheet,
}) => {
  useEffect(() => {
    if (!target) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [target, onClose]);

  if (!target) return null;

  const containerClasses = isDesktop
    ? 'fixed inset-y-0 left-0 z-50 w-full max-w-md bg-white border-r border-slate-200 shadow-2xl flex flex-col animate-in slide-in-from-left duration-200'
    : 'fixed inset-x-0 bottom-0 z-50 w-full max-h-[88vh] bg-white rounded-t-3xl border-t border-slate-200 shadow-2xl flex flex-col animate-in slide-in-from-bottom duration-200';

  return (
    <div className="fixed inset-0 z-50" dir="rtl">
      {/* خلفية معتمة هادئة */}
      <button
        type="button"
        aria-label="إغلاق التفاصيل"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px] cursor-default"
      />

      <div className={containerClasses} role="dialog" aria-modal="true">
        {/* مقبض السحب للجوال فقط */}
        {!isDesktop && (
          <div className="pt-3 pb-1 flex justify-center shrink-0">
            <div className="w-10 h-1.5 rounded-full bg-slate-300" />
          </div>
        )}

        {/* رأس اللوحة */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            {target.type === 'circle' ? (
              <>
                <h3 className="text-base font-black text-slate-900 truncate">
                  {target.data.circle.name}
                </h3>
                <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">
                  المعلم: {target.data.teacher?.fullName || 'غير معيّن'}
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">{target.data.totalStudents} طالب</span>
                  {target.data.circle.period ? (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span>{target.data.circle.period}</span>
                    </>
                  ) : null}
                </p>
              </>
            ) : (
              <>
                <h3 className="text-base font-black text-slate-900 truncate">
                  {target.data.student.fullName}
                </h3>
                <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">
                  {target.data.circleName}
                  <span aria-hidden="true"> · </span>
                  <span>المعلم: {target.data.teacherName}</span>
                </p>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* جسم التفاصيل القابل للتمرير */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {target.type === 'circle' ? (
            <CircleDetailBody row={target.data} scope={scope} unit={unit} />
          ) : (
            <StudentDetailBody row={target.data} scope={scope} unit={unit} />
          )}
        </div>

        {/* شريط الإجراءات السفلي الثابت */}
        <div className="px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))] border-t border-slate-200 bg-white shrink-0">
          {target.type === 'circle' ? (
            <button
              type="button"
              onClick={() => {
                onFilterByCircle(target.data.circle.id);
                onClose();
              }}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#064E3B] hover:bg-emerald-900 text-white text-sm font-black flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>عرض طلاب هذه الحلقة</span>
              <ChevronLeft size={16} />
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onOpenStudentSheet(target.data.student);
                  onClose();
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#064E3B] hover:bg-emerald-900 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <FileText size={16} />
                <span>كشف الطالب</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenStudentProfile(target.data.student);
                  onClose();
                }}
                className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs sm:text-sm font-black flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <User size={16} />
                <span>ملف الطالب</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const CircleDetailBody: React.FC<{
  row: SupervisorCircleRow;
  scope: SupervisionScope;
  unit: DeficitDisplayUnit;
}> = ({ row, scope, unit }) => {
  const tMeta = ATTENDANCE_TEXT[row.teacherStatus];
  const uc = row.unifiedCircle;
  const tracks = [
    { label: 'الحفظ الجديد', done: uc.memAmount, exp: uc.memExpected },
    { label: 'التراكمي', done: uc.cumAmount, exp: uc.cumExpected },
    { label: 'المراجعة القديمة', done: uc.revAmount, exp: uc.revExpected },
  ];

  return (
    <>
      {/* 1. حالة المعلم وآخر رصد */}
      <section className="space-y-2">
        <h4 className="text-xs font-bold text-slate-500">حالة المعلم</h4>
        <div className="flex items-center justify-between py-2 border-y border-slate-100 text-sm">
          <span className="font-bold text-slate-700">تحضير المعلم</span>
          {scope === 'daily' ? (
            <span className={`font-black ${tMeta.color}`}>{tMeta.label}</span>
          ) : (
            <span className="text-xs font-bold text-slate-700 tabular-nums">
              {row.teacherPresentDays} حضور · {row.teacherLateDays} تأخر · {row.teacherAbsentDays}{' '}
              غياب
            </span>
          )}
        </div>
        {row.teacherNote && scope === 'daily' && (
          <p className="text-xs text-slate-600">ملاحظة المعلم: {row.teacherNote}</p>
        )}
        {scope === 'daily' && row.lastRecordedAt && (
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <Clock size={13} />
              <span>آخر رصد مسجل</span>
            </span>
            <span className="font-mono font-bold text-slate-800 tabular-nums">
              {formatTimeArabic(row.lastRecordedAt)}
            </span>
          </div>
        )}
      </section>

      {/* 2. نسب الرصد */}
      <section className="space-y-3">
        <h4 className="text-xs font-bold text-slate-500">نسب الرصد</h4>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700">رصد الحضور</span>
            <span className="font-mono font-black text-slate-900 tabular-nums">
              {row.attendanceRecordingPct}% ({row.attendanceRecordedCount}/{row.totalStudents})
            </span>
          </div>
          <ThinProgressBar pct={row.attendanceRecordingPct} />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700">رصد المقرر</span>
            <span className="font-mono font-black text-slate-900 tabular-nums">
              {row.recitationRecordingPct}% ({row.recitationRecordedCount}/
              {row.recitationEligibleCount || row.totalStudents})
            </span>
          </div>
          <ThinProgressBar pct={row.recitationRecordingPct} />
          {row.presentNoRecitationCount > 0 && (
            <p className="text-[11px] font-bold text-rose-700 tabular-nums">
              يوجد {row.presentNoRecitationCount} طالب حاضر ولم يُرصد له تسميع
            </p>
          )}
        </div>
      </section>

      {/* 3. تفصيل الحضور والغياب والتأخير */}
      <section className="space-y-2">
        <h4 className="text-xs font-bold text-slate-500">الحضور والغياب والتأخير</h4>
        <div className="grid grid-cols-4 divide-x divide-x-reverse divide-slate-200 border border-slate-200 rounded-xl text-center py-2.5 tabular-nums">
          <div>
            <div className="text-base font-mono font-black text-[#064E3B]">{row.presentCount}</div>
            <div className="text-[11px] font-medium text-slate-500">حاضر</div>
          </div>
          <div>
            <div className="text-base font-mono font-black text-amber-700">{row.lateCount}</div>
            <div className="text-[11px] font-medium text-slate-500">متأخر</div>
          </div>
          <div>
            <div className="text-base font-mono font-black text-rose-700">{row.absentCount}</div>
            <div className="text-[11px] font-medium text-slate-500">غائب</div>
          </div>
          <div>
            <div className="text-base font-mono font-black text-sky-700">{row.excusedCount}</div>
            <div className="text-[11px] font-medium text-slate-500">بعذر</div>
          </div>
        </div>
      </section>

      {/* 4. المنجز مقابل المتوقع لكل نوع */}
      <section className="space-y-2.5">
        <h4 className="text-xs font-bold text-slate-500">الأوجه المنجزة مقابل المتوقعة</h4>
        <div className="divide-y divide-slate-100 border-y border-slate-100">
          {tracks.map((tr) => {
            const pct = tr.exp > 0 ? Math.min(100, Math.round((tr.done / tr.exp) * 100)) : 0;
            return (
              <div key={tr.label} className="py-2.5 space-y-1.5 tabular-nums">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">{tr.label}</span>
                  <span className="font-mono font-black text-[#064E3B]">
                    {formatMeasure(tr.done, unit)}
                    <span className="text-slate-400 font-medium"> / </span>
                    <span className="text-slate-600">{formatMeasure(tr.exp, unit)}</span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <ThinProgressBar pct={tr.exp > 0 ? pct : 0} />
                  </div>
                  <span className="text-[11px] font-mono font-bold text-slate-500 w-9 text-end">
                    {tr.exp > 0 ? `${pct}%` : '—'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. المتعثرون والملاحظات */}
      <section className="flex items-center justify-between text-xs text-slate-600 pt-1 tabular-nums">
        <span>
          المتعثرون في الحلقة:{' '}
          <strong className="font-mono text-rose-700">{row.strugglingCount} طالب</strong>
        </span>
        <span>
          ملاحظات المعلم:{' '}
          <strong className="font-mono text-slate-900">{row.notesCount} ملاحظة</strong>
        </span>
      </section>
    </>
  );
};

const StudentDetailBody: React.FC<{
  row: SupervisorStudentRow;
  scope: SupervisionScope;
  unit: DeficitDisplayUnit;
}> = ({ row, scope, unit }) => {
  const attMeta = ATTENDANCE_TEXT[row.attendanceStatus];
  const ev = row.evaluation;
  const rec = row.dailyRecord;

  const tracks = [
    {
      label: 'الحفظ الجديد',
      done: ev.totalMemAmount,
      exp: ev.totalMemTarget,
      deficitPages: row.memDeficitPages,
      mistakes: ev.memMistakes,
      range: rec?.memorizationDetails?.displayText,
    },
    {
      label: 'التراكمي',
      done: ev.totalCumAmount,
      exp: ev.totalCumTarget,
      deficitPages: row.cumDeficitPages,
      mistakes: ev.cumMistakes,
      range: rec?.cumulativeDetails?.displayText,
    },
    {
      label: 'المراجعة القديمة',
      done: ev.totalRevAmount,
      exp: ev.totalRevTarget,
      deficitPages: row.revDeficitPages,
      mistakes: ev.revMistakes,
      range: rec?.reviewDetails?.displayText,
      inactive: ev.totalRevTarget <= 0 && ev.totalRevAmount <= 0,
    },
  ];

  return (
    <>
      {/* 1. ملخص الحالة والتقييم */}
      <section className="grid grid-cols-3 divide-x divide-x-reverse divide-slate-200 border border-slate-200 rounded-xl text-center py-3 tabular-nums">
        <div>
          <div className={`text-sm font-black ${attMeta.color}`}>{attMeta.label}</div>
          <div className="text-[11px] font-medium text-slate-500 mt-0.5">الحضور</div>
        </div>
        <div>
          <div className="text-base font-mono font-black text-[#064E3B]">
            {ev.academicScore !== null ? `${Math.round(ev.academicScore)}%` : '—'}
          </div>
          <div className="text-[11px] font-medium text-slate-500 mt-0.5">التقييم الأكاديمي</div>
        </div>
        <div>
          <div
            className={`text-sm font-mono font-black ${
              row.totalDeficitPages > 0.05 ? 'text-rose-700' : 'text-[#064E3B]'
            }`}
          >
            {row.totalDeficitPages > 0.05
              ? formatMeasure(row.totalDeficitPages, unit)
              : 'مكتمل'}
          </div>
          <div className="text-[11px] font-medium text-slate-500 mt-0.5">إجمالي العجز</div>
        </div>
      </section>

      {scope !== 'daily' && (
        <div className="text-xs font-medium text-slate-600 tabular-nums">
          سجل الحضور في النطاق: {ev.purePresentCount} حاضر · {ev.lateCount} متأخر ·{' '}
          {ev.absentCount} غائب · {ev.excusedCount} بعذر
        </div>
      )}

      {/* 2. أسباب التعثر إن وُجدت */}
      {row.struggleTags.length > 0 && (
        <section className="space-y-1.5">
          <h4 className="text-xs font-bold text-rose-700">مؤشرات تحتاج متابعة</h4>
          <ul className="space-y-1 text-xs font-bold text-slate-800 list-disc list-inside">
            {row.struggleTags.map((tag) => (
              <li key={tag}>{STRUGGLE_LABELS[tag]}</li>
            ))}
          </ul>
        </section>
      )}

      {/* 3. تفصيل المسارات الثلاثة */}
      <section className="space-y-2">
        <h4 className="text-xs font-bold text-slate-500">تفصيل المقرر والأوجه</h4>
        <div className="divide-y divide-slate-100 border-y border-slate-100">
          {tracks.map((tr) => (
            <div key={tr.label} className="py-3 space-y-1 tabular-nums">
              <div className="flex items-center justify-between text-xs">
                <span className="font-black text-slate-900">{tr.label}</span>
                {tr.inactive ? (
                  <span className="text-slate-400 font-medium">غير مفعّلة</span>
                ) : (
                  <span className="font-mono font-black text-[#064E3B]">
                    {formatMeasure(tr.done, unit)}
                    <span className="text-slate-400 font-medium"> من </span>
                    <span className="text-slate-700">{formatMeasure(tr.exp, unit)}</span>
                  </span>
                )}
              </div>

              {tr.range && (
                <p className="text-xs text-slate-600 leading-relaxed">{tr.range}</p>
              )}

              {!tr.inactive && (tr.deficitPages > 0.05 || tr.mistakes > 0) && (
                <div className="flex items-center gap-3 text-[11px] font-bold">
                  {tr.deficitPages > 0.05 && (
                    <span className="text-rose-700">
                      نقص: {formatMeasure(tr.deficitPages, unit)}
                    </span>
                  )}
                  {tr.mistakes > 0 && (
                    <span className="text-amber-700">الأخطاء: {tr.mistakes}</span>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 4. ملاحظات الجلسة */}
      {(rec?.notes || row.attendanceNote || row.notesCount > 0) && (
        <section className="space-y-1.5">
          <h4 className="text-xs font-bold text-slate-500">
            ملاحظات المعلم ({row.notesCount})
          </h4>
          {rec?.notes && (
            <p className="text-xs text-slate-700 bg-[#FAF9F6] border border-slate-200/80 rounded-xl p-3 leading-relaxed whitespace-pre-wrap">
              {rec.notes}
            </p>
          )}
          {row.attendanceNote && (
            <p className="text-xs text-slate-600">ملاحظة الحضور: {row.attendanceNote}</p>
          )}
        </section>
      )}
    </>
  );
};
