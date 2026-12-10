/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Trophy, 
  CheckSquare, 
  Settings, 
  Search, 
  Plus, 
  Trash2, 
  Check, 
  Users, 
  ChevronDown, 
  ChevronUp, 
  AlertCircle, 
  Crown, 
  Medal, 
  Calendar, 
  ArrowUpDown, 
  Edit3, 
  PlusCircle, 
  MinusCircle, 
  X, 
  History, 
  ShieldCheck, 
  RotateCcw,
  CheckCheck,
  UserCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { usePrograms, ProgramAdjustment } from '../hooks/usePrograms';
import { Student, Circle } from '../types';
import { getHijriParts, getSchoolWeeksInMonth } from "../core/engines/calendar";

interface ProgramsViewProps {
  students: Student[];
  circles: Circle[];
  activeUser?: {
    id?: string;
    username?: string;
    fullName?: string;
    role?: string;
  } | null;
}

type TabType = 'tracking' | 'leaderboard' | 'settings';

export function ProgramsView({ students, circles, activeUser }: ProgramsViewProps) {
  const { 
    programs, addProgram, 
    criteria, addCriterion, updateCriterion, deleteCriterion,
    participants, addParticipants, removeParticipants,
    records, addOrUpdateRecord, 
    clearAllRecordsForProgram, clearRecordsForStudents,
    adjustments, addAdjustment, deleteAdjustment
  } = usePrograms();

  const [activeTab, setActiveTab] = useState<TabType>('tracking');
  const [selectedStudentForAdjustment, setSelectedStudentForAdjustment] = useState<Student | null>(null);

  // Check user role
  const userRole = useMemo(() => {
    if (activeUser?.role) return activeUser.role;
    try {
      const stored = localStorage.getItem('sms_current_user');
      if (stored) return JSON.parse(stored)?.role;
    } catch (e) {}
    return 'admin';
  }, [activeUser]);

  const isAdminOrSupervisor = userRole === 'admin' || userRole === 'supervisor' || userRole === 'super_admin' || userRole === 'manager';

  // Ensure initial program exists
  const hasAdded = React.useRef(false);
  const addProgramRef = React.useRef(addProgram);
  addProgramRef.current = addProgram;

  useEffect(() => {
    if (programs.length === 0 && !hasAdded.current) {
      hasAdded.current = true;
      addProgramRef.current({ name: 'نظام النقاط والتحفيز', isActive: true });
    }
  }, [programs.length]);

  const currentProgram = programs[0] || { id: 'temp', name: 'نظام النقاط والتحفيز', isActive: true };

  // ⚡ AUTO-ENROLLMENT: Automatically enroll any active student into points program
  const addParticipantsRef = React.useRef(addParticipants);
  addParticipantsRef.current = addParticipants;

  useEffect(() => {
    if (!currentProgram.id || currentProgram.id === 'temp') return;
    const activeStudents = students.filter(s => s.status === 'active');
    const existingIds = new Set(participants.filter(p => !p.isDeleted && p.programId === currentProgram.id).map(p => p.studentId));
    const missing = activeStudents.filter(s => !existingIds.has(s.id));

    if (missing.length > 0) {
      addParticipantsRef.current(
        missing.map(s => ({
          programId: currentProgram.id,
          studentId: s.id
        }))
      );
    }
  }, [students, participants, currentProgram.id]);

  const progCriteria = criteria.filter(c => c.programId === currentProgram.id && !c.isDeleted);
  const progParticipants = participants.filter(p => p.programId === currentProgram.id && !p.isDeleted);
  const progRecords = records.filter(r => r.programId === currentProgram.id && !r.isDeleted);
  const progAdjustments = adjustments.filter(a => a.programId === currentProgram.id && !a.isDeleted);

  // Active participating students count
  const activeParticipatingStudents = useMemo(() => {
    return students.filter(s => s.status === 'active');
  }, [students]);

  return (
    <div className="space-y-4 sm:space-y-6 pb-20 sm:pb-12">
      {/* 🌟 Header Banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-4 sm:p-7 shadow-xl border border-amber-400/20">
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-400/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20"></div>

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-6">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 p-0.5 shadow-lg shadow-amber-500/20 shrink-0">
              <div className="w-full h-full bg-slate-900/40 rounded-[14px] flex items-center justify-center backdrop-blur-sm">
                <Trophy size={22} className="text-amber-300 sm:w-7 sm:h-7" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-2xl font-black tracking-tight">{currentProgram.name}</h1>
                <span className="bg-amber-400/20 text-amber-300 text-[9px] sm:text-[10px] font-black px-2 py-0.5 rounded-full border border-amber-400/30">
                  نشط 🟢
                </span>
                <span className="bg-indigo-500/20 text-indigo-300 text-[9px] sm:text-[10px] font-bold px-2 py-0.5 rounded-full border border-indigo-500/30 hidden sm:inline-flex items-center gap-1">
                  <UserCheck size={11} /> إدراج تلقائي للطلاب
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">
                نظام إدارة النقاط التنافسية، ورصد التميز، ولوحة الشرف للمجمعات القرآنية
              </p>
            </div>
          </div>

          {/* Header Stats */}
          <div className="grid grid-cols-3 gap-2 bg-white/5 backdrop-blur-md p-2 sm:px-5 sm:py-3 rounded-xl sm:rounded-2xl border border-white/10 w-full md:w-auto">
            <div className="text-center px-1 sm:px-3">
              <div className="text-base sm:text-xl font-black text-amber-300">{activeParticipatingStudents.length}</div>
              <div className="text-[9px] sm:text-[10px] font-bold text-slate-400">طالب بالمسابقة</div>
            </div>
            <div className="text-center px-1 sm:px-3 border-x border-white/10">
              <div className="text-base sm:text-xl font-black text-emerald-400">{progCriteria.length}</div>
              <div className="text-[9px] sm:text-[10px] font-bold text-slate-400">مقوم ونشاط</div>
            </div>
            <div className="text-center px-1 sm:px-3">
              <div className="text-base sm:text-xl font-black text-sky-400">
                {progRecords.filter(r => r.isChecked).length + progAdjustments.length}
              </div>
              <div className="text-[9px] sm:text-[10px] font-bold text-slate-400">إجمالي الرصد</div>
            </div>
          </div>
        </div>

        {/* 📑 Segmented Tabs Bar */}
        <div className="relative z-10 mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-white/10 grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
          <button
            onClick={() => setActiveTab('tracking')}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-2 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-200 cursor-pointer text-center ${
              activeTab === 'tracking'
                ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-md sm:shadow-lg shadow-amber-500/20 font-black'
                : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/5'
            }`}
          >
            <CheckSquare size={14} className="shrink-0 sm:w-4 sm:h-4" />
            <span className="truncate">رصد اليوم</span>
          </button>

          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-2 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-200 cursor-pointer text-center ${
              activeTab === 'leaderboard'
                ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-md sm:shadow-lg shadow-amber-500/20 font-black'
                : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/5'
            }`}
          >
            <Trophy size={14} className="shrink-0 sm:w-4 sm:h-4" />
            <span className="truncate">ترتيب الطلبة</span>
          </button>

          <button
            onClick={() => setActiveTab('settings')}
            className={`flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-5 py-2 sm:py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-200 cursor-pointer text-center ${
              activeTab === 'settings'
                ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-md sm:shadow-lg shadow-amber-500/20 font-black'
                : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/5'
            }`}
          >
            <Settings size={14} className="shrink-0 sm:w-4 sm:h-4" />
            <span className="truncate">الإعدادات</span>
          </button>
        </div>
      </div>

      {/* 🚀 Active Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === 'tracking' && (
          <motion.div
            key="tracking"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            <ProgramTrackingTab
              program={currentProgram}
              criteria={progCriteria}
              students={activeParticipatingStudents}
              circles={circles}
              records={progRecords}
              adjustments={progAdjustments}
              isAdminOrSupervisor={isAdminOrSupervisor}
              onRecord={addOrUpdateRecord}
              onOpenAdjustmentModal={(student: Student) => setSelectedStudentForAdjustment(student)}
              onGoToSettings={() => setActiveTab('settings')}
            />
          </motion.div>
        )}

        {activeTab === 'leaderboard' && (
          <motion.div
            key="leaderboard"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            <ProgramLeaderboardTab
              program={currentProgram}
              criteria={progCriteria}
              students={activeParticipatingStudents}
              circles={circles}
              records={progRecords}
              adjustments={progAdjustments}
              isAdminOrSupervisor={isAdminOrSupervisor}
              onOpenAdjustmentModal={(student: Student) => setSelectedStudentForAdjustment(student)}
            />
          </motion.div>
        )}

        {activeTab === 'settings' && (
          <motion.div
            key="settings"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            <ProgramSettingsTab
              program={currentProgram}
              criteria={progCriteria}
              students={students}
              circles={circles}
              participants={progParticipants}
              onAddCriterion={addCriterion}
              onUpdateCriterion={updateCriterion}
              onDeleteCriterion={deleteCriterion}
              onAddParticipants={addParticipants}
              onRemoveParticipants={removeParticipants}
              onClearAllRecords={() => clearAllRecordsForProgram(currentProgram.id)}
              onClearCirclesRecords={(studentIds: string[]) => clearRecordsForStudents(currentProgram.id, studentIds)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ⚖️ Supervisor Points Adjustment Modal */}
      {selectedStudentForAdjustment && (
        <SupervisorAdjustmentModal
          student={selectedStudentForAdjustment}
          programId={currentProgram.id}
          circleName={circles.find(c => c.id === selectedStudentForAdjustment.circleId)?.name || 'غير مسجل بحلقة'}
          adjustments={progAdjustments.filter(a => a.studentId === selectedStudentForAdjustment.id)}
          criteria={progCriteria}
          records={progRecords.filter(r => r.studentId === selectedStudentForAdjustment.id)}
          activeUser={activeUser}
          onAddAdjustment={addAdjustment}
          onDeleteAdjustment={deleteAdjustment}
          onClose={() => setSelectedStudentForAdjustment(null)}
        />
      )}
    </div>
  );
}

// ==========================================
// 📝 TAB 1: DAILY TRACKING (الرصد اليومي)
// ==========================================
function ProgramTrackingTab({ 
  program, 
  criteria, 
  students, 
  circles, 
  records, 
  adjustments,
  isAdminOrSupervisor, 
  onRecord, 
  onOpenAdjustmentModal,
  onGoToSettings 
}: any) {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [search, setSearch] = useState('');
  const [selectedCircle, setSelectedCircle] = useState('');

  const filtered = useMemo(() => {
    return students.filter((s: any) => {
      if (selectedCircle === 'none' && s.circleId) return false;
      if (selectedCircle && selectedCircle !== 'none' && s.circleId !== selectedCircle) return false;
      if (search && !s.fullName.includes(search)) return false;
      return true;
    });
  }, [students, search, selectedCircle]);

  // Points earned on selected date (criteria + adjustments)
  const datePointsCount = useMemo(() => {
    let sum = 0;
    records.forEach((r: any) => {
      if (r.date === selectedDate && r.isChecked && !r.isDeleted) {
        const c = criteria.find((x: any) => x.id === r.criteriaId);
        if (c) sum += (c.points || 0);
      }
    });
    adjustments.forEach((a: any) => {
      if (a.date === selectedDate && !a.isDeleted) {
        sum += (a.amount || 0);
      }
    });
    return sum;
  }, [records, adjustments, selectedDate, criteria]);

  return (
    <div className="space-y-4">
      {/* Filter and Date Bar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3">
          <div className="relative w-full flex-1">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-3 pr-9 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-amber-400/50"
              placeholder="بحث بالاسم..."
            />
          </div>

          <select
            value={selectedCircle}
            onChange={e => setSelectedCircle(e.target.value)}
            className="w-full sm:w-48 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-amber-400/50 cursor-pointer"
          >
            <option value="">جميع الحلقات</option>
            <option value="none">غير مسجل بحلقة</option>
            {circles?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2">
          <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200/60 px-2.5 py-1.5 rounded-xl">
            <Calendar size={13} className="text-amber-600 shrink-0" />
            <span className="text-[11px] font-bold text-amber-800">نقاط اليوم:</span>
            <span className="text-xs font-black text-amber-700 font-mono">
              {datePointsCount >= 0 ? `+${datePointsCount}` : datePointsCount}
            </span>
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl py-1 px-2.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-amber-400/50 cursor-pointer"
          />
        </div>
      </div>

      {/* Warning if no criteria */}
      {criteria.length === 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 text-center">
          <AlertCircle size={22} className="text-amber-500 mx-auto mb-1.5" />
          <h3 className="text-xs sm:text-sm font-bold text-amber-900">لم يتم إضافة مقومات للنقاط بعد!</h3>
          <p className="text-[11px] text-amber-700 mt-0.5">يرجى إضافة المقومات من تبويب الإعدادات لبدء الرصد.</p>
          <button
            onClick={onGoToSettings}
            className="mt-2.5 px-3 py-1.5 bg-amber-500 text-slate-950 text-xs font-black rounded-xl cursor-pointer"
          >
            إضافة مقومات ⚙️
          </button>
        </div>
      )}

      {/* Students List for Tracking */}
      <div className="space-y-2.5">
        {filtered.map((student: any) => (
          <ProgramStudentTrackingRow
            key={student.id}
            student={student}
            criteria={criteria}
            records={records.filter((r: any) => r.studentId === student.id && r.date === selectedDate)}
            allStudentRecords={records.filter((r: any) => r.studentId === student.id)}
            adjustments={adjustments.filter((a: any) => a.studentId === student.id)}
            date={selectedDate}
            programId={program.id}
            circleName={circles.find((c: any) => c.id === student.circleId)?.name || 'غير مسجل بحلقة'}
            isAdminOrSupervisor={isAdminOrSupervisor}
            onRecord={onRecord}
            onOpenAdjustmentModal={onOpenAdjustmentModal}
          />
        ))}

        {filtered.length === 0 && students.length > 0 && (
          <div className="text-center text-slate-400 py-10 bg-white rounded-2xl border border-slate-200/60">
            <Search size={24} className="mx-auto text-slate-300 mb-1.5" />
            <p className="text-xs font-bold">لا يوجد طلاب يطابقون خيارات البحث.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ProgramStudentTrackingRow({ 
  student, 
  criteria, 
  records, 
  allStudentRecords,
  adjustments,
  date, 
  programId, 
  circleName, 
  isAdminOrSupervisor, 
  onRecord, 
  onOpenAdjustmentModal 
}: any) {
  const [expanded, setExpanded] = useState(false);

  // Auto-calculated statuses from student's tracking data
  const autoStatuses = useMemo(() => {
    const statuses: Record<string, boolean> = {};
    const d = new Date(date);
    const dayIndex = d.getDay();
    const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = dayNames[dayIndex] as keyof typeof student.weeklySchedule;
    const schedule = student.weeklySchedule?.[dayName];

    let weekNum = 1;
    const { year, month } = getHijriParts(d);
    const weeks = getSchoolWeeksInMonth(year, month);
    const time = d.getTime();
    for (const w of weeks) {
      if (time >= w.start.getTime() && time <= w.end.getTime()) {
        weekNum = w.weekNum;
        break;
      }
    }

    const trackingData = student.trackingData || {};

    criteria.forEach((c: any) => {
      if (!schedule) { statuses[c.id] = false; return; }
      if (c.type === 'auto_memorization') {
        const goal = Number(schedule.memorization) || 0;
        const achieved = Number(trackingData[`${weekNum}-${dayIndex}-memorization-amount`]) || 0;
        statuses[c.id] = goal > 0 && achieved >= goal;
      }
      if (c.type === 'auto_review') {
        const goal = Number(schedule.revision) || 0;
        const achieved = Number(trackingData[`${weekNum}-${dayIndex}-review-amount`]) || 0;
        statuses[c.id] = goal > 0 && achieved >= goal;
      }
      if (c.type === 'auto_cumulative') {
        const goal = Number(schedule.cumulative) || 0;
        const achieved = Number(trackingData[`${weekNum}-${dayIndex}-cumulative-amount`]) || 0;
        statuses[c.id] = goal > 0 && achieved >= goal;
      }
    });
    return statuses;
  }, [student, criteria, date]);

  const getRecord = (cId: string) => records.find((r: any) => r.criteriaId === cId);
  const isChecked = (c: any) => {
    const rec = getRecord(c.id);
    if (rec && rec.isManualOverride) return rec.isChecked;
    if (c.type.startsWith('auto_')) return autoStatuses[c.id] || false;
    return rec ? rec.isChecked : false;
  };

  const handleToggle = (c: any) => {
    const current = isChecked(c);
    const isAuto = c.type.startsWith('auto_');
    onRecord({
      programId,
      studentId: student.id,
      date,
      criteriaId: c.id,
      isChecked: !current,
      isManualOverride: isAuto ? true : false
    });
  };

  // Student's earned points on this date
  const earnedToday = useMemo(() => {
    let sum = criteria.reduce((total: number, c: any) => isChecked(c) ? total + (c.points || 0) : total, 0);
    adjustments.forEach((a: any) => {
      if (a.date === date && !a.isDeleted) sum += (a.amount || 0);
    });
    return sum;
  }, [criteria, records, adjustments, date, autoStatuses]);

  // Student's cumulative total points all-time
  const totalAllTimePoints = useMemo(() => {
    let sum = 0;
    allStudentRecords.forEach((r: any) => {
      if (r.isChecked && !r.isDeleted) {
        const c = criteria.find((x: any) => x.id === r.criteriaId);
        if (c) sum += (c.points || 0);
      }
    });
    adjustments.forEach((a: any) => {
      if (!a.isDeleted) sum += (a.amount || 0);
    });
    return sum;
  }, [allStudentRecords, adjustments, criteria]);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden hover:border-amber-400/40 transition-all">
      <div 
        className="p-3 sm:p-4 flex items-center justify-between cursor-pointer bg-gradient-to-l from-white via-slate-50/40 to-white gap-2"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-100 to-amber-200 text-amber-900 border border-amber-300/40 font-black flex items-center justify-center text-xs shadow-sm shrink-0">
            {student.fullName.charAt(0)}
          </div>

          <div className="min-w-0 flex-1">
            <div className="font-bold text-slate-800 text-xs sm:text-sm truncate">
              {student.fullName}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              <span className="text-[9.5px] bg-slate-100 text-slate-500 font-bold px-1.5 py-0.5 rounded max-w-[130px] truncate">
                {circleName}
              </span>
              <span className="text-[9.5px] text-slate-400">
                (المجموع: <b className="text-emerald-600 font-mono">{totalAllTimePoints}</b>)
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="bg-amber-50 text-amber-900 border border-amber-200/60 font-black text-[10.5px] sm:text-xs px-2.5 py-1 rounded-xl whitespace-nowrap">
            {earnedToday >= 0 ? `+${earnedToday}` : earnedToday} نقطة اليوم
          </div>
          <button className="text-slate-400 hover:text-slate-600 p-0.5">
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="p-3 sm:p-4 pt-1 border-t border-slate-100 bg-slate-50/40 space-y-3">
          
          {/* 👑 Supervisor Action Bar */}
          {isAdminOrSupervisor && (
            <div className="flex items-center justify-between bg-gradient-to-r from-amber-50 to-indigo-50/60 border border-amber-200/60 p-2.5 rounded-xl">
              <div className="flex items-center gap-1.5">
                <ShieldCheck size={16} className="text-amber-600" />
                <span className="text-xs font-bold text-slate-800">إجراءات المشرف:</span>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenAdjustmentModal(student);
                }}
                className="flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 font-black text-xs rounded-lg transition-all shadow-sm cursor-pointer"
              >
                <Edit3 size={13} />
                <span>تعديل النقاط الإجمالية (+ / -)</span>
              </button>
            </div>
          )}

          {/* Criteria Checklist */}
          <div>
            <div className="text-[11px] font-bold text-slate-500 mb-1.5">المقومات والأنشطة ({criteria.length}):</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {criteria.map((c: any) => {
                const checked = isChecked(c);
                const isAuto = c.type.startsWith('auto_');

                return (
                  <div
                    key={c.id}
                    onClick={() => handleToggle(c)}
                    className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer transition-all duration-150 select-none ${
                      checked
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-4 h-4 rounded flex items-center justify-center border transition-colors shrink-0 ${
                          checked ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked && <Check size={12} strokeWidth={3} />}
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-bold truncate">{c.name}</div>
                        {isAuto && <span className="text-[9px] text-indigo-500 font-bold block">تلقائي</span>}
                      </div>
                    </div>

                    <span className={`text-xs font-black font-mono shrink-0 mr-1 ${checked ? 'text-emerald-700' : 'text-slate-400'}`}>
                      +{c.points}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// 🏆 TAB 2: LEADERBOARD & RANKINGS (ترتيب الطلبة)
// ==========================================
function ProgramLeaderboardTab({ 
  program, 
  criteria, 
  students, 
  circles, 
  records, 
  adjustments,
  isAdminOrSupervisor, 
  onOpenAdjustmentModal 
}: any) {
  const [selectedCircle, setSelectedCircle] = useState('');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  // Points calculation per student (criteria records + supervisor adjustments)
  const pointsMap = useMemo(() => {
    const map: Record<string, number> = {};
    records.forEach((r: any) => {
      if (r.isChecked && !r.isDeleted) {
        const c = criteria.find((x: any) => x.id === r.criteriaId);
        if (c) {
          map[r.studentId] = (map[r.studentId] || 0) + (c.points || 0);
        }
      }
    });
    adjustments.forEach((a: any) => {
      if (!a.isDeleted) {
        map[a.studentId] = (map[a.studentId] || 0) + (a.amount || 0);
      }
    });
    return map;
  }, [records, adjustments, criteria]);

  const leaderboard = useMemo(() => {
    let list = students.map((s: any) => ({
      ...s,
      points: pointsMap[s.id] || 0
    }));

    if (selectedCircle) list = list.filter((s: any) => s.circleId === selectedCircle);
    if (search) list = list.filter((s: any) => s.fullName.includes(search));

    list.sort((a: any, b: any) => sortOrder === 'desc' ? b.points - a.points : a.points - b.points);
    return list;
  }, [students, pointsMap, selectedCircle, search, sortOrder]);

  const top3 = useMemo(() => leaderboard.slice(0, 3), [leaderboard]);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 🥇 Top 3 Podium (منصة التتويج) */}
      {top3.length >= 3 && sortOrder === 'desc' && !search && (
        <div className="bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 rounded-2xl sm:rounded-3xl p-4 sm:p-7 text-white border border-amber-400/30 shadow-xl relative overflow-hidden">
          <div className="text-center mb-4 sm:mb-6">
            <h2 className="text-base sm:text-xl font-black text-amber-300 flex items-center justify-center gap-1.5 sm:gap-2">
              <Crown size={20} className="text-amber-400" />
              لوحة الصدارة وأوائل التميز
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5">الطلاب الأكثر حصداً للنقاط في منظومة التحفيز</p>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-6 items-end max-w-xl mx-auto pt-2 sm:pt-4">
            {/* 🥈 Second Place */}
            {top3[1] && (
              <div className="flex flex-col items-center text-center">
                <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-slate-300 to-slate-400 flex items-center justify-center text-slate-900 font-black text-base sm:text-lg shadow-md border-2 border-slate-200 mb-1.5 relative">
                  🥈
                  <span className="absolute -top-1.5 -right-1.5 bg-slate-200 text-slate-900 font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center shadow">
                    2
                  </span>
                </div>
                <div className="font-bold text-xs sm:text-sm text-slate-100 truncate w-full">{top3[1].fullName}</div>
                <div className="text-[11px] sm:text-xs font-black text-slate-300 font-mono mt-0.5">{top3[1].points} نقطة</div>
                <div className="w-full bg-slate-800/80 border border-slate-600/40 rounded-t-xl h-14 sm:h-20 mt-2 flex items-center justify-center">
                  <span className="font-black text-slate-400 text-base sm:text-xl">2</span>
                </div>
              </div>
            )}

            {/* 🥇 First Place */}
            {top3[0] && (
              <div className="flex flex-col items-center text-center -mt-4 sm:-mt-6">
                <div className="w-13 h-13 sm:w-18 sm:h-18 rounded-2xl bg-gradient-to-br from-amber-300 to-amber-500 flex items-center justify-center text-slate-950 font-black text-xl sm:text-2xl shadow-lg shadow-amber-500/30 border-2 border-amber-200 mb-1.5 relative">
                  👑
                  <span className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 font-black text-[10px] w-5 h-5 rounded-full flex items-center justify-center shadow">
                    1
                  </span>
                </div>
                <div className="font-black text-xs sm:text-base text-amber-200 truncate w-full">{top3[0].fullName}</div>
                <div className="text-xs sm:text-sm font-black text-amber-400 font-mono mt-0.5">⭐ {top3[0].points} نقطة</div>
                <div className="w-full bg-gradient-to-t from-amber-500/30 to-amber-400/20 border border-amber-400/40 rounded-t-xl sm:rounded-t-2xl h-20 sm:h-28 mt-2 flex items-center justify-center">
                  <span className="font-black text-amber-300 text-2xl sm:text-3xl">1</span>
                </div>
              </div>
            )}

            {/* 🥉 Third Place */}
            {top3[2] && (
              <div className="flex flex-col items-center text-center">
                <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-amber-700 to-amber-800 flex items-center justify-center text-amber-100 font-black text-base sm:text-lg shadow-md border-2 border-amber-600 mb-1.5 relative">
                  🥉
                  <span className="absolute -top-1.5 -right-1.5 bg-amber-700 text-amber-100 font-black text-[9px] w-4 h-4 rounded-full flex items-center justify-center shadow">
                    3
                  </span>
                </div>
                <div className="font-bold text-xs sm:text-sm text-slate-100 truncate w-full">{top3[2].fullName}</div>
                <div className="text-[11px] sm:text-xs font-black text-amber-400 font-mono mt-0.5">{top3[2].points} نقطة</div>
                <div className="w-full bg-slate-800/80 border border-slate-600/40 rounded-t-xl h-11 sm:h-16 mt-2 flex items-center justify-center">
                  <span className="font-black text-amber-600 text-sm sm:text-base">3</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Control & Search Bar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row gap-2.5 sm:gap-3 items-center justify-between">
        <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3 w-full sm:w-auto flex-1">
          <div className="relative w-full sm:w-60">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 pl-3 pr-9 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-amber-400/50"
              placeholder="بحث في لوحة الشرف..."
            />
          </div>

          <select
            value={selectedCircle}
            onChange={e => setSelectedCircle(e.target.value)}
            className="w-full sm:w-44 bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-slate-700 outline-none cursor-pointer"
          >
            <option value="">جميع الحلقات</option>
            {circles?.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <button
          onClick={() => setSortOrder(s => s === 'desc' ? 'asc' : 'desc')}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors w-full sm:w-auto justify-center cursor-pointer"
        >
          <ArrowUpDown size={13} />
          <span>{sortOrder === 'desc' ? 'الأعلى أولاً' : 'الأقل أولاً'}</span>
        </button>
      </div>

      {/* Full Leaderboard List */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="p-3 sm:p-4 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
          <h3 className="font-black text-xs sm:text-sm text-slate-800 flex items-center gap-1.5">
            <Medal size={16} className="text-amber-500" />
            قائمة ترتيب الطلاب ({leaderboard.length} طالب)
          </h3>
        </div>

        <div className="divide-y divide-slate-100">
          {leaderboard.map((student: any, idx: number) => {
            const rank = sortOrder === 'desc' ? idx + 1 : leaderboard.length - idx;
            const isTop1 = rank === 1;
            const isTop2 = rank === 2;
            const isTop3 = rank === 3;

            return (
              <div
                key={student.id}
                className={`p-3 sm:p-4 flex items-center justify-between transition-colors hover:bg-slate-50 gap-2 ${
                  isTop1 ? 'bg-amber-50/40' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {/* Rank Badge */}
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 font-mono ${
                      isTop1
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : isTop2
                        ? 'bg-slate-300 text-slate-900'
                        : isTop3
                        ? 'bg-amber-700 text-white'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                  >
                    {rank}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-slate-900 text-xs sm:text-sm truncate">{student.fullName}</span>
                      {isTop1 && <span className="text-[9px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.2 rounded-full">الأول 🏆</span>}
                    </div>
                    <span className="text-[10px] text-slate-400 block truncate">
                      {circles.find((c: any) => c.id === student.circleId)?.name || 'غير مسجل بحلقة'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="text-left">
                    <div className="text-sm sm:text-base font-black text-emerald-600 font-mono leading-none">
                      {student.points}
                    </div>
                    <span className="text-[9px] font-bold text-slate-400">نقطة</span>
                  </div>

                  {isAdminOrSupervisor && (
                    <button
                      onClick={() => onOpenAdjustmentModal(student)}
                      className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                      title="تعديل النقاط للمشرف"
                    >
                      <Edit3 size={15} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {leaderboard.length === 0 && (
            <div className="text-center text-slate-400 py-12">
              <Trophy size={28} className="mx-auto text-slate-300 mb-1.5" />
              <p className="text-xs font-bold">لا توجد بيانات نقاط لعرضها.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ==========================================
// ⚙️ TAB 3: SETTINGS & PARTICIPANTS (الإعدادات والتصفير)
// ==========================================
function ProgramSettingsTab({ 
  program, 
  criteria, 
  students, 
  circles, 
  participants,
  onAddCriterion, 
  onUpdateCriterion, 
  onDeleteCriterion, 
  onAddParticipants, 
  onRemoveParticipants, 
  onClearAllRecords,
  onClearCirclesRecords 
}: any) {
  const [newCriterionName, setNewCriterionName] = useState('');
  const [newCriterionType, setNewCriterionType] = useState<any>('manual');
  const [newCriterionPoints, setNewCriterionPoints] = useState(1);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  const handleAddCriteria = () => {
    if (!newCriterionName.trim()) return;
    onAddCriterion({
      programId: program.id,
      name: newCriterionName.trim(),
      type: newCriterionType,
      points: Number(newCriterionPoints)
    });
    setNewCriterionName('');
    setNewCriterionPoints(1);
    setNewCriterionType('manual');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
      {/* Right Column: Criteria Management */}
      <div className="lg:col-span-6 space-y-4 sm:space-y-6">
        <div className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <h2 className="text-xs sm:text-sm font-black text-slate-800 flex items-center gap-1.5">
              <Settings size={16} className="text-amber-500" />
              إدارة المقومات والأنشطة
            </h2>
            <span className="text-[10px] font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded-lg">
              {criteria.length} مقوم
            </span>
          </div>

          {/* Add Criterion Form */}
          <div className="bg-slate-50 p-3 sm:p-4 rounded-2xl border border-slate-200 space-y-2.5">
            <div className="font-bold text-[11px] text-slate-700">إضافة مقوم / نشاط جديد:</div>
            <div className="grid grid-cols-12 gap-1.5">
              <input
                type="text"
                value={newCriterionName}
                onChange={e => setNewCriterionName(e.target.value)}
                className="col-span-12 sm:col-span-5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-amber-400/50"
                placeholder="اسم المقوم (مثال: صلاة الفجر)"
              />
              <select
                value={newCriterionType}
                onChange={e => setNewCriterionType(e.target.value)}
                className="col-span-7 sm:col-span-4 bg-white border border-slate-200 rounded-xl px-2 py-1.5 text-xs font-bold text-slate-700 outline-none cursor-pointer"
              >
                <option value="manual">يدوي</option>
                <option value="auto_memorization">تلقائي (حفظ)</option>
                <option value="auto_review">تلقائي (مراجعة)</option>
                <option value="auto_cumulative">تلقائي (تراكمي)</option>
              </select>
              <input
                type="number"
                min="1"
                value={newCriterionPoints}
                onChange={e => setNewCriterionPoints(Number(e.target.value))}
                className="col-span-5 sm:col-span-3 bg-white border border-slate-200 rounded-xl px-2 py-1.5 text-xs font-bold text-center text-slate-700 outline-none"
                placeholder="النقاط"
              />
            </div>
            <button
              onClick={handleAddCriteria}
              className="w-full bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-slate-950 font-black text-xs py-2 rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus size={15} />
              <span>إضافة المقوم للمنظومة</span>
            </button>
          </div>

          {/* Criteria List */}
          <div className="space-y-1.5 max-h-[350px] overflow-y-auto pr-1">
            {criteria.map((c: any) => (
              <div
                key={c.id}
                className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-white hover:border-amber-400/40 transition-all"
              >
                <div>
                  <div className="font-bold text-slate-800 text-xs">{c.name}</div>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="bg-slate-100 text-slate-500 px-1.5 py-0.2 rounded text-[9px] font-bold">
                      {c.type.startsWith('auto') ? 'تلقائي' : 'يدوي'}
                    </span>
                    <span className="bg-emerald-50 text-emerald-600 font-mono font-black text-[11px] px-1.5 py-0.2 rounded">
                      +{c.points} نقطة
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => onDeleteCriterion(c.id)}
                  className="w-7 h-7 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all cursor-pointer"
                  title="حذف المقوم"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}

            {criteria.length === 0 && (
              <div className="text-center text-slate-400 text-xs py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                لا توجد مقومات حالياً.
              </div>
            )}
          </div>
        </div>

        {/* Danger Zone: Advanced Points Reset */}
        <div className="bg-rose-50/50 border border-rose-200/80 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black text-rose-700 flex items-center gap-1.5">
              <RotateCcw size={15} />
              تصفير نقاط الموسم (شامل أو لحلقات محددة)
            </h3>
          </div>
          <p className="text-[10px] text-rose-600 leading-relaxed">
            تصفير سجلات النقاط لبدء شهر أو موسم جديد، مع خيار تصفير جميع الحلقات أو اختيار حلقات معينة فقط.
          </p>
          <button
            onClick={() => setIsResetModalOpen(true)}
            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl transition-all cursor-pointer shadow-sm flex items-center gap-1.5"
          >
            <RotateCcw size={14} />
            <span>خيارات تصفير النقاط...</span>
          </button>
        </div>
      </div>

      {/* Left Column: Participants Management */}
      <div className="lg:col-span-6">
        <div className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
            <div>
              <h2 className="text-xs sm:text-sm font-black text-slate-800 flex items-center gap-1.5">
                <Users size={16} className="text-indigo-600" />
                الطلاب المشاركون في المنظومة
              </h2>
              <span className="text-[10px] text-emerald-600 font-bold block mt-0.5">
                ✓ يتم إدراج أي طالب جديد تلقائياً في البرنامج
              </span>
            </div>
            <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-lg">
              {students.filter((s: any) => s.status === 'active').length} طالب نشط
            </span>
          </div>

          <ProgramParticipantsManager
            participants={participants}
            students={students}
            circles={circles}
            programId={program.id}
            onAddParticipants={onAddParticipants}
            onRemoveParticipants={onRemoveParticipants}
          />
        </div>
      </div>

      {/* 🔄 Advanced Reset Modal */}
      {isResetModalOpen && (
        <PointsResetModal
          circles={circles}
          students={students}
          onClose={() => setIsResetModalOpen(false)}
          onClearAll={() => {
            onClearAllRecords();
            setIsResetModalOpen(false);
          }}
          onClearCircles={(selectedCircleIds: string[]) => {
            const targetStudentIds = students
              .filter((s: any) => selectedCircleIds.includes(s.circleId))
              .map((s: any) => s.id);
            onClearCirclesRecords(targetStudentIds);
            setIsResetModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

function ProgramParticipantsManager({ participants, students, circles, programId, onAddParticipants, onRemoveParticipants }: any) {
  const [selectedCircle, setSelectedCircle] = useState('');
  const [search, setSearch] = useState('');
  const [participationFilter, setParticipationFilter] = useState('all');
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());

  const participantStudentIds = useMemo(() => new Set(participants.map((p: any) => p.studentId)), [participants]);

  const filteredStudents = useMemo(() => {
    return students.filter((s: any) => {
      if (s.status !== 'active') return false;
      if (selectedCircle === 'none' && s.circleId) return false;
      if (selectedCircle && selectedCircle !== 'none' && s.circleId !== selectedCircle) return false;
      const isPart = participantStudentIds.has(s.id);
      if (participationFilter === 'added' && !isPart) return false;
      if (participationFilter === 'not_added' && isPart) return false;
      if (search && !s.fullName.includes(search) && !s.idNumber?.includes(search)) return false;
      return true;
    });
  }, [students, selectedCircle, participationFilter, search, participantStudentIds]);

  const handleToggleStudent = (studentId: string) => {
    if (isSelectionMode) {
      const newSet = new Set(selectedStudentIds);
      if (newSet.has(studentId)) newSet.delete(studentId);
      else newSet.add(studentId);
      setSelectedStudentIds(newSet);
    } else {
      if (participantStudentIds.has(studentId)) {
        const p = participants.find((x: any) => x.studentId === studentId);
        if (p) onRemoveParticipants([p.id]);
      } else {
        onAddParticipants([{ programId, studentId }]);
      }
    }
  };

  const handleSelectAllFiltered = () => {
    const newSet = new Set(selectedStudentIds);
    filteredStudents.forEach((s: any) => newSet.add(s.id));
    setSelectedStudentIds(newSet);
  };

  const handleAddSelected = () => {
    const toAdd = Array.from(selectedStudentIds)
      .filter(id => !participantStudentIds.has(id))
      .map(id => ({ programId, studentId: id }));
    if (toAdd.length > 0) onAddParticipants(toAdd);
    setIsSelectionMode(false);
    setSelectedStudentIds(new Set());
  };

  const handleRemoveSelected = () => {
    const toRemoveIds = Array.from(selectedStudentIds)
      .filter(id => participantStudentIds.has(id))
      .map(id => participants.find((x: any) => x.studentId === id)?.id)
      .filter(Boolean);
    if (toRemoveIds.length > 0) onRemoveParticipants(toRemoveIds);
    setIsSelectionMode(false);
    setSelectedStudentIds(new Set());
  };

  return (
    <div className="space-y-2.5">
      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-1.5">
        <div className="relative flex-1">
          <Search size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl py-1.5 pl-2.5 pr-8 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/30"
            placeholder="بحث عن طالب..."
          />
        </div>
        <div className="flex gap-1.5">
          <select
            value={participationFilter}
            onChange={e => setParticipationFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl py-1.5 px-2 text-xs font-bold text-slate-700 outline-none cursor-pointer"
          >
            <option value="all">الكل</option>
            <option value="added">المضافون</option>
            <option value="not_added">غير المضافين</option>
          </select>
          <select
            value={selectedCircle}
            onChange={e => setSelectedCircle(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-xl py-1.5 px-2 text-xs font-bold text-slate-700 outline-none cursor-pointer"
          >
            <option value="">جميع الحلقات</option>
            <option value="none">بدون حلقة</option>
            {circles.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      {/* Multi-Select Toolbar */}
      <div className="bg-indigo-50/70 p-2 rounded-xl border border-indigo-100">
        {!isSelectionMode ? (
          <button
            onClick={() => setIsSelectionMode(true)}
            className="w-full flex items-center justify-center gap-1.5 bg-white text-indigo-700 border border-indigo-200 h-8 rounded-xl text-xs font-bold hover:bg-indigo-600 hover:text-white transition-all shadow-sm cursor-pointer"
          >
            <CheckSquare size={14} />
            <span>وضع التحديد المتعدد</span>
          </button>
        ) : (
          <div className="space-y-1.5">
            <div className="flex justify-between items-center px-1">
              <span className="text-xs font-black text-indigo-900">محدد: {selectedStudentIds.size} طالب</span>
              <button onClick={handleSelectAllFiltered} className="text-xs font-bold text-indigo-600 underline cursor-pointer">
                تحديد الكل
              </button>
            </div>
            <div className="flex gap-1.5">
              <button onClick={handleAddSelected} className="flex-1 bg-indigo-600 text-white h-7 rounded-lg text-xs font-bold hover:bg-indigo-700 transition-all cursor-pointer">
                إضافة
              </button>
              <button onClick={handleRemoveSelected} className="flex-1 bg-white text-rose-600 border border-rose-200 h-7 rounded-lg text-xs font-bold hover:bg-rose-50 transition-all cursor-pointer">
                إزالة
              </button>
              <button onClick={() => { setIsSelectionMode(false); setSelectedStudentIds(new Set()); }} className="bg-slate-200 text-slate-700 h-7 px-2.5 rounded-lg text-xs font-bold hover:bg-slate-300 transition-all cursor-pointer">
                إلغاء
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Student List */}
      <div className="max-h-[350px] overflow-y-auto space-y-1 pr-1">
        {filteredStudents.map((s: any) => {
          const isParticipating = participantStudentIds.has(s.id);
          const isSelected = selectedStudentIds.has(s.id);

          return (
            <div
              key={s.id}
              onClick={() => handleToggleStudent(s.id)}
              className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all border select-none ${
                isSelectionMode
                  ? isSelected
                    ? 'bg-indigo-50 border-indigo-300'
                    : 'bg-white border-slate-200 hover:border-indigo-200'
                  : 'bg-white border-slate-100 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-2">
                {isSelectionMode && (
                  <div className={`w-4 h-4 rounded flex items-center justify-center border transition-all ${
                    isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300 bg-white'
                  }`}>
                    {isSelected && <Check size={11} strokeWidth={3} />}
                  </div>
                )}
                <div>
                  <span className={`text-xs font-bold block ${isParticipating ? 'text-indigo-950' : 'text-slate-600'}`}>
                    {s.fullName}
                  </span>
                  <span className="text-[9.5px] text-slate-400">
                    {circles.find((c: any) => c.id === s.circleId)?.name || 'غير مسجل بحلقة'}
                  </span>
                </div>
              </div>

              {!isSelectionMode && (
                <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded-md ${
                  isParticipating ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                }`}>
                  {isParticipating ? 'مشارك ✅' : 'غير مشارك'}
                </span>
              )}
            </div>
          );
        })}

        {filteredStudents.length === 0 && (
          <div className="text-center text-slate-400 text-xs py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            لا يوجد طلاب مطابقين للبحث والتصفية.
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// 🔄 POINTS RESET MODAL (نافذة التصفير المتقدمة)
// ==========================================
function PointsResetModal({ 
  circles, 
  students, 
  onClose, 
  onClearAll, 
  onClearCircles 
}: {
  circles: Circle[];
  students: Student[];
  onClose: () => void;
  onClearAll: () => void;
  onClearCircles: (circleIds: string[]) => void;
}) {
  const [resetScope, setResetScope] = useState<'all' | 'specific_circles'>('all');
  const [selectedCircleIds, setSelectedCircleIds] = useState<Set<string>>(new Set());
  const [confirmStep, setConfirmStep] = useState(false);

  const toggleCircle = (id: string) => {
    const next = new Set(selectedCircleIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedCircleIds(next);
  };

  const handleSelectAllCircles = () => {
    setSelectedCircleIds(new Set(circles.map(c => c.id)));
  };

  const handleDeselectAllCircles = () => {
    setSelectedCircleIds(new Set());
  };

  // Count affected students
  const affectedStudentsCount = useMemo(() => {
    if (resetScope === 'all') {
      return students.filter(s => s.status === 'active').length;
    }
    return students.filter(s => s.status === 'active' && selectedCircleIds.has(s.circleId)).length;
  }, [resetScope, selectedCircleIds, students]);

  const handleExecuteReset = () => {
    if (resetScope === 'all') {
      onClearAll();
    } else {
      if (selectedCircleIds.size === 0) return;
      onClearCircles(Array.from(selectedCircleIds));
    }
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-rose-200 overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-rose-900 via-rose-950 to-slate-900 text-white flex items-center justify-between border-b border-rose-400/30">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-300 border border-rose-400/40 flex items-center justify-center">
              <RotateCcw size={20} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black">تصفير نقاط الموسم والبرامج</h2>
              <p className="text-[11px] text-rose-200/80">تصفير السجلات للبدء من جديد (شامل أو لحلقات محددة)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-4">
          
          {!confirmStep ? (
            <>
              {/* Scope Selection */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">نطاق التصفير:</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setResetScope('all')}
                    className={`p-3 rounded-2xl border text-right transition-all cursor-pointer ${
                      resetScope === 'all'
                        ? 'bg-rose-50 border-rose-300 text-rose-900 font-bold shadow-sm'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-black">تصفير المنظومة بالكامل</span>
                      <RotateCcw size={15} className={resetScope === 'all' ? 'text-rose-600' : 'text-slate-400'} />
                    </div>
                    <span className="text-[10px] text-slate-400 block">تصفير نقاط جميع الطلاب في كافة الحلقات</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setResetScope('specific_circles')}
                    className={`p-3 rounded-2xl border text-right transition-all cursor-pointer ${
                      resetScope === 'specific_circles'
                        ? 'bg-amber-50 border-amber-300 text-amber-950 font-bold shadow-sm'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-black">تصفير حلقات محددة</span>
                      <CheckSquare size={15} className={resetScope === 'specific_circles' ? 'text-amber-600' : 'text-slate-400'} />
                    </div>
                    <span className="text-[10px] text-slate-400 block">اختيار حلقات معينة فقط وتصفير طلابها</span>
                  </button>
                </div>
              </div>

              {/* Specific Circles Picker */}
              {resetScope === 'specific_circles' && (
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      اختر الحلقات المراد تصفير نقاطها ({selectedCircleIds.size}/{circles.length}):
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={handleSelectAllCircles}
                        className="text-[10px] font-bold text-indigo-600 underline cursor-pointer"
                      >
                        تحديد الكل
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={handleDeselectAllCircles}
                        className="text-[10px] font-bold text-slate-500 underline cursor-pointer"
                      >
                        إلغاء التحديد
                      </button>
                    </div>
                  </div>

                  <div className="max-h-48 overflow-y-auto space-y-1.5 p-1 border border-slate-200 rounded-2xl bg-slate-50">
                    {circles.map(circle => {
                      const isSelected = selectedCircleIds.has(circle.id);
                      const circleStudentsCount = students.filter(s => s.status === 'active' && s.circleId === circle.id).length;

                      return (
                        <div
                          key={circle.id}
                          onClick={() => toggleCircle(circle.id)}
                          className={`flex items-center justify-between p-2 rounded-xl cursor-pointer transition-all border text-xs ${
                            isSelected
                              ? 'bg-amber-100/70 border-amber-300 text-amber-950 font-bold'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-amber-200'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <div className={`w-4 h-4 rounded flex items-center justify-center border ${
                              isSelected ? 'bg-amber-600 border-amber-600 text-white' : 'border-slate-300 bg-white'
                            }`}>
                              {isSelected && <Check size={11} strokeWidth={3} />}
                            </div>
                            <span>{circle.name}</span>
                          </div>

                          <span className="text-[10px] text-slate-400 font-mono">
                            {circleStudentsCount} طالب
                          </span>
                        </div>
                      );
                    })}

                    {circles.length === 0 && (
                      <div className="text-center text-slate-400 text-xs py-6">
                        لا توجد حلقات دراسية مضافة.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Summary of Impact */}
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">إجمالي الطلاب المتأثرين بالتصفير:</span>
                <span className="text-sm font-black font-mono text-rose-600">
                  {affectedStudentsCount} طالب
                </span>
              </div>

              {/* Proceed to Confirm Button */}
              <button
                type="button"
                disabled={resetScope === 'specific_circles' && selectedCircleIds.size === 0}
                onClick={() => setConfirmStep(true)}
                className={`w-full py-2.5 rounded-xl font-black text-xs transition-all shadow-md cursor-pointer flex items-center justify-center gap-1.5 ${
                  resetScope === 'specific_circles' && selectedCircleIds.size === 0
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    : 'bg-rose-600 hover:bg-rose-700 text-white shadow-rose-600/20'
                }`}
              >
                <span>متابعة لتأكيد التصفير</span>
                <ChevronDown size={15} />
              </button>
            </>
          ) : (
            /* Confirmation Step */
            <div className="space-y-4 text-center py-2 animate-in fade-in zoom-in-95 duration-150">
              <div className="w-14 h-14 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <AlertCircle size={28} />
              </div>

              <div>
                <h3 className="text-base font-black text-slate-900">هل أنت متأكد من تصفير النقاط؟</h3>
                <p className="text-xs text-rose-600 mt-1 leading-relaxed">
                  {resetScope === 'all'
                    ? `سيتم مسح وتصفير كافة سجلات ونقاط جميع الطلاب (${affectedStudentsCount} طالب) نهائياً.`
                    : `سيتم مسح وتصفير نقاط الطلاب (${affectedStudentsCount} طالب) في (${selectedCircleIds.size}) حلقة محددة.`}
                </p>
                <p className="text-[10px] text-slate-400 mt-1">هذا الإجراء لا يمكن التراجع عنه.</p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleExecuteReset}
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-black text-xs rounded-xl transition-all shadow-md shadow-rose-600/30 cursor-pointer"
                >
                  نعم، نفّذ التصفير الآن ⚠️
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmStep(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  رجوع
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        {!confirmStep && (
          <div className="p-3.5 bg-slate-50 border-t border-slate-100 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        )}

      </div>
    </div>
  );
}

// ==========================================
// ⚖️ SUPERVISOR ADJUSTMENT MODAL (نافذة تعديل النقاط)
// ==========================================
function SupervisorAdjustmentModal({ 
  student, 
  programId, 
  circleName, 
  adjustments, 
  criteria, 
  records, 
  activeUser, 
  onAddAdjustment, 
  onDeleteAdjustment, 
  onClose 
}: {
  student: Student;
  programId: string;
  circleName: string;
  adjustments: ProgramAdjustment[];
  criteria: any[];
  records: any[];
  activeUser?: any;
  onAddAdjustment: (adj: any) => void;
  onDeleteAdjustment: (id: string) => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<'add' | 'deduct'>('add');
  const [pointsAmount, setPointsAmount] = useState<number>(5);
  const [reason, setReason] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  // Calculate current total points
  const currentTotalPoints = useMemo(() => {
    let sum = 0;
    records.forEach((r: any) => {
      if (r.isChecked && !r.isDeleted) {
        const c = criteria.find((x: any) => x.id === r.criteriaId);
        if (c) sum += (c.points || 0);
      }
    });
    adjustments.forEach((a: any) => {
      if (!a.isDeleted) sum += (a.amount || 0);
    });
    return sum;
  }, [records, adjustments, criteria]);

  const handleSaveAdjustment = () => {
    const amount = mode === 'add' ? Math.abs(Number(pointsAmount)) : -Math.abs(Number(pointsAmount));
    if (!amount || isNaN(amount)) return;

    onAddAdjustment({
      programId,
      studentId: student.id,
      amount,
      reason: reason.trim() || (mode === 'add' ? 'إضافة نقاط من المشرف' : 'خصم نقاط من المشرف'),
      date,
      addedBy: activeUser?.fullName || activeUser?.username || 'المشرف'
    });

    setReason('');
    setPointsAmount(5);
  };

  const shortcuts = [1, 2, 5, 10, 20];

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-amber-300/40 overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between border-b border-amber-400/30">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/40 flex items-center justify-center">
              <ShieldCheck size={22} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black">تعديل النقاط الإجمالية (صلاحية المشرف)</h2>
              <p className="text-[11px] text-amber-200/80">إضافة مكافآت أو خصم نقاط يدوياً للطالب</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-4">
          
          {/* Student Info Card */}
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 flex items-center justify-between">
            <div>
              <div className="font-bold text-slate-800 text-sm">{student.fullName}</div>
              <div className="text-xs text-slate-400 mt-0.5">{circleName}</div>
            </div>
            <div className="text-left bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm">
              <div className="text-[10px] font-bold text-slate-400">الرصيد الكلي الحالي</div>
              <div className="text-base font-black text-amber-600 font-mono leading-tight">
                {currentTotalPoints} نقطة
              </div>
            </div>
          </div>

          {/* Action Selector: Add or Deduct */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setMode('add')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-black text-xs transition-all cursor-pointer ${
                mode === 'add'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <PlusCircle size={16} />
              <span>إضافة نقاط (+) مكافأة</span>
            </button>

            <button
              onClick={() => setMode('deduct')}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-xl font-black text-xs transition-all cursor-pointer ${
                mode === 'deduct'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <MinusCircle size={16} />
              <span>خصم نقاط (-) حسم</span>
            </button>
          </div>

          {/* Points Amount & Shortcuts */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">مقدار النقاط:</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                value={pointsAmount}
                onChange={e => setPointsAmount(Math.max(1, Number(e.target.value)))}
                className={`w-28 text-center text-lg font-black font-mono border rounded-xl py-2 outline-none focus:ring-2 ${
                  mode === 'add'
                    ? 'border-emerald-300 text-emerald-700 focus:ring-emerald-500/30'
                    : 'border-rose-300 text-rose-700 focus:ring-rose-500/30'
                }`}
              />
              <div className="flex gap-1 flex-1 flex-wrap">
                {shortcuts.map(val => (
                  <button
                    key={val}
                    onClick={() => setPointsAmount(val)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-black font-mono transition-colors cursor-pointer ${
                      pointsAmount === val
                        ? (mode === 'add' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-rose-100 text-rose-800 border border-rose-300')
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {mode === 'add' ? `+${val}` : `-${val}`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Reason Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">سبب التعديل / الملاحظة (اختياري):</label>
            <input
              type="text"
              value={reason}
              onChange={e => setReason(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-amber-400/50"
              placeholder={mode === 'add' ? 'مثال: مكافأة تميز في حفظ جزء عم' : 'مثال: حسم بسبب الغياب بدون عذر'}
            />
          </div>

          {/* Date Picker */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">تاريخ الإجراء:</label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-slate-700 outline-none cursor-pointer"
            />
          </div>

          {/* Submit Action */}
          <button
            onClick={handleSaveAdjustment}
            className={`w-full py-2.5 rounded-xl text-xs font-black text-white transition-all shadow-md cursor-pointer flex items-center justify-center gap-2 ${
              mode === 'add'
                ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                : 'bg-rose-600 hover:bg-rose-700 shadow-rose-600/20'
            }`}
          >
            <Check size={16} />
            <span>
              {mode === 'add' ? `اعتماد إضافة (+${pointsAmount}) نقطة` : `اعتماد خصم (-${pointsAmount}) نقطة`}
            </span>
          </button>

          {/* 📜 History of Adjustments */}
          {adjustments.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                <History size={14} />
                <span>سجل التعديلات اليدوية السابقة ({adjustments.length}):</span>
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                {adjustments.map((a: ProgramAdjustment) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-800 flex items-center gap-1.5">
                        <span className={`font-mono font-black ${a.amount > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {a.amount > 0 ? `+${a.amount}` : a.amount} نقطة
                        </span>
                        <span className="text-slate-500 font-normal">({a.reason})</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        بواسطة: {a.addedBy || 'المشرف'} | {a.date}
                      </div>
                    </div>

                    <button
                      onClick={() => onDeleteAdjustment(a.id)}
                      className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-md transition-colors cursor-pointer"
                      title="حذف هذا التعديل"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-3.5 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
          >
            إغلاق النافذة
          </button>
        </div>

      </div>
    </div>
  );
}
