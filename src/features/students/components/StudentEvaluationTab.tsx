import React, { useMemo } from "react";
import { Award, Calendar, Sparkles } from "lucide-react";
import { AcademicCycle, AttendanceRecord, CycleWeek, HolidayEntry, Student } from "../../../types";
import {
  formatLocalDate,
  generateCycleWeeks,
  getHijriParts,
  getSchoolWeeksInMonth,
  parseIsoDateLocal,
} from "../../../core/engines/calendar";
import {
  evaluateStudentUnifiedPeriod,
  type EvaluateUnifiedScopeContext,
  type UnifiedStudentPeriodEvaluation,
} from "../../../core/engines/scoring";
import { useCircleSettings } from "../../../context/CircleSettingsContext";

interface StudentEvaluationTabProps {
  student: Student;
  records: AttendanceRecord[];
  activeCycle?: AcademicCycle | null;
  holidays?: HolidayEntry[];
  cycleWeeks?: CycleWeek[];
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  archiveDate?: string;
  isReadOnlyArchive?: boolean;
}

interface EvaluationWeekCardItem {
  weekNumber: number;
  startDate: string;
  endDate: string;
  workingDaysCount: number;
  evaluation: UnifiedStudentPeriodEvaluation;
}

function formatArabicWeeksCount(count: number): string {
  if (count === 1) return "أسبوع أكاديمي واحد";
  if (count === 2) return "أسبوعان أكاديميان";
  if (count >= 3 && count <= 10) return `${count} أسابيع أكاديمية`;
  return `${count} أسبوعاً أكاديمياً`;
}

function formatShortArabicDate(isoDate: string): string {
  const dt = parseIsoDateLocal(isoDate);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return dt.toLocaleDateString("ar-EG", { month: "short", day: "numeric" });
}

function getWeekAccentBarClass(overall: number | null): string {
  if (overall === null) return "bg-slate-300";
  if (overall >= 90) return "bg-emerald-500";
  if (overall >= 75) return "bg-indigo-500";
  if (overall >= 50) return "bg-amber-500";
  return "bg-rose-400";
}

export const StudentEvaluationTab: React.FC<StudentEvaluationTabProps> = ({
  student,
  records,
  activeCycle,
  holidays = [],
  cycleWeeks,
  activeTrackingYear,
  activeTrackingMonth,
  archiveDate,
  isReadOnlyArchive = false,
}) => {
  const { settings: globalCircleSettings, getCircleGeneralSettings, getCircleTracks } = useCircleSettings();

  const { periodEvaluation, weeklyCards, hasCycleContext, cycleLabel } = useMemo(() => {
    const now = archiveDate ? new Date(archiveDate) : new Date();
    const hijriNow = getHijriParts(now);
    const currentYear = activeTrackingYear !== undefined ? activeTrackingYear : hijriNow.year;
    const currentMonth = activeTrackingMonth !== undefined ? activeTrackingMonth : hijriNow.month;
    const savedStartDate =
      typeof localStorage !== "undefined" ? localStorage.getItem("sms_academic_month_start_date") : null;

    const mergedHolidays: HolidayEntry[] = [...(activeCycle?.holidays || []), ...(holidays || [])];

    const resolvedCycleWeeks: CycleWeek[] = activeCycle
      ? generateCycleWeeks(activeCycle.startDate, activeCycle.endDate, mergedHolidays, student.circleId)
      : Array.isArray(cycleWeeks) && cycleWeeks.length > 0
        ? cycleWeeks
        : [];

    const hasCycle = Boolean(activeCycle || resolvedCycleWeeks.length > 0);

    const evalCtx: EvaluateUnifiedScopeContext = {
      attendanceRecords: records,
      holidays: mergedHolidays,
      globalCircleSettings,
      getCircleTracks,
      getCircleGeneralSettings,
      activeTrackingYear: currentYear,
      activeTrackingMonth: currentMonth,
    };

    const summaryEval = evaluateStudentUnifiedPeriod(evalCtx, student, {
      period: "month",
      year: currentYear,
      month: currentMonth,
      archiveStartDate: savedStartDate || undefined,
      cycle: activeCycle || undefined,
      cycleWeeks: resolvedCycleWeeks.length > 0 ? resolvedCycleWeeks : undefined,
      holidays: mergedHolidays,
    });

    const cards: EvaluationWeekCardItem[] =
      resolvedCycleWeeks.length > 0
        ? resolvedCycleWeeks.map((cw) => ({
            weekNumber: cw.weekNumber,
            startDate: cw.startDate,
            endDate: cw.endDate,
            workingDaysCount: cw.workingDaysCount,
            evaluation: evaluateStudentUnifiedPeriod(evalCtx, student, {
              period: "week",
              week: cw.weekNumber,
              year: currentYear,
              month: currentMonth,
              archiveStartDate: savedStartDate || undefined,
              cycle: activeCycle || undefined,
              cycleWeeks: resolvedCycleWeeks,
              holidays: mergedHolidays,
            }),
          }))
        : getSchoolWeeksInMonth(currentYear, currentMonth, savedStartDate || undefined).map((fw) => ({
            weekNumber: fw.weekNum,
            startDate: formatLocalDate(fw.start),
            endDate: formatLocalDate(fw.end),
            workingDaysCount: 5,
            evaluation: evaluateStudentUnifiedPeriod(evalCtx, student, {
              period: "week",
              week: fw.weekNum,
              year: currentYear,
              month: currentMonth,
              archiveStartDate: savedStartDate || undefined,
              holidays: mergedHolidays,
            }),
          }));

    return {
      periodEvaluation: summaryEval,
      weeklyCards: cards,
      hasCycleContext: hasCycle,
      cycleLabel: activeCycle?.name || "",
    };
  }, [
    student,
    records,
    activeCycle,
    holidays,
    cycleWeeks,
    activeTrackingYear,
    activeTrackingMonth,
    archiveDate,
    globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
  ]);

  const netBehaviorPoints = periodEvaluation.netBehaviorPoints;
  const behaviorBadgeText = netBehaviorPoints > 0 ? `+${netBehaviorPoints}` : `${netBehaviorPoints}`;

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-slate-50/80 rounded-2xl border border-slate-100">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-white rounded-xl flex items-center justify-center text-indigo-600 shadow-2xs shrink-0">
            <Award size={20} />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-800">تقرير التقييم والمستوى</h3>
            <p className="text-xs text-slate-500 font-bold">
              {hasCycleContext && cycleLabel
                ? `ملخص أداء الدورة: ${cycleLabel}${isReadOnlyArchive ? " (أرشيف)" : ""}`
                : "ملخص الأداء والتقييم المعتمد"}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-gradient-to-tr from-indigo-900 via-indigo-800 to-indigo-700 rounded-3xl p-6 text-white shadow-xl shadow-indigo-200">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="text-amber-300" size={18} />
                <h4 className="text-xl font-black">
                  {hasCycleContext ? "النسبة المعتمدة للدورة" : "النسبة المعتمدة للفترة"}
                </h4>
              </div>
              <p className="text-indigo-200 text-xs font-bold">
                متوسط تقييمات الأداء الأكاديمي مع درجة السلوك والمواظبة
              </p>
            </div>
            <div className="text-5xl font-black tabular-nums">
              {periodEvaluation.overall !== null ? `${periodEvaluation.overall}%` : "-"}
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-indigo-500/30 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-indigo-950/40 rounded-2xl p-3.5 text-center">
              <span className="block text-indigo-200 text-xs font-bold mb-1">
                الأداء الأكاديمي (حفظ ومراجعة)
              </span>
              <span className="text-2xl font-black tabular-nums">
                {periodEvaluation.academicScore !== null
                  ? `${Math.round(periodEvaluation.academicScore)}%`
                  : "-"}
              </span>
            </div>
            <div className="bg-indigo-950/40 rounded-2xl p-3.5 text-center">
              <span className="block text-indigo-200 text-xs font-bold mb-1">
                السلوك والانضباط ({behaviorBadgeText})
              </span>
              <span className="text-2xl font-black tabular-nums">
                {periodEvaluation.behaviorScore}%
              </span>
            </div>
            <div className="bg-indigo-950/40 rounded-2xl p-3.5 text-center">
              <span className="block text-indigo-200 text-xs font-bold mb-1">المواظبة والحضور</span>
              <span className="text-2xl font-black tabular-nums">
                {periodEvaluation.attendanceScore !== null
                  ? `${Math.round(periodEvaluation.attendanceScore)}%`
                  : "-"}
              </span>
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-3 px-1">
            <h4 className="text-sm font-black text-slate-800 flex items-center gap-2">
              <Calendar size={16} className="text-indigo-600" />
              <span>تفاصيل تقييم ونسب الأسابيع الدراسية</span>
            </h4>
            <span className="text-xs text-slate-400 font-bold">
              {formatArabicWeeksCount(weeklyCards.length)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {weeklyCards.map((wc) => {
              const we = wc.evaluation;
              const attendanceDenom = Math.max(
                we.eligibleWorkingDays > 0 ? we.eligibleWorkingDays : wc.workingDaysCount,
                we.totalScheduledDays,
              );
              const hasAttendanceRecords = we.hasAttendanceData && we.totalScheduledDays > 0;
              const isFullAttendance =
                hasAttendanceRecords &&
                (we.attendanceScore ?? 0) >= 100 &&
                we.presentCount >= attendanceDenom;

              return (
                <div
                  key={wc.weekNumber}
                  className="bg-white rounded-3xl border border-slate-200/80 shadow-2xs hover:shadow-md transition-all p-5 relative overflow-hidden text-right"
                >
                  <div
                    className={`absolute top-0 right-0 w-1.5 h-full ${getWeekAccentBarClass(we.overall)}`}
                  />

                  <div className="flex justify-between items-center mb-3 pe-2">
                    <div>
                      <h5 className="font-black text-slate-800 text-base flex items-center gap-1.5">
                        <span>الأسبوع {wc.weekNumber}</span>
                      </h5>
                      <p className="text-[11px] font-bold text-slate-400 mt-0.5">
                        {formatShortArabicDate(wc.startDate)} - {formatShortArabicDate(wc.endDate)}
                      </p>
                    </div>
                    <span className="bg-slate-100 text-slate-800 font-black text-lg px-3 py-1 rounded-xl tabular-nums">
                      {we.overall !== null ? `${we.overall}%` : "-"}
                    </span>
                  </div>

                  <div className="space-y-3.5 pe-2">
                    <div>
                      <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                        <span>معدل الحفظ والمراجعة:</span>
                        <span className="font-black text-indigo-700 tabular-nums">
                          {we.academicScore !== null ? `${Math.round(we.academicScore)}%` : "لا يوجد رصد"}
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                          style={{ width: `${we.academicScore ?? 0}%` }}
                        />
                      </div>

                      <div className="flex flex-wrap gap-1.5 mt-2">
                        <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100 tabular-nums">
                          حفظ: {we.totalMemAmount} من {we.totalMemTarget} وجه (
                          {we.memScore !== null ? `${Math.round(we.memScore)}%` : "-"})
                        </span>
                        <span className="text-[10px] font-bold text-indigo-800 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100 tabular-nums">
                          تراكمي: {we.totalCumAmount} من {we.totalCumTarget} وجه (
                          {we.cumScore !== null ? `${Math.round(we.cumScore)}%` : "-"})
                        </span>
                        <span className="text-[10px] font-bold text-purple-800 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-100 tabular-nums">
                          مراجعة: {we.totalRevAmount} من {we.totalRevTarget} وجه (
                          {we.revScore !== null ? `${Math.round(we.revScore)}%` : "-"})
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                        <span>المواظبة والحضور:</span>
                        <span
                          className={`font-black tabular-nums ${
                            !hasAttendanceRecords
                              ? "text-slate-400"
                              : isFullAttendance
                                ? "text-emerald-600"
                                : "text-amber-600"
                          }`}
                        >
                          {we.presentCount} / {attendanceDenom} أيام
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            !hasAttendanceRecords
                              ? "bg-slate-200"
                              : isFullAttendance
                                ? "bg-emerald-500"
                                : "bg-amber-400"
                          }`}
                          style={{ width: `${we.attendanceScore ?? 0}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
