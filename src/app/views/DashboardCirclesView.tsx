import React from 'react';
import { Clock, PlusCircle, UserCheck, Users } from 'lucide-react';
import { Circle, Student, Teacher } from '../../types';
import { CircleCard, StatCard } from '../../AppComponents';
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
}: DashboardCirclesViewProps) {
  return (
    <div className="space-y-6">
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
