/**
 * @module scripts/tests/phase1-unified-tracking.test
 * اختبارات المرحلة الأولى (Phase 1): مراجعة وتوحيد بيانات الرصد الذكي ومقررات الطالب:
 * 1. دقة حساب الأسطر والأوجه في المصحف (تصاعدي/تنازلي عابر للسور، البسملة، والمراجعة التجميعية).
 * 2. السجل اليومي الموحد (المطلوب والمنجز، بدايات/نهايات الآيات للمسارات الثلاثة، استقلالية الأخطاء، ربط الدورة والأسبوع).
 * 3. تعديل وحذف سجل قديم دون التأثير على السجلات الأحدث أو إرجاع مؤشر الخطة.
 * 4. منع تكرار السجلات بنفس التاريخ، وحماية يوم الخميس عند الرصد في الجمعة/السبت.
 * 5. التوافق العكسي مع السجلات القديمة دون تخمين الأخطاء أو المطلوب المفقود.
 */

import assert from 'node:assert/strict';
import {
  calculateLinesBetween,
  calculateSegmentLines,
  calculateStudentWeeklyTarget,
  calculateTargetSegment,
  linesToPages,
} from '../../src/core/engines/quran';
import {
  buildUnifiedDailyProgressRecord,
  buildVerseRangeRefFromBlock,
  extractUnifiedTracks,
  hasNewerProgressRecords,
  normalizeDailyProgressRecord,
  normalizeProgressDate,
  removeDailyProgressRecord,
  upsertDailyProgressRecord,
} from '../../src/core/engines/tracking';
import {
  buildApprovedSessionPayload,
  buildDeletedSessionPayload,
  buildEditedSessionPayload,
  computeWeeklyConsolidatedReview,
} from '../../src/features/tracking/services/smartTrackingService';
import { DEFAULT_TRACKING_SETTINGS } from '../../src/context/CircleSettingsContext';
import { getBlockById } from '../../src/data/quranBlocks';
import { CurriculumSegment, DailyProgressRecord, Student } from '../../src/types';

let passed = 0;
function runTest(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`  ✅ [PASS] ${name}`);
  } catch (err) {
    console.error(`  ❌ [FAIL] ${name}`);
    throw err;
  }
}

console.log('🚀 بدء اختبارات المرحلة الأولى (Phase 1: Unified Tracking & Quran Engine Accuracy)...\n');

const baseStudent: Student = {
  id: 'STU-PH1-1',
  fullName: 'أنس بن مالك',
  age: 12,
  gradeLevel: 'السادس',
  language: 'العربية',
  nationality: 'سعودي',
  idNumber: '1011223344',
  phone: '0501234567',
  guardianName: 'مالك',
  guardianPhone: '0501234568',
  guardianRelation: 'أب',
  emergencyPhone: '0501234569',
  emergencyRelation: 'أب',
  receiveMessages: true,
  guardianReceiveMessages: true,
  status: 'active',
  enrollmentStatus: 'regular',
  registrationDate: '2026-01-01T00:00:00.000Z',
  smartPlan: {
    assignedTrack: 'general',
    targetLinesPerDay: 15,
    currentSurah: 78,
    currentAyah: 1,
    memorizationDirection: 'forward',
    cumulativeStartSurah: 78,
    cumulativeStartAyah: 1,
    cumulativeDirection: 'forward',
    enableMemorization: true,
    enableCumulative: true,
    enableReview: true,
    reviewTrack: 'half_juz',
    masteredReviewBlocks: ['half-30-2'],
    currentReviewBlockId: 'half-30-2',
    cumulativeCapPages: 10,
  },
  dailyProgressRecords: [],
  trackingData: {},
  manualTrackingData: {},
};

const reviewBlock = getBlockById('half-30-2')!;

// 1. Quran engine line & page accuracy (forward, backward cross-surah, Basmalah/header)
runTest('دقة حساب أسطر وأوجه المصحف في الاتجاهين التصاعدي والتنازلي والبسملة', () => {
  // Al-Fatihah (1:1..7) and At-Tawbah (9:1..5) have header on line 1 (no extra Basmalah)
  const fatihahLines = calculateLinesBetween(1, 1, 1, 7);
  assert.equal(fatihahLines, 8);

  const tawbahAyah1 = calculateLinesBetween(9, 1, 9, 1);
  assert.ok(tawbahAyah1 >= 2, 'Surah 9 ayah 1 includes surah header line');

  // Backward cross-surah: An-Nas (114:1) through Al-Falaq (113) to Al-Ikhlas (112:4) = 1 full Mushaf page (15 lines)
  const backwardPageLines = calculateSegmentLines(114, 1, 112, 4, 'backward');
  const backwardWithoutDirHint = calculateSegmentLines(114, 1, 112, 4, 'forward');
  const forwardEquivalent = calculateLinesBetween(112, 1, 114, 6);
  assert.equal(backwardPageLines, 15);
  assert.equal(backwardWithoutDirHint, 15);
  assert.equal(forwardEquivalent, 15);
  assert.equal(linesToPages(backwardPageLines), 1);

  // Ascending manual selection even if nominal direction is backward (78:1 -> 80:10)
  const forwardManualInBackwardMode = calculateSegmentLines(78, 1, 80, 10, 'backward');
  const directForward = calculateLinesBetween(78, 1, 80, 10);
  assert.equal(forwardManualInBackwardMode, directForward);
  assert.ok(forwardManualInBackwardMode > 30);

  // Weekly consolidated review respects descending cross-surah records
  const consolidated = computeWeeklyConsolidatedReview(
    true,
    [
      {
        id: 'R-BACK-1',
        studentId: 'STU-PH1-1',
        date: '2026-10-12',
        trackingYear: 1447,
        trackingMonth: 4,
        trackingMode: 'smart',
        memorizationPages: 1,
        cumulativePages: 0,
        reviewPages: 0,
        totalPages: 1,
        mistakesCount: 0,
        memorizationDetails: {
          fromSurah: 114,
          fromAyah: 1,
          toSurah: 112,
          toAyah: 4,
          linesCount: 15,
          displayText: 'من الناس (1) إلى الإخلاص (4)',
        },
        createdAt: '2026-10-12T10:00:00.000Z',
      },
    ],
    new Date(2026, 9, 15),
    4,
    4,
  );
  assert.ok(consolidated);
  assert.equal(consolidated!.linesCount, 15);
  assert.equal(consolidated!.pagesCount, 1);
});

// 2. Unified record structure: targets vs completed, verse bounds, independent mistakes, cycle metadata
runTest('السجل الموحد: المطلوب والمنجز ونطاق الآيات والأخطاء المستقلة وربط الدورة والأسبوع', () => {
  const plannedMem = calculateTargetSegment(78, 1, 15, 'forward');
  const completedMem: CurriculumSegment = {
    fromSurah: 78,
    fromAyah: 1,
    toSurah: 78,
    toAyah: 15,
    linesCount: calculateSegmentLines(78, 1, 78, 15, 'forward'),
    pagesCount: linesToPages(calculateSegmentLines(78, 1, 78, 15, 'forward')),
    displayText: 'سورة النبأ (1 - 15)',
  };
  const cumSeg = { ...plannedMem };
  const weeklyTarget = calculateStudentWeeklyTarget(baseStudent, DEFAULT_TRACKING_SETTINGS);

  const res = buildApprovedSessionPayload({
    student: baseStudent,
    studentPlan: baseStudent.smartPlan!,
    selectedDateIso: '2026-10-12',
    selectedWeekNum: 6,
    cycleId: 'CYC-2026-FALL',
    cycleWeekNum: 6,
    year: 1447,
    month: 4,
    attendanceStatus: 'present',
    isMemEnabled: true,
    isCumEnabled: true,
    isRevEnabled: true,
    memApproved: true,
    cumApproved: false, // Cumulative NOT recited today
    reviewApproved: true,
    memMistakes: 2,
    cumMistakes: 5, // Must be ignored/0 because cumulative wasn't approved
    revMistakes: 4,
    memRating: 'very_good',
    forceCloseGap: false,
    plannedMemorizationSegment: plannedMem,
    currentMemorizationSegment: completedMem,
    plannedCumulativeSegment: cumSeg,
    currentCumulativeSegment: cumSeg,
    plannedReviewBlock: reviewBlock,
    currentReviewBlock: reviewBlock,
    selectedReviewBlockId: reviewBlock.id,
    availableReviewBlocks: [reviewBlock],
    weeklyTarget,
    now: new Date('2026-10-12T10:00:00.000Z'),
  });

  const rec = res.newProgressRecord;
  assert.equal(rec.schemaVersion, 2);
  assert.equal(rec.cycleId, 'CYC-2026-FALL');
  assert.equal(rec.cycleWeekNum, 6);
  assert.equal(rec.attendanceStatus, 'present');

  // Independent mistakes
  assert.equal(rec.memorizationMistakes, 2);
  assert.equal(rec.cumulativeMistakes, 0);
  assert.equal(rec.reviewMistakes, 4);
  assert.equal(rec.mistakesCount, 6);
  assert.equal(rec.tracks?.memorization.mistakes, 2);
  assert.equal(rec.tracks?.cumulative.mistakes, 0);
  assert.equal(rec.tracks?.review.mistakes, 4);

  // Target vs Completed preserved separately
  assert.equal(rec.tracks?.memorization.targetLines, plannedMem.linesCount);
  assert.equal(rec.tracks?.memorization.completedLines, completedMem.linesCount);
  assert.equal(rec.tracks?.memorization.targetRange?.toAyah, plannedMem.toAyah);
  assert.equal(rec.tracks?.memorization.completedRange?.toAyah, 15);

  // Unrecited cumulative still preserves its assigned target!
  assert.equal(rec.tracks?.cumulative.approved, false);
  assert.equal(rec.tracks?.cumulative.targetLines, cumSeg.linesCount);
  assert.equal(rec.tracks?.cumulative.completedLines, 0);
  assert.equal(rec.tracks?.cumulative.completedPages, 0);

  // Review verse bounds & lines attached from QuranBlock
  const revRange = buildVerseRangeRefFromBlock(reviewBlock);
  assert.equal(rec.tracks?.review.approved, true);
  assert.equal(rec.tracks?.review.completedRange?.fromSurah, reviewBlock.startSurah);
  assert.equal(rec.tracks?.review.completedRange?.toSurah, reviewBlock.endSurah);
  assert.equal(rec.tracks?.review.completedLines, revRange.linesCount);
  assert.equal(rec.reviewDetails?.fromSurah, reviewBlock.startSurah);
  assert.equal(rec.reviewDetails?.toAyah, reviewBlock.endAyah);
});

// 3. Edit & delete older records without affecting newer records or rewinding smartPlan
runTest('تعديل وحذف سجل قديم دون المساس بالسجلات الأحدث أو إرجاع مؤشر خطة الطالب', () => {
  const weeklyTarget = calculateStudentWeeklyTarget(baseStudent, DEFAULT_TRACKING_SETTINGS);
  const segDay1 = calculateTargetSegment(78, 1, 15, 'forward');

  // Day 1: 2026-10-12
  const day1 = buildApprovedSessionPayload({
    student: baseStudent,
    studentPlan: baseStudent.smartPlan!,
    selectedDateIso: '2026-10-12',
    selectedWeekNum: 1,
    year: 1447,
    month: 4,
    attendanceStatus: 'present',
    isMemEnabled: true,
    isCumEnabled: true,
    isRevEnabled: true,
    memApproved: true,
    cumApproved: true,
    reviewApproved: true,
    memMistakes: 1,
    cumMistakes: 2,
    revMistakes: 3,
    memRating: 'excellent',
    forceCloseGap: false,
    currentMemorizationSegment: segDay1,
    currentCumulativeSegment: segDay1,
    currentReviewBlock: reviewBlock,
    selectedReviewBlockId: reviewBlock.id,
    availableReviewBlocks: [reviewBlock],
    weeklyTarget,
    now: new Date('2026-10-12T10:00:00.000Z'),
  });

  // Day 2: 2026-10-13
  const segDay2 = calculateTargetSegment(
    day1.updatedStudent.smartPlan!.currentSurah!,
    day1.updatedStudent.smartPlan!.currentAyah!,
    15,
    'forward',
  );
  const day2 = buildApprovedSessionPayload({
    student: day1.updatedStudent,
    studentPlan: day1.updatedStudent.smartPlan!,
    selectedDateIso: '2026-10-13',
    selectedWeekNum: 1,
    year: 1447,
    month: 4,
    attendanceStatus: 'present',
    isMemEnabled: true,
    isCumEnabled: true,
    isRevEnabled: false,
    memApproved: true,
    cumApproved: true,
    reviewApproved: false,
    memMistakes: 0,
    cumMistakes: 1,
    revMistakes: 0,
    memRating: 'excellent',
    forceCloseGap: false,
    currentMemorizationSegment: segDay2,
    currentCumulativeSegment: segDay2,
    selectedReviewBlockId: reviewBlock.id,
    availableReviewBlocks: [reviewBlock],
    weeklyTarget,
    now: new Date('2026-10-13T10:00:00.000Z'),
  });

  const planAfterDay2Surah = day2.updatedStudent.smartPlan!.currentSurah;
  const planAfterDay2Ayah = day2.updatedStudent.smartPlan!.currentAyah;
  assert.equal(day2.updatedStudent.dailyProgressRecords?.length, 2);

  // Edit Day 1 (older record): change per-track mistakes -> Day 2 & smartPlan must NOT rewind!
  const day1Rec = day2.updatedStudent.dailyProgressRecords!.find((r) => r.date === '2026-10-12')!;
  const editedDay1 = buildEditedSessionPayload({
    student: day2.updatedStudent,
    studentPlan: day2.updatedStudent.smartPlan!,
    recordForSelectedDate: day1Rec,
    selectedDateIso: '2026-10-12',
    selectedWeekNum: 1,
    year: 1447,
    month: 4,
    isMemEnabled: true,
    isCumEnabled: true,
    isRevEnabled: true,
    memApproved: true,
    cumApproved: true,
    reviewApproved: true,
    memMistakes: 4,
    cumMistakes: 0,
    revMistakes: 2,
    memRating: 'good',
    currentMemorizationSegment: segDay1,
    currentCumulativeSegment: segDay1,
    currentReviewBlock: reviewBlock,
    now: new Date('2026-10-14T10:00:00.000Z'),
  });

  const updatedDay1 = editedDay1.updatedStudent.dailyProgressRecords!.find((r) => r.date === '2026-10-12')!;
  const untouchedDay2 = editedDay1.updatedStudent.dailyProgressRecords!.find((r) => r.date === '2026-10-13')!;
  assert.equal(updatedDay1.memorizationMistakes, 4);
  assert.equal(updatedDay1.cumulativeMistakes, 0);
  assert.equal(updatedDay1.reviewMistakes, 2);
  assert.equal(updatedDay1.mistakesCount, 6);
  assert.equal(untouchedDay2.mistakesCount, 1);
  assert.equal(editedDay1.updatedStudent.smartPlan!.currentSurah, planAfterDay2Surah);
  assert.equal(editedDay1.updatedStudent.smartPlan!.currentAyah, planAfterDay2Ayah);

  // Delete Day 1 while Day 2 exists -> Day 2 & smartPlan remain intact!
  const afterDeleteDay1 = buildDeletedSessionPayload(
    editedDay1.updatedStudent,
    updatedDay1,
    '2026-10-12',
    1,
    1447,
    4,
    new Date('2026-10-14T11:00:00.000Z'),
  );
  assert.equal(afterDeleteDay1.dailyProgressRecords?.length, 1);
  assert.equal(afterDeleteDay1.dailyProgressRecords?.[0].date, '2026-10-13');
  assert.equal(afterDeleteDay1.smartPlan?.currentSurah, planAfterDay2Surah);
  assert.equal(afterDeleteDay1.smartPlan?.currentAyah, planAfterDay2Ayah);

  // Delete Day 2 (now the latest/only record) -> smartPlan rewinds cleanly to Day 2 start
  const remainingDay2 = afterDeleteDay1.dailyProgressRecords![0];
  const afterDeleteDay2 = buildDeletedSessionPayload(
    afterDeleteDay1,
    remainingDay2,
    '2026-10-13',
    1,
    1447,
    4,
    new Date('2026-10-14T12:00:00.000Z'),
  );
  assert.equal(afterDeleteDay2.dailyProgressRecords?.length, 0);
  assert.equal(afterDeleteDay2.smartPlan?.currentSurah, segDay2.fromSurah);
  assert.equal(afterDeleteDay2.smartPlan?.currentAyah, segDay2.fromAyah);
});

// 4. Date deduplication & Friday/Saturday guard against overwriting Thursday
runTest('منع تكرار السجل لنفس التاريخ وحماية بيانات الخميس من الكتابة أيام الجمعة والسبت', () => {
  const seg = calculateTargetSegment(78, 1, 15, 'forward');
  const recA = buildUnifiedDailyProgressRecord({
    id: 'REC-A',
    studentId: 'STU-1',
    date: '2026-10-15T08:00:00.000Z',
    trackingYear: 1447,
    trackingMonth: 4,
    isMemEnabled: true,
    memApproved: true,
    memMistakes: 1,
    completedMemSegment: seg,
    isCumEnabled: false,
    cumApproved: false,
    cumMistakes: 0,
    isRevEnabled: false,
    reviewApproved: false,
    revMistakes: 0,
  });
  const recADup = buildUnifiedDailyProgressRecord({
    id: 'REC-B',
    studentId: 'STU-1',
    date: '2026-10-15',
    trackingYear: 1447,
    trackingMonth: 4,
    isMemEnabled: true,
    memApproved: true,
    memMistakes: 3,
    completedMemSegment: seg,
    isCumEnabled: false,
    cumApproved: false,
    cumMistakes: 0,
    isRevEnabled: false,
    reviewApproved: false,
    revMistakes: 0,
  });

  const merged = upsertDailyProgressRecord([recA, { ...recA, id: 'REC-DUP-2', date: '2026-10-15' }], recADup);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].date, '2026-10-15');
  assert.equal(merged[0].memorizationMistakes, 3);
  assert.equal(normalizeProgressDate('2026-10-15T23:59:59Z'), '2026-10-15');
  assert.equal(hasNewerProgressRecords(merged, '2026-10-14'), true);
  assert.equal(hasNewerProgressRecords(merged, '2026-10-15'), false);

  const removed = removeDailyProgressRecord(merged, 'NON_EXISTENT', '2026-10-15T12:00:00Z');
  assert.equal(removed.length, 0);

  // Thursday (2026-10-15) data must stay untouched if teacher records on Friday (2026-10-16)
  const weeklyTarget = calculateStudentWeeklyTarget(baseStudent, DEFAULT_TRACKING_SETTINGS);
  const thursdayApproved = buildApprovedSessionPayload({
    student: baseStudent,
    studentPlan: baseStudent.smartPlan!,
    selectedDateIso: '2026-10-15', // Thursday -> dayIdx 4
    selectedWeekNum: 2,
    year: 1447,
    month: 4,
    attendanceStatus: 'present',
    isMemEnabled: true,
    isCumEnabled: false,
    isRevEnabled: false,
    memApproved: true,
    cumApproved: false,
    reviewApproved: false,
    memMistakes: 2,
    cumMistakes: 0,
    revMistakes: 0,
    memRating: 'excellent',
    forceCloseGap: false,
    currentMemorizationSegment: seg,
    currentCumulativeSegment: seg,
    selectedReviewBlockId: '',
    availableReviewBlocks: [],
    weeklyTarget,
  });
  assert.equal(thursdayApproved.updatedStudent.trackingData?.['2-4-memorization-mistakes'], '2');

  const fridayApproved = buildApprovedSessionPayload({
    student: thursdayApproved.updatedStudent,
    studentPlan: thursdayApproved.updatedStudent.smartPlan!,
    selectedDateIso: '2026-10-16', // Friday -> null dayIdx
    selectedWeekNum: 2,
    year: 1447,
    month: 4,
    attendanceStatus: 'present',
    isMemEnabled: true,
    isCumEnabled: false,
    isRevEnabled: false,
    memApproved: true,
    cumApproved: false,
    reviewApproved: false,
    memMistakes: 9,
    cumMistakes: 0,
    revMistakes: 0,
    memRating: 'good',
    forceCloseGap: false,
    currentMemorizationSegment: seg,
    currentCumulativeSegment: seg,
    selectedReviewBlockId: '',
    availableReviewBlocks: [],
    weeklyTarget,
  });
  assert.equal(fridayApproved.updatedStudent.trackingData?.['2-4-memorization-mistakes'], '2');
  assert.equal(fridayApproved.updatedStudent.dailyProgressRecords?.length, 2);
});

// 5. Legacy v1 record normalization without guessing missing mistakes or targets
runTest('تطبيع السجلات القديمة دون تخمين الأخطاء التفصيلية أو المطلوب غير المسجل', () => {
  const legacyV1: DailyProgressRecord = {
    id: 'OLD-1',
    studentId: 'STU-LEGACY',
    date: '2026-09-10T09:30:00.000Z',
    trackingYear: 1447,
    trackingMonth: 3,
    trackingMode: 'smart',
    memorizationPages: 1,
    cumulativePages: 0.5,
    reviewPages: 10,
    totalPages: 11.5,
    mistakesCount: 5,
    memorizationDetails: {
      fromSurah: 78,
      fromAyah: 1,
      toSurah: 78,
      toAyah: 30,
      linesCount: 15,
      displayText: 'سورة النبأ (1 - 30)',
    },
    createdAt: '2026-09-10T09:30:00.000Z',
  };

  const tracks = extractUnifiedTracks(legacyV1);
  // Zero guessing: per-track mistakes must stay null when never recorded separately
  assert.equal(tracks.memorization.mistakes, null);
  assert.equal(tracks.cumulative.mistakes, null);
  assert.equal(tracks.review.mistakes, null);
  // Targets were not stored on v1 -> 0 (not guessed)
  assert.equal(tracks.memorization.targetLines, 0);
  assert.equal(tracks.memorization.targetPages, 0);
  // Completed amounts & known verse range preserved
  assert.equal(tracks.memorization.completedPages, 1);
  assert.equal(tracks.memorization.completedLines, 15);
  assert.equal(tracks.memorization.completedRange?.toAyah, 30);

  const normalized = normalizeDailyProgressRecord(legacyV1);
  assert.equal(normalized.date, '2026-09-10');
  assert.equal(normalized.schemaVersion, 1);
  assert.equal(normalized.mistakesCount, 5);
});

console.log(`\n🎉 اكتملت جميع اختبارات المرحلة الأولى بنجاح (${passed}/${passed})!`);
process.exit(0);
