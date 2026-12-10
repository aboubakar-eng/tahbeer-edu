/**
 * @module scripts/tests/statistics-scoring-unified.test
 * اختبارات شاملة لمحرك التقييم الموحد ولوحة الإحصاءات والترتيب والمتابعة (تحبير 2.0):
 * 1. جميع الأوزان والخصومات الـ 10 من PenaltiesSettingsView والتطبيع النسبي.
 * 2. استبعاد الأيام السابقة لتاريخ انضمام الطالب الفعلي (joinCircleDate) + الجمعة والسبت + الإجازات + الإجازة (on_leave).
 * 3. حساب السلوك بدءاً من 100 نقطة ودعم صيغ الخصم المختلفة، وعرض أيام الأحداث فقط دون الأيام الفارغة.
 * 4. الترتيب الموحد للطلاب والحلقات عبر المعايير السبعة (العام، الأكاديمي، الحفظ، التراكمي، المراجعة، السلوك، المواظبة).
 * 5. بيانات نصف الدائرة البيانية، السلسلة الزمنية، وكستريك الطالب، وفحص SSR لمكونات الواجهة.
 */

import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  evaluateStudentUnifiedPeriod,
  evaluateUnifiedCohortCircles,
  getUnifiedPenaltiesSignature,
} from '../../src/core/engines/scoring/unifiedEvaluation';
import { resolveStudentStats } from '../../src/app/services/studentStatsResolver';
import {
  buildAcademicSemiDonutData,
  buildAcademicTimeSeries,
  buildBehaviorEventDaysData,
  buildMultiCircleAttendanceData,
  buildStudentAttendanceStreakData,
  computeStatisticsDataset,
  MonitoringSection,
  RankingsSection,
} from '../../src/features/statistics';
import { StatisticsView } from '../../src/components/StatisticsView';
import { GraphicalCharts } from '../../src/components/GraphicalCharts';
import { CircleSettingsProvider } from '../../src/context/CircleSettingsContext';
import type {
  AcademicCycle,
  AttendanceRecord,
  Circle,
  DailyProgressRecord,
  HolidayEntry,
  MonthArchive,
  Student,
  Teacher,
} from '../../src/types';

// LocalStorage polyfill for Node environment
const memStorage = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => (memStorage.has(k) ? memStorage.get(k)! : null),
  setItem: (k: string, v: string) => memStorage.set(k, String(v)),
  removeItem: (k: string) => memStorage.delete(k),
  clear: () => memStorage.clear(),
};

let passed = 0;
function test(name: string, fn: () => void) {
  memStorage.clear();
  fn();
  passed++;
  console.log(`✅ ${name}`);
}

const sampleCircleA: Circle = {
  id: 'CIR-A',
  name: 'حلقة أبي بكر الصديق',
  type: 'عامة',
  ageGroup: 'ناشئة',
  teacherId: 'TCH-1',
  period: 'عصر',
  createdAt: '2026-01-01',
};

const sampleCircleB: Circle = {
  id: 'CIR-B',
  name: 'حلقة عمر بن الخطاب',
  type: 'عامة',
  ageGroup: 'متوسط',
  teacherId: 'TCH-2',
  period: 'مغرب',
  createdAt: '2026-01-01',
};

const sampleTeachers: Teacher[] = [
  {
    id: 'TCH-1',
    fullName: 'الشيخ أحمد',
    idNumber: '2000000001',
    phone: '0500001111',
    receiveMessages: true,
    specialization: 'قراءات',
    status: 'active',
    registrationDate: '2026-01-01',
    role: 'teacher',
  },
  {
    id: 'TCH-2',
    fullName: 'الشيخ خالد',
    idNumber: '2000000002',
    phone: '0500002222',
    receiveMessages: true,
    specialization: 'تحفيظ',
    status: 'active',
    registrationDate: '2026-01-01',
    role: 'teacher',
  },
];

function makeProgressRecord(
  studentId: string,
  overrides: Partial<DailyProgressRecord>,
): DailyProgressRecord {
  const mem = overrides.memorizationPages ?? 0;
  const cum = overrides.cumulativePages ?? 0;
  const rev = overrides.reviewPages ?? 0;
  return {
    id: overrides.id || `PR-${studentId}-${overrides.date || 'D'}`,
    studentId,
    date: overrides.date || '2026-03-08',
    trackingYear: 2026,
    trackingMonth: 3,
    trackingMode: 'smart',
    memorizationPages: mem,
    cumulativePages: cum,
    reviewPages: rev,
    totalPages: mem + cum + rev,
    mistakesCount: overrides.mistakesCount ?? 0,
    createdAt: overrides.createdAt || '2026-03-08T00:00:00.000Z',
    ...overrides,
  };
}

const sampleCycle: AcademicCycle = {
  id: 'CYC-2026-1',
  name: 'الدورة الأولى 2026',
  startDate: '2026-03-08', // Sunday
  endDate: '2026-03-19',   // Thursday (2 weeks = 10 Sun-Thu working days)
  durationMethod: 'start_and_weeks',
  weeksCount: 2,
  durationPreset: 'custom',
  status: 'active',
  createdAt: '2026-03-08T00:00:00.000Z',
  updatedAt: '2026-03-08T00:00:00.000Z',
};

function makeStudent(overrides: Partial<Student>): Student {
  return {
    id: 'STU-BASE',
    fullName: 'طالب تجريبي',
    age: 14,
    gradeLevel: 'الثاني المتوسط',
    language: 'العربية',
    nationality: 'سعودي',
    idNumber: '1000000001',
    phone: '0500000001',
    guardianName: 'ولي أمر',
    guardianPhone: '0500000002',
    guardianRelation: 'أب',
    emergencyPhone: '0500000003',
    emergencyRelation: 'أب',
    receiveMessages: true,
    guardianReceiveMessages: true,
    status: 'active',
    circleId: 'CIR-A',
    period: 'عصر',
    registrationDate: '2026-03-01',
    joinCircleDate: '2026-03-08',
    smartPlan: {
      assignedTrack: 'general',
      targetLinesPerDay: 15, // 1 face
      cumulativeGapDailyLines: 15, // 1 face
      currentReviewBlockId: 'juz-30', // 20 pages -> let's rely on customTarget or default
      currentSurah: 78,
      currentAyah: 1,
      memorizationDirection: 'backward',
      enableMemorization: true,
      enableCumulative: true,
      enableReview: true,
      customTarget: {
        isCustom: true,
        targetLinesPerDay: 15,
        dailyReviewPages: 2,
      },
    },
    ...overrides,
  };
}

// 1. Test all 10 penalties & weights from localStorage + per-track mistake deductions
test('يطبق جميع إعدادات الخصومات والأوزان العشرة وأخطاء كل مسار مستقل', () => {
  localStorage.setItem('sms_penalty_mistake', '10');
  localStorage.setItem('sms_penalty_absence', '20');
  localStorage.setItem('sms_penalty_late', '5');
  localStorage.setItem('sms_penalty_excused', '2');
  localStorage.setItem('sms_weight_academic', '50');
  localStorage.setItem('sms_weight_attendance', '30');
  localStorage.setItem('sms_weight_behavior', '20');
  localStorage.setItem('sms_weight_memorization', '50');
  localStorage.setItem('sms_weight_cumulative', '25');
  localStorage.setItem('sms_weight_review', '25');

  const sig = getUnifiedPenaltiesSignature();
  assert.equal(sig, '50_30_20|50_25_25|10_20_5_2');

  const student = makeStudent({
    id: 'STU-P1',
    dailyProgressRecords: [
      makeProgressRecord('STU-P1', {
        id: 'PR-1',
        date: '2026-03-08',
        memorizationPages: 1,
        cumulativePages: 1,
        reviewPages: 2,
        memorizationMistakes: 2, // 100 - 2*10 = 80
        cumulativeMistakes: 0,   // 100
        reviewMistakes: 1,       // 100 - 1*10 = 90
      }),
    ],
  });

  const att: AttendanceRecord[] = [
    { id: 'ATT-1', studentId: 'STU-P1', date: '2026-03-08', status: 'late' }, // 100 - 5 = 95
  ];

  const ev = evaluateStudentUnifiedPeriod(
    { attendanceRecords: att, todayIso: '2026-03-08' },
    student,
    { period: 'daily', date: '2026-03-08', cycle: sampleCycle },
  );

  assert.equal(ev.memScore, 80);
  assert.equal(ev.cumScore, 100);
  assert.equal(ev.revScore, 90);
  // Academic raw = 87.5 (returned rounded 88), Overall = round((87.5*50 + 95*30 + 100*20) / 100) = 92
  assert.equal(ev.academicScore, 88);
  assert.equal(ev.attendanceScore, 95);
  assert.equal(ev.behaviorScore, 100);
  assert.equal(ev.overall, 92);
});

// 2. Mid-cycle joinCircleDate + Fri/Sat + Holidays + on_leave
test('يحترم تاريخ انضمام الطالب الفعلي ويستبعد الجمعة والسبت والإجازات الرسمية وإجازة الطالب', () => {
  // Student joins on 2026-03-15 (week 2 Sunday). Week 1 (08..12) must NOT be counted as absences!
  const lateJoiner = makeStudent({
    id: 'STU-LATEJOIN',
    joinCircleDate: '2026-03-15',
    dailyProgressRecords: [
      makeProgressRecord('STU-LATEJOIN', { id: 'PR-J1', date: '2026-03-15', memorizationPages: 1, cumulativePages: 1, reviewPages: 2 }),
      makeProgressRecord('STU-LATEJOIN', { id: 'PR-J2', date: '2026-03-16', memorizationPages: 1, cumulativePages: 1, reviewPages: 2 }),
    ],
  });

  const att: AttendanceRecord[] = [
    { id: 'A-J1', studentId: 'STU-LATEJOIN', date: '2026-03-15', status: 'present' },
    { id: 'A-J2', studentId: 'STU-LATEJOIN', date: '2026-03-16', status: 'present' },
  ];

  // Holiday on 2026-03-17 (Tuesday) for complex, and 2026-03-18 (Wednesday) for circle CIR-A
  const holidays: HolidayEntry[] = [
    { id: 'H-1', name: 'إجازة المجمع', startDate: '2026-03-17', endDate: '2026-03-17', scope: 'complex', createdAt: '2026-03-01' },
    { id: 'H-2', name: 'إجازة الحلقة', startDate: '2026-03-18', endDate: '2026-03-18', scope: 'circle', circleId: 'CIR-A', createdAt: '2026-03-01' },
  ];

  const ev = evaluateStudentUnifiedPeriod(
    { attendanceRecords: att, holidays, todayIso: '2026-03-16' },
    lateJoiner,
    { period: 'month', cycle: sampleCycle, holidays },
  );

  // Only 2026-03-15 & 2026-03-16 are eligible working days up to todayIso after join date!
  assert.equal(ev.eligibleWorkingDays, 2);
  assert.equal(ev.absentCount, 0);
  assert.equal(ev.purePresentCount, 2);
  assert.equal(ev.attendanceScore, 100);
  assert.equal(ev.academicScore, 100);
  assert.equal(ev.overall, 100);

  // Also test on_leave student does not incur penalties on leave dates
  const onLeaveStudent = makeStudent({
    id: 'STU-LEAVE',
    enrollmentStatus: 'on_leave',
    onLeaveStartDate: '2026-03-08',
    onLeaveEndDate: '2026-03-12',
    dailyProgressRecords: [
      makeProgressRecord('STU-LEAVE', { id: 'PR-L1', date: '2026-03-09', memorizationPages: 1, cumulativePages: 1, reviewPages: 2 }),
    ],
  });
  const evLeave = evaluateStudentUnifiedPeriod(
    { attendanceRecords: [], todayIso: '2026-03-10' },
    onLeaveStudent,
    { period: 'month', cycle: sampleCycle },
  );
  assert.equal(evLeave.absentCount, 0);
  assert.equal(evLeave.excusedCount, 3); // 03-08, 03-09, 03-10 within leave window -> excused
});

// 3. Behavior starts at 100, supports negative formats, plots ONLY event days (zero empty days)
test('يحسب السلوك بدءاً من 100 ويعرض أيام الأحداث والخصومات فقط دون أيام فارغة', () => {
  const s1 = makeStudent({
    id: 'STU-BEH-1',
    fullName: 'محمد السالم',
    behaviorNotes: [
      { id: 'N1', date: '2026-03-09', title: 'تأخر عن الصف', description: '5 دقائق', pointsDeducted: -10 },
      { id: 'N2', date: '2026-03-11', title: 'مبادرة طيبة', description: 'مساعدة زميل', type: 'positive', pointsDeducted: 5 },
    ],
  });
  const s2 = makeStudent({
    id: 'STU-BEH-2',
    fullName: 'سعد القحطاني',
    behaviorNotes: [
      { id: 'N3', date: '2026-03-10', title: 'انشغال أثناء الدرس', description: '', type: 'negative', pointsDeducted: 15 },
    ],
  });
  const s3 = makeStudent({ id: 'STU-BEH-CLEAN', fullName: 'خالد النظيف', behaviorNotes: [] });

  const dataset = computeStatisticsDataset({
    students: [s1, s2, s3],
    circles: [sampleCircleA],
    teachers: sampleTeachers,
    attendanceRecords: [],
    archives: [],
    holidays: [],
    scope: 'cycle',
    selectedDate: '2026-03-12',
    selectedYear: 2026,
    selectedMonth: 0,
    selectedWeek: 1,
    isCycleMode: true,
    selectedCycleEntry: {
      cycle: sampleCycle,
      actualYear: 2026,
      weeks: [],
      isActive: true,
    },
    cyclesInSelectedYear: [{ cycle: sampleCycle, actualYear: 2026, weeks: [], isActive: true }],
    timePeriodFilter: 'all',
    rankingScope: 'all',
    rankCriterion: 'behavior',
    circleCalcMode: 'all_students',
  });

  const r1 = dataset.evaluationsByStudentId.get('STU-BEH-1')!;
  const r2 = dataset.evaluationsByStudentId.get('STU-BEH-2')!;
  const r3 = dataset.evaluationsByStudentId.get('STU-BEH-CLEAN')!;

  assert.equal(r1.behaviorScore, 95); // 100 - 10 + 5
  assert.equal(r2.behaviorScore, 85); // 100 - 15
  assert.equal(r3.behaviorScore, 100);

  const behChart = buildBehaviorEventDaysData({
    studentRows: dataset.studentRows,
    filterCircleId: 'all',
    filterStudentId: 'all',
  });

  // Only 3 recorded events — ZERO empty days for STU-BEH-CLEAN or unaffected days!
  assert.equal(behChart.events.length, 3);
  assert.equal(behChart.affectedStudentsCount, 2);
  assert.equal(behChart.deductionEventsCount, 2);
  assert.equal(behChart.totalDeductions, 25);
  assert.equal(behChart.totalAdditions, 5);
});

// 4. Unified 7-criterion rankings for Students & Circles + Semi-Donut + TimeSeries + Streak
test('يرتب الطلاب والحلقات عبر المعايير السبعة من مصدر واحد ويبني نصف الدائرة وكستريك المواظبة', () => {
  const sA1 = makeStudent({
    id: 'S-A1',
    fullName: 'أحمد العتيبي',
    circleId: 'CIR-A',
    dailyProgressRecords: [
      makeProgressRecord('S-A1', { id: 'P1', date: '2026-03-08', memorizationPages: 1, cumulativePages: 1, reviewPages: 2, memorizationMistakes: 0 }),
      makeProgressRecord('S-A1', { id: 'P2', date: '2026-03-09', memorizationPages: 1, cumulativePages: 1, reviewPages: 2, memorizationMistakes: 0 }),
    ],
  });
  const sB1 = makeStudent({
    id: 'S-B1',
    fullName: 'عمر الدوسري',
    circleId: 'CIR-B',
    period: 'مغرب',
    dailyProgressRecords: [
      makeProgressRecord('S-B1', { id: 'P3', date: '2026-03-08', memorizationPages: 0.5, cumulativePages: 1, reviewPages: 1, memorizationMistakes: 2 }),
    ],
    behaviorNotes: [{ id: 'BN1', date: '2026-03-08', title: 'تنبيه', description: '', pointsDeducted: -10 }],
  });

  const att: AttendanceRecord[] = [
    { id: 'AT1', studentId: 'S-A1', date: '2026-03-08', status: 'present' },
    { id: 'AT2', studentId: 'S-A1', date: '2026-03-09', status: 'present' },
    { id: 'AT3', studentId: 'S-B1', date: '2026-03-08', status: 'present' },
    { id: 'AT4', studentId: 'S-B1', date: '2026-03-09', status: 'absent' },
  ];

  // Ensure resolveStudentStats unified path matches unified evaluation
  const viaResolver = resolveStudentStats(
    {
      studentRecords: att,
      archives: [],
      activeTrackingYear: 1447,
      activeTrackingMonth: 1,
      globalCircleSettings: {},
      getCircleTracks: () => undefined,
      getCircleGeneralSettings: () => null,
    },
    sA1,
    'month',
    { cycle: sampleCycle, unified: true },
  );
  const directEval = evaluateStudentUnifiedPeriod(
    { attendanceRecords: att },
    sA1,
    { period: 'month', cycle: sampleCycle },
  );
  assert.equal(viaResolver.overall, directEval.overall);
  assert.equal(viaResolver.memScore, directEval.memScore);

  const dataset = computeStatisticsDataset({
    students: [sA1, sB1],
    circles: [sampleCircleA, sampleCircleB],
    teachers: sampleTeachers,
    attendanceRecords: att,
    archives: [],
    holidays: [],
    scope: 'day',
    selectedDate: '2026-03-08',
    selectedYear: 2026,
    selectedMonth: 0,
    selectedWeek: 1,
    isCycleMode: true,
    selectedCycleEntry: { cycle: sampleCycle, actualYear: 2026, weeks: [], isActive: true },
    cyclesInSelectedYear: [{ cycle: sampleCycle, actualYear: 2026, weeks: [], isActive: true }],
    timePeriodFilter: 'all',
    rankingScope: 'all',
    rankCriterion: 'mem',
    circleCalcMode: 'all_students',
  });

  assert.equal(dataset.studentRows[0].student.id, 'S-A1');
  assert.equal(dataset.circleRows[0].circle.id, 'CIR-A');
  assert.equal(dataset.studentRows[0].scoresByCriterion.mem, 100);
  assert.ok(dataset.studentRows[1].scoresByCriterion.mem < 100);

  // Semi-donut breakdown
  const semiDonut = buildAcademicSemiDonutData({
    studentRows: dataset.studentRows,
    filterCircleId: 'all',
    filterStudentId: 'all',
    calcMode: 'all_students',
  });
  assert.equal(semiDonut.segments.length, 3);
  assert.equal(semiDonut.totalDoneFaces, 6.5); // (1+0.5) + (1+1) + (2+1) = 6.5
  assert.equal(semiDonut.totalExpectedFaces, 8); // 2 + 2 + 4 = 8

  // Multi-circle attendance
  const multiCircle = buildMultiCircleAttendanceData({
    circleRows: dataset.circleRows,
    filterCircleId: 'all',
  });
  assert.equal(multiCircle.length, 2);

  // Streak chart for S-B1 across cycle dates
  const sB1Full = evaluateStudentUnifiedPeriod(
    { attendanceRecords: att, todayIso: '2026-03-09' },
    sB1,
    { period: 'month', cycle: sampleCycle },
  );
  const streak = buildStudentAttendanceStreakData(sB1Full);
  assert.equal(streak.longestStreak, 1);
  assert.equal(streak.currentStreak, 0); // ended on absent (2026-03-09)
  assert.equal(streak.points.length, 2);

  // Academic time series across scopes (day, cycle, year)
  const daySeries = buildAcademicTimeSeries({
    students: [sA1, sB1],
    attendanceRecords: att,
    archives: [],
    holidays: [],
    scope: 'day',
    selectedDate: '2026-03-08',
    selectedYear: 2026,
    selectedMonth: 0,
    selectedWeek: 1,
    isCycleMode: true,
    selectedCycleEntry: { cycle: sampleCycle, actualYear: 2026, weeks: [], isActive: true },
    cyclesInSelectedYear: [{ cycle: sampleCycle, actualYear: 2026, weeks: [], isActive: true }],
    filterCircleId: 'all',
    filterStudentId: 'all',
    calcMode: 'all_students',
  });
  assert.equal(daySeries.length, 1);
  assert.equal(daySeries[0].totalDone, 6.5);

  // Cohort direct check
  const cohort = evaluateUnifiedCohortCircles({
    circles: [sampleCircleA, sampleCircleB],
    students: [sA1, sB1],
    evaluationsByStudentId: dataset.evaluationsByStudentId,
  });
  assert.equal(cohort.length, 2);
});

// 5. SSR render check for StatisticsView, RankingsSection, MonitoringSection, GraphicalCharts
test('يفحص تصيير الواجهات الجديدة عبر SSR دون أخطاء', () => {
  const s1 = makeStudent({ id: 'SSR-1', fullName: 'طالب واجهة' });
  const dataset = computeStatisticsDataset({
    students: [s1],
    circles: [sampleCircleA],
    teachers: sampleTeachers,
    attendanceRecords: [{ id: 'SSR-A1', studentId: 'SSR-1', date: '2026-03-08', status: 'present' }],
    archives: [],
    holidays: [],
    scope: 'cycle',
    selectedDate: '2026-03-08',
    selectedYear: 2026,
    selectedMonth: 0,
    selectedWeek: 1,
    isCycleMode: true,
    selectedCycleEntry: { cycle: sampleCycle, actualYear: 2026, weeks: [], isActive: true },
    cyclesInSelectedYear: [{ cycle: sampleCycle, actualYear: 2026, weeks: [], isActive: true }],
    timePeriodFilter: 'all',
    rankingScope: 'all',
    rankCriterion: 'overall',
    circleCalcMode: 'all_students',
  });

  const rankingsHtml = renderToStaticMarkup(
    React.createElement(RankingsSection, {
      entityMode: 'students',
      onEntityModeChange: () => {},
      criterion: 'overall',
      onCriterionChange: () => {},
      circleCalcMode: 'all_students',
      onCircleCalcModeChange: () => {},
      studentRows: dataset.studentRows,
      circleRows: dataset.circleRows,
      onStudentClick: () => {},
      scopeLabel: dataset.scopeLabel,
    }),
  );
  assert.equal(rankingsHtml.includes('طالب واجهة'), true);
  assert.equal(rankingsHtml.includes('ترتيب الطلاب'), true);
  assert.equal(rankingsHtml.includes('ترتيب الحلقات'), true);

  const monitoringHtml = renderToStaticMarkup(
    React.createElement(MonitoringSection, {
      students: [s1],
      circles: [sampleCircleA],
      attendanceRecords: [],
      archives: [],
      holidays: [],
      scope: 'cycle',
      selectedDate: '2026-03-08',
      selectedYear: 2026,
      selectedMonth: 0,
      selectedWeek: 1,
      isCycleMode: true,
      selectedCycleEntry: { cycle: sampleCycle, actualYear: 2026, weeks: [], isActive: true },
      cyclesInSelectedYear: [{ cycle: sampleCycle, actualYear: 2026, weeks: [], isActive: true }],
      dataset,
      calcMode: 'all_students',
      onCalcModeChange: () => {},
    }),
  );
  assert.equal(monitoringHtml.includes('توزيع الإنجاز الأكاديمي العام'), true);

  const statsViewHtml = renderToStaticMarkup(
    React.createElement(
      CircleSettingsProvider,
      null,
      React.createElement(StatisticsView, {
        students: [s1],
        circles: [sampleCircleA],
        teachers: sampleTeachers,
        attendanceRecords: [],
        teacherRecords: [],
        archives: [],
        period: 'month',
        setPeriod: () => {},
        onStudentClick: () => {},
        calculateStudentStats: () => ({ overall: 100 }),
        cycles: [sampleCycle],
        activeCycle: sampleCycle,
        holidays: [],
      }),
    ),
  );
  assert.equal(statsViewHtml.includes('الدورة الأولى 2026'), true);
  assert.equal(statsViewHtml.includes('إحصاء الدورة'), true);

  const chartsHtml = renderToStaticMarkup(
    React.createElement(
      CircleSettingsProvider,
      null,
      React.createElement(GraphicalCharts, {
        students: [s1],
        circles: [sampleCircleA],
        attendanceRecords: [],
        archives: [],
        period: 'month',
        selectedYear: 2026,
        selectedMonth: 0,
        selectedWeek: 1,
        selectedCycle: sampleCycle,
      }),
    ),
  );
  assert.equal(chartsHtml.includes('الأداء الأكاديمي'), true);

  const legacyMonthArchive: MonthArchive = {
    id: 'ARC-LEGACY-SSR',
    name: 'شهر جمادى الأولى 1448 هـ',
    timestamp: '2026-11-18T10:35:11.496Z',
    trackingYear: 1448,
    trackingMonth: 4,
    startDate: '2026-11-01',
    studentsSnapshot: [s1],
    attendanceSnapshot: [
      { id: 'ATT-LEG-1', studentId: s1.id, date: '2026-11-01', status: 'present' },
      { id: 'ATT-LEG-2', studentId: s1.id, date: '2026-11-17', status: 'present' },
    ],
  };
  const legacyStatsHtml = renderToStaticMarkup(
    React.createElement(
      CircleSettingsProvider,
      null,
      React.createElement(StatisticsView, {
        students: [s1],
        circles: [sampleCircleA],
        teachers: sampleTeachers,
        attendanceRecords: [],
        teacherRecords: [],
        archives: [legacyMonthArchive],
        period: 'month',
        setPeriod: () => {},
        onStudentClick: () => {},
        activeTrackingYear: 1448,
        activeTrackingMonth: 5,
        calculateStudentStats: () => ({ overall: 95 }),
        cycles: [],
        activeCycle: null,
        holidays: [],
      }),
    ),
  );
  assert.equal(legacyStatsHtml.includes('عام 2026'), true);
  assert.equal(legacyStatsHtml.includes('شهر جمادى الأولى 1448 هـ'), true);
  assert.equal(legacyStatsHtml.includes('إحصاء الدورة'), true);
  assert.equal(legacyStatsHtml.includes('جمادى الآخرة'), false);
});

console.log(`\n🎉 اكتملت اختبارات محرك التقييم الموحد والإحصاءات بنجاح (${passed}/${passed})!`);
process.exit(0);
