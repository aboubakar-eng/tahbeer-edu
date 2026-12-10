/**
 * @module scripts/tests/scoring-baseline.test
 * اختبارات مرجعية (Baseline Characterization Tests) لمحركات الدرجات والأسطر القرآنية.
 * تحفظ السلوك الحالي للمحركات كما هو (دون تعديل المعادلات الحالية) لضمان عدم حدوث
 * أي انحراف حسابي أثناء مراحل إعادة الهيكلة إلى تحبير 2.0.
 */

import assert from 'node:assert/strict';
import {
  aggregatePeriodScore,
  calculateDailyStudentScore,
  calculateStudentWeekScore,
  calculateStudentMonthScore,
  calculateStudentYearScore,
  calculateUnifiedMonthCohortSummary,
  isWeekendDay,
  formatLocalDate,
} from '../../src/utils/scoringEngine';
import {
  linesToPages,
  calculateLinesBetween,
  getAyahCoordinate,
  calculateStudentWeeklyTarget,
} from '../../src/utils/quranLinesEngine';
import { Student, AttendanceRecord, DailyProgressRecord } from '../../src/types';

interface TestCase {
  name: string;
  fn: () => void;
}

const tests: TestCase[] = [];
function test(name: string, fn: () => void) {
  tests.push({ name, fn });
}

const baseStudent: Student = {
  id: 'STU-BASELINE-1',
  fullName: 'عبدالله بن عبدالرحمن',
  age: 15,
  gradeLevel: 'الثالث المتوسط',
  language: 'العربية',
  nationality: 'سعودي',
  idNumber: '1000000001',
  phone: '0500000001',
  guardianName: 'عبدالرحمن',
  guardianPhone: '0500000002',
  guardianRelation: 'أب',
  emergencyPhone: '0500000003',
  emergencyRelation: 'أب',
  receiveMessages: true,
  guardianReceiveMessages: true,
  status: 'active',
  registrationDate: '2026-01-01T00:00:00.000Z',
  smartPlan: {
    assignedTrack: 'general',
    targetLinesPerDay: 15,
    reviewTrack: 'half_juz',
    currentSurah: 78,
    currentAyah: 1,
    memorizationDirection: 'backward',
    enableMemorization: true,
    enableCumulative: true,
    enableReview: true,
  },
};

// 1. aggregatePeriodScore characterization
test('aggregatePeriodScore: يحسب المتوسط الحسابي المقرب ويتجاهل القيم الفارغة', () => {
  assert.equal(aggregatePeriodScore([]), 0);
  assert.equal(aggregatePeriodScore([100, 80, 90]), 90);
  assert.equal(aggregatePeriodScore([85, 86]), 86); // Math.round(85.5) = 86
});

// 2. isWeekendDay & formatLocalDate characterization
test('isWeekendDay & formatLocalDate: يتحقق من يومي الجمعة والسبت وصيغة التاريخ', () => {
  assert.equal(isWeekendDay('2026-03-06'), true);  // Friday
  assert.equal(isWeekendDay('2026-03-07'), true);  // Saturday
  assert.equal(isWeekendDay('2026-03-08'), false); // Sunday
  assert.equal(formatLocalDate(new Date(2026, 2, 8)), '2026-03-08');
});

// 3. calculateDailyStudentScore: Full present + full recitation
test('calculateDailyStudentScore: طالب حاضر أتم الحفظ والمراجعة والتراكمي بدون أخطاء', () => {
  const dateStr = '2026-03-08'; // Sunday
  const target = calculateStudentWeeklyTarget(baseStudent);
  const attendance: AttendanceRecord[] = [
    { id: `${dateStr}_${baseStudent.id}`, studentId: baseStudent.id, date: dateStr, status: 'present' },
  ];
  const progress: DailyProgressRecord[] = [
    {
      id: 'DPR-1',
      studentId: baseStudent.id,
      date: dateStr,
      trackingYear: 1447,
      trackingMonth: 9,
      trackingMode: 'smart',
      memorizationPages: target.dailyMemorizationPages,
      cumulativePages: target.dailyCumulativePages,
      reviewPages: target.dailyReviewPages,
      totalPages: target.dailyMemorizationPages + target.dailyCumulativePages + target.dailyReviewPages,
      mistakesCount: 0,
      rating: 'excellent',
      createdAt: dateStr,
    },
  ];

  const res = calculateDailyStudentScore(baseStudent, dateStr, attendance, progress);
  assert.equal(res.attendanceScore, 100);
  assert.equal(res.academicScore, 100);
  assert.equal(res.behaviorScore, 100);
  assert.equal(res.compositeScore, 100);
  assert.equal(res.hasRecitation, true);
});

// 4. calculateDailyStudentScore: Absent without recitation (Multi-student array populates WeakMap vs Single-student <=35 quirk)
test('calculateDailyStudentScore: توثيق السلوك المرجعي الحالي للغياب (مصفوفة متعددة الطلاب مقابل مصفوفة طالب واحد <=35)', () => {
  const dateStr = '2026-03-08';

  // Case A: Single-student array (<=35) triggers early return in getStudentAttendanceFast before populating _attendanceByStudentDateWeakMap
  const singleStudentAttendance: AttendanceRecord[] = [
    { id: `${dateStr}_${baseStudent.id}`, studentId: baseStudent.id, date: dateStr, status: 'absent' },
  ];
  const singleRes = calculateDailyStudentScore(baseStudent, dateStr, singleStudentAttendance, []);
  assert.equal(singleRes.attendanceStatus, 'unrecorded');
  assert.equal(singleRes.attendanceScore, 0);
  assert.equal(singleRes.academicScore, 0);
  assert.equal(singleRes.behaviorScore, 100);
  assert.equal(singleRes.compositeScore, 15);

  // Case B: Multi-student array populates _attendanceByStudentDateWeakMap normally and resolves 'absent' -> 0 across all axes
  const multiStudentAttendance: AttendanceRecord[] = [
    { id: `${dateStr}_${baseStudent.id}`, studentId: baseStudent.id, date: dateStr, status: 'absent' },
    { id: `${dateStr}_OTHER`, studentId: 'STU-OTHER', date: dateStr, status: 'present' },
  ];
  const multiRes = calculateDailyStudentScore(baseStudent, dateStr, multiStudentAttendance, []);
  assert.equal(multiRes.attendanceStatus, 'absent');
  assert.equal(multiRes.attendanceScore, 0);
  assert.equal(multiRes.academicScore, 0);
  assert.equal(multiRes.behaviorScore, 0);
  assert.equal(multiRes.compositeScore, 0);
});

// 5. calculateDailyStudentScore: Student on_leave
test('calculateDailyStudentScore: طالب في إجازة رسمية (on_leave) يحصل على 100 مع حالة معذور', () => {
  const dateStr = '2026-03-08';
  const onLeaveStudent: Student = { ...baseStudent, enrollmentStatus: 'on_leave' };
  const res = calculateDailyStudentScore(onLeaveStudent, dateStr, [], []);
  assert.equal(res.compositeScore, 100);
  assert.equal(res.attendanceStatus, 'excused');
  assert.equal(res.hasRecitation, false);
});

// 6. calculateDailyStudentScore: Late + mistakes + behavior deduction
test('calculateDailyStudentScore: تطبيق خصم التأخر والأخطاء والملاحظات السلوكية بدقة', () => {
  const dateStr = '2026-03-08';
  const target = calculateStudentWeeklyTarget(baseStudent);
  const studentWithBehavior: Student = {
    ...baseStudent,
    behaviorNotes: [
      { id: 'BN-1', date: dateStr, title: 'ملاحظة', description: 'تحدث أثناء الحلقة', pointsDeducted: 10, type: 'negative' },
    ],
  };
  const attendance: AttendanceRecord[] = [
    { id: `${dateStr}_${baseStudent.id}`, studentId: baseStudent.id, date: dateStr, status: 'late' },
    { id: `${dateStr}_OTHER`, studentId: 'STU-OTHER', date: dateStr, status: 'present' },
  ];
  const progress: DailyProgressRecord[] = [
    {
      id: 'DPR-2',
      studentId: baseStudent.id,
      date: dateStr,
      trackingYear: 1447,
      trackingMonth: 9,
      trackingMode: 'smart',
      memorizationPages: target.dailyMemorizationPages,
      cumulativePages: target.dailyCumulativePages,
      reviewPages: target.dailyReviewPages,
      totalPages: target.dailyMemorizationPages + target.dailyCumulativePages + target.dailyReviewPages,
      mistakesCount: 4, // 4 * 0.5 = 2 points deduction on memorization track
      rating: 'very_good',
      createdAt: dateStr,
    },
  ];

  const res = calculateDailyStudentScore(studentWithBehavior, dateStr, attendance, progress, {
    weightAcademic: 60,
    weightAttendance: 25,
    weightBehavior: 15,
    penaltyLate: 2.5,
    penaltyMistake: 0.5,
  });

  assert.equal(res.attendanceScore, 97.5);
  assert.equal(res.behaviorScore, 90);
  assert.equal(res.academicScore, 99); // (98*40 + 100*30 + 100*30) / 100 = 99.2 -> 99
  assert.equal(res.compositeScore, 97.3); // (99*60 + 97.5*25 + 90*15)/100 = 97.275 -> 97.3
});

// 7. calculateStudentWeekScore & calculateStudentMonthScore baseline
test('calculateStudentWeekScore & calculateStudentMonthScore: ثبات مخرجات الأسبوع والشهر الدراسي', () => {
  const customStart = '2026-03-01'; // Sunday
  const target = calculateStudentWeeklyTarget(baseStudent);
  const attendance: AttendanceRecord[] = [
    { id: `2026-03-01_${baseStudent.id}`, studentId: baseStudent.id, date: '2026-03-01', status: 'present' },
    { id: `2026-03-02_${baseStudent.id}`, studentId: baseStudent.id, date: '2026-03-02', status: 'present' },
  ];
  const progress: DailyProgressRecord[] = [
    {
      id: 'DPR-W1',
      studentId: baseStudent.id,
      date: '2026-03-01',
      trackingYear: 1447,
      trackingMonth: 9,
      trackingMode: 'smart',
      memorizationPages: target.dailyMemorizationPages,
      cumulativePages: target.dailyCumulativePages,
      reviewPages: target.dailyReviewPages,
      totalPages: 13,
      mistakesCount: 0,
      rating: 'excellent',
      createdAt: '2026-03-01',
    },
    {
      id: 'DPR-W2',
      studentId: baseStudent.id,
      date: '2026-03-02',
      trackingYear: 1447,
      trackingMonth: 9,
      trackingMode: 'smart',
      memorizationPages: target.dailyMemorizationPages,
      cumulativePages: target.dailyCumulativePages,
      reviewPages: target.dailyReviewPages,
      totalPages: 13,
      mistakesCount: 0,
      rating: 'excellent',
      createdAt: '2026-03-02',
    },
  ];

  const studentWithProg: Student = { ...baseStudent, dailyProgressRecords: progress };
  const weekRes = calculateStudentWeekScore(studentWithProg, 1447, 9, 1, attendance, progress, undefined, customStart);
  assert.equal(weekRes.hasData, true);
  assert.equal(weekRes.presentDays, 0);
  assert.equal(weekRes.validSchoolDays, 5);
  assert.equal(weekRes.compositeScore, 49); // (100 + 100 + 15 + 15 + 15) / 5 = 49

  const monthRes = calculateStudentMonthScore(studentWithProg, 1447, 9, attendance, progress, undefined, customStart);
  assert.equal(monthRes.hasData, true);
  assert.equal(monthRes.weeks.length, 4);

  const yearRes = calculateStudentYearScore(studentWithProg, 1447, [], attendance);
  assert.equal(typeof yearRes.compositeScore, 'number');

  const cohortRes = calculateUnifiedMonthCohortSummary({
    year: 1447,
    month: 9,
    students: [studentWithProg],
    attendanceRecords: attendance,
    customStartDate: customStart,
  });
  assert.equal(typeof cohortRes.allStudentsScore, 'number');
  assert.equal(cohortRes.totalStudentsCount, 1);
});

// 8. Quran Lines Engine baseline characterization
test('quranLinesEngine: حساب الأسطر وتحويل الأسطر إلى أوجه وإحداثيات الآيات', () => {
  assert.equal(linesToPages(15), 1);
  assert.equal(linesToPages(30), 2);
  assert.equal(linesToPages(7.5), 0.5);

  const coord = getAyahCoordinate(78, 1); // سورة النبأ آية 1
  assert.equal(coord.surah, 78);
  assert.equal(coord.ayah, 1);
  assert.equal(coord.page, 582);

  const nabaLines = calculateLinesBetween(78, 1, 78, 40);
  assert.equal(nabaLines > 15, true);
});

// Execute all tests
let passed = 0;
for (const t of tests) {
  try {
    t.fn();
    passed++;
    console.log(`✅ [PASS] ${t.name}`);
  } catch (err: any) {
    console.error(`❌ [FAIL] ${t.name}`);
    console.error(err);
    process.exit(1);
  }
}

console.log(`\n🎯 اكتملت الاختبارات المرجعية لمحركات الحساب بنجاح (${passed}/${tests.length}).`);
