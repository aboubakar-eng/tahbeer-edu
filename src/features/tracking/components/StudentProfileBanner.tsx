/**
 * @module features/tracking/components/StudentProfileBanner
 * بطاقة بيانات الطالب ومؤشرات المسار ومحدد الأسبوع الأكاديمي والتقويم المنبثق.
 */

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { CycleWeek, DailyProgressRecord, HolidayEntry, Student, StudentSmartPlan } from '../../../types';
import type { ResolvedCycleDateContext } from '../../../core/engines/calendar';
import { getDayOffReason } from '../../../core/engines/calendar';
import { linesToPages } from '../../../core/engines/quran';
import { DisplayDateInfo, TrackBadgeInfo } from '../types';
import {
  ARABIC_DAYS_SHORT,
  GREGORIAN_MONTHS,
  formatLocalDateIso,
  isSmartTrackingOffDate,
} from '../services/smartTrackingService';

interface StudentProfileBannerProps {
  student: Student;
  studentPlan: StudentSmartPlan;
  trackInfo: TrackBadgeInfo;
  effectiveLinesTarget: number;
  weeklyTotalTargetPages: number;
  compactCumulativeText: string;
  cumulativeDisplayText: string;
  currentActualWeek: number;
  selectedWeekNum: number;
  onSelectWeek: (week: number) => void;
  cycleWeeks?: CycleWeek[];
  dateCycleContext?: ResolvedCycleDateContext | null;
  selectedDateIso: string;
  onSelectDateIso: (iso: string) => void;
  isSelectedToday: boolean;
  isSelectedFuture?: boolean;
  currentDateInfo: DisplayDateInfo;
  hasNewerDate: boolean;
  recordForSelectedDate?: DailyProgressRecord;
  recordsByDateMap: Map<string, { record: DailyProgressRecord; index: number }>;
  showCalendarPicker: boolean;
  setShowCalendarPicker: (show: boolean) => void;
  calNavYear: number;
  setCalNavYear: (yr: number) => void;
  calNavMonth: number;
  setCalNavMonth: (m: number) => void;
  onPrevCalMonth: () => void;
  onNextCalMonth: () => void;
  onGoToOlderDate: () => void;
  onGoToNewerDate: () => void;
  onGoToTodayDate: () => void;
  onExitEditMode: () => void;
  holidays?: HolidayEntry[];
}

export function StudentProfileBanner({
  student,
  studentPlan,
  trackInfo,
  effectiveLinesTarget,
  weeklyTotalTargetPages,
  compactCumulativeText,
  cumulativeDisplayText,
  currentActualWeek,
  selectedWeekNum,
  onSelectWeek,
  cycleWeeks,
  dateCycleContext,
  selectedDateIso,
  onSelectDateIso,
  isSelectedToday,
  isSelectedFuture,
  currentDateInfo,
  hasNewerDate,
  recordForSelectedDate,
  recordsByDateMap,
  showCalendarPicker,
  setShowCalendarPicker,
  calNavYear,
  setCalNavYear,
  calNavMonth,
  setCalNavMonth,
  onPrevCalMonth,
  onNextCalMonth,
  onGoToOlderDate,
  onGoToNewerDate,
  onGoToTodayDate,
  onExitEditMode,
  holidays = [],
}: StudentProfileBannerProps) {
  const isFutureDate =
    isSelectedFuture ?? selectedDateIso > formatLocalDateIso(new Date());

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-2xs hover:shadow-xs transition-all overflow-hidden relative">
      {/* Top Decorative Gradient Accent Bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-500" />

      <div className="p-3.5 sm:p-5 space-y-3.5">
        {/* Row 1: Student Identity, Badges, and Meta */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative shrink-0">
              <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-teal-700 text-white flex items-center justify-center font-black text-lg sm:text-xl shadow-sm ring-4 ring-emerald-50">
                {(student.fullName || 'ط').trim().charAt(0)}
              </div>
              <span
                className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-white ring-1 ring-emerald-300"
                title="طالب نشط"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg md:text-xl font-black text-slate-900 leading-snug tracking-tight">
                  {student.fullName}
                </h1>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-black border shadow-2xs ${trackInfo.color}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${trackInfo.dot}`} />
                  <span>{trackInfo.label}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="hidden lg:flex flex-col items-end justify-center text-left shrink-0">
            <span className="text-[10px] font-bold text-slate-400">وصف الخطة</span>
            <span className="text-xs font-extrabold text-slate-600 max-w-xs text-right truncate">
              {trackInfo.desc}
            </span>
          </div>
        </div>

        {/* Row 2: Streamlined Metrics Dashboard Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100">
          <div
            className={`rounded-xl px-3 py-2 border text-right transition-all ${
              studentPlan.enableMemorization === false
                ? 'bg-slate-100/60 border-slate-200 text-slate-400'
                : 'bg-slate-50/80 border-slate-200/70'
            }`}
          >
            <div className="text-[11px] text-slate-500 font-bold leading-tight">المقدار اليومي</div>
            <div className="text-xs sm:text-sm font-black text-slate-900 mt-1 truncate">
              {studentPlan.enableMemorization !== false ? (
                <>
                  {effectiveLinesTarget} سطر{' '}
                  <span className="text-[10px] font-bold text-slate-500">
                    ({linesToPages(effectiveLinesTarget)} أوجه)
                  </span>
                </>
              ) : (
                <span className="text-slate-400 text-xs">معطّل (معفى)</span>
              )}
            </div>
          </div>

          <div
            className={`rounded-xl px-3 py-2 border text-right transition-all ${
              studentPlan.enableReview === false
                ? 'bg-slate-100/60 border-slate-200 text-slate-400'
                : 'bg-slate-50/80 border-slate-200/70'
            }`}
          >
            <div className="text-[11px] text-slate-500 font-bold leading-tight">المراجعة</div>
            <div className="text-xs sm:text-sm font-black text-slate-900 mt-1 truncate">
              {studentPlan.enableReview !== false ? (
                studentPlan.reviewTrack === 'juz'
                  ? 'جزء كامل'
                  : studentPlan.reviewTrack === 'hizb'
                  ? 'حزب واحد'
                  : 'نصف جزء'
              ) : (
                <span className="text-slate-400 text-xs">معطّلة (معفى)</span>
              )}
            </div>
          </div>

          <div className="bg-slate-50/80 rounded-xl px-3 py-2 border border-slate-200/70 text-right transition-all">
            <div className="text-[11px] text-slate-500 font-bold leading-tight">المستهدف</div>
            <div className="text-xs sm:text-sm font-black text-slate-900 mt-1 truncate">
              {weeklyTotalTargetPages} وجه <span className="text-[10px] font-bold text-slate-500">أسبوعياً</span>
            </div>
          </div>

          <div
            className={`rounded-xl px-2.5 sm:px-3 py-2 border text-right transition-all ${
              studentPlan.enableCumulative === false
                ? 'bg-slate-100/60 border-slate-200 text-slate-400'
                : 'bg-slate-50/80 border-slate-200/70'
            }`}
          >
            <div className="text-[11px] text-slate-500 font-bold leading-tight">التراكمي</div>
            <div
              className="text-[11px] sm:text-xs font-black text-slate-900 mt-1 truncate"
              title={cumulativeDisplayText}
            >
              {studentPlan.enableCumulative !== false ? (
                compactCumulativeText
              ) : (
                <span className="text-slate-400 text-xs">معطّل (معفى)</span>
              )}
            </div>
          </div>
        </div>

        {/* Row 3: Date Navigator & Week Selector */}
        <div className="pt-2.5 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between gap-2 px-1 flex-wrap">
            <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-600">
              <span>رصد للأسبوع:</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                (الفعلي: أسبوع {currentActualWeek})
              </span>
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {(cycleWeeks && cycleWeeks.length > 0 ? cycleWeeks.map((cw) => cw.weekNumber) : [1, 2, 3, 4]).map((w) => (
                <button
                  key={`wk-chip-${w}`}
                  type="button"
                  onClick={() => onSelectWeek(w)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-black transition-all cursor-pointer ${
                    selectedWeekNum === w
                      ? 'bg-indigo-600 text-white shadow-2xs scale-105'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  الأسبوع {w}
                  {w === currentActualWeek && <span className="ms-1 text-[9px] opacity-80">●</span>}
                </button>
              ))}
            </div>
          </div>

          {dateCycleContext && !dateCycleContext.isWorkingDay && dateCycleContext.offReason && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl text-[11px] font-bold">
              <AlertCircle size={14} className="text-amber-600 shrink-0" />
              <span>يوم غير محسوب ضمن أيام الدوام: {dateCycleContext.offReason}</span>
            </div>
          )}

          {selectedWeekNum !== currentActualWeek && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-bold animate-in fade-in duration-200 shadow-2xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <AlertCircle size={15} className="text-rose-600 shrink-0" />
                <span className="truncate">
                  أنت لست في الأسبوع الحالي (الأسبوع الفعلي هو الأسبوع {currentActualWeek})
                </span>
              </div>
              <button
                type="button"
                onClick={() => onSelectWeek(currentActualWeek)}
                className="px-2.5 py-1 bg-rose-600 text-white rounded-lg text-[11px] font-black hover:bg-rose-700 transition-colors shrink-0 cursor-pointer shadow-2xs active:scale-95"
              >
                اضغط هنا للرجوع للأسبوع الصحيح
              </button>
            </div>
          )}

          <div className="bg-slate-50/90 rounded-2xl border border-slate-200/80 p-2 sm:p-2.5 flex items-center justify-between gap-1.5 sm:gap-2 relative">
            <button
              type="button"
              onClick={onGoToOlderDate}
              className="h-8.5 sm:h-9 px-2 sm:px-2.5 rounded-xl border flex items-center gap-1 transition-all text-xs font-medium sm:font-bold bg-white hover:bg-indigo-50 border-slate-300 text-slate-800 hover:text-indigo-600 cursor-pointer shadow-2xs active:scale-95 shrink-0"
              title="الانتقال لليوم السابق"
            >
              <ChevronRight size={16} />
              <span className="hidden xs:inline">السابق</span>
            </button>

            <div className="flex-1 flex items-center justify-center relative min-w-0">
              <button
                type="button"
                onClick={() => setShowCalendarPicker(!showCalendarPicker)}
                className={`w-full max-w-xs flex items-center justify-between gap-1 sm:gap-2 px-2 sm:px-3 py-1.5 rounded-xl border transition-all cursor-pointer shadow-2xs ${
                  isSelectedToday
                    ? 'bg-emerald-500 text-white border-emerald-600 hover:bg-emerald-600'
                    : recordForSelectedDate
                    ? 'bg-teal-600 text-white border-teal-700 hover:bg-teal-700'
                    : isFutureDate
                    ? 'bg-amber-600 text-white border-amber-700 hover:bg-amber-700'
                    : 'bg-indigo-600 text-white border-indigo-700 hover:bg-indigo-700'
                }`}
                title="اضغط لاختيار تاريخ أو جلسة محددة"
              >
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                  <div className="p-0.5 sm:p-1 rounded-md bg-white/20 text-white">
                    <Calendar size={13} />
                  </div>
                  <span className="text-xs sm:text-sm font-semibold sm:font-bold tracking-tight">
                    {currentDateInfo.dayName}
                  </span>
                </div>

                <div className="flex items-center gap-1 text-xs font-semibold sm:font-bold">
                  <span className="px-1.5 py-0.5 rounded-md bg-white text-slate-900 shadow-2xs font-mono">
                    {currentDateInfo.dayNum}
                  </span>
                  <span>{currentDateInfo.monthShort}</span>
                </div>

                <div className="flex items-center gap-1 text-[10px] opacity-90 shrink-0">
                  <span className="hidden sm:inline">
                    {isSelectedToday
                      ? '(اليوم)'
                      : recordForSelectedDate
                      ? '(مرصود ✓)'
                      : isFutureDate
                      ? '(يوم قادم)'
                      : '(سابق)'}
                  </span>
                  <ChevronDown
                    size={14}
                    className={`transition-transform duration-200 ${showCalendarPicker ? 'rotate-180' : ''}`}
                  />
                </div>
              </button>

              <AnimatePresence>
                {showCalendarPicker && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 8 }}
                    className="absolute top-full mt-2 w-80 sm:w-96 bg-white rounded-3xl border border-slate-200 shadow-2xl z-50 p-3.5 space-y-3 text-right left-1/2 -translate-x-1/2"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={onPrevCalMonth}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
                          title="الشهر السابق"
                        >
                          <ChevronRight size={16} />
                        </button>
                        <span className="text-sm font-black text-slate-800 min-w-[110px] text-center">
                          {GREGORIAN_MONTHS[calNavMonth]} {calNavYear}
                        </span>
                        <button
                          type="button"
                          onClick={onNextCalMonth}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
                          title="الشهر التالي"
                        >
                          <ChevronLeft size={16} />
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const now = new Date();
                            setCalNavYear(now.getFullYear());
                            setCalNavMonth(now.getMonth());
                          }}
                          className="text-[10px] font-black px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all cursor-pointer"
                        >
                          هذا الشهر
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowCalendarPicker(false)}
                          className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center">
                      {ARABIC_DAYS_SHORT.map((dName, dIdx) => (
                        <div
                          key={`dow-${dIdx}`}
                          className={`text-[11px] font-black py-1 rounded-md ${
                            dIdx === 5 || dIdx === 6 ? 'text-rose-500 bg-rose-50/50' : 'text-slate-500 bg-slate-50'
                          }`}
                        >
                          {dName}
                        </div>
                      ))}
                    </div>

                    {(() => {
                      const daysInMonth = new Date(calNavYear, calNavMonth + 1, 0).getDate();
                      const firstDayOfWeek = new Date(calNavYear, calNavMonth, 1).getDay();
                      const todayIsoStr = formatLocalDateIso(new Date());

                      const cells = [];
                      for (let i = 0; i < firstDayOfWeek; i++) {
                        cells.push(<div key={`empty-${i}`} className="h-9 rounded-xl opacity-0 pointer-events-none" />);
                      }

                      for (let day = 1; day <= daysInMonth; day++) {
                        const dayIso = `${calNavYear}-${String(calNavMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                        const recordInfo = recordsByDateMap.get(dayIso);
                        const isTodayCell = dayIso === todayIsoStr;
                        const isFutureCell = dayIso > todayIsoStr;
                        const isSelectedCell = selectedDateIso === dayIso;
                        const isOffCell = isSmartTrackingOffDate(dayIso, holidays, student.circleId);
                        const offReason = isOffCell
                          ? getDayOffReason(dayIso, holidays, student.circleId) || 'عطلة نهاية الأسبوع'
                          : null;

                        cells.push(
                          <button
                            key={`day-${day}`}
                            type="button"
                            disabled={isOffCell}
                            onClick={() => {
                              if (isOffCell) return;
                              onSelectDateIso(dayIso);
                              onExitEditMode();
                              setShowCalendarPicker(false);
                            }}
                            className={`h-9 relative rounded-xl text-xs font-black transition-all flex flex-col items-center justify-center border ${
                              isOffCell
                                ? 'bg-slate-100/70 text-slate-300 border-slate-100 cursor-not-allowed line-through'
                                : isSelectedCell
                                ? isFutureCell && !recordInfo
                                  ? 'bg-amber-600 text-white border-amber-700 shadow-sm scale-105 z-10 cursor-pointer'
                                  : 'bg-indigo-600 text-white border-indigo-700 shadow-sm scale-105 z-10 cursor-pointer'
                                : isTodayCell
                                ? 'bg-emerald-50 text-emerald-900 border-emerald-400 font-extrabold cursor-pointer'
                                : recordInfo
                                ? 'bg-slate-50 hover:bg-indigo-50 text-slate-900 border-slate-200 cursor-pointer'
                                : isFutureCell
                                ? 'hover:bg-amber-50 text-amber-800/80 border-transparent cursor-pointer'
                                : 'hover:bg-slate-100/70 text-slate-600 border-transparent cursor-pointer'
                            }`}
                            title={
                              isOffCell
                                ? `${day} ${GREGORIAN_MONTHS[calNavMonth]} — غير متاح للرصد (${offReason})`
                                : recordInfo
                                ? `جلسة مسجلة (${recordInfo.record.memorizationDetails?.displayText || 'تسميع'})`
                                : isTodayCell
                                ? 'اليوم (جاهز للرصد)'
                                : isFutureCell
                                ? `${day} ${GREGORIAN_MONTHS[calNavMonth]} (يوم قادم لم يحن بعد)`
                                : `${day} ${GREGORIAN_MONTHS[calNavMonth]}`
                            }
                          >
                            <span>{day}</span>
                            {recordInfo && !isOffCell && (
                              <span
                                className={`w-1.5 h-1.5 rounded-full absolute bottom-1 ${
                                  isSelectedCell ? 'bg-amber-300' : 'bg-emerald-500'
                                }`}
                              />
                            )}
                          </button>,
                        );
                      }

                      return <div className="grid grid-cols-7 gap-1">{cells}</div>;
                    })()}

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={onGoToTodayDate}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          isSelectedToday
                            ? 'bg-emerald-500 text-white shadow-xs'
                            : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                        }`}
                      >
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                        <span>الانتقال لجلسة اليوم للتسميع ⚡</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={onGoToNewerDate}
              disabled={!hasNewerDate}
              className={`h-8.5 sm:h-9 px-2 sm:px-2.5 rounded-xl border flex items-center gap-1 transition-all text-xs font-medium sm:font-bold shrink-0 ${
                hasNewerDate
                  ? 'bg-white hover:bg-indigo-50 border-slate-300 text-slate-800 hover:text-indigo-600 cursor-pointer shadow-2xs active:scale-95'
                  : 'bg-slate-100/60 border-slate-200/50 text-slate-300 cursor-not-allowed'
              }`}
              title="الانتقال للتاريخ التالي"
            >
              <span className="hidden xs:inline">التالي</span>
              <ChevronLeft size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
