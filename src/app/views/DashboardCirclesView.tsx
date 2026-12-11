import React, { useMemo } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  Clock,
  Flame,
  PlusCircle,
  UserCheck,
  Users,
} from 'lucide-react';
import { AttendanceRecord, Circle, HolidayEntry, Student, Teacher } from '../../types';
import { CircleCard, StatCard } from '../../AppComponents';
import { normalizeProgressDate } from '../../core/engines/tracking';
import {
  formatLocalDateIso,
  resolveNearestWorkingDateIso,
} from '../../features/tracking/services/smartTrackingService';
import { ActiveUser } from '../types';

export interface DashboardCirclesViewProps {
  activeUser: ActiveUser | null;
  showQuickStats: boolean;
  circlesToDisplay: Circle[];
  studentsToDisplay: Student[];
  teachers: Teacher[];
  dashTotalStudentsCount: number;
  dashStudentPresentCount: number;
  dashStudentAbsentCount: number;
  dashStudentAttendancePct: number;
  dashTotalTeachersCount: number;
  dashTeacherPresentCount: number;
  onEditCircle: (circle: Circle) => void;
  onManageCircle: (circle: Circle) => void;
  onDeleteCircle: (circle: Circle) => void;
  onSelectCircle: (circle: Circle) => void;
  onOpenCircleReports: (circle: Circle) => void;
  isReadOnlyArchive?: boolean;
  attendanceDate?: string;
  studentRecords?: AttendanceRecord[];
  holidays?: HolidayEntry[];
  liteMode?: boolean;
  onStartStudentTracking?: (student: Student) => void;
  onOpenTrackingView?: () => void;
  onOpenAttendanceView?: () => void;
}

export function DashboardCirclesView({
  activeUser,
  showQuickStats,
  circlesToDisplay,
  studentsToDisplay,
  teachers,
  dashTotalStudentsCount,
  dashStudentPresentCount,
  dashStudentAbsentCount,
  dashStudentAttendancePct,
  dashTotalTeachersCount,
  dashTeacherPresentCount,
  onEditCircle,
  onManageCircle,
  onDeleteCircle,
  onSelectCircle,
  onOpenCircleReports,
  isReadOnlyArchive = false,
  attendanceDate,
  studentRecords = [],
  holidays = [],
  liteMode = false,
  onStartStudentTracking,
  onOpenTrackingView,
  onOpenAttendanceView,
}: DashboardCirclesViewProps) {
  const isTeacherRole = activeUser?.role === 'teacher';

  const dailyCompletion = useMemo(() => {
    const todayIso = formatLocalDateIso(new Date());
    const targetIso = normalizeProgressDate(attendanceDate) || todayIso;

    const circleWorkingDates = new Map<string, string>();
    for (const circle of circlesToDisplay) {
      circleWorkingDates.set(
        circle.id,
        resolveNearestWorkingDateIso(targetIso, holidays, circle.id),
      );
    }

    const attendanceByStudent = new Map<string, Set<string>>();
    for (const rec of studentRecords) {
      if (!rec || rec.isDeleted || !rec.studentId || !rec.status) continue;
      const recIso = normalizeProgressDate(rec.date);
      if (!recIso) continue;
      let dates = attendanceByStudent.get(rec.studentId);
      if (!dates) {
        dates = new Set<string>();
        attendanceByStudent.set(rec.studentId, dates);
      }
      dates.add(recIso);
    }

    const trackedStudentIds = new Set<string>();
    const attendedStudentIds = new Set<string>();

    for (const student of studentsToDisplay) {
      const workingIso =
        (student.circleId && circleWorkingDates.get(student.circleId)) ||
        resolveNearestWorkingDateIso(targetIso, holidays, student.circleId);

      const records = student.dailyProgressRecords || [];
      const matchingProgress = records.find((rec) => {
        const recIso = normalizeProgressDate(rec.date);
        return recIso === workingIso || recIso === targetIso || recIso === todayIso;
      });
      if (matchingProgress) {
        trackedStudentIds.add(student.id);
      }

      const studentAttDates = attendanceByStudent.get(student.id);
      const hasAttendanceRecord = Boolean(
        studentAttDates &&
          (studentAttDates.has(workingIso) ||
            studentAttDates.has(targetIso) ||
            studentAttDates.has(todayIso)),
      );
      if (hasAttendanceRecord || Boolean(matchingProgress?.attendanceStatus)) {
        attendedStudentIds.add(student.id);
      }
    }

    const total = studentsToDisplay.length;
    const tracked = trackedStudentIds.size;
    const attended = attendedStudentIds.size;
    const remainingTracking = Math.max(0, total - tracked);
    const remainingAttendance = Math.max(0, total - attended);
    const totalTasks = total * 2;
    const completedTasks = tracked + attended;
    const pct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const firstUntrackedStudent =
      studentsToDisplay.find((s) => !trackedStudentIds.has(s.id)) ||
      studentsToDisplay[0] ||
      null;

    const stage: 0 | 1 | 2 | 3 | 4 =
      pct >= 100 ? 4 : pct >= 75 ? 3 : pct >= 40 ? 2 : pct > 0 ? 1 : 0;

    return {
      total,
      tracked,
      attended,
      remainingTracking,
      remainingAttendance,
      pct,
      stage,
      firstUntrackedStudent,
    };
  }, [attendanceDate, circlesToDisplay, holidays, studentRecords, studentsToDisplay]);

  const stageTheme = useMemo(() => {
    switch (dailyCompletion.stage) {
      case 4:
        return {
          title: 'اكتمل الرصد والتحضير بالكامل!',
          flameBox: 'bg-amber-400/20 border-amber-300/50 text-amber-300',
          flameIconClass: 'tahbeer-flame-stage-4 text-amber-300 fill-amber-300/80',
          barFill: 'bg-gradient-to-l from-amber-300 via-[#C5A46D] to-emerald-400',
        };
      case 3:
        return {
          title: 'الشعلة متقدة! لم يتبقَّ إلا القليل',
          flameBox: 'bg-orange-50 border-orange-300/80 text-orange-600 shadow-xs shadow-orange-200/70',
          flameIconClass: 'tahbeer-flame-stage-3 text-orange-600 fill-amber-400',
          barFill: 'bg-gradient-to-l from-orange-500 via-amber-500 to-[#064E3B]',
        };
      case 2:
        return {
          title: 'تقدم ممتاز! تجاوزت منتصف الإنجاز',
          flameBox: 'bg-amber-50 border-amber-200 text-amber-600',
          flameIconClass: 'tahbeer-flame-stage-2 text-amber-600 fill-amber-400/70',
          barFill: 'bg-gradient-to-l from-amber-400 via-emerald-500 to-[#064E3B]',
        };
      case 1:
        return {
          title: 'بداية طيبة! واصل الرصد والتحضير',
          flameBox: 'bg-emerald-50 border-emerald-200 text-amber-600',
          flameIconClass: 'tahbeer-flame-stage-1 text-amber-500 fill-amber-300/50',
          barFill: 'bg-gradient-to-l from-emerald-400 via-emerald-600 to-[#064E3B]',
        };
      default:
        return {
          title: 'ابدأ رصد وتحضير طلابك اليوم',
          flameBox: 'bg-slate-100 border-slate-200 text-slate-400',
          flameIconClass: 'text-slate-400',
          barFill: 'bg-[#064E3B]',
        };
    }
  }, [dailyCompletion.stage]);

  const handlePrimaryAction = () => {
    if (
      dailyCompletion.remainingTracking > 0 &&
      dailyCompletion.firstUntrackedStudent &&
      onStartStudentTracking
    ) {
      onStartStudentTracking(dailyCompletion.firstUntrackedStudent);
      return;
    }
    if (dailyCompletion.remainingAttendance > 0 && onOpenAttendanceView) {
      onOpenAttendanceView();
      return;
    }
    if (onOpenTrackingView) {
      onOpenTrackingView();
      return;
    }
    if (dailyCompletion.firstUntrackedStudent && onStartStudentTracking) {
      onStartStudentTracking(dailyCompletion.firstUntrackedStudent);
    }
  };

  const primaryActionLabel =
    dailyCompletion.pct >= 100
      ? 'مراجعة الرصد'
      : dailyCompletion.remainingTracking === 0 && dailyCompletion.remainingAttendance > 0
        ? 'إكمال التحضير'
        : dailyCompletion.tracked === 0
          ? 'ابدأ الرصد'
          : 'متابعة الرصد';

  return (
    <div className="space-y-5">
      {/* Teacher Daily Completion Progress Bar (Tracking + Attendance) */}
      {isTeacherRole && dailyCompletion.total > 0 && (
        liteMode ? (
          /* Fast Mode (الوضع السريع): Ultra-slim static single-row bar without animations */
          <div
            data-tour="teacher-flame-card"
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <span className="text-xs font-black text-slate-800 whitespace-nowrap">
                الإنجاز اليومي:
              </span>
              <div className="flex-1 max-w-xs h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                <div
                  className="h-full bg-[#064E3B]"
                  style={{ width: `${dailyCompletion.pct}%` }}
                />
              </div>
              <span className="text-xs font-mono font-black text-[#064E3B] tabular-nums whitespace-nowrap">
                {dailyCompletion.pct}%
              </span>
              <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap hidden sm:inline">
                (رصد {dailyCompletion.tracked}/{dailyCompletion.total} · تحضير {dailyCompletion.attended}/{dailyCompletion.total})
              </span>
            </div>

            {(onStartStudentTracking || onOpenTrackingView || onOpenAttendanceView) && (
              <button
                type="button"
                onClick={handlePrimaryAction}
                className="px-3 py-1 bg-[#064E3B] text-white rounded-lg text-xs font-black cursor-pointer"
              >
                {primaryActionLabel}
              </button>
            )}
          </div>
        ) : (
          /* Standard Mode: Sleek slim card with stage-based animated flame & combined Tracking + Attendance bar */
          <div
            data-tour="teacher-flame-card"
            className={`relative rounded-2xl overflow-hidden border transition-all duration-500 ${
              dailyCompletion.stage === 4
                ? 'bg-gradient-to-l from-[#064E3B] via-emerald-800 to-[#0F172A] text-white border-emerald-700 shadow-sm'
                : 'bg-white text-slate-900 border-emerald-200/80 shadow-2xs'
            }`}
          >
            <div className="px-3.5 py-3 sm:px-4 sm:py-3.5 space-y-2.5">
              {/* Compact Single Header Row */}
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  {/* Stage-based Animated Flame Badge */}
                  <div
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border flex items-center justify-center shrink-0 transition-all duration-500 ${stageTheme.flameBox}`}
                    title={`مستوى الإنجاز: ${dailyCompletion.pct}%`}
                  >
                    <Flame
                      size={dailyCompletion.stage >= 3 ? 21 : 19}
                      className={`transition-colors duration-500 ${stageTheme.flameIconClass}`}
                    />
                  </div>

                  <div className="min-w-0">
                    <h3
                      className={`text-xs sm:text-sm font-black truncate ${
                        dailyCompletion.stage === 4 ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {stageTheme.title}
                    </h3>
                    <div
                      className={`flex items-center gap-2 text-[11px] font-bold flex-wrap mt-0.5 ${
                        dailyCompletion.stage === 4 ? 'text-emerald-100/90' : 'text-slate-500'
                      }`}
                    >
                      <span className="font-mono tabular-nums">
                        الرصد: {dailyCompletion.tracked}/{dailyCompletion.total}
                      </span>
                      <span className="opacity-40">•</span>
                      <span className="font-mono tabular-nums">
                        التحضير: {dailyCompletion.attended}/{dailyCompletion.total}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Percentage + Sleek Action Button */}
                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`text-lg sm:text-xl font-mono font-black tabular-nums leading-none ${
                      dailyCompletion.stage === 4
                        ? 'text-amber-300'
                        : dailyCompletion.stage >= 3
                          ? 'text-orange-600'
                          : dailyCompletion.stage > 0
                            ? 'text-[#064E3B]'
                            : 'text-slate-400'
                    }`}
                  >
                    {dailyCompletion.pct}%
                  </span>

                  {(onStartStudentTracking || onOpenTrackingView || onOpenAttendanceView) && (
                    <button
                      type="button"
                      onClick={handlePrimaryAction}
                      className={`px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-black flex items-center gap-1 transition-all active:scale-95 cursor-pointer shrink-0 ${
                        dailyCompletion.stage === 4
                          ? 'bg-white text-[#064E3B] hover:bg-emerald-50'
                          : 'bg-[#064E3B] text-white hover:bg-emerald-900'
                      }`}
                    >
                      {dailyCompletion.pct >= 100 ? (
                        <>
                          <CheckCircle2 size={13} />
                          <span>{primaryActionLabel}</span>
                        </>
                      ) : (
                        <>
                          <span>{primaryActionLabel}</span>
                          <ChevronLeft size={13} />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Slim Animated Progress Track + Stage Milestones */}
              <div className="space-y-1.5">
                <div
                  className={`h-2.5 sm:h-3 w-full rounded-full overflow-hidden p-[1px] border ${
                    dailyCompletion.stage === 4
                      ? 'bg-black/25 border-white/15'
                      : 'bg-slate-100 border-slate-200/80'
                  }`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out relative overflow-hidden ${stageTheme.barFill}`}
                    style={{
                      width: `${
                        dailyCompletion.pct === 0 ? 2 : Math.min(100, dailyCompletion.pct)
                      }%`,
                    }}
                  >
                    {dailyCompletion.pct > 0 && dailyCompletion.pct < 100 && (
                      <div className="absolute inset-y-0 start-0 w-10 bg-gradient-to-l from-transparent via-white/40 to-transparent tahbeer-bar-sheen" />
                    )}
                  </div>
                </div>

                {/* Compact Milestone Dots */}
                <div className="flex items-center justify-between text-[10px] font-bold px-0.5">
                  {[
                    { threshold: 25, label: '٢٥٪ شرارة' },
                    { threshold: 50, label: '٥٠٪ منتصف الطريق' },
                    { threshold: 75, label: '٧٥٪ اشتعال' },
                    { threshold: 100, label: '١٠٠٪ إتمام كامل' },
                  ].map((m) => {
                    const reached = dailyCompletion.pct >= m.threshold;
                    return (
                      <div
                        key={m.threshold}
                        className={`flex items-center gap-1 transition-colors ${
                          dailyCompletion.stage === 4
                            ? 'text-emerald-200'
                            : reached
                              ? dailyCompletion.stage >= 3
                                ? 'text-orange-700'
                                : 'text-[#064E3B]'
                              : 'text-slate-400'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 transition-transform ${
                            dailyCompletion.stage === 4
                              ? 'bg-amber-300 scale-110'
                              : reached
                                ? dailyCompletion.stage >= 3
                                  ? 'bg-orange-500 scale-110'
                                  : 'bg-emerald-600 scale-110'
                                : 'bg-slate-300'
                          }`}
                        />
                        <span className="truncate">{m.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )
      )}

      {/* Stats Bar */}
      {showQuickStats &&
        (activeUser?.role === 'teacher' ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="طلاب حلقاتك"
              customValue={String(dashTotalStudentsCount)}
              subText="في الحلقات المسندة"
              icon={<Users className="text-slate-600" size={20} />}
              iconBgColor="bg-slate-100"
            />
            <StatCard
              label="الحضور اليوم"
              customValue={`${dashStudentAttendancePct}%`}
              subText={`${dashStudentPresentCount} من ${dashTotalStudentsCount} حاضر`}
              icon={<UserCheck className="text-emerald-700" size={20} />}
              iconBgColor="bg-emerald-100/70"
            />
            <StatCard
              label="الغائبون اليوم"
              customValue={String(dashStudentAbsentCount)}
              subText="غائب بدون عذر"
              icon={<Clock className="text-rose-600" size={20} />}
              iconBgColor="bg-rose-100/70"
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="الحضور اليوم"
              customValue={`${dashStudentAttendancePct}%`}
              subText={`${dashStudentPresentCount} من ${dashTotalStudentsCount} حاضر`}
              icon={<UserCheck className="text-emerald-700" size={20} />}
              iconBgColor="bg-emerald-100/70"
            />
            <StatCard
              label="إجمالي الطلاب"
              customValue={String(dashTotalStudentsCount)}
              subText="ضمن النطاق الحالي"
              icon={<Users className="text-slate-600" size={20} />}
              iconBgColor="bg-slate-100"
            />
            <StatCard
              label="حضور المعلمين"
              customValue={String(dashTeacherPresentCount)}
              subText={`${dashTeacherPresentCount} من ${dashTotalTeachersCount} حاضر`}
              icon={<UserCheck className="text-emerald-700" size={20} />}
              iconBgColor="bg-emerald-100/70"
            />
            <StatCard
              label="إجمالي المعلمين"
              customValue={String(dashTotalTeachersCount)}
              subText="ضمن الكادر التعليمي"
              icon={<Users className="text-slate-600" size={20} />}
              iconBgColor="bg-slate-100"
            />
          </div>
        ))}

      <div className="space-y-4 pt-4">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-slate-800 text-xl italic underline decoration-indigo-200 underline-offset-8">
            {activeUser?.role === 'teacher' ? 'حلقاتك المسندة' : 'الحلقات الدراسية'}
          </h3>
          <div className="flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full text-[10px] font-black text-slate-500 uppercase tracking-tighter">
            إجمالي الحلقات: {circlesToDisplay.length}
          </div>
        </div>

        {circlesToDisplay.length === 0 ? (
          <div className="rounded-[40px] border-2 border-dashed border-slate-100 p-20 text-center text-slate-400 bg-slate-50/30">
            <PlusCircle className="mx-auto mb-4 opacity-10" size={64} />
            <p className="font-bold text-slate-500">لا توجد حلقات دراسية حالياً</p>
            <p className="text-xs">لا توجد حلقات مربوطة بحسابك حالياً.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {circlesToDisplay.map((circle) => {
              const teacher = teachers.find((t) => t.id === circle.teacherId);
              const studentCount = studentsToDisplay.filter((s) => s.circleId === circle.id).length;

              return (
                <CircleCard
                  key={circle.id}
                  circle={circle}
                  teacherName={teacher?.fullName || 'لم يتم تعيين معلم'}
                  studentCount={studentCount}
                  onEdit={isReadOnlyArchive || activeUser?.role === 'teacher' ? undefined : () => onEditCircle(circle)}
                  onManage={
                    isReadOnlyArchive || activeUser?.role === 'teacher' ? undefined : () => onManageCircle(circle)
                  }
                  onDelete={
                    isReadOnlyArchive || activeUser?.role === 'teacher' ? undefined : () => onDeleteCircle(circle)
                  }
                  onClick={() => onSelectCircle(circle)}
                  onReports={() => onOpenCircleReports(circle)}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
