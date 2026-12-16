/**
 * @module scripts/tests/smart-tracking-stages.test
 * اختبارات شاملة للمراحل الثلاث:
 * 1. منع محاسبة المراجعة بأثر رجعي على الأيام التي لم تكن فيها مراجعة (13/13 = 100% بدلاً من 13/65 = 20%).
 * 2. المراجعة الأسبوعية التجميعية الذكية (الدمج، إزالة التكرار، احترام الاتجاه، الكتل المنفصلة، وكشف الطالب).
 * 3. الرصد بأثر رجعي عند الطلب (حساب المقرر المتوقع ليوم فائت، قفل المراجعة قبل فتحها، وحماية مؤشر الخطة).
 */

import assert from 'node:assert/strict';
import { evaluateStudentUnifiedPeriod } from '../../src/core/engines/scoring';
import { resolveWeeklyConsolidatedOldReviewBlock } from '../../src/core/engines/quran';
import { getBlockById } from '../../src/data/quranBlocks';
import {
  buildApprovedSessionPayload,
  computeWeeklyConsolidatedReview,
  resolveHistoricalDatePreview,
} from '../../src/features/tracking/services/smartTrackingService';
import { buildStudentFollowupSheetData } from '../../src/features/reports/metrics/studentFollowupSheetEngine';
import type {
  AcademicCycle,
  AttendanceRecord,
  Circle,
  DailyProgressRecord,
  Student,
} from '../../src/types';

let passed = 0;
function runTest(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`✅ [PASS] ${name}`);
}

const cycleDec: AcademicCycle = {
  id: 'CYC-DEC',
  name: 'دورة تجريبية',
  startDate: '2026-12-13',
  endDate: '2027-01-09',
  durationPreset: '4_weeks',
  status: 'active',
  createdAt: '2026-12-13T00:00:00.000Z',
  holidays: [],
};

const sampleCircle: Circle = {
  id: 'CIR-TEST',
  name: 'حلقة الاختبار',
  type: 'عامة',
  ageGroup: 'متوسط',
  teacherId: 'TCH-1',
  createdAt: '2026-12-01',
};

// ---------------------------------------------------------------------------
// Stage 1: Retroactive Review Scoring Protection (13/13 = 100%, NOT 13/65 = 20%)
// ---------------------------------------------------------------------------
runTest('المرحلة 1: عدم محاسبة الطالب على مراجعة لم تفتح له إلا يوم الخميس (13 من 13 = 100%)', () => {
  const mkDay = (date: string, withReview: boolean): DailyProgressRecord => ({
    id: `REC-${date}`,
    studentId: 'STU-AHMED',
    date,
    trackingYear: 1448,
    trackingMonth: 7,
    trackingMode: 'smart',
    attendanceStatus: 'present',
    isApproved: true,
    memorizationPages: 1,
    cumulativePages: 1,
    reviewPages: withReview ? 13 : 0,
    totalPages: withReview ? 15 : 2,
    mistakesCount: 0,
    tracks: {
      memorization: {
        enabled: true,
        approved: true,
        targetLines: 15,
        targetPages: 1,
        completedLines: 15,
        completedPages: 1,
        mistakes: 0,
      },
      cumulative: {
        enabled: true,
        approved: true,
        targetLines: 15,
        targetPages: 1,
        completedLines: 15,
        completedPages: 1,
        mistakes: 0,
      },
      review: {
        enabled: true, // Even if enabled=true on plan, targetPages=0 proves no block was unlocked yet
        approved: withReview,
        targetLines: withReview ? 195 : 0,
        targetPages: withReview ? 13 : 0,
        completedLines: withReview ? 195 : 0,
        completedPages: withReview ? 13 : 0,
        mistakes: 0,
      },
    },
    createdAt: `${date}T12:00:00.000Z`,
  });

  const student: Student = {
    id: 'STU-AHMED',
    fullName: 'أحمد حسن حامد',
    circleId: 'CIR-TEST',
    age: 14,
    gradeLevel: 'متوسط',
    language: 'العربية',
    nationality: 'سعودي',
    idNumber: '1111111111',
    phone: '0500000001',
    guardianName: 'حسن',
    guardianPhone: '0500000002',
    guardianRelation: 'أب',
    emergencyPhone: '0500000003',
    emergencyRelation: 'أب',
    receiveMessages: true,
    guardianReceiveMessages: true,
    status: 'active',
    enrollmentStatus: 'regular',
    registrationDate: '2026-12-01',
    joinCircleDate: '2026-12-13',
    smartPlan: {
      assignedTrack: 'none',
      targetLinesPerDay: 15,
      reviewTrack: 'half_juz',
      memorizationDirection: 'backward',
      reviewDirection: 'backward',
      currentSurah: 73,
      currentAyah: 5,
      enableMemorization: true,
      enableCumulative: true,
      enableReview: true,
      // Unlocked AFTER Wednesday Dec 16!
      masteredReviewBlocks: ['half-30-2'],
      currentReviewBlockId: 'half-30-2',
    },
    dailyProgressRecords: [
      mkDay('2026-12-13', false), // Sun
      mkDay('2026-12-14', false), // Mon
      mkDay('2026-12-15', false), // Tue
      mkDay('2026-12-16', false), // Wed (finished Hizb -> unlocks review for Thu)
      mkDay('2026-12-17', true),  // Thu (first review day: 13 pages)
    ],
  };

  const attendance: AttendanceRecord[] = [
    '2026-12-13',
    '2026-12-14',
    '2026-12-15',
    '2026-12-16',
    '2026-12-17',
  ].map((date) => ({
    id: `${date}_STU-AHMED`,
    studentId: 'STU-AHMED',
    date,
    status: 'present',
  }));

  const week1Eval = evaluateStudentUnifiedPeriod(
    { attendanceRecords: attendance, todayIso: '2026-12-20' },
    student,
    { period: 'week', week: 1, cycle: cycleDec },
  );

  assert.equal(week1Eval.totalRevAmount, 13);
  assert.equal(week1Eval.totalRevTarget, 13, 'يجب أن يكون المطلوب في المراجعة 13 وجهاً فقط وليس 65');
  assert.equal(week1Eval.revScore, 100);
  assert.equal(week1Eval.academicScore, 100);
  assert.equal(week1Eval.overall, 100);

  // Also verify pre-review attendance-only absent day does NOT add 13 review target
  const studentWithAbsentTue: Student = {
    ...student,
    dailyProgressRecords: student.dailyProgressRecords!.filter((r) => r.date !== '2026-12-15'),
  };
  const attWithAbsentTue: AttendanceRecord[] = attendance.map((a) =>
    a.date === '2026-12-15' ? { ...a, status: 'absent' } : a,
  );
  const evalWithAbsentTue = evaluateStudentUnifiedPeriod(
    { attendanceRecords: attWithAbsentTue, todayIso: '2026-12-20' },
    studentWithAbsentTue,
    { period: 'week', week: 1, cycle: cycleDec },
  );
  assert.equal(
    evalWithAbsentTue.totalRevTarget,
    13,
    'يوم الغياب قبل فتح المراجعة لا يجب أن يضيف 13 وجهاً للمطلوب',
  );
});

// ---------------------------------------------------------------------------
// Stage 2: Smart Weekly Consolidated Review (Interval Union + Dedup + Followup Sheet)
// ---------------------------------------------------------------------------
runTest('المرحلة 2: دمج المراجعة الأسبوعية الذكي (الطارق←النبأ + الناس←الأعلى مكررة تصبح من الناس إلى النبأ بدون مضاعفة الأوجه)', () => {
  const blk1 = getBlockById('half-30-1')!; // النبأ..الطارق (backward: الطارق -> النبأ)
  const blk2 = getBlockById('half-30-2')!; // الأعلى..الناس (backward: الناس -> الأعلى)
  assert.ok(blk1 && blk2);

  const mkRevRec = (date: string, blkId: string, pages: number): DailyProgressRecord => ({
    id: `REV-${date}`,
    studentId: 'STU-REV',
    date,
    trackingYear: 1448,
    trackingMonth: 7,
    trackingMode: 'smart',
    attendanceStatus: 'present',
    isApproved: true,
    memorizationPages: 1,
    cumulativePages: 1,
    reviewPages: pages,
    totalPages: pages + 2,
    mistakesCount: 0,
    reviewBlockId: blkId,
    reviewDetails: { blockId: blkId, blockName: blkId, pagesCount: pages, displayText: blkId },
    tracks: {
      memorization: { enabled: true, approved: true, targetLines: 15, targetPages: 1, completedLines: 15, completedPages: 1, mistakes: 0 },
      cumulative: { enabled: true, approved: true, targetLines: 15, targetPages: 1, completedLines: 15, completedPages: 1, mistakes: 0 },
      review: {
        enabled: true,
        approved: true,
        targetLines: pages * 15,
        targetPages: pages,
        completedLines: pages * 15,
        completedPages: pages,
        completedRange: { blockId: blkId, fromSurah: 0, fromAyah: 0, toSurah: 0, toAyah: 0, linesCount: pages * 15, pagesCount: pages, displayText: blkId },
        mistakes: 0,
      },
    },
    createdAt: `${date}T12:00:00.000Z`,
  });

  const records: DailyProgressRecord[] = [
    mkRevRec('2026-12-13', 'half-30-1', blk1.totalPages), // Sun: الطارق -> النبأ
    mkRevRec('2026-12-14', 'half-30-2', blk2.totalPages), // Mon: الناس -> الأعلى
    mkRevRec('2026-12-15', 'half-30-1', blk1.totalPages), // Tue: الطارق -> النبأ (repeat)
    mkRevRec('2026-12-16', 'half-30-2', blk2.totalPages), // Wed: الناس -> الأعلى (repeat)
  ];

  const plan = {
    assignedTrack: 'general' as const,
    targetLinesPerDay: 15,
    reviewTrack: 'half_juz' as const,
    memorizationDirection: 'backward' as const,
    reviewDirection: 'backward' as const,
    currentSurah: 77,
    currentAyah: 1,
    enableMemorization: true,
    enableCumulative: true,
    enableReview: true,
    masteredReviewBlocks: ['half-30-2', 'half-30-1'],
    currentReviewBlockId: 'half-30-1',
  };

  const consolidated = resolveWeeklyConsolidatedOldReviewBlock({
    studentPlan: plan,
    records,
    selectedDateIso: '2026-12-17', // Thursday
    workingDaysPerWeek: 4,
    enableWeeklyConsolidation: true,
  });

  assert.ok(consolidated);
  assert.equal(consolidated!.startSurah, 114, 'يجب أن تبدأ المراجعة المجمعة بسورة الناس (114)');
  assert.equal(consolidated!.endSurah, 78, 'يجب أن تنتهي المراجعة المجمعة بسورة النبأ (78)');
  assert.ok(
    consolidated!.name.includes('من الناس إلى النبأ'),
    `العنوان المتوقع يجب أن يحتوي (من الناس إلى النبأ)، لكنه كان: ${consolidated!.name}`,
  );
  assert.equal(
    consolidated!.totalPages,
    Number((blk1.totalPages + blk2.totalPages).toFixed(2)),
    'يجب عدم مضاعفة أوجه الكتل المكررة خلال الأسبوع',
  );

  // Disjoint review blocks should display both segments with "+" and NOT falsely bridge the gap
  const blk29 = getBlockById('half-29-1')!;
  const disjointRecords: DailyProgressRecord[] = [
    mkRevRec('2026-12-13', 'half-30-2', blk2.totalPages),
    mkRevRec('2026-12-14', 'half-29-1', blk29.totalPages),
  ];
  const disjoint = resolveWeeklyConsolidatedOldReviewBlock({
    studentPlan: { ...plan, masteredReviewBlocks: ['half-30-2', 'half-29-1'] },
    records: disjointRecords,
    selectedDateIso: '2026-12-17',
    workingDaysPerWeek: 4,
    enableWeeklyConsolidation: true,
  });
  assert.ok(disjoint);
  assert.ok(
    disjoint!.name.includes('+'),
    `الكتل غير المتلاصقة يجب أن تُعرض كنطاقين منفصلين بينهما (+)، لكن العنوان كان: ${disjoint!.name}`,
  );
  assert.equal(disjoint!.totalPages, Number((blk2.totalPages + blk29.totalPages).toFixed(2)));

  // Verify Student Followup Sheet self-heals a legacy buggy Thursday weekly-consolidated record
  const stuForSheet: Student = {
    id: 'STU-REV',
    fullName: 'طالب المراجعة الأسبوعية',
    circleId: 'CIR-TEST',
    age: 14,
    gradeLevel: 'متوسط',
    language: 'العربية',
    nationality: 'سعودي',
    idNumber: '2222222222',
    phone: '0500000010',
    guardianName: 'والد',
    guardianPhone: '0500000011',
    guardianRelation: 'أب',
    emergencyPhone: '0500000012',
    emergencyRelation: 'أب',
    receiveMessages: true,
    guardianReceiveMessages: true,
    status: 'active',
    enrollmentStatus: 'regular',
    registrationDate: '2026-12-01',
    joinCircleDate: '2026-12-13',
    smartPlan: plan,
    dailyProgressRecords: [
      ...records,
      {
        id: 'REV-2026-12-17',
        studentId: 'STU-REV',
        date: '2026-12-17',
        trackingYear: 1448,
        trackingMonth: 7,
        trackingMode: 'smart',
        attendanceStatus: 'present',
        isApproved: true,
        memorizationPages: 0,
        cumulativePages: 0,
        reviewPages: consolidated!.totalPages,
        totalPages: consolidated!.totalPages,
        mistakesCount: 0,
        reviewBlockId: 'weekly-consolidated-86-87', // Legacy buggy ID!
        reviewDetails: {
          blockId: 'weekly-consolidated-86-87',
          blockName: 'مراجعة الأسبوع التجميعية',
          fromSurah: 86,
          fromAyah: 1,
          toSurah: 87,
          toAyah: 19,
          pagesCount: consolidated!.totalPages,
          displayText: 'مراجعة الأسبوع التجميعية (من الطارق إلى الأعلى)',
        },
        createdAt: '2026-12-17T12:00:00.000Z',
      },
    ],
  };

  const sheet = buildStudentFollowupSheetData({
    student: stuForSheet,
    circleName: sampleCircle.name,
    attendanceRecords: [
      '2026-12-13',
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
    ].map((date) => ({ id: `${date}_STU-REV`, studentId: 'STU-REV', date, status: 'present' })),
    circleSettings: {
      trackingMode: 'smart',
      workingDaysPerWeek: 4,
      enableWeeklyConsolidation: true,
      circleTracks: {
        advanced: { id: 'advanced', name: 'متقدم', linesPerDay: 30, reviewPagesPerDay: 20, reviewTrackType: 'juz' },
        general: { id: 'general', name: 'عام', linesPerDay: 15, reviewPagesPerDay: 10, reviewTrackType: 'half_juz' },
        support: { id: 'support', name: 'تأسيس', linesPerDay: 8, reviewPagesPerDay: 10, reviewTrackType: 'half_juz' },
      },
    },
    activeCycle: cycleDec,
  });

  const thuRow = sheet.weeks[0]?.days.find((d) => d.dateIso === '2026-12-17');
  assert.ok(thuRow);
  assert.ok(thuRow!.revFromCell.includes('الناس'), `يجب أن يظهر في كشف الطالب "الناس"، وظهر: ${thuRow!.revFromCell}`);
  assert.ok(thuRow!.revToCell.includes('النبأ'), `يجب أن يظهر في كشف الطالب "النبأ"، وظهر: ${thuRow!.revToCell}`);

  // Also test weekly memorization harvest deduplication when student repeats the same surah
  const memHarvest = computeWeeklyConsolidatedReview(
    true,
    [
      {
        id: 'M1',
        studentId: 'S',
        date: '2026-12-13',
        trackingYear: 1448,
        trackingMonth: 7,
        trackingMode: 'smart',
        memorizationPages: 1,
        cumulativePages: 0,
        reviewPages: 0,
        totalPages: 1,
        mistakesCount: 0,
        memorizationDetails: { fromSurah: 74, fromAyah: 1, toSurah: 74, toAyah: 31, linesCount: 15, displayText: '' },
        createdAt: '2026-12-13',
      },
      {
        id: 'M2',
        studentId: 'S',
        date: '2026-12-14',
        trackingYear: 1448,
        trackingMonth: 7,
        trackingMode: 'smart',
        memorizationPages: 1,
        cumulativePages: 0,
        reviewPages: 0,
        totalPages: 1,
        mistakesCount: 0,
        memorizationDetails: { fromSurah: 74, fromAyah: 1, toSurah: 74, toAyah: 31, linesCount: 15, displayText: '' },
        createdAt: '2026-12-14',
      },
    ],
    new Date(2026, 11, 17),
    4,
    4,
  );
  assert.ok(memHarvest);
  assert.equal(memHarvest!.fromSurah, 74);
  assert.equal(memHarvest!.toSurah, 74);
  assert.ok(memHarvest!.linesCount <= 22, 'تكرار نفس المقطع لا يجب أن يضاعف عدد الأسطر في حصاد الأسبوع');
});

// ---------------------------------------------------------------------------
// Stage 3: On-Demand Historical Date Preview & Plan-Pointer Protection
// ---------------------------------------------------------------------------
runTest('المرحلة 3: الرصد بأثر رجعي عند الطلب (استنتاج مقرر الأحد قبل الاثنين، إخفاء المراجعة، وحماية مؤشر الخطة)', () => {
  const mondayRecord: DailyProgressRecord = {
    id: 'REC-MON',
    studentId: 'STU-RETRO',
    date: '2026-12-14', // Monday
    trackingYear: 1448,
    trackingMonth: 7,
    trackingMode: 'smart',
    attendanceStatus: 'present',
    isApproved: true,
    memorizationPages: 1,
    cumulativePages: 1,
    reviewPages: 0,
    totalPages: 2,
    mistakesCount: 0,
    memorizationDetails: {
      fromSurah: 74,
      fromAyah: 32,
      toSurah: 74,
      toAyah: 56,
      linesCount: 15,
      displayText: 'سورة المدثر (32 - 56)',
    },
    tracks: {
      memorization: {
        enabled: true,
        approved: true,
        targetLines: 15,
        targetPages: 1,
        completedLines: 15,
        completedPages: 1,
        completedRange: { fromSurah: 74, fromAyah: 32, toSurah: 74, toAyah: 56, linesCount: 15, pagesCount: 1, displayText: 'سورة المدثر (32 - 56)' },
        mistakes: 0,
      },
      cumulative: { enabled: true, approved: true, targetLines: 15, targetPages: 1, completedLines: 15, completedPages: 1, mistakes: 0 },
      review: { enabled: false, approved: false, targetLines: 0, targetPages: 0, completedLines: 0, completedPages: 0, mistakes: 0 },
    },
    createdAt: '2026-12-14T12:00:00.000Z',
  };

  const currentPlan = {
    assignedTrack: 'general' as const,
    targetLinesPerDay: 15,
    reviewTrack: 'half_juz' as const,
    memorizationDirection: 'backward' as const,
    reviewDirection: 'backward' as const,
    currentSurah: 73, // Already advanced past Monday!
    currentAyah: 1,
    enableMemorization: true,
    enableCumulative: true,
    enableReview: true,
    masteredReviewBlocks: ['half-30-2'], // Unlocked later
    currentReviewBlockId: 'half-30-2',
  };

  // Click unrecorded Sunday 2026-12-13 (before Monday)
  const previewSun = resolveHistoricalDatePreview({
    studentPlan: currentPlan,
    records: [mondayRecord],
    selectedDateIso: '2026-12-13',
    targetLines: 15,
    isOffDay: false,
  });

  assert.equal(previewSun.isRetroactiveWithNewer, true);
  assert.equal(previewSun.wasReviewUnlockedOnDate, false, 'يجب إخفاء المراجعة لأنها لم تكن مفتوحة يوم الاثنين التالي بعد');
  assert.ok(previewSun.suggestedMemorizationSegment);
  assert.equal(previewSun.suggestedMemorizationSegment!.toSurah, 74);
  assert.equal(previewSun.suggestedMemorizationSegment!.toAyah, 31, 'يجب أن ينتهي مقرر الأحد المتوقع مباشرة قبل آية بداية الاثنين (74:32)');
  assert.ok(previewSun.hintMessage && previewSun.hintMessage.includes('2026-12-14'));

  // Approving Sunday must NOT overwrite the student's current advanced pointer (73:1)
  const retroStudent: Student = {
    id: 'STU-RETRO',
    fullName: 'طالب الأثر الرجعي',
    circleId: 'CIR-TEST',
    age: 14,
    gradeLevel: 'متوسط',
    language: 'العربية',
    nationality: 'سعودي',
    idNumber: '3333333333',
    phone: '0500000020',
    guardianName: 'والد',
    guardianPhone: '0500000021',
    guardianRelation: 'أب',
    emergencyPhone: '0500000022',
    emergencyRelation: 'أب',
    receiveMessages: true,
    guardianReceiveMessages: true,
    status: 'active',
    enrollmentStatus: 'regular',
    registrationDate: '2026-12-01',
    smartPlan: currentPlan,
    dailyProgressRecords: [mondayRecord],
  };

  const approved = buildApprovedSessionPayload({
    student: retroStudent,
    studentPlan: currentPlan,
    selectedDateIso: '2026-12-13',
    selectedWeekNum: 1,
    attendanceStatus: 'present',
    isMemEnabled: true,
    isCumEnabled: true,
    isRevEnabled: false,
    memApproved: true,
    cumApproved: true,
    reviewApproved: false,
    memMistakes: 0,
    cumMistakes: 0,
    revMistakes: 0,
    memRating: 'excellent',
    forceCloseGap: false,
    currentMemorizationSegment: previewSun.suggestedMemorizationSegment!,
    currentCumulativeSegment: previewSun.suggestedCumulativeSegment!,
    selectedReviewBlockId: '',
    availableReviewBlocks: [],
    weeklyTarget: {
      weeklyMemorizationTargetPages: 5,
      weeklyCumulativeTargetPages: 5,
      weeklyReviewTargetPages: 0,
    },
  });

  assert.equal(
    approved.updatedStudent.smartPlan?.currentSurah,
    73,
    'اعتماد يوم سابق يجب ألا يغيّر السورة الحالية في خطة الطالب',
  );
  assert.equal(
    approved.updatedStudent.smartPlan?.currentAyah,
    1,
    'اعتماد يوم سابق يجب ألا يغيّر الآية الحالية في خطة الطالب',
  );
  assert.equal(approved.updatedStudent.dailyProgressRecords?.length, 2);

  // Clicking today/future with NO newer records does zero retroactive override
  const previewFuture = resolveHistoricalDatePreview({
    studentPlan: currentPlan,
    records: [mondayRecord],
    selectedDateIso: '2026-12-15',
    targetLines: 15,
    isOffDay: false,
  });
  assert.equal(previewFuture.isRetroactiveWithNewer, false);
});

console.log(`\n🎯 اكتملت جميع اختبارات المراحل الثلاث بنجاح (${passed}/3).`);
