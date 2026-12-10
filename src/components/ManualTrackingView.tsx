import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Filter, 
  Save, 
  Clock, 
  BookOpen, 
  Target, 
  CheckCircle, 
  CheckCircle2, 
  Download, 
  Sparkles, 
  Table, 
  LayoutGrid, 
  X, 
  Award, 
  AlertCircle,
  FileSpreadsheet,
  Calendar,
  Layers,
  ChevronDown
} from 'lucide-react';
import { Student, Circle, AcademicCycle, CycleWeek, HolidayEntry } from '../types';
import {
  getCurrentAcademicWeek,
  generateCycleWeeks,
  getActiveCycleWeekNumber,
} from "../core/engines/calendar";
import { useCircleSettings } from '../context/CircleSettingsContext';
import { calculateStudentWeeklyTarget } from "../core/engines/quran";
import { SmartTrackingSession } from '../features/tracking';

interface ManualTrackingViewProps {
  students: Student[];
  circles: Circle[];
  updateStudent: (student: Student) => void;
  manualTrackingEnabled: boolean;
  setManualTrackingEnabled: (v: boolean) => void;
  currentYear: number;
  currentMonth: number;
  activeCycle?: AcademicCycle | null;
  holidays?: HolidayEntry[];
  cycleWeeks?: CycleWeek[];
  isReadOnlyArchive?: boolean;
}

export function ManualTrackingView({
  students,
  circles,
  updateStudent,
  manualTrackingEnabled,
  setManualTrackingEnabled,
  currentYear,
  currentMonth,
  activeCycle,
  holidays = [],
  cycleWeeks,
  isReadOnlyArchive = false,
}: ManualTrackingViewProps) {
  const { 
    settings: circleSettings, 
    toggleTrackingMode, 
    isSmartMode,
    getCircleTracks,
    getCircleGeneralSettings 
  } = useCircleSettings();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCircleId, setSelectedCircleId] = useState<string>('all');
  const [completionFilter, setCompletionFilter] = useState<'all' | 'completed' | 'pending'>('all');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'cards' | 'bulkTable'>('cards');
  const selectedMonth = currentMonth ?? 0;
  const selectedYear = currentYear ?? 1447;

  const effectiveCycleWeeks = useMemo(() => {
    if (cycleWeeks && cycleWeeks.length > 0) return cycleWeeks;
    if (activeCycle) return generateCycleWeeks(activeCycle.startDate, activeCycle.endDate, holidays);
    return [];
  }, [cycleWeeks, activeCycle, holidays]);

  const weekNumbers = useMemo(
    () => (effectiveCycleWeeks.length > 0 ? effectiveCycleWeeks.map((w) => w.weekNumber) : [1, 2, 3, 4]),
    [effectiveCycleWeeks],
  );

  // Initialize activeWeekTab to the current cycle/academic week auto-detected dynamically
  const [activeWeekTab, setActiveWeekTab] = useState<number>(() => {
    if (activeCycle) {
      return getActiveCycleWeekNumber(new Date().toISOString().split('T')[0], activeCycle, holidays);
    }
    return getCurrentAcademicWeek(currentYear ?? 1447, currentMonth ?? 0);
  });

  useEffect(() => {
    if (activeCycle) {
      setActiveWeekTab(getActiveCycleWeekNumber(new Date().toISOString().split('T')[0], activeCycle, holidays));
    }
  }, [activeCycle, holidays]);

  // Keep activeWeekTab in sync when academic settings update
  useEffect(() => {
    const handleAcademicUpdate = () => {
      if (activeCycle) {
        setActiveWeekTab(getActiveCycleWeekNumber(new Date().toISOString().split('T')[0], activeCycle, holidays));
      } else {
        setActiveWeekTab(getCurrentAcademicWeek(selectedYear, selectedMonth));
      }
    };
    window.addEventListener('sms-academic-settings-updated', handleAcademicUpdate);
    return () => window.removeEventListener('sms-academic-settings-updated', handleAcademicUpdate);
  }, [selectedYear, selectedMonth, activeCycle, holidays]);

  // Bulk edit state for table view
  const [bulkData, setBulkData] = useState<Record<string, Record<string, string>>>({});
  const [bulkDirty, setBulkDirty] = useState(false);
  const [isSavedToast, setIsSavedToast] = useState(false);

  // Active students filtered by status, circle and search term
  const filteredStudents = useMemo(() => {
    let res = students.filter(s => s.status === 'active');
    if (selectedCircleId !== 'all') {
      res = res.filter(s => s.circleId === selectedCircleId);
    }
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      res = res.filter(s => 
        s.fullName.toLowerCase().includes(q) || 
        (s.idNumber && s.idNumber.includes(q)) ||
        (s.id && s.id.toLowerCase().includes(q))
      );
    }

    if (completionFilter !== 'all') {
      res = res.filter(s => {
        const md = s.manualTrackingData || {};
        // Check if any cycle week has actual values recorded
        let hasRecords = false;
        for (const w of weekNumbers) {
          if (
            md[`${selectedYear}-${selectedMonth}-${w}-actual-mem`] !== undefined ||
            md[`${selectedYear}-${selectedMonth}-${w}-actual-cum`] !== undefined ||
            md[`${selectedYear}-${selectedMonth}-${w}-actual-rev`] !== undefined
          ) {
            hasRecords = true;
            break;
          }
        }
        return completionFilter === 'completed' ? hasRecords : !hasRecords;
      });
    }

    return res;
  }, [students, selectedCircleId, searchTerm, completionFilter, selectedYear, selectedMonth, weekNumbers]);

  // Overall Statistics for current selection (calculates exact expected targets per student based on their circle recitation days and track)
  const stats = useMemo(() => {
    let totalExpectedMem = 0;
    let totalActualMem = 0;
    let totalExpectedCum = 0;
    let totalActualCum = 0;
    let totalExpectedRev = 0;
    let totalActualRev = 0;
    let completedCount = 0;

    filteredStudents.forEach(s => {
      const md = s.manualTrackingData || {};
      let studentExp = 0;
      let studentAct = 0;
      let hasData = false;

      // Dynamic expected targets from student's track and circle recitation days
      const circleTracks = getCircleTracks(s.circleId);
      const circleGen = s.circleId ? getCircleGeneralSettings(s.circleId) : null;
      const effSettings = {
        ...circleSettings,
        workingDaysPerWeek: circleGen?.workingDaysPerWeek || circleSettings.workingDaysPerWeek || 5,
        weeklyWorkingDays: circleGen?.workingDaysPerWeek || circleSettings.weeklyWorkingDays || 5,
        enableWeeklyConsolidation: Boolean(circleGen?.enableWeeklyConsolidation),
      };
      const resolvedTarget = calculateStudentWeeklyTarget(s, effSettings, circleTracks);

      for (const w of weekNumbers) {
        let expM = Number(md[`${selectedYear}-${selectedMonth}-${w}-expected-mem`]);
        let expC = Number(md[`${selectedYear}-${selectedMonth}-${w}-expected-cum`]);
        let expR = Number(md[`${selectedYear}-${selectedMonth}-${w}-expected-rev`]);

        // If expected target wasn't manually overridden, dynamically use the student's exact target for their circle's recitation days
        if (!expM && expM !== 0) expM = resolvedTarget.weeklyMemorizationTargetPages;
        if (!expC && expC !== 0) expC = resolvedTarget.weeklyCumulativeTargetPages;
        if (!expR && expR !== 0) expR = resolvedTarget.weeklyReviewTargetPages;

        const actM = Number(md[`${selectedYear}-${selectedMonth}-${w}-actual-mem`]) || 0;
        const actC = Number(md[`${selectedYear}-${selectedMonth}-${w}-actual-cum`]) || 0;
        const actR = Number(md[`${selectedYear}-${selectedMonth}-${w}-actual-rev`]) || 0;

        const wExp = expM + expC + expR;
        const wAct = actM + actC + actR;

        studentExp += wExp;
        studentAct += wAct;

        totalExpectedMem += expM;
        totalActualMem += actM;
        totalExpectedCum += expC;
        totalActualCum += actC;
        totalExpectedRev += expR;
        totalActualRev += actR;

        if (wAct > 0 || wExp > 0) hasData = true;
      }

      // Student meets target if student total actual >= 80% of total expected across (memorization + cumulative + review)
      if (studentExp > 0 ? (studentAct >= studentExp * 0.8) : (studentAct > 0)) {
        completedCount++;
      }
    });

    const totalExpectedAll = totalExpectedMem + totalExpectedCum + totalExpectedRev;
    const totalActualAll = totalActualMem + totalActualCum + totalActualRev;

    const completionRate = totalExpectedAll > 0 
      ? Math.min(100, Math.round((totalActualAll / totalExpectedAll) * 100)) 
      : (filteredStudents.length > 0 && totalActualAll > 0 ? 100 : 0);

    return {
      totalStudents: filteredStudents.length,
      completedCount,
      completionRate,
      totalActualMem,
      totalExpectedMem,
      totalActualCum,
      totalExpectedCum,
      totalActualRev,
      totalExpectedRev
    };
  }, [filteredStudents, selectedYear, selectedMonth, circleSettings, getCircleTracks, getCircleGeneralSettings, weekNumbers]);

  // Handle Bulk Cell Change
  const handleBulkChange = (studentId: string, week: number, field: string, value: string) => {
    if (isReadOnlyArchive) return;
    setBulkData(prev => {
      const studentPrev = prev[studentId] || {};
      return {
        ...prev,
        [studentId]: {
          ...studentPrev,
          [`${selectedYear}-${selectedMonth}-${week}-${field}`]: value
        }
      };
    });
    setBulkDirty(true);
  };

  const getBulkValue = (student: Student, week: number, field: string) => {
    const key = `${selectedYear}-${selectedMonth}-${week}-${field}`;
    if (bulkData[student.id] && bulkData[student.id][key] !== undefined) {
      return bulkData[student.id][key];
    }
    const val = student.manualTrackingData?.[key];
    if (val !== undefined && val !== '') return val;

    // Dynamically fallback for expected fields to student track and circle recitation days
    if (field === 'expected-mem' || field === 'expected-cum' || field === 'expected-rev') {
      const circleTracks = getCircleTracks(student.circleId);
      const circleGen = student.circleId ? getCircleGeneralSettings(student.circleId) : null;
      const effSettings = {
        ...circleSettings,
        workingDaysPerWeek: circleGen?.workingDaysPerWeek || circleSettings.workingDaysPerWeek || 5,
        weeklyWorkingDays: circleGen?.workingDaysPerWeek || circleSettings.weeklyWorkingDays || 5,
        enableWeeklyConsolidation: Boolean(circleGen?.enableWeeklyConsolidation),
      };
      const resolved = calculateStudentWeeklyTarget(student, effSettings, circleTracks);
      if (field === 'expected-mem') return String(resolved.weeklyMemorizationTargetPages);
      if (field === 'expected-cum') return String(resolved.weeklyCumulativeTargetPages);
      if (field === 'expected-rev') return String(resolved.weeklyReviewTargetPages);
    }
    return '';
  };

  // Save Bulk Changes across all edited students
  const handleSaveBulk = () => {
    if (isReadOnlyArchive) return;
    Object.keys(bulkData).forEach(studentId => {
      const student = students.find(s => s.id === studentId);
      if (student) {
        const updatedManualData = {
          ...(student.manualTrackingData || {}),
          ...bulkData[studentId]
        };
        updateStudent({ ...student, manualTrackingData: updatedManualData });
      }
    });
    setBulkData({});
    setBulkDirty(false);
    setIsSavedToast(true);
    setTimeout(() => setIsSavedToast(false), 2500);
  };

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      'المسلسل',
      'اسم الطالب',
      'الحلقة',
      'الأسبوع',
      'الحفظ المتوقع',
      'الحفظ الفعلي',
      'التراكمي المتوقع',
      'التراكمي الفعلي',
      'المراجعة المتوقعة',
      'المراجعة الفعلية'
    ];

    const rows: string[][] = [];

    filteredStudents.forEach(student => {
      const circleName = circles.find(c => c.id === student.circleId)?.name || 'غير محدد';
      const md = student.manualTrackingData || {};

      for (const w of weekNumbers) {
        rows.push([
          student.id,
          `"${student.fullName}"`,
          `"${circleName}"`,
          `الأسبوع ${w}`,
          md[`${selectedYear}-${selectedMonth}-${w}-expected-mem`] || '0',
          md[`${selectedYear}-${selectedMonth}-${w}-actual-mem`] || '0',
          md[`${selectedYear}-${selectedMonth}-${w}-expected-cum`] || '0',
          md[`${selectedYear}-${selectedMonth}-${w}-actual-cum`] || '0',
          md[`${selectedYear}-${selectedMonth}-${w}-expected-rev`] || '0',
          md[`${selectedYear}-${selectedMonth}-${w}-actual-rev`] || '0'
        ]);
      }
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const cycleTag = (activeCycle?.name || `${selectedYear}-${selectedMonth + 1}`).replace(/\s+/g, '_');
    link.setAttribute('download', `المتابعة_المتقدمة_${cycleTag}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5" dir="rtl">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white rounded-2xl p-4 sm:p-6 shadow-md relative overflow-hidden">
        <div className="absolute top-0 left-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                <Sparkles size={12} className="text-amber-300" />
                المتابعة السريعة الشاملة
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">المتابعة المتقدمة (السريعة)</h2>
            <p className="text-xs sm:text-sm text-indigo-100/80 font-medium mt-1 max-w-2xl">
              تتيح لك تسجيل وتقييم الحفظ والمراجعة كملخصات أسبوعية مباشرة لكافة الطلاب، مع الإدخال السريع للجداول واعتماد التقييمات.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Active Cycle Context */}
            <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-2 rounded-xl border border-white/15">
              <Calendar size={16} className="text-indigo-300 shrink-0" />
              <span className="text-white font-extrabold text-xs">
                {activeCycle
                  ? `${activeCycle.name} (${weekNumbers.length} أسابيع)`
                  : 'الدورة الحالية'}
              </span>
            </div>

            {/* Tracking Mode Switcher (Smart vs Classic) */}
            <div className="flex items-center gap-1.5 bg-black/20 backdrop-blur-md p-1 rounded-xl border border-white/15">
              <button
                type="button"
                onClick={() => toggleTrackingMode('classic')}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  !isSmartMode
                    ? 'bg-white text-slate-800 shadow-sm'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                كلاسيكي
              </button>
              <button
                type="button"
                onClick={() => toggleTrackingMode('smart')}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all flex items-center gap-1 cursor-pointer ${
                  isSmartMode
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-300'
                    : 'text-white/70 hover:text-white'
                }`}
              >
                <Sparkles size={12} className={isSmartMode ? 'text-amber-300' : ''} />
                <span>الرصد الذكي</span>
              </button>
            </div>

            {/* Toggle Enable Manual Mode */}
            <label className={`flex items-center gap-2.5 bg-white/10 backdrop-blur-md px-3.5 py-2 rounded-xl border border-white/15 transition-all ${isReadOnlyArchive ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer hover:bg-white/15'}`}>
              <div className="relative">
                <input 
                  type="checkbox" 
                  className="sr-only"
                  disabled={isReadOnlyArchive}
                  checked={manualTrackingEnabled}
                  onChange={(e) => {
                    if (!isReadOnlyArchive) setManualTrackingEnabled(e.target.checked);
                  }}
                />
                <div className={`block w-9 h-5 rounded-full transition-colors ${manualTrackingEnabled ? 'bg-emerald-400' : 'bg-slate-500'}`}></div>
                <div className={`dot absolute left-0.5 top-0.5 bg-white w-4 h-4 rounded-full transition-transform ${manualTrackingEnabled ? 'transform translate-x-4' : ''}`}></div>
              </div>
              <span className="font-extrabold text-xs text-white select-none whitespace-nowrap">
                {manualTrackingEnabled ? 'نتائج المتابعة مفعّلة' : 'تفعيل المتابعة اليدوية'}
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* Metrics Overview Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl p-3.5 border border-slate-200/80 shadow-2xs flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Layers size={18} />
          </div>
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">عدد الطلاب</div>
            <div className="text-base font-black text-slate-800">{stats.totalStudents} طالب</div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-3.5 border border-slate-200/80 shadow-2xs flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">المستوفون للأهداف</div>
            <div className="text-base font-black text-slate-800">{stats.completedCount} طالب</div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-3.5 border border-slate-200/80 shadow-2xs flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <BookOpen size={18} />
          </div>
          <div>
            <div className="text-[10px] font-bold text-slate-400 uppercase">مجموع صفحة الحفظ</div>
            <div className="text-base font-black text-slate-800">{stats.totalActualMem} صفحة</div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-3.5 border border-slate-200/80 shadow-2xs flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
            <Award size={18} />
          </div>
          <div className="flex-1">
            <div className="text-[10px] font-bold text-slate-400 uppercase">نسبة الإنجاز الشهرية</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-base font-black text-slate-800">{stats.completionRate}%</span>
              <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    stats.completionRate >= 80 ? 'bg-emerald-500' : stats.completionRate >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                  }`}
                  style={{ width: `${stats.completionRate}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter and View Controls Bar */}
      <div className="bg-white rounded-xl p-3 border border-slate-200/80 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1 w-full">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input 
              type="text"
              placeholder="ابحث عن طالب بالاسم، الهوية، أو الرقم المسلسل..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg py-1.5 pr-9 pl-3 text-xs font-bold text-slate-700 outline-none focus:border-indigo-400 focus:bg-white transition-all placeholder:font-normal placeholder:text-slate-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-between md:justify-end">
            {/* Circle Filter */}
            <div className="relative">
              <select
                value={selectedCircleId}
                onChange={(e) => setSelectedCircleId(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-3 pr-8 text-xs font-bold text-slate-700 outline-none cursor-pointer hover:border-indigo-300 transition-colors"
              >
                <option value="all">جميع الحلقات ({students.length})</option>
                {circles.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <Filter className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={13} />
            </div>

            {/* Completion Filter */}
            <select
              value={completionFilter}
              onChange={(e) => setCompletionFilter(e.target.value as any)}
              className="bg-slate-50 border border-slate-200 rounded-lg py-1.5 px-3 text-xs font-bold text-slate-700 outline-none cursor-pointer hover:border-indigo-300 transition-colors"
            >
              <option value="all">حالة السجل (الكل)</option>
              <option value="completed">تم الإدخال</option>
              <option value="pending">معلق / لم يتم الإدخال</option>
            </select>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <button
                onClick={() => setViewMode('cards')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'cards' 
                    ? 'bg-white text-indigo-600 shadow-2xs font-extrabold' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutGrid size={13} />
                <span>بطاقات</span>
              </button>
              <button
                onClick={() => setViewMode('bulkTable')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold transition-all cursor-pointer ${
                  viewMode === 'bulkTable' 
                    ? 'bg-white text-indigo-600 shadow-2xs font-extrabold' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Table size={13} />
                <span>إدخال سريعي (جدول)</span>
              </button>
            </div>

            {/* Export Button */}
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 rounded-lg text-xs font-bold transition-all cursor-pointer"
            >
              <Download size={14} />
              <span>تصدير CSV</span>
            </button>
          </div>
        </div>

        {/* Week Selector Bar (تحديد الأسبوع النشط للبطاقات وللجدول) */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 flex-wrap gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-black text-slate-700 ml-1">الأسبوع النشط:</span>
            {weekNumbers.map(w => (
              <button
                key={`main-wk-${w}`}
                type="button"
                onClick={() => setActiveWeekTab(w)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer tabular-nums ${
                  activeWeekTab === w
                    ? 'bg-indigo-600 text-white shadow-xs scale-105'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                الأسبوع {w}
              </button>
            ))}
          </div>

          {viewMode === 'bulkTable' && bulkDirty && !isReadOnlyArchive && (
            <button
              onClick={handleSaveBulk}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-black hover:bg-emerald-700 shadow-2xs active:scale-95 transition-all cursor-pointer"
            >
              <Save size={14} />
              <span>حفظ كافة تعديلات الجدول</span>
            </button>
          )}

          {isSavedToast && (
            <span className="text-xs font-black text-emerald-600 flex items-center gap-1 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
              <CheckCircle size={14} />
              تم حفظ التغييرات بنجاح!
            </span>
          )}
        </div>
      </div>

      {/* Main View Area */}
      {filteredStudents.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/80 p-12 text-center text-slate-400">
          <AlertCircle className="mx-auto mb-2 opacity-30 text-indigo-500" size={36} />
          <p className="font-extrabold text-sm text-slate-600">لا يوجد طلاب يطابقون خيارات البحث أو الفلترة</p>
          <p className="text-xs text-slate-400 mt-1">يرجى تعديل مصطلحات البحث أو الفلاتر أعلاه.</p>
        </div>
      ) : viewMode === 'cards' ? (
        /* CARDS VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredStudents.map(student => {
            const circleName = circles.find(c => c.id === student.circleId)?.name || 'غير محدد';
            const md = student.manualTrackingData || {};

            let monthMemExp = 0;
            let monthMemAct = 0;
            let monthCumExp = 0;
            let monthCumAct = 0;
            let monthRevExp = 0;
            let monthRevAct = 0;
            let hasAnyData = false;

            for (const w of weekNumbers) {
              const expM = Number(md[`${selectedYear}-${selectedMonth}-${w}-expected-mem`]) || 0;
              const actM = Number(md[`${selectedYear}-${selectedMonth}-${w}-actual-mem`]) || 0;
              const expC = Number(md[`${selectedYear}-${selectedMonth}-${w}-expected-cum`]) || 0;
              const actC = Number(md[`${selectedYear}-${selectedMonth}-${w}-actual-cum`]) || 0;
              const expR = Number(md[`${selectedYear}-${selectedMonth}-${w}-expected-rev`]) || 0;
              const actR = Number(md[`${selectedYear}-${selectedMonth}-${w}-actual-rev`]) || 0;

              monthMemExp += expM;
              monthMemAct += actM;
              monthCumExp += expC;
              monthCumAct += actC;
              monthRevExp += expR;
              monthRevAct += actR;

              if (actM > 0 || actC > 0 || actR > 0 || expM > 0 || expC > 0 || expR > 0) hasAnyData = true;
            }

            const studentTotalExp = monthMemExp + monthCumExp + monthRevExp;
            const studentTotalAct = monthMemAct + monthCumAct + monthRevAct;

            const studentCompletionPercent = studentTotalExp > 0 
              ? Math.min(100, Math.round((studentTotalAct / studentTotalExp) * 100)) 
              : (studentTotalAct > 0 ? 100 : 0);

            return (
              <motion.div
                layout
                key={student.id}
                className="bg-white border border-slate-200/80 rounded-xl p-3.5 shadow-2xs hover:border-indigo-300 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <div className="h-8 w-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center font-black text-xs text-indigo-700 shrink-0">
                        {(student?.fullName || 'ط').charAt(0)}
                      </div>
                      <div className="overflow-hidden">
                        <h3 className="font-extrabold text-slate-800 text-xs truncate leading-tight">
                          {student.fullName}
                        </h3>
                        <p className="text-[10px] text-slate-400 font-bold truncate">
                          {circleName}
                        </p>
                      </div>
                    </div>

                    <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded-md border shrink-0 ${
                      !hasAnyData 
                        ? 'bg-slate-50 text-slate-500 border-slate-200'
                        : studentCompletionPercent >= 80 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      {!hasAnyData ? 'غير محدد' : `${studentCompletionPercent}% إنجاز`}
                    </span>
                  </div>

                  {/* Monthly Summary Progress Bars */}
                  <div className="space-y-1.5 my-3 bg-slate-50/70 p-2.5 rounded-lg border border-slate-100 text-[11px]">
                    <div className="flex justify-between items-center text-slate-600 font-bold">
                      <span className="flex items-center gap-1 text-slate-500">
                        <BookOpen size={12} className="text-emerald-500" />
                        الحفظ:
                      </span>
                      <span className="font-extrabold text-slate-800">
                        {monthMemAct} / {monthMemExp || '-'} صفحة
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-slate-600 font-bold">
                      <span className="flex items-center gap-1 text-slate-500">
                        <Target size={12} className="text-amber-500" />
                        التراكمي:
                      </span>
                      <span className="font-extrabold text-slate-800">
                        {monthCumAct} / {monthCumExp || '-'} صفحة
                      </span>
                    </div>

                    <div className="flex justify-between items-center text-slate-600 font-bold">
                      <span className="flex items-center gap-1 text-slate-500">
                        <Clock size={12} className="text-blue-500" />
                        المراجعة:
                      </span>
                      <span className="font-extrabold text-slate-800">
                        {monthRevAct} / {monthRevExp || '-'} صفحة
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedStudentId(student.id)}
                  className="w-full py-1.5 bg-indigo-50 border border-indigo-100 hover:bg-indigo-600 hover:text-white text-indigo-700 text-xs font-extrabold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-1"
                >
                  <Target size={13} />
                  <span>تعديل درجات المتابعة</span>
                </button>
              </motion.div>
            );
          })}
        </div>
      ) : (
        /* BULK TABLE ENTRY VIEW */
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="p-3 bg-slate-50/80 border-b border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-slate-700">
                إدخال النتائج للأسبوع ({activeWeekTab}) - {activeCycle ? activeCycle.name : 'الدورة الحالية'}
              </span>
              <span className="text-[10px] bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md font-bold border border-indigo-100">
                {filteredStudents.length} طالب
              </span>
            </div>
            <span className="text-[11px] text-slate-400 font-bold">
              * التغييرات في هذا الجدول تحفظ عند الضغط على "حفظ التغييرات"
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-100/70 border-b border-slate-200 font-extrabold text-slate-600">
                  <th className="px-3 py-2 w-12 text-center">#</th>
                  <th className="px-3 py-2">اسم الطالب</th>
                  <th className="px-3 py-2">الحلقة</th>
                  <th className="px-3 py-2 text-center bg-emerald-50/50 border-r border-emerald-100" colSpan={2}>
                    الحفظ (صفحات)
                  </th>
                  <th className="px-3 py-2 text-center bg-amber-50/50 border-r border-amber-100" colSpan={2}>
                    التراكمي (صفحات)
                  </th>
                  <th className="px-3 py-2 text-center bg-blue-50/50 border-r border-blue-100" colSpan={2}>
                    المراجعة (صفحات)
                  </th>
                </tr>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500">
                  <th className="px-2 py-1"></th>
                  <th className="px-2 py-1"></th>
                  <th className="px-2 py-1"></th>
                  <th className="px-2 py-1 text-center bg-emerald-50/30 border-r border-emerald-100">المتوقع</th>
                  <th className="px-2 py-1 text-center bg-emerald-50/30">الفعلي</th>
                  <th className="px-2 py-1 text-center bg-amber-50/30 border-r border-amber-100">المتوقع</th>
                  <th className="px-2 py-1 text-center bg-amber-50/30">الفعلي</th>
                  <th className="px-2 py-1 text-center bg-blue-50/30 border-r border-blue-100">المتوقع</th>
                  <th className="px-2 py-1 text-center bg-blue-50/30">الفعلي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((student, idx) => {
                  const circleName = circles.find(c => c.id === student.circleId)?.name || 'غير محدد';
                  return (
                    <tr key={`bulk-row-${student.id}`} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-3 py-2 text-center font-mono text-slate-400 font-bold">{idx + 1}</td>
                      <td className="px-3 py-2 font-extrabold text-slate-800">{student.fullName}</td>
                      <td className="px-3 py-2 text-slate-500 font-bold">{circleName}</td>
                      
                      {/* Memorization Expected & Actual */}
                      <td className="px-1.5 py-1.5 bg-emerald-50/20 border-r border-emerald-100/60">
                        <input
                          type="number"
                          min="0"
                          readOnly={isReadOnlyArchive}
                          value={getBulkValue(student, activeWeekTab, 'expected-mem')}
                          onChange={e => handleBulkChange(student.id, activeWeekTab, 'expected-mem', e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-md px-2 py-1 text-center font-bold text-slate-700 text-xs outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200"
                          placeholder="0"
                        />
                      </td>
                      <td className="px-1.5 py-1.5 bg-emerald-50/20">
                        <input
                          type="number"
                          min="0"
                          readOnly={isReadOnlyArchive}
                          value={getBulkValue(student, activeWeekTab, 'actual-mem')}
                          onChange={e => handleBulkChange(student.id, activeWeekTab, 'actual-mem', e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-md px-2 py-1 text-center font-extrabold text-emerald-700 text-xs outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200"
                          placeholder="0"
                        />
                      </td>

                      {/* Cumulative Expected & Actual */}
                      <td className="px-1.5 py-1.5 bg-amber-50/20 border-r border-amber-100/60">
                        <input
                          type="number"
                          min="0"
                          readOnly={isReadOnlyArchive}
                          value={getBulkValue(student, activeWeekTab, 'expected-cum')}
                          onChange={e => handleBulkChange(student.id, activeWeekTab, 'expected-cum', e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-md px-2 py-1 text-center font-bold text-slate-700 text-xs outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-200"
                          placeholder="0"
                        />
                      </td>
                      <td className="px-1.5 py-1.5 bg-amber-50/20">
                        <input
                          type="number"
                          min="0"
                          readOnly={isReadOnlyArchive}
                          value={getBulkValue(student, activeWeekTab, 'actual-cum')}
                          onChange={e => handleBulkChange(student.id, activeWeekTab, 'actual-cum', e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-md px-2 py-1 text-center font-extrabold text-amber-700 text-xs outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-200"
                          placeholder="0"
                        />
                      </td>

                      {/* Review Expected & Actual */}
                      <td className="px-1.5 py-1.5 bg-blue-50/20 border-r border-blue-100/60">
                        <input
                          type="number"
                          min="0"
                          readOnly={isReadOnlyArchive}
                          value={getBulkValue(student, activeWeekTab, 'expected-rev')}
                          onChange={e => handleBulkChange(student.id, activeWeekTab, 'expected-rev', e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-md px-2 py-1 text-center font-bold text-slate-700 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-200"
                          placeholder="0"
                        />
                      </td>
                      <td className="px-1.5 py-1.5 bg-blue-50/20">
                        <input
                          type="number"
                          min="0"
                          readOnly={isReadOnlyArchive}
                          value={getBulkValue(student, activeWeekTab, 'actual-rev')}
                          onChange={e => handleBulkChange(student.id, activeWeekTab, 'actual-rev', e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded-md px-2 py-1 text-center font-extrabold text-blue-700 text-xs outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-200"
                          placeholder="0"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DETAILED STUDENT MODAL */}
      <AnimatePresence>
        {selectedStudentId && (() => {
          const modalStudent = students.find((s) => s.id === selectedStudentId);
          if (!modalStudent) return null;
          const modalStudentsList = filteredStudents.some(s => s.id === modalStudent.id) ? filteredStudents : [modalStudent, ...filteredStudents];
          
          return isSmartMode ? (
            <SmartTrackingSession
              student={modalStudent}
              studentsList={modalStudentsList}
              onChangeStudent={(s) => setSelectedStudentId(s.id)}
              onUpdateStudent={(s) => {
                if (!isReadOnlyArchive) updateStudent(s);
              }}
              onBack={() => setSelectedStudentId(null)}
              year={selectedYear}
              month={selectedMonth}
              targetWeek={activeWeekTab}
              activeCycle={activeCycle}
              holidays={holidays}
              isReadOnlyArchive={isReadOnlyArchive}
            />
          ) : (
            <ManualTrackingModal 
              studentId={selectedStudentId}
              studentsList={modalStudentsList}
              circles={circles}
              year={selectedYear}
              month={selectedMonth}
              weekNumbers={weekNumbers}
              activeCycle={activeCycle}
              isReadOnlyArchive={isReadOnlyArchive}
              onClose={() => setSelectedStudentId(null)}
              onSave={(studentIdToUpdate, data) => {
                if (isReadOnlyArchive) return;
                const currentStudent = students.find(s => s.id === studentIdToUpdate);
                if (currentStudent) {
                  updateStudent({ 
                    ...currentStudent, 
                    manualTrackingData: { ...(currentStudent.manualTrackingData || {}), ...data } 
                  });
                }
              }}
              onChangeStudent={(id) => setSelectedStudentId(id)}
            />
          );
        })()}
      </AnimatePresence>
    </div>
  );
}

// Sub-component: Manual Tracking Modal for an individual student (Full-screen focus mode)
function ManualTrackingModal({ 
  studentId,
  studentsList,
  circles,
  year, 
  month, 
  weekNumbers = [1, 2, 3, 4],
  activeCycle = null,
  isReadOnlyArchive = false,
  onClose, 
  onSave,
  onChangeStudent
}: { 
  studentId: string;
  studentsList: Student[];
  circles: Circle[];
  year: number; 
  month: number; 
  weekNumbers?: number[];
  activeCycle?: AcademicCycle | null;
  isReadOnlyArchive?: boolean;
  onClose: () => void; 
  onSave: (studentIdToUpdate: string, data: Record<string, string>) => void;
  onChangeStudent: (id: string) => void;
}) {
  const { settings: modalCircleSettings, getCircleTracks, getCircleGeneralSettings } = useCircleSettings();
  const currentIndex = studentsList.findIndex(s => s.id === studentId);
  const student = studentsList[currentIndex] || studentsList[0];
  const circleName = circles.find(c => c.id === student?.circleId)?.name || 'غير محدد';
  
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [isDirty, setIsDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  // Initialize data when student changes
  React.useEffect(() => {
    if (student) {
      setFormData(student.manualTrackingData || {});
      setIsDirty(false);
      setSaveStatus('idle');
    }
  }, [student]);

  const handleChange = (week: number, field: string, value: string) => {
    if (isReadOnlyArchive) return;
    setFormData(prev => ({
      ...prev,
      [`${year}-${month}-${week}-${field}`]: value
    }));
    setIsDirty(true);
    setSaveStatus('idle');
  };

  const getValue = (week: number, field: string) => {
    return formData[`${year}-${month}-${week}-${field}`] || '';
  };

  // Pre-fill standard expected targets helper calculated accurately from student track and circle recitation days
  const handleAutoFillExpected = () => {
    if (isReadOnlyArchive || !student) return;
    const updated = { ...formData };
    const circleTracks = getCircleTracks(student.circleId);
    const circleGen = student.circleId ? getCircleGeneralSettings(student.circleId) : null;
    const effSettings = {
      ...modalCircleSettings,
      workingDaysPerWeek: circleGen?.workingDaysPerWeek || modalCircleSettings.workingDaysPerWeek || 5,
      weeklyWorkingDays: circleGen?.workingDaysPerWeek || modalCircleSettings.weeklyWorkingDays || 5,
      enableWeeklyConsolidation: Boolean(circleGen?.enableWeeklyConsolidation),
    };
    const resolved = calculateStudentWeeklyTarget(student, effSettings, circleTracks);

    for (const w of weekNumbers) {
      if (!updated[`${year}-${month}-${w}-expected-mem`]) {
        updated[`${year}-${month}-${w}-expected-mem`] = String(resolved.weeklyMemorizationTargetPages);
      }
      if (!updated[`${year}-${month}-${w}-expected-cum`]) {
        updated[`${year}-${month}-${w}-expected-cum`] = String(resolved.weeklyCumulativeTargetPages);
      }
      if (!updated[`${year}-${month}-${w}-expected-rev`]) {
        updated[`${year}-${month}-${w}-expected-rev`] = String(resolved.weeklyReviewTargetPages);
      }
    }
    setFormData(updated);
    setIsDirty(true);
  };

  const handleSave = () => {
    if (isReadOnlyArchive) return;
    setSaveStatus('saving');
    // Simulate quick save animation
    setTimeout(() => {
      onSave(student.id, formData);
      setSaveStatus('saved');
      setIsDirty(false);
      setTimeout(() => {
        setSaveStatus('idle');
      }, 1500); // hide success message after 1.5s
    }, 400);
  };

  const navigateTo = (direction: 'prev' | 'next') => {
    if (isDirty && !isReadOnlyArchive) {
      // Auto-save on navigation
      onSave(student.id, formData);
    }
    const nextIndex = direction === 'next' ? currentIndex + 1 : currentIndex - 1;
    if (nextIndex >= 0 && nextIndex < studentsList.length) {
      onChangeStudent(studentsList[nextIndex].id);
    }
  };

  // Touch swipe support
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const onTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX);
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart) return;
    const touchEnd = e.changedTouches[0].clientX;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > 50; // swiped left (RTL: implies previous/next depending on semantic)
    const isRightSwipe = distance < -50;
    
    // In RTL:
    // Swipe Right (finger moves right): user is dragging screen to right, wants to see left (next element)
    // Swipe Left (finger moves left): user dragging screen to left, wants to see right (prev element)
    if (isRightSwipe && currentIndex < studentsList.length - 1) {
      navigateTo('next');
    } else if (isLeftSwipe && currentIndex > 0) {
      navigateTo('prev');
    }
    setTouchStart(null);
  };

  if (!student) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex flex-col bg-slate-50/95 backdrop-blur-md" dir="rtl">
      {/* Overlay to block out bottom nav/etc completely */}
      <div className="absolute inset-0 bg-slate-100 z-[-1]" />
      
      {/* Top Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200/80 shadow-xs z-10 shrink-0">
        <div className="flex items-center gap-2">
          <button 
            onClick={onClose} 
            className="w-9 h-9 flex items-center justify-center rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer text-sm font-bold"
          >
            ✕
          </button>
        </div>
        <div className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
          طالب {currentIndex + 1} من {studentsList.length}
        </div>
        <div className="flex items-center gap-2">
          {!isReadOnlyArchive && (
            <button
              onClick={handleAutoFillExpected}
              className="w-9 h-9 sm:w-auto sm:px-3 sm:py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold rounded-xl hover:bg-indigo-100 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              title="تعبئة التوقعات"
            >
              <Sparkles size={14} />
              <span className="hidden sm:inline">تعبئة التوقعات</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area (Swipeable) */}
      <div 
        className="flex-1 overflow-y-auto w-full max-w-4xl mx-auto p-4 sm:p-6 pb-28"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {/* Student Card with Navigation Arrows */}
        <div className="flex items-center justify-between bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-slate-200 mb-6">
          <button
            onClick={() => navigateTo('prev')}
            disabled={currentIndex === 0}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-50 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed border border-slate-200 text-slate-700 transition-colors cursor-pointer shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
          </button>

          <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-xl shadow-sm mb-3">
              {(student.fullName || 'ط').charAt(0)}
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-800">{student.fullName}</h2>
            <p className="text-xs sm:text-sm text-slate-500 font-bold mt-1">
              حلقة {circleName} | {activeCycle ? activeCycle.name : 'الدورة الحالية'}
            </p>
          </div>

          <button
            onClick={() => navigateTo('next')}
            disabled={currentIndex === studentsList.length - 1}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-50 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed border border-slate-200 text-slate-700 transition-colors cursor-pointer shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          </button>
        </div>

        {/* Dynamic Cycle Weeks Grid */}
        <div className="space-y-4">
          {weekNumbers.map(week => {
            const expM = Number(getValue(week, 'expected-mem')) || 0;
            const actM = Number(getValue(week, 'actual-mem')) || 0;
            const weekRate = expM > 0 ? Math.min(100, Math.round((actM / expM) * 100)) : (actM > 0 ? 100 : 0);

            return (
              <div key={week} className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h4 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center text-xs font-black border border-indigo-100 tabular-nums">
                      {week}
                    </span>
                    الأسبوع {week}
                  </h4>

                  {actM > 0 && (
                    <span className={`text-[11px] font-extrabold px-2.5 py-1 rounded-lg border ${
                      weekRate >= 80 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>
                      نسبة الحفظ: {weekRate}%
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Memorization */}
                  <div className="space-y-3 p-4 bg-slate-50/50 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-2 text-slate-700 font-extrabold text-xs">
                      <BookOpen size={16} className="text-emerald-500" />
                      الحفظ الجديد (صفحات)
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-500 mb-1.5 block">المتوقع</label>
                        <input 
                          type="number" 
                          min="0"
                          readOnly={isReadOnlyArchive}
                          value={getValue(week, 'expected-mem')} 
                          onChange={e => handleChange(week, 'expected-mem', e.target.value)} 
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-center transition-all" 
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-500 mb-1.5 block">الفعلي</label>
                        <input 
                          type="number" 
                          min="0"
                          readOnly={isReadOnlyArchive}
                          value={getValue(week, 'actual-mem')} 
                          onChange={e => handleChange(week, 'actual-mem', e.target.value)} 
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-extrabold text-emerald-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-center transition-all" 
                          placeholder="0"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Cumulative */}
                  <div className="space-y-3 p-4 bg-slate-50/50 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-2 text-slate-700 font-extrabold text-xs">
                      <Target size={16} className="text-amber-500" />
                      التراكمي (صفحات)
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-500 mb-1.5 block">المتوقع</label>
                        <input 
                          type="number" 
                          min="0"
                          readOnly={isReadOnlyArchive}
                          value={getValue(week, 'expected-cum')} 
                          onChange={e => handleChange(week, 'expected-cum', e.target.value)} 
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 text-center transition-all" 
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-500 mb-1.5 block">الفعلي</label>
                        <input 
                          type="number" 
                          min="0"
                          readOnly={isReadOnlyArchive}
                          value={getValue(week, 'actual-cum')} 
                          onChange={e => handleChange(week, 'actual-cum', e.target.value)} 
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-extrabold text-amber-700 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 text-center transition-all" 
                          placeholder="0"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Review */}
                  <div className="space-y-3 p-4 bg-slate-50/50 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-2 text-slate-700 font-extrabold text-xs">
                      <Clock size={16} className="text-blue-500" />
                      المراجعة (صفحات)
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-bold text-slate-500 mb-1.5 block">المتوقع</label>
                        <input 
                          type="number" 
                          min="0"
                          readOnly={isReadOnlyArchive}
                          value={getValue(week, 'expected-rev')} 
                          onChange={e => handleChange(week, 'expected-rev', e.target.value)} 
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-center transition-all" 
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-500 mb-1.5 block">الفعلي</label>
                        <input 
                          type="number" 
                          min="0"
                          readOnly={isReadOnlyArchive}
                          value={getValue(week, 'actual-rev')} 
                          onChange={e => handleChange(week, 'actual-rev', e.target.value)} 
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-extrabold text-blue-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-center transition-all" 
                          placeholder="0"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Save Button */}
      <AnimatePresence>
        {!isReadOnlyArchive && (isDirty || saveStatus !== 'idle') && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 left-0 right-0 flex justify-center z-50 pointer-events-none px-4"
          >
            <div className="bg-slate-900 text-white rounded-2xl shadow-xl p-2 pointer-events-auto flex items-center justify-between w-full max-w-sm">
              <div className="px-3 py-1 flex items-center gap-2">
                {saveStatus === 'saved' ? (
                  <CheckCircle2 size={18} className="text-emerald-400" />
                ) : (
                  <AlertCircle size={18} className="text-amber-400" />
                )}
                <span className="text-sm font-bold">
                  {saveStatus === 'saved' ? 'تم الحفظ بنجاح' : 'توجد تغييرات معلقة'}
                </span>
              </div>
              {saveStatus !== 'saved' && (
                <button
                  onClick={handleSave}
                  disabled={saveStatus === 'saving'}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:bg-indigo-800 text-white text-sm font-extrabold rounded-xl transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {saveStatus === 'saving' ? (
                    <span className="flex items-center gap-1.5">
                      <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                      جاري الحفظ...
                    </span>
                  ) : (
                    <>
                      <Save size={16} />
                      <span>حفظ التعديلات</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
