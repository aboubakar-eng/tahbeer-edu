/**
 * @module scripts/tests/engines-equivalence.test
 * اختبارات التكافؤ الصارمة (1:1 Equivalence & Parity Tests) للمرحلة الثانية.
 * تقارن نتائج المحركات القديمة (src/utils/scoringEngine, quranLinesEngine, date, src/services/dataProcessor)
 * مع المحركات المقسّمة الجديدة داخل (src/core/engines/*) على نفس البيانات الوهمية،
 * بما فيها جميع الحالات الحدية والأخطاء الحسابية الموروثة المعروفة قبل تحويل الملفات القديمة إلى جسور توافق.
 */

import assert from 'node:assert/strict';
import type { Student, AttendanceRecord, DailyProgressRecord, MonthArchive, Circle, Teacher } from '../../src/types';

// 1. Legacy Engines
import * as LegacyDate from '../../src/utils/date';
import * as LegacyQuran from '../../src/utils/quranLinesEngine';
import * as LegacyScoring from '../../src/utils/scoringEngine';
import * as LegacyData from '../../src/services/dataProcessor';

// 2. New Modular Core Engines
import * as CoreCalendar from '../../src/core/engines/calendar';
import * as CoreQuran from '../../src/core/engines/quran';
import * as CoreScoring from '../../src/core/engines/scoring';
import * as CoreData from '../../src/core/engines/data';

interface TestCase {
  name: string;
  fn: () => void;
}

const tests: TestCase[] = [];
function test(name: string, fn: () => void) {
  tests.push({ name, fn });
}

// Mock dataset covering diverse students, tracks, attendance quirks, behavior notes, and classic/smart progress
const mockCircles: Circle[] = [
  { id: 'CIR-1', name: 'حلقة الإمام نافع', type: 'تحفيظ', ageGroup: 'متوسط', teacherId: 'TCH-1', createdAt: '2026-01-01T00:00:00.000Z' },
  { id: 'CIR-2', name: 'حلقة الإمام عاصم', type: 'تحفيظ', ageGroup: 'ثانوي', teacherId: 'TCH-2', createdAt: '2026-01-01T00:00:00.000Z' },
];

const mockTeachers: Teacher[] = [
  {
    id: 'TCH-1',
    fullName: 'الشيخ عبد الله',
    name: 'الشيخ عبد الله',
    idNumber: '1010101010',
    phone: '0500001111',
    receiveMessages: true,
    specialization: 'قراءات',
    status: 'active',
    registrationDate: '2026-01-01T00:00:00.000Z',
    username: 't1',
    role: 'teacher',
  },
  {
    id: 'TCH-2',
    fullName: 'الشيخ محمد',
    name: 'الشيخ محمد',
    idNumber: '1020202020',
    phone: '0500002222',
    receiveMessages: true,
    specialization: 'تجويد',
    status: 'active',
    registrationDate: '2026-01-01T00:00:00.000Z',
    username: 't2',
    role: 'teacher',
  },
];

const mockStudents: Student[] = [
  {
    id: 'STU-101',
    fullName: 'عبدالملك بن مروان',
    circleId: 'CIR-1',
    age: 14,
    gradeLevel: 'الثاني المتوسط',
    language: 'العربية',
    nationality: 'سعودي',
    idNumber: '1000000101',
    phone: '0501111111',
    guardianName: 'مروان',
    guardianPhone: '0501111112',
    guardianRelation: 'أب',
    emergencyPhone: '0501111113',
    emergencyRelation: 'أب',
    receiveMessages: true,
    guardianReceiveMessages: true,
    status: 'active',
    enrollmentStatus: 'regular',
    registrationDate: '2026-01-01T00:00:00.000Z',
    smartPlan: {
      assignedTrack: 'general',
      targetLinesPerDay: 15,
      reviewTrack: 'half_juz',
      currentSurah: 78,
      currentAyah: 1,
      memorizationDirection: 'backward',
      cumulativeStartSurah: 114,
      cumulativeStartAyah: 1,
      cumulativeDirection: 'backward',
      enableMemorization: true,
      enableCumulative: true,
      enableReview: true,
      masteredReviewBlocks: ['half-30-2'],
      currentReviewBlockId: 'half-30-2',
    },
    behaviorNotes: [
      { id: 'BN-101', date: '2026-03-02', title: 'تأخر عن التسميع', description: 'خصم سلوكي', pointsDeducted: 8, type: 'negative' },
    ],
    dailyProgressRecords: [
      {
        id: 'DPR-101-1',
        studentId: 'STU-101',
        date: '2026-03-01',
        trackingYear: 1447,
        trackingMonth: 9,
        trackingMode: 'smart',
        memorizationPages: 1,
        cumulativePages: 1,
        reviewPages: 10,
        totalPages: 12,
        mistakesCount: 0,
        rating: 'excellent',
        createdAt: '2026-03-01',
      },
      {
        id: 'DPR-101-2',
        studentId: 'STU-101',
        date: '2026-03-02',
        trackingYear: 1447,
        trackingMonth: 9,
        trackingMode: 'smart',
        memorizationPages: 0.5,
        cumulativePages: 1,
        reviewPages: 5,
        totalPages: 6.5,
        mistakesCount: 3,
        rating: 'good',
        createdAt: '2026-03-02',
      },
    ],
  },
  {
    id: 'STU-102',
    fullName: 'أسامة بن زيد',
    circleId: 'CIR-1',
    age: 16,
    gradeLevel: 'الأول الثانوي',
    language: 'العربية',
    nationality: 'سعودي',
    idNumber: '1000000102',
    phone: '0502222221',
    guardianName: 'زيد',
    guardianPhone: '0502222222',
    guardianRelation: 'أب',
    emergencyPhone: '0502222223',
    emergencyRelation: 'أب',
    receiveMessages: true,
    guardianReceiveMessages: true,
    status: 'active',
    enrollmentStatus: 'regular',
    registrationDate: '2026-01-01T00:00:00.000Z',
    smartPlan: {
      assignedTrack: 'custom',
      customTarget: {
        isCustom: true,
        targetLinesPerDay: 8,
        dailyReviewPages: 5,
      },
      currentSurah: 67,
      currentAyah: 1,
      memorizationDirection: 'backward',
      enableMemorization: true,
      enableCumulative: false,
      enableReview: true,
    },
    trackingData: {
      '1-0-memorization-amount': '1',
      '1-0-review-amount': '5',
      '2026-03-01': 'جيد جداً',
    },
  },
  {
    id: 'STU-103',
    fullName: 'طالب مجاز رسمياً',
    circleId: 'CIR-2',
    age: 12,
    gradeLevel: 'السادس',
    language: 'العربية',
    nationality: 'سعودي',
    idNumber: '1000000103',
    phone: '0503333331',
    guardianName: 'وليد',
    guardianPhone: '0503333332',
    guardianRelation: 'أب',
    emergencyPhone: '0503333333',
    emergencyRelation: 'أب',
    receiveMessages: true,
    guardianReceiveMessages: true,
    status: 'active',
    enrollmentStatus: 'on_leave',
    registrationDate: '2026-01-01T00:00:00.000Z',
  },
];

const mockAttendanceMulti: AttendanceRecord[] = [
  { id: '2026-03-01_STU-101', studentId: 'STU-101', date: '2026-03-01', status: 'present' },
  { id: '2026-03-02_STU-101', studentId: 'STU-101', date: '2026-03-02', status: 'late' },
  { id: '2026-03-03_STU-101', studentId: 'STU-101', date: '2026-03-03', status: 'absent' },
  { id: '2026-03-04_STU-101', studentId: 'STU-101', date: '2026-03-04', status: 'excused' },
  { id: '2026-03-01_STU-102', studentId: 'STU-102', date: '2026-03-01', status: 'present' },
  { id: '2026-03-02_STU-102', studentId: 'STU-102', date: '2026-03-02', status: 'absent' },
];

// Single-student <= 35 records array to test known WeakMap early-return quirk parity
const mockAttendanceSingleQuirk: AttendanceRecord[] = [
  { id: '2026-03-03_STU-101', studentId: 'STU-101', date: '2026-03-03', status: 'absent' },
];

// 1. Calendar & Academic Cycles Parity
test('Parity [Calendar & Cycles]: تطابق تام بين src/utils/date و src/core/engines/calendar', () => {
  assert.deepEqual(CoreCalendar.ACADEMIC_MONTHS, LegacyDate.ACADEMIC_MONTHS);

  const sampleDates = ['2026-01-15', '2026-03-01', '2026-03-06', '2026-03-07', '2026-08-20'];
  for (const dStr of sampleDates) {
    const dt = new Date(`${dStr}T12:00:00Z`);
    assert.equal(CoreCalendar.formatLocalDate(dt), LegacyDate.formatLocalDate(dt));
    assert.deepEqual(CoreCalendar.getHijriParts(dStr), LegacyDate.getHijriParts(dStr));
    assert.equal(CoreCalendar.isWeekendDay(dStr), LegacyScoring.isWeekendDay(dStr));
  }

  const g1 = LegacyDate.getGregorianFromHijri(1447, 8, 15);
  const g2 = CoreCalendar.getGregorianFromHijri(1447, 8, 15);
  assert.equal(CoreCalendar.formatLocalDate(g2), LegacyDate.formatLocalDate(g1));

  const weeksLegacy = LegacyDate.getSchoolWeeksInMonth(1447, 9, '2026-03-01');
  const weeksCore = CoreCalendar.getSchoolWeeksInMonth(1447, 9, '2026-03-01');
  assert.deepEqual(weeksCore, weeksLegacy);

  assert.equal(
    CoreCalendar.inferStartDateFromAttendance(mockAttendanceMulti),
    LegacyDate.inferStartDateFromAttendance(mockAttendanceMulti)
  );

  assert.equal(
    CoreCalendar.getCurrentAcademicWeek(1447, 9, '2026-03-01'),
    LegacyDate.getCurrentAcademicWeek(1447, 9, '2026-03-01')
  );

  const resetLegacy = LegacyDate.resetStudentCurrentMonthRecords(mockStudents[0], 1447, 9, '2026-03-01');
  const resetCore = CoreCalendar.resetStudentCurrentMonthRecords(mockStudents[0], 1447, 9, '2026-03-01');
  assert.deepEqual(resetCore, resetLegacy);
});

// 2. Quran Lines, Curriculum Segments, Plan Progression & Weekly Targets Parity
test('Parity [Quran Engine]: تطابق تام لجميع دوال الأسطر والمقررات والخطة الذكية والأهداف الأسبوعية', () => {
  const ranges: Array<[number, number, number, number]> = [
    [1, 1, 1, 7],
    [78, 1, 78, 40],
    [114, 1, 114, 6],
    [67, 1, 67, 15],
    [87, 1, 88, 26],
  ];

  for (const [s1, a1, s2, a2] of ranges) {
    assert.deepEqual(CoreQuran.getAyahCoordinate(s1, a1), LegacyQuran.getAyahCoordinate(s1, a1));
    assert.equal(CoreQuran.calculateLinesBetween(s1, a1, s2, a2), LegacyQuran.calculateLinesBetween(s1, a1, s2, a2));
    assert.equal(CoreQuran.formatQuranSegmentText(s1, a1, s2, a2), LegacyQuran.formatQuranSegmentText(s1, a1, s2, a2));
    assert.equal(
      CoreQuran.calculateSegmentLines(s1, a1, s2, a2, 'forward'),
      LegacyQuran.calculateSegmentLines(s1, a1, s2, a2, 'forward')
    );
    assert.equal(
      CoreQuran.calculateSegmentLines(s2, a2, s1, a1, 'backward'),
      LegacyQuran.calculateSegmentLines(s2, a2, s1, a1, 'backward')
    );
  }

  for (const dir of ['forward', 'backward'] as const) {
    assert.deepEqual(CoreQuran.getNextAyah(78, 40, dir), LegacyQuran.getNextAyah(78, 40, dir));
    assert.deepEqual(CoreQuran.getNextAyah(1, 7, dir), LegacyQuran.getNextAyah(1, 7, dir));
    assert.deepEqual(CoreQuran.getNextAyah(114, 6, dir), LegacyQuran.getNextAyah(114, 6, dir));
    assert.deepEqual(CoreQuran.calculateTargetSegment(78, 1, 15, dir), LegacyQuran.calculateTargetSegment(78, 1, 15, dir));
    assert.deepEqual(CoreQuran.calculateTargetSegment(78, 35, 15, dir), LegacyQuran.calculateTargetSegment(78, 35, 15, dir));
    assert.deepEqual(CoreQuran.getQuranBlockEnd(114, 1, dir), LegacyQuran.getQuranBlockEnd(114, 1, dir));
  }

  for (const st of mockStudents) {
    assert.deepEqual(CoreQuran.calculateStudentWeeklyTarget(st), LegacyQuran.calculateStudentWeeklyTarget(st));
    assert.deepEqual(
      CoreQuran.calculateStudentSmartStats(st, st.dailyProgressRecords || []),
      LegacyQuran.calculateStudentSmartStats(st, st.dailyProgressRecords || [])
    );
  }

  const plan = mockStudents[0].smartPlan!;
  const seg = LegacyQuran.calculateTargetSegment(78, 1, 15, 'backward');
  assert.deepEqual(CoreQuran.calculateCumulativeSegment(plan, seg), LegacyQuran.calculateCumulativeSegment(plan, seg));

  const advLegacy = LegacyQuran.advanceStudentPlan(plan, seg, { memorizationApproved: true, cumulativeApproved: true, reviewApproved: true });
  const advCore = CoreQuran.advanceStudentPlan(plan, seg, { memorizationApproved: true, cumulativeApproved: true, reviewApproved: true });
  // Normalize dynamic updatedAt timestamp before comparing full structure
  advLegacy.updatedPlan.updatedAt = 'FIXED_TS';
  advCore.updatedPlan.updatedAt = 'FIXED_TS';
  assert.deepEqual(advCore, advLegacy);
});

// 3. Scoring Engine Parity (including Known Quirk #1: Single-student <= 35 array early return)
test('Parity [Scoring Engine + Known Quirks]: تطابق 100% في النتائج اليومية والأسبوعية والشهرية والسنوية والأخطاء المعروفة', () => {
  const testDates = ['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05'];

  // Known Quirk #1 Parity: Single-student array (<=35) early return before populating _attendanceByStudentDateWeakMap
  const singleQuirkLegacy = LegacyScoring.calculateDailyStudentScore(
    mockStudents[0],
    '2026-03-03',
    [...mockAttendanceSingleQuirk],
    []
  );
  const singleQuirkCore = CoreScoring.calculateDailyStudentScore(
    mockStudents[0],
    '2026-03-03',
    [...mockAttendanceSingleQuirk],
    []
  );
  assert.deepEqual(singleQuirkCore, singleQuirkLegacy);
  assert.equal(singleQuirkCore.attendanceStatus, 'unrecorded');
  assert.equal(singleQuirkCore.compositeScore, 15);

  // Multi-student array daily scores across all students and dates
  for (const st of mockStudents) {
    for (const dStr of testDates) {
      const dLegacy = LegacyScoring.calculateDailyStudentScore(st, dStr, mockAttendanceMulti, st.dailyProgressRecords || []);
      const dCore = CoreScoring.calculateDailyStudentScore(st, dStr, mockAttendanceMulti, st.dailyProgressRecords || []);
      assert.deepEqual(dCore, dLegacy);
    }

    // Weekly scores (Note: calculateStudentWeekScore slices studentAttendance per student, triggering Quirk #2 when student has <=35 records!)
    for (let w = 1; w <= 4; w++) {
      const wLegacy = LegacyScoring.calculateStudentWeekScore(
        st,
        1447,
        9,
        w,
        mockAttendanceMulti,
        st.dailyProgressRecords || [],
        undefined,
        '2026-03-01'
      );
      const wCore = CoreScoring.calculateStudentWeekScore(
        st,
        1447,
        9,
        w,
        mockAttendanceMulti,
        st.dailyProgressRecords || [],
        undefined,
        '2026-03-01'
      );
      assert.deepEqual(wCore, wLegacy);
    }

    // Monthly scores
    const mLegacy = LegacyScoring.calculateStudentMonthScore(
      st,
      1447,
      9,
      mockAttendanceMulti,
      st.dailyProgressRecords || [],
      undefined,
      '2026-03-01'
    );
    const mCore = CoreScoring.calculateStudentMonthScore(
      st,
      1447,
      9,
      mockAttendanceMulti,
      st.dailyProgressRecords || [],
      undefined,
      '2026-03-01'
    );
    assert.deepEqual(mCore, mLegacy);

    // Annual scores
    const mockArchives: MonthArchive[] = [
      {
        id: 'ARCH-1447-8',
        name: 'شعبان 1447',
        timestamp: '2026-02-25T00:00:00.000Z',
        trackingYear: 1447,
        trackingMonth: 7,
        startDate: '2026-02-01',
        studentsSnapshot: mockStudents,
        attendanceSnapshot: mockAttendanceMulti,
      },
    ];
    const yLegacy = LegacyScoring.calculateStudentYearScore(st, 1447, mockArchives, mockAttendanceMulti, st.dailyProgressRecords || []);
    const yCore = CoreScoring.calculateStudentYearScore(st, 1447, mockArchives, mockAttendanceMulti, st.dailyProgressRecords || []);
    assert.deepEqual(yCore, yLegacy);
  }

  // Circle Average & Cohort Summaries
  for (const mode of ['all_students', 'attendees_only'] as const) {
    assert.deepEqual(
      CoreScoring.calculateCircleAverage(mockStudents, testDates, mockAttendanceMulti, [], undefined, mode, '2026-03-10'),
      LegacyScoring.calculateCircleAverage(mockStudents, testDates, mockAttendanceMulti, [], undefined, mode, '2026-03-10')
    );
  }

  assert.deepEqual(
    CoreScoring.calculateUnifiedWeekCohortSummary({
      year: 1447,
      month: 9,
      weekNum: 1,
      students: mockStudents,
      attendanceRecords: mockAttendanceMulti,
      customStartDate: '2026-03-01',
    }),
    LegacyScoring.calculateUnifiedWeekCohortSummary({
      year: 1447,
      month: 9,
      weekNum: 1,
      students: mockStudents,
      attendanceRecords: mockAttendanceMulti,
      customStartDate: '2026-03-01',
    })
  );

  assert.deepEqual(
    CoreScoring.calculateUnifiedMonthCohortSummary({
      year: 1447,
      month: 9,
      students: mockStudents,
      attendanceRecords: mockAttendanceMulti,
      customStartDate: '2026-03-01',
    }),
    LegacyScoring.calculateUnifiedMonthCohortSummary({
      year: 1447,
      month: 9,
      students: mockStudents,
      attendanceRecords: mockAttendanceMulti,
      customStartDate: '2026-03-01',
    })
  );
});

// 4. Data Processor & O(1) Indexing Parity
test('Parity [Data Processor & Indexing]: تطابق الفهارس ومفاتيح التخزين المؤقت وخرائط الكيانات', () => {
  const idxLegacy = LegacyData.getAttendanceIndex(mockAttendanceMulti);
  const idxCore = CoreData.getAttendanceIndex(mockAttendanceMulti);
  assert.deepEqual(idxCore, idxLegacy);

  assert.deepEqual(
    CoreData.getRecordsForStudentO1(mockAttendanceMulti, 'STU-101'),
    LegacyData.getRecordsForStudentO1(mockAttendanceMulti, 'STU-101')
  );
  assert.deepEqual(
    CoreData.getRecordsForDateO1(mockAttendanceMulti, '2026-03-01'),
    LegacyData.getRecordsForDateO1(mockAttendanceMulti, '2026-03-01')
  );

  const keyLegacy = LegacyData.buildStudentStatsCacheKey(
    mockStudents[0],
    mockAttendanceMulti,
    'month',
    1447,
    9,
    1,
    '2026-03-01',
    '2026-03-01',
    1,
    '60_25_15'
  );
  const keyCore = CoreData.buildStudentStatsCacheKey(
    mockStudents[0],
    mockAttendanceMulti,
    'month',
    1447,
    9,
    1,
    '2026-03-01',
    '2026-03-01',
    1,
    '60_25_15'
  );
  assert.equal(keyCore, keyLegacy);

  const mapsLegacy = LegacyData.buildEntityMaps(mockCircles, mockTeachers, mockStudents);
  const mapsCore = CoreData.buildEntityMaps(mockCircles, mockTeachers, mockStudents);
  assert.deepEqual(mapsCore, mapsLegacy);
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

console.log(`\n⚖️ اكتملت اختبارات التكافؤ بين المحركات القديمة والجديدة بنجاح (${passed}/${tests.length}).`);
