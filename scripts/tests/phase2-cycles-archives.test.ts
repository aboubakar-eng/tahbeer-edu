/**
 * @module scripts/tests/phase2-cycles-archives.test
 * اختبارات المرحلة الثانية (Phase 2): نظام الدورات الأكاديمية المستقلة، الإجازات، الإغلاق الآمن، ووضع استعراض الأرشيف:
 * 1. إنشاء الدورات بمدد جاهزة ومخصصة وتوليد الأسابيع ديناميكياً (أكثر من 4 أسابيع) مع استبعاد الجمعة والسبت.
 * 2. إجازات المجمع الكاملة وإجازات الحلقات الخاصة وأثرها الدقيق على أيام الدوام وربط الحضور والرصد.
 * 3. الرصد الذكي في الأسبوع الخامس وما بعده وربطه بـ cycleId و cycleWeekNum دون الاعتماد على 4 أسابيع.
 * 4. تتبع تاريخ الانضمام وتاريخ الحلقات (joinCircleDate / circleHistory) عند التسجيل والنقل.
 * 5. اختبارات الخادم المعزولة (API + RBAC + 400/403/409 + الإغلاق الآمن SNAP-PREARCHIVE-* دون مسح السجلات الحية).
 * 6. وضع استعراض الأرشيف للقراءة فقط (ArchiveModeBanner، عزل البيانات، والتوافق العكسي مع الأرشيفات الشهرية القديمة).
 * 7. اختبارات عرض SSR للواجهات الجديدة والمحدّثة.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  addDaysToIsoDate,
  computeCycleEndDateFromPreset,
  computeCycleEndDateFromWeeks,
  createAcademicCycleRecord,
  generateCycleWeeks,
  getActiveCycleWeekNumber,
  getArchiveActualYear,
  getCycleActualYear,
  getCycleWeeksCount,
  inferLegacyArchiveDateRange,
  migrateLegacyArchivesAndCycles,
  recordStudentCircleMembershipChange,
  resolveArchiveViewProjection,
  resolveCycleEndDate,
  resolveCycleWeekForDate,
  resolveStudentCircleAtDate,
  sortArchivesOldestFirst,
  sortCyclesOldestFirst,
  validateCycleDateRange,
} from '../../src/core/engines/calendar';
import { ensureLegacyArchivesMigratedOnServer } from '../../src/server/modules/cycles/cyclesMigrationService';
import { AppHeader } from '../../src/app/layout/AppHeader';
import { calculateUnifiedMonthCohortSummary, evaluateStudentUnifiedPeriod } from '../../src/core/engines/scoring';
import {
  buildApprovedSessionPayload,
  buildAutoAttendanceRecord,
  buildEditedSessionPayload,
} from '../../src/features/tracking/services/smartTrackingService';
import { calculateStudentWeeklyTarget, calculateTargetSegment } from '../../src/core/engines/quran';
import { DEFAULT_TRACKING_SETTINGS } from '../../src/context/CircleSettingsContext';
import { getBlockById } from '../../src/data/quranBlocks';
import { SmartTrackingSession } from '../../src/features/tracking';
import { ArchiveModeBanner } from '../../src/app/components/ArchiveModeBanner';
import { CyclesManagementView } from '../../src/features/cycles';
import { ArchivesView } from '../../src/components/ArchivesView';
import { StatisticsView } from '../../src/components/StatisticsView';
import { StudentDetailFullView } from '../../src/components/StudentDetailFullView';
import { GeneralIdentityTab } from '../../src/features/settings/tabs/GeneralIdentityTab';
import { CircleSettingsProvider } from '../../src/context/CircleSettingsContext';
import type {
  AcademicCycle,
  AttendanceRecord,
  Circle,
  HolidayEntry,
  MonthArchive,
  Student,
  Teacher,
} from '../../src/types';

// In-memory localStorage polyfill for Node SSR tests
if (typeof globalThis.localStorage === 'undefined') {
  const store = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
    get length() {
      return store.size;
    },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
  };
}

function getDirectoryFingerprint(dirPath: string): string {
  if (!fs.existsSync(dirPath)) return 'NON_EXISTENT';
  return fs
    .readdirSync(dirPath)
    .sort()
    .map((f) => {
      const full = path.join(dirPath, f);
      const st = fs.statSync(full);
      return `${f}:${st.size}:${Math.floor(st.mtimeMs)}`;
    })
    .join('|');
}

async function requestJson(
  baseUrl: string,
  endpoint: string,
  options: { method?: string; headers?: Record<string, string>; body?: any } = {},
): Promise<{ status: number; data: any }> {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

let passed = 0;
async function runTest(name: string, fn: () => void | Promise<void>) {
  try {
    await fn();
    passed++;
    console.log(`  ✅ [PASS] ${name}`);
  } catch (err) {
    console.error(`  ❌ [FAIL] ${name}`);
    throw err;
  }
}

async function main() {
  console.log('🚀 بدء اختبارات المرحلة الثانية (Phase 2: Academic Cycles, Holidays & Archive Review Mode)...\n');

  const prodAppDataDir = path.join(process.cwd(), 'app_data');
  const prodSessionsAppDataDir = path.join(process.cwd(), 'whatsapp_sessions', 'app_data');
  const prodAccountsFile = path.join(process.cwd(), 'whatsapp_sessions', 'user_accounts.json');

  const beforeProdAppDataFp = getDirectoryFingerprint(prodAppDataDir);
  const beforeProdSessionsAppDataFp = getDirectoryFingerprint(prodSessionsAppDataDir);
  const beforeProdAccountsMtime = fs.existsSync(prodAccountsFile) ? fs.statSync(prodAccountsFile).mtimeMs : -1;

  // Isolated temporary data directory for server API tests
  const isolatedTestDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tahbeer-phase2-cycles-'));
  process.env.TAHBEER_DATA_DIR = isolatedTestDir;
  process.env.TAHBEER_SKIP_AUTO_LISTEN = 'true';

  const { loadUserAccounts } = await import('../../src/server/auth');
  const { createTahbeerServerApp } = await import('../../src/server/app');
  loadUserAccounts();

  const sampleCircle: Circle = {
    id: 'CIR-PH2-1',
    name: 'حلقة الإتقان',
    type: 'تحفيظ',
    ageGroup: 'متوسط',
    teacherId: 'TCH-PH2-1',
    period: 'عصر',
    createdAt: '2026-01-01T00:00:00.000Z',
  };
  const secondCircle: Circle = {
    id: 'CIR-PH2-2',
    name: 'حلقة الفرقان',
    type: 'تحفيظ',
    ageGroup: 'ابتدائي',
    teacherId: 'TCH-PH2-1',
    period: 'مغرب',
    createdAt: '2026-01-01T00:00:00.000Z',
  };
  const sampleTeacher: Teacher = {
    id: 'TCH-PH2-1',
    fullName: 'الشيخ محمد العتيبي',
    name: 'الشيخ محمد العتيبي',
    idNumber: '1055667788',
    phone: '0505556677',
    receiveMessages: true,
    specialization: 'حفظ',
    status: 'active',
    registrationDate: '2026-01-01T00:00:00.000Z',
    username: 'teacher_ph2',
    role: 'teacher',
  };
  const baseStudent: Student = {
    id: 'STU-PH2-1',
    fullName: 'سعد بن معاذ',
    age: 13,
    gradeLevel: 'أول متوسط',
    language: 'العربية',
    nationality: 'سعودي',
    circleId: sampleCircle.id,
    joinCircleDate: '2026-01-04',
    circleHistory: [
      {
        id: 'CH-INIT-1',
        studentId: 'STU-PH2-1',
        circleId: sampleCircle.id,
        circleName: sampleCircle.name,
        startDate: '2026-01-04',
        reason: 'enrollment',
        createdAt: '2026-01-04T00:00:00.000Z',
      },
    ],
    idNumber: '1099112233',
    phone: '0507778899',
    guardianName: 'معاذ',
    guardianPhone: '0507778890',
    guardianRelation: 'أب',
    emergencyPhone: '0507778891',
    emergencyRelation: 'أب',
    receiveMessages: true,
    guardianReceiveMessages: true,
    status: 'active',
    enrollmentStatus: 'regular',
    registrationDate: '2026-01-04T00:00:00.000Z',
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

  // =========================================================================
  // 1. Pure Calendar Engine: Dynamic Cycle Weeks, Presets, Weekends & Holidays
  // =========================================================================
  await runTest('محرك الدورات: دعم المدد الجاهزة (6 و 12 أسبوعاً) والمخصصة وتوليد أسابيع ديناميكية تتجاوز 4 أسابيع', () => {
    const start = '2026-01-04'; // Sunday
    const end6 = computeCycleEndDateFromPreset(start, '6_weeks');
    const weeks6 = generateCycleWeeks(start, end6, []);
    assert.equal(weeks6.length, 6);
    assert.equal(weeks6[4].weekNumber, 5);
    assert.equal(weeks6[5].weekNumber, 6);

    const end12 = computeCycleEndDateFromPreset(start, '12_weeks');
    const weeks12 = generateCycleWeeks(start, end12, []);
    assert.equal(weeks12.length, 12);
    assert.equal(weeks12[11].weekNumber, 12);

    // Custom 70-day range -> 10 weeks
    const customEnd = addDaysToIsoDate(start, 69);
    const weeksCustom = generateCycleWeeks(start, customEnd, []);
    assert.equal(weeksCustom.length, 10);

    assert.equal(validateCycleDateRange('2026-02-10', '2026-02-01').valid, false);
  });

  await runTest('محرك الإجازات: استبعاد الجمعة والسبت افتراضياً وإجازات المجمع والحلقة المحددة', () => {
    const cycle: AcademicCycle = {
      id: 'CYC-TEST-1',
      name: 'دورة الفصل الأول',
      startDate: '2026-01-04',
      endDate: computeCycleEndDateFromPreset('2026-01-04', '6_weeks'),
      durationMethod: 'start_and_weeks',
      weeksCount: 6,
      durationPreset: '6_weeks',
      status: 'active',
      createdAt: '2026-01-04T00:00:00.000Z',
    };
    const holidays: HolidayEntry[] = [
      {
        id: 'HOL-COMP',
        name: 'إجازة المجمع',
        startDate: '2026-01-12',
        endDate: '2026-01-12',
        scope: 'complex',
        createdAt: '2026-01-04T00:00:00.000Z',
      },
      {
        id: 'HOL-CIR',
        name: 'إجازة حلقة الإتقان',
        startDate: '2026-02-02', // Monday in Week 5
        endDate: '2026-02-02',
        scope: 'circle',
        circleId: sampleCircle.id,
        createdAt: '2026-01-04T00:00:00.000Z',
      },
    ];

    // Friday (2026-01-09) & Saturday (2026-01-10) -> weekend
    const fridayCtx = resolveCycleWeekForDate('2026-01-09', cycle, holidays, sampleCircle.id);
    assert.equal(fridayCtx.isWorkingDay, false);
    assert.equal(fridayCtx.offReason?.includes('عطلة نهاية الأسبوع'), true);

    const satCtx = resolveCycleWeekForDate('2026-01-10', cycle, holidays, sampleCircle.id);
    assert.equal(satCtx.isWorkingDay, false);
    assert.equal(satCtx.offReason?.includes('عطلة نهاية الأسبوع'), true);

    // Complex holiday excludes working day across both circles
    const compHolC1 = resolveCycleWeekForDate('2026-01-12', cycle, holidays, sampleCircle.id);
    const compHolC2 = resolveCycleWeekForDate('2026-01-12', cycle, holidays, secondCircle.id);
    assert.equal(compHolC1.isWorkingDay, false);
    assert.equal(compHolC1.offReason, 'إجازة المجمع');
    assert.equal(compHolC2.isWorkingDay, false);
    assert.equal(compHolC2.offReason, 'إجازة المجمع');

    // Circle holiday only excludes CIR-PH2-1 in week 5, NOT CIR-PH2-2
    const cirHolC1 = resolveCycleWeekForDate('2026-02-02', cycle, holidays, sampleCircle.id);
    const cirHolC2 = resolveCycleWeekForDate('2026-02-02', cycle, holidays, secondCircle.id);
    assert.equal(cirHolC1.cycleWeekNum, 5);
    assert.equal(cirHolC1.isWorkingDay, false);
    assert.equal(cirHolC1.offReason, 'إجازة حلقة الإتقان');
    assert.equal(cirHolC2.cycleWeekNum, 5);
    assert.equal(cirHolC2.isWorkingDay, true);
    assert.equal(getActiveCycleWeekNumber('2026-02-02', cycle, holidays), 5);
  });

  // =========================================================================
  // 2. SmartTracking & Circle Membership History across 5+ Week Cycles
  // =========================================================================
  await runTest('الرصد الذكي في الأسبوع الخامس+: ربط السجل اليومي والحضور بمعرف الدورة ورقم الأسبوع', () => {
    const cycle: AcademicCycle = {
      id: 'CYC-W5-TEST',
      name: 'دورة 8 أسابيع',
      startDate: '2026-01-04',
      endDate: computeCycleEndDateFromPreset('2026-01-04', '8_weeks'),
      durationMethod: 'start_and_weeks',
      weeksCount: 8,
      durationPreset: '8_weeks',
      status: 'active',
      createdAt: '2026-01-04T00:00:00.000Z',
    };
    const week5Date = '2026-02-03'; // Tuesday in Week 5
    const ctx = resolveCycleWeekForDate(week5Date, cycle, [], sampleCircle.id);
    assert.equal(ctx.cycleWeekNum, 5);

    const memoSeg = calculateTargetSegment(78, 1, 10, 'forward');
    const cumSeg = calculateTargetSegment(78, 1, 10, 'forward');
    const reviewBlock = getBlockById('half-30-2')!;
    const weeklyTarget = calculateStudentWeeklyTarget(baseStudent, DEFAULT_TRACKING_SETTINGS);

    const approved = buildApprovedSessionPayload({
      student: baseStudent,
      studentPlan: baseStudent.smartPlan!,
      selectedDateIso: week5Date,
      selectedWeekNum: ctx.cycleWeekNum!,
      cycleId: cycle.id,
      cycleWeekNum: ctx.cycleWeekNum!,
      year: 1447,
      month: 7,
      attendanceStatus: 'present',
      isMemEnabled: true,
      isCumEnabled: false,
      isRevEnabled: false,
      memApproved: true,
      cumApproved: false,
      reviewApproved: false,
      memMistakes: 1,
      cumMistakes: 0,
      revMistakes: 0,
      memRating: 'excellent',
      forceCloseGap: false,
      currentMemorizationSegment: memoSeg,
      currentCumulativeSegment: cumSeg,
      plannedMemorizationSegment: memoSeg,
      plannedCumulativeSegment: cumSeg,
      currentReviewBlock: reviewBlock,
      plannedReviewBlock: reviewBlock,
      selectedReviewBlockId: reviewBlock.id,
      availableReviewBlocks: [reviewBlock],
      weeklyTarget,
    });

    const recordW5 = approved.updatedStudent.dailyProgressRecords?.find((r) => r.date === week5Date);
    assert.ok(recordW5);
    assert.equal(recordW5.cycleId, cycle.id);
    assert.equal(recordW5.cycleWeekNum, 5);

    const edited = buildEditedSessionPayload({
      student: approved.updatedStudent,
      studentPlan: approved.updatedStudent.smartPlan!,
      recordForSelectedDate: recordW5,
      selectedDateIso: week5Date,
      selectedWeekNum: ctx.cycleWeekNum!,
      cycleId: cycle.id,
      cycleWeekNum: ctx.cycleWeekNum!,
      year: 1447,
      month: 7,
      attendanceStatus: 'late',
      isMemEnabled: true,
      isCumEnabled: false,
      isRevEnabled: false,
      memApproved: true,
      cumApproved: false,
      reviewApproved: false,
      memMistakes: 0,
      cumMistakes: 0,
      revMistakes: 0,
      memRating: 'excellent',
      currentMemorizationSegment: memoSeg,
      currentCumulativeSegment: cumSeg,
      plannedMemorizationSegment: memoSeg,
      plannedCumulativeSegment: cumSeg,
      currentReviewBlock: reviewBlock,
      plannedReviewBlock: reviewBlock,
    });
    const editedW5 = edited.updatedStudent.dailyProgressRecords?.find((r) => r.date === week5Date);
    assert.equal(editedW5?.cycleId, cycle.id);
    assert.equal(editedW5?.cycleWeekNum, 5);

    const autoAtt = buildAutoAttendanceRecord(
      [],
      baseStudent.id,
      week5Date,
      'present',
      1447,
      7,
      new Date().toISOString(),
      { cycleId: cycle.id, cycleWeekNum: ctx.cycleWeekNum! },
    );
    assert.equal(autoAtt.newAttRecord.cycleId, cycle.id);
    assert.equal(autoAtt.newAttRecord.cycleWeekNum, 5);
  });

  await runTest('تاريخ انضمام وتاريخ حلقات الطالب: تتبع الانتقال عبر الفترات دون فقد السجل السابق', () => {
    const patch1 = recordStudentCircleMembershipChange(baseStudent, secondCircle.id, {
      previousCircleName: sampleCircle.name,
      nextCircleName: secondCircle.name,
      nextPeriod: secondCircle.period,
      changeDate: '2026-01-20',
      reason: 'transfer',
    });
    const transferred: Student = { ...baseStudent, ...patch1 };

    assert.equal(transferred.circleId, secondCircle.id);
    assert.equal(transferred.joinCircleDate, '2026-01-20');
    assert.equal(transferred.circleHistory?.length, 2);
    assert.equal(transferred.circleHistory?.[0].endDate, '2026-01-19');
    assert.equal(transferred.circleHistory?.[1].startDate, '2026-01-20');
    assert.equal(resolveStudentCircleAtDate(transferred, '2026-01-10'), sampleCircle.id);
    assert.equal(resolveStudentCircleAtDate(transferred, '2026-01-20'), secondCircle.id);
    assert.equal(resolveStudentCircleAtDate(transferred, '2026-01-25'), secondCircle.id);
  });

  // =========================================================================
  // 3. Server API Integration, RBAC, Non-Destructive Closing & Snapshots
  // =========================================================================
  const { httpServer, io } = createTahbeerServerApp();
  await new Promise<void>((resolve) => httpServer.listen(0, '127.0.0.1', () => resolve()));
  const address = httpServer.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}`;

  let createdArchive: MonthArchive | null = null;

  try {
    await runTest('خادم الدورات API: المصادقة، منع المعلم (403)، التحقق من المدخلات، والإجازات', async () => {
      const adminLogin = await requestJson(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { username: 'admin', password: '1234' },
      });
      assert.equal(adminLogin.status, 200);
      const adminHeaders = { Authorization: `Bearer ${adminLogin.data.token}` };

      // Create teacher account to verify RBAC enforcement
      const createTeacherRes = await requestJson(baseUrl, '/api/admin/users/create', {
        method: 'POST',
        headers: adminHeaders,
        body: {
          teacherId: sampleTeacher.id,
          username: 'teacher_ph2',
          email: 'teacher_ph2@example.com',
          password: 'pass1234',
          role: 'teacher',
        },
      });
      assert.equal(createTeacherRes.status, 200);

      const teacherLogin = await requestJson(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { username: 'teacher_ph2', password: 'pass1234' },
      });
      assert.equal(teacherLogin.status, 200);
      const teacherHeaders = { Authorization: `Bearer ${teacherLogin.data.token}` };

      // Teacher blocked from creating/updating/closing cycles or holidays
      const teacherCreateRes = await requestJson(baseUrl, '/api/cycles', {
        method: 'POST',
        headers: teacherHeaders,
        body: { name: 'محاولة غير مصرح بها', startDate: '2026-01-04', durationPreset: '4_weeks' },
      });
      assert.equal(teacherCreateRes.status, 403);

      const teacherHolidayRes = await requestJson(baseUrl, '/api/holidays', {
        method: 'POST',
        headers: teacherHeaders,
        body: { name: 'إجازة', startDate: '2026-01-12', scope: 'complex' },
      });
      assert.equal(teacherHolidayRes.status, 403);

      // Admin invalid date range returns 400
      const invalidDateRes = await requestJson(baseUrl, '/api/cycles', {
        method: 'POST',
        headers: adminHeaders,
        body: {
          name: 'دورة غير صالحة',
          startDate: '2026-02-15',
          endDate: '2026-02-01',
          durationPreset: 'custom',
        },
      });
      assert.equal(invalidDateRes.status, 400);

      // Admin creates a 6-week independent cycle
      const createCycleRes = await requestJson(baseUrl, '/api/cycles', {
        method: 'POST',
        headers: adminHeaders,
        body: {
          id: 'CYC-LIVE-1',
          name: 'دورة التحفيظ المكثفة',
          startDate: '2026-01-04',
          durationPreset: '6_weeks',
        },
      });
      assert.equal(createCycleRes.status, 201);
      assert.equal(createCycleRes.data?.activeCycle?.id, 'CYC-LIVE-1');
      assert.equal(createCycleRes.data?.activeCycleWeeks?.length, 6);

      // Duplicate active cycle without replaceActive -> 409
      const dupRes = await requestJson(baseUrl, '/api/cycles', {
        method: 'POST',
        headers: adminHeaders,
        body: { name: 'دورة ثانية', startDate: '2026-02-01', durationPreset: '4_weeks' },
      });
      assert.equal(dupRes.status, 409);

      // Add complex holiday & circle holiday, then test DELETE holiday
      const hol1 = await requestJson(baseUrl, '/api/holidays', {
        method: 'POST',
        headers: adminHeaders,
        body: { name: 'إجازة اليوم الوطني', startDate: '2026-01-14', endDate: '2026-01-14', scope: 'complex' },
      });
      assert.equal(hol1.status, 201);

      const holTemp = await requestJson(baseUrl, '/api/holidays', {
        method: 'POST',
        headers: adminHeaders,
        body: {
          name: 'إجازة مؤقتة',
          startDate: '2026-01-19',
          scope: 'circle',
          circleId: sampleCircle.id,
        },
      });
      assert.equal(holTemp.status, 201);
      const delHolRes = await requestJson(baseUrl, `/api/holidays/${holTemp.data.holiday.id}`, {
        method: 'DELETE',
        headers: adminHeaders,
      });
      assert.equal(delHolRes.status, 200);
      assert.equal(delHolRes.data.holidays.length, 1);

      // Seed live circles, teachers, students, attendance & close cycle safely
      const studentWithProgress: Student = {
        ...baseStudent,
        dailyProgressRecords: [
          {
            id: 'DPR-LIVE-W5',
            studentId: baseStudent.id,
            date: '2026-02-03',
            trackingYear: 1447,
            trackingMonth: 7,
            trackingMode: 'smart',
            schemaVersion: 2,
            cycleId: 'CYC-LIVE-1',
            cycleWeekNum: 5,
            attendanceStatus: 'present',
            memorizationPages: 1,
            cumulativePages: 0,
            reviewPages: 0,
            totalPages: 1,
            memorizationDetails: {
              fromSurah: 78,
              fromAyah: 1,
              toSurah: 78,
              toAyah: 15,
              linesCount: 15,
              displayText: 'النبأ 1 - 15',
            },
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
                enabled: false,
                approved: false,
                targetLines: 0,
                targetPages: 0,
                completedLines: 0,
                completedPages: 0,
                mistakes: null,
              },
              review: {
                enabled: false,
                approved: false,
                targetLines: 0,
                targetPages: 0,
                completedLines: 0,
                completedPages: 0,
                mistakes: null,
              },
            },
            mistakesCount: 0,
            memorizationMistakes: 0,
            isApproved: true,
            createdAt: '2026-02-03T10:00:00.000Z',
          },
        ],
      };

      const liveAttendance: AttendanceRecord[] = [
        {
          id: 'ATT-LIVE-1',
          studentId: studentWithProgress.id,
          date: '2026-02-03',
          status: 'present',
          cycleId: 'CYC-LIVE-1',
          cycleWeekNum: 5,
        },
      ];

      await requestJson(baseUrl, '/api/data/circles', {
        method: 'POST',
        headers: adminHeaders,
        body: [sampleCircle, secondCircle],
      });
      await requestJson(baseUrl, '/api/data/teachers', {
        method: 'POST',
        headers: adminHeaders,
        body: [sampleTeacher],
      });
      await requestJson(baseUrl, '/api/data/students', {
        method: 'POST',
        headers: adminHeaders,
        body: [studentWithProgress],
      });
      await requestJson(baseUrl, '/api/data/attendance', {
        method: 'POST',
        headers: adminHeaders,
        body: liveAttendance,
      });

      const closeRes = await requestJson(baseUrl, '/api/cycles/CYC-LIVE-1/close', {
        method: 'POST',
        headers: adminHeaders,
        body: {
          archiveName: 'أرشيف دورة التحفيظ المكثفة',
          nextCycle: {
            name: 'الدورة الجديدة (10 أسابيع)',
            startDate: '2026-02-15',
            durationPreset: 'custom',
            endDate: addDaysToIsoDate('2026-02-15', 69),
          },
        },
      });
      assert.equal(closeRes.status, 200);
      assert.equal(closeRes.data?.success, true);
      assert.equal(closeRes.data?.closedCycle?.status, 'closed');
      assert.ok(String(closeRes.data?.safetySnapshotId || '').startsWith('SNAP-PREARCHIVE-'));
      assert.equal(closeRes.data?.archive?.archiveType, 'cycle');
      assert.equal(closeRes.data?.archive?.weeksSnapshot?.length, 6);
      assert.equal(closeRes.data?.archive?.holidaysSnapshot?.length, 1);
      assert.equal(closeRes.data?.nextCycle?.name, 'الدورة الجديدة (10 أسابيع)');
      assert.equal(closeRes.data?.activeCycle?.id, closeRes.data?.nextCycle?.id);
      createdArchive = closeRes.data.archive as MonthArchive;

      // Active next cycle allows updating durationMethod & weeksCount via PATCH
      const nextCycleId = closeRes.data.activeCycle.id;
      const updateNextCycleRes = await requestJson(baseUrl, `/api/cycles/${nextCycleId}`, {
        method: 'PATCH',
        headers: adminHeaders,
        body: {
          name: 'الدورة الثانية المعدلة',
          durationMethod: 'start_and_weeks',
          weeksCount: 8,
        },
      });
      assert.equal(updateNextCycleRes.status, 200);
      assert.equal(updateNextCycleRes.data?.cycle?.weeksCount, 8);
      assert.equal(updateNextCycleRes.data?.activeCycleWeeks?.length, 8);
      assert.equal(updateNextCycleRes.data?.cycle?.endDate, computeCycleEndDateFromWeeks('2026-02-15', 8));

      // Closed cycle must reject PATCH (403)
      const editClosedRes = await requestJson(baseUrl, '/api/cycles/CYC-LIVE-1', {
        method: 'PATCH',
        headers: adminHeaders,
        body: { name: 'تعديل مرفوض' },
      });
      assert.equal(editClosedRes.status, 403);

      // Non-destructive verification: live students, dailyProgressRecords, circleHistory, attendance remain intact!
      const liveStudentsAfter = await requestJson(baseUrl, '/api/data/students', { headers: adminHeaders });
      assert.equal(liveStudentsAfter.status, 200);
      assert.equal(liveStudentsAfter.data.length, 1);
      assert.equal(liveStudentsAfter.data[0].dailyProgressRecords.length, 1);
      assert.equal(liveStudentsAfter.data[0].circleHistory.length, 1);

      const liveAttendanceAfter = await requestJson(baseUrl, '/api/data/attendance', { headers: adminHeaders });
      assert.equal(liveAttendanceAfter.status, 200);
      assert.equal(liveAttendanceAfter.data.length, 1);

      // Verify serverCyclesInitialized / serverHolidaysInitialized and self-heal via PATCH /api/data/cycles
      const cyclesCheckInitialized = await requestJson(baseUrl, '/api/cycles', { headers: adminHeaders });
      assert.equal(cyclesCheckInitialized.status, 200);
      assert.equal(cyclesCheckInitialized.data?.serverCyclesInitialized, true);
      assert.equal(cyclesCheckInitialized.data?.serverHolidaysInitialized, true);

      // Simulate ephemeral container restart wiping cycles.json from disk
      const isolatedCyclesFile = path.join(isolatedTestDir, 'app_data', 'cycles.json');
      const savedCyclesRaw = fs.readFileSync(isolatedCyclesFile, 'utf8');
      fs.rmSync(isolatedCyclesFile, { force: true });

      const uninitializedCheck = await requestJson(baseUrl, '/api/cycles', { headers: adminHeaders });
      assert.equal(uninitializedCheck.status, 200);
      assert.equal(uninitializedCheck.data?.serverCyclesInitialized, false);

      // Self-heal via PATCH /api/data/cycles restores cached cycles and sets serverCyclesInitialized = true
      const cachedCyclesToRestore = JSON.parse(savedCyclesRaw);
      const patchCyclesRes = await requestJson(baseUrl, '/api/data/cycles', {
        method: 'PATCH',
        headers: adminHeaders,
        body: { upserts: cachedCyclesToRestore, deletes: [] },
      });
      assert.equal(patchCyclesRes.status, 200);

      const healedCheck = await requestJson(baseUrl, '/api/cycles', { headers: adminHeaders });
      assert.equal(healedCheck.status, 200);
      assert.equal(healedCheck.data?.serverCyclesInitialized, true);
      assert.equal(healedCheck.data?.activeCycle?.id, nextCycleId);
    });

    // =========================================================================
    // 4. Archive Review Projection & Backwards Compatibility
    // =========================================================================
    await runTest('استخراج عرض الأرشيف (resolveArchiveViewProjection): دعم أرشيفات الدورات والأرشيفات القديمة', () => {
      assert.ok(createdArchive, 'تم إنشاء أرشيف الدورة');
      const cycleProjection = resolveArchiveViewProjection(createdArchive!, [sampleCircle], [sampleTeacher]);
      assert.equal(cycleProjection.isLegacyArchive, false);
      assert.equal(cycleProjection.cycle?.id, 'CYC-LIVE-1');
      assert.equal(cycleProjection.weeks.length, 6);
      assert.equal(cycleProjection.holidays.length, 1);
      assert.equal(cycleProjection.students.length, 1);
      assert.equal(cycleProjection.attendanceRecords.length, 1);

      const legacyArchive: MonthArchive = {
        id: 'ARC-LEGACY-1',
        name: 'أرشيف رمضان 1447',
        timestamp: '2026-03-01T00:00:00.000Z',
        trackingYear: 1447,
        trackingMonth: 8,
        studentsSnapshot: [baseStudent],
        attendanceSnapshot: [],
      };
      const legacyProjection = resolveArchiveViewProjection(legacyArchive, [sampleCircle], [sampleTeacher]);
      assert.equal(legacyProjection.isLegacyArchive, true);
      assert.equal(legacyProjection.cycle, null);
      assert.equal(legacyProjection.weeks.length, 0);
      assert.equal(legacyProjection.circles.length, 1);
      assert.equal(legacyProjection.teachers.length, 1);
    });

    // =========================================================================
    // 5. SSR Component Rendering Checks
    // =========================================================================
    await runTest('SSR: التحقق من ArchiveModeBanner و CyclesManagementView و ArchivesView و SmartTrackingSession', () => {
      assert.ok(createdArchive);

      const bannerHtml = renderToStaticMarkup(
        React.createElement(ArchiveModeBanner, {
          archive: createdArchive!,
          onExitArchiveMode: () => {},
        }),
      );
      assert.equal(bannerHtml.includes('أنت الآن في وضع استعراض الأرشيف التاريخي (للقراءة فقط)'), true);
      assert.equal(bannerHtml.includes('العودة للدورة الحالية'), true);
      assert.equal(bannerHtml.includes('exit-archive-mode-btn'), true);

      const cyclesWeeks = generateCycleWeeks(
        createdArchive!.startDate!,
        createdArchive!.endDate!,
        createdArchive!.holidaysSnapshot || [],
      );
      const cyclesViewHtml = renderToStaticMarkup(
        React.createElement(CyclesManagementView, {
          activeCycle: createdArchive!.cycleSnapshot || null,
          closedCycles: [createdArchive!.cycleSnapshot!],
          activeCycleWeeks: cyclesWeeks,
          holidays: createdArchive!.holidaysSnapshot || [],
          circles: [sampleCircle],
          archives: [createdArchive!],
          isReadOnlyArchive: true,
          activeUserRole: 'admin',
          onCreateCycle: async () => ({ ok: true }),
          onUpdateCycle: async () => ({ ok: true }),
          onAddHoliday: async () => ({ ok: true }),
          onDeleteHoliday: async () => ({ ok: true }),
          onEnterArchiveMode: () => {},
        }),
      );
      assert.equal(cyclesViewHtml.includes('6 أسابيع'), true);
      assert.equal(cyclesViewHtml.includes('إجازة اليوم الوطني'), true);
      assert.equal(cyclesViewHtml.includes('الجمعة والسبت إجازة افتراضية'), true);
      assert.equal(cyclesViewHtml.includes('disabled=""'), true);
      assert.equal(cyclesViewHtml.includes('open-close-cycle-btn'), false);

      const archivesHtml = renderToStaticMarkup(
        React.createElement(ArchivesView, {
          archives: [createdArchive!],
          onRename: () => {},
          onDelete: () => {},
          circles: [sampleCircle],
          teachers: [sampleTeacher],
          activeUserRole: 'admin',
          onEnterArchiveMode: () => {},
          isArchiveMode: false,
        }),
      );
      assert.equal(archivesHtml.includes('أرشيف دورة التحفيظ المكثفة'), true);
      assert.equal(archivesHtml.includes('استعراض الدورة في النظام'), true);

      const smartTrackingHtml = renderToStaticMarkup(
        React.createElement(
          CircleSettingsProvider,
          null,
          React.createElement(SmartTrackingSession, {
            student: baseStudent,
            onUpdateStudent: () => {},
            onBack: () => {},
            year: 1447,
            month: 7,
            targetWeek: 5,
            activeCycle: createdArchive!.cycleSnapshot || null,
            holidays: createdArchive!.holidaysSnapshot || [],
            isReadOnlyArchive: true,
          }),
        ),
      );
      assert.equal(smartTrackingHtml.includes('سعد بن معاذ'), true);
    });

    // =========================================================================
    // 6. Extensible Duration Method, Actual-Year Ordering, Settings & Statistics
    // =========================================================================
    await runTest('طريقة المدة القابلة للتوسع (start_and_weeks) والترتيب الفعلي من الأقدم للأحدث ومحرك الأرشيف', () => {
      const start = '2026-03-01';
      assert.equal(computeCycleEndDateFromWeeks(start, 2), '2026-03-14');
      assert.equal(computeCycleEndDateFromWeeks(start, 4), '2026-03-28');
      assert.equal(computeCycleEndDateFromWeeks(start, 6), '2026-04-11');
      assert.equal(
        resolveCycleEndDate({ startDate: start, durationMethod: 'start_and_weeks', weeksCount: 8 }),
        '2026-04-25',
      );

      const c1 = createAcademicCycleRecord({
        id: 'CYC-ORDER-1',
        name: 'الدورة الأولى',
        startDate: '2026-05-03',
        durationMethod: 'start_and_weeks',
        weeksCount: 4,
        now: new Date('2026-02-01T08:00:00.000Z'),
      });
      const c2 = createAcademicCycleRecord({
        id: 'CYC-ORDER-2',
        name: 'الدورة الثانية',
        startDate: '2026-03-01',
        durationMethod: 'start_and_weeks',
        weeksCount: 6,
        now: new Date('2026-03-01T08:00:00.000Z'),
      });
      assert.equal(getCycleWeeksCount(c1), 4);
      assert.equal(getCycleWeeksCount(c2), 6);
      assert.equal(getCycleActualYear(c1), 2026);
      assert.equal(getArchiveActualYear(createdArchive!), 2026);

      // Older createdAt comes first even if startDate is later
      const ordered = sortCyclesOldestFirst([c2, c1]);
      assert.equal(ordered[0].id, 'CYC-ORDER-1');
      assert.equal(ordered[1].id, 'CYC-ORDER-2');

      const sortedArcs = sortArchivesOldestFirst([
        {
          ...createdArchive!,
          id: 'ARC-B',
          startDate: '2099-04-01',
          timestamp: '2099-04-01T00:00:00.000Z',
          cycleSnapshot: {
            ...createdArchive!.cycleSnapshot!,
            createdAt: '2099-04-01T00:00:00.000Z',
          },
        },
        createdArchive!,
      ]);
      assert.equal(sortedArcs[0].id, createdArchive!.id);
      assert.equal(sortedArcs[1].id, 'ARC-B');

      // Cohort summary on cycle archive uses 6-week multi-week scoring
      assert.ok(createdArchive);
      const cycleCohort = calculateUnifiedMonthCohortSummary({
        year: 1447,
        month: 7,
        archive: createdArchive!,
      });
      assert.equal(cycleCohort.totalStudentsCount, 1);
      assert.equal(cycleCohort.memAmount > 0, true);
    });

    await runTest('SSR: واجهة الإعدادات العامة للدورات (بدون دورة نشطة / بدورة نشطة) وإحصاءات الدورات', () => {
      const dummyIdentity = {
        localLandingSettings: { stats: {} },
        setLocalLandingSettings: () => {},
        isLandingSettingsOpen: false,
        setIsLandingSettingsOpen: () => {},
        handleSaveLandingSettings: async () => {},
        localAcademicStartDate: '2026-01-04',
        setLocalAcademicStartDate: () => {},
        localTrackingMonth: 7,
        setLocalTrackingMonth: () => {},
        localTrackingYear: 1447,
        setLocalTrackingYear: () => {},
        isSavingAcademic: false,
        handleSaveAcademicSettings: async () => {},
        previewWeeks: [],
        currentActiveWeekPreview: 1,
        logoFileInputRef: { current: null },
        isUploadingLogo: false,
        handleLogoFileUpload: async () => {},
        handleDropLogoFile: async () => {},
        handleRemoveLogo: () => {},
      };

      const noCycleHtml = renderToStaticMarkup(
        React.createElement(GeneralIdentityTab, {
          siteName: 'مجمع تحبير',
          setSiteName: () => {},
          siteLogo: '',
          setSiteLogo: () => {},
          identity: dummyIdentity,
          showSuccess: () => {},
          showError: () => {},
          activeCycle: null,
          activeCycleWeeks: [],
          holidays: [],
          onCreateCycle: async () => ({ ok: true }),
          onUpdateCycle: async () => ({ ok: true }),
        }),
      );
      assert.equal(noCycleHtml.includes('لا توجد دورة نشطة حالياً'), true);
      assert.equal(noCycleHtml.includes('انقر لإنشاء دورة'), true);

      const liveCycle = createAcademicCycleRecord({
        id: 'CYC-GEN-ACTIVE',
        name: 'الدورة الأولى',
        startDate: '2026-01-04',
        durationMethod: 'start_and_weeks',
        weeksCount: 6,
        now: new Date('2026-01-04T00:00:00.000Z'),
      });
      const liveWeeks = generateCycleWeeks(liveCycle.startDate, liveCycle.endDate, []);
      const withCycleHtml = renderToStaticMarkup(
        React.createElement(GeneralIdentityTab, {
          siteName: 'مجمع تحبير',
          setSiteName: () => {},
          siteLogo: '',
          setSiteLogo: () => {},
          identity: dummyIdentity,
          showSuccess: () => {},
          showError: () => {},
          activeCycle: liveCycle,
          activeCycleWeeks: liveWeeks,
          holidays: [],
          onCreateCycle: async () => ({ ok: true }),
          onUpdateCycle: async () => ({ ok: true }),
        }),
      );
      assert.equal(withCycleHtml.includes('الدورة الأولى'), true);
      assert.equal(withCycleHtml.includes('الأسبوع الحالي الآن'), true);
      assert.equal(withCycleHtml.includes('تعديل الدورة'), true);

      const statsHtml = renderToStaticMarkup(
        React.createElement(
          CircleSettingsProvider,
          null,
          React.createElement(StatisticsView, {
            students: [baseStudent],
            circles: [sampleCircle],
            teachers: [sampleTeacher],
            attendanceRecords: [],
            teacherRecords: [],
            archives: [createdArchive!],
            period: 'month',
            setPeriod: () => {},
            onStudentClick: () => {},
            calculateStudentStats: () => ({
              overall: 95,
              attendanceScore: 100,
              behaviorScore: 100,
              totalMemAmount: 5,
              totalMemTarget: 5,
              totalCumAmount: 5,
              totalCumTarget: 5,
              totalRevAmount: 10,
              totalRevTarget: 10,
              totalMistakes: 0,
              presentDays: 4,
              lateDays: 0,
              absentDays: 0,
              excusedDays: 0,
            }),
            cycles: [liveCycle],
            activeCycle: liveCycle,
            holidays: [],
          }),
        ),
      );
      assert.equal(statsHtml.includes('عام 2026'), true);
      assert.equal(statsHtml.includes('الدورة الأولى'), true);
      assert.equal(statsHtml.includes('إحصاء الدورة'), true);
    });

    await runTest('ترحيل الأرشيفات الشهرية القديمة إلى دورات مغلقة بدقة التواريخ وعدم التكرار (Idempotency) وواجهة الدورات', () => {
      const legacyArchive: MonthArchive = {
        id: 'ARC-1448-4',
        name: 'شهر جمادى الأولى 1448 هـ',
        timestamp: '2026-11-18T10:35:11.496Z',
        trackingYear: 1448,
        trackingMonth: 4,
        startDate: '2026-11-01',
        studentsSnapshot: [
          {
            ...baseStudent,
            dailyProgressRecords: [
              {
                id: 'PR-OLD-SEP',
                studentId: baseStudent.id,
                date: '2026-09-05',
                trackingYear: 1448,
                trackingMonth: 2,
                trackingMode: 'smart',
                memorizationPages: 1,
                cumulativePages: 0,
                reviewPages: 0,
                totalPages: 1,
                mistakesCount: 0,
                createdAt: '2026-09-05T00:00:00.000Z',
              },
              {
                id: 'PR-NOV-17',
                studentId: baseStudent.id,
                date: '2026-11-17',
                trackingYear: 1448,
                trackingMonth: 4,
                trackingMode: 'smart',
                memorizationPages: 1.5,
                cumulativePages: 1,
                reviewPages: 2,
                totalPages: 4.5,
                mistakesCount: 0,
                createdAt: '2026-11-17T00:00:00.000Z',
              },
            ],
          },
        ],
        attendanceSnapshot: [
          { id: 'ATT-L1', studentId: baseStudent.id, date: '2026-11-01', status: 'present' },
          { id: 'ATT-L2', studentId: baseStudent.id, date: '2026-11-17', status: 'present' },
        ],
        circlesSnapshot: [sampleCircle],
        teachersSnapshot: [sampleTeacher],
      };

      const inferred = inferLegacyArchiveDateRange(legacyArchive);
      assert.equal(inferred.startDate, '2026-11-01');
      assert.equal(inferred.endDate, '2026-11-17');

      const mig1 = migrateLegacyArchivesAndCycles({
        archives: [legacyArchive],
        cycles: [],
        now: new Date('2026-12-01T00:00:00.000Z'),
      });
      assert.equal(mig1.changed, true);
      assert.equal(mig1.migratedCount, 1);
      assert.equal(mig1.archives.length, 1);
      assert.equal(mig1.cycles.length, 1);
      assert.equal(mig1.archives[0].archiveType, 'cycle');
      assert.equal(mig1.archives[0].startDate, '2026-11-01');
      assert.equal(mig1.archives[0].endDate, '2026-11-17');
      assert.equal(mig1.archives[0].weeksSnapshot?.length, 3);
      assert.equal(mig1.cycles[0].status, 'closed');
      assert.equal(mig1.cycles[0].archiveId, 'ARC-1448-4');
      assert.equal(mig1.cycles[0].name, 'شهر جمادى الأولى 1448 هـ');
      assert.equal(mig1.archives[0].studentsSnapshot[0].dailyProgressRecords?.length, 2);

      // Idempotency check
      const mig2 = migrateLegacyArchivesAndCycles({
        archives: mig1.archives,
        cycles: mig1.cycles,
      });
      assert.equal(mig2.changed, false);
      assert.equal(mig2.migratedCount, 0);

      // Isolated server directory migration check
      const legacyServerDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tahbeer-legacy-mig-'));
      const legacyAppDataDir = path.join(legacyServerDir, 'app_data');
      fs.mkdirSync(legacyAppDataDir, { recursive: true });
      const prevDataDir = process.env.TAHBEER_DATA_DIR;
      try {
        process.env.TAHBEER_DATA_DIR = legacyServerDir;
        fs.writeFileSync(path.join(legacyAppDataDir, 'archives.json'), JSON.stringify([legacyArchive]), 'utf8');
        const srvMig1 = ensureLegacyArchivesMigratedOnServer();
        assert.equal(srvMig1.changed, true);
        assert.equal(srvMig1.migratedCount, 1);
        assert.equal(fs.existsSync(path.join(legacyAppDataDir, 'cycles.json')), true);
        const srvMig2 = ensureLegacyArchivesMigratedOnServer();
        assert.equal(srvMig2.changed, false);
      } finally {
        process.env.TAHBEER_DATA_DIR = prevDataDir;
        fs.rmSync(legacyServerDir, { recursive: true, force: true });
      }

      // StatisticsView SSR directly with legacy archive (no cycles prop)
      const legacyStatsHtml = renderToStaticMarkup(
        React.createElement(
          CircleSettingsProvider,
          null,
          React.createElement(StatisticsView, {
            students: [baseStudent],
            circles: [sampleCircle],
            teachers: [sampleTeacher],
            attendanceRecords: [],
            teacherRecords: [],
            archives: [legacyArchive],
            period: 'month',
            setPeriod: () => {},
            onStudentClick: () => {},
            activeTrackingMonth: 5,
            activeTrackingYear: 1448,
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
      assert.equal(legacyStatsHtml.includes('إحصاء شهري'), false);
      assert.equal(legacyStatsHtml.includes('جمادى الآخرة'), false);

      // AppHeader SSR with no active cycle must not show Hijri-month week fallback
      const headerNoCycleHtml = renderToStaticMarkup(
        React.createElement(AppHeader, {
          hideOnMobile: false,
          currentView: 'statistics',
          selectedCircle: null,
          activeUser: { id: 'admin', name: 'المدير', role: 'supervisor' },
          teachers: [sampleTeacher],
          systemHijriDate: { day: 25, monthName: 'جمادى الآخرة', year: 1448 },
          academicMonthStartDate: '2026-11-01',
          activeTrackingYear: 1448,
          activeTrackingMonth: 5,
          globalPeriodFilter: 'all',
          setGlobalPeriodFilter: () => {},
          liteMode: false,
          toggleLiteMode: () => {},
          syncSuccessMsg: null,
          syncError: null,
          isPushing: false,
          isPulling: false,
          onPushToCloud: () => {},
          onPullFromCloud: () => {},
          onOpenMobileMenu: () => {},
          onOpenAddTeacher: () => {},
          onOpenCloseMonth: () => {},
          onOpenAddCircle: () => {},
          onOpenCsvImport: () => {},
          onOpenAddStudent: () => {},
          activeCycle: null,
          activeCycleWeeks: [],
        }),
      );
      assert.equal(headerNoCycleHtml.includes('لا توجد دورة نشطة'), true);
      assert.equal(headerNoCycleHtml.includes('أسبوع 1'), false);

      // StudentDetailFullView Evaluation Tab SSR: 6-week cycle + unified engine parity
      const sixWeekCycle = createAcademicCycleRecord({
        id: 'CYC-6W-EVAL',
        name: 'الدورة المكثفة 6 أسابيع',
        startDate: '2026-10-04',
        durationMethod: 'start_and_weeks',
        weeksCount: 6,
        holidays: [
          {
            id: 'HOL-6W-C',
            name: 'إجازة الحلقة في الأسبوع الثاني',
            startDate: '2026-10-12',
            endDate: '2026-10-12',
            scope: 'circle',
            circleId: sampleCircle.id,
            createdAt: '2026-10-01T00:00:00.000Z',
          },
        ],
      });
      const evalWeeks = generateCycleWeeks(
        sixWeekCycle.startDate,
        sixWeekCycle.endDate,
        sixWeekCycle.holidays || [],
        sampleCircle.id,
      );
      assert.equal(evalWeeks.length, 6);

      const evalStudent: Student = {
        ...baseStudent,
        id: 'STU-EVAL-6W',
        joinCircleDate: '2026-10-05',
        smartPlan: {
          assignedTrack: 'custom',
          currentSurah: 78,
          currentAyah: 1,
          targetLinesPerDay: 15,
          enableMemorization: true,
          enableCumulative: true,
          enableReview: true,
          customTarget: {
            isCustom: true,
            targetLinesPerDay: 15,
            dailyReviewPages: 2,
            weeklyMemorizationPages: 5,
            weeklyReviewPages: 10,
          },
        },
        behaviorNotes: [
          {
            id: 'BN-6W-1',
            date: '2026-11-02',
            title: 'تأخر انضباطي',
            description: 'خصم تجريبي في الأسبوع الخامس',
            pointsDeducted: 5,
            type: 'negative',
          },
        ],
        dailyProgressRecords: [
          {
            id: 'PR-EVAL-W1',
            studentId: 'STU-EVAL-6W',
            date: '2026-10-05',
            trackingYear: 2026,
            trackingMonth: 10,
            trackingMode: 'smart',
            memorizationPages: 1,
            cumulativePages: 1,
            reviewPages: 2,
            totalPages: 4,
            mistakesCount: 1,
            memorizationMistakes: 1,
            cumulativeMistakes: 0,
            reviewMistakes: 0,
            isApproved: true,
          } as any,
          {
            id: 'PR-EVAL-W5',
            studentId: 'STU-EVAL-6W',
            date: '2026-11-02',
            trackingYear: 2026,
            trackingMonth: 11,
            trackingMode: 'smart',
            memorizationPages: 1,
            cumulativePages: 1,
            reviewPages: 1,
            totalPages: 3,
            mistakesCount: 2,
            memorizationMistakes: 0,
            cumulativeMistakes: 2,
            reviewMistakes: 0,
            isApproved: true,
          } as any,
        ],
      };

      const evalAttendance: AttendanceRecord[] = [
        { id: 'ATT-EVAL-1', studentId: 'STU-EVAL-6W', date: '2026-10-05', status: 'present' },
        { id: 'ATT-EVAL-2', studentId: 'STU-EVAL-6W', date: '2026-11-02', status: 'late' },
      ];

      const expectedSummary = evaluateStudentUnifiedPeriod(
        {
          attendanceRecords: evalAttendance,
          holidays: sixWeekCycle.holidays,
          globalCircleSettings: DEFAULT_TRACKING_SETTINGS,
        },
        evalStudent,
        {
          period: 'month',
          cycle: sixWeekCycle,
          cycleWeeks: evalWeeks,
          holidays: sixWeekCycle.holidays,
        },
      );
      const expectedWeek5 = evaluateStudentUnifiedPeriod(
        {
          attendanceRecords: evalAttendance,
          holidays: sixWeekCycle.holidays,
          globalCircleSettings: DEFAULT_TRACKING_SETTINGS,
        },
        evalStudent,
        {
          period: 'week',
          week: 5,
          cycle: sixWeekCycle,
          cycleWeeks: evalWeeks,
          holidays: sixWeekCycle.holidays,
        },
      );

      const evaluationTabHtml = renderToStaticMarkup(
        React.createElement(
          CircleSettingsProvider,
          null,
          React.createElement(StudentDetailFullView, {
            student: evalStudent,
            students: [evalStudent],
            records: evalAttendance,
            circles: [sampleCircle],
            teachers: [sampleTeacher],
            markAttendance: () => {},
            onBack: () => {},
            initialTab: 'evaluation',
            activeCycle: sixWeekCycle,
            holidays: sixWeekCycle.holidays,
            cycleWeeks: evalWeeks,
          }),
        ),
      );

      assert.equal(evaluationTabHtml.includes('النسبة المعتمدة للدورة'), true);
      assert.equal(evaluationTabHtml.includes('النسبة الشهرية المعتمدة'), false);
      assert.equal(evaluationTabHtml.includes('6 أسابيع أكاديمية'), true);
      for (let wk = 1; wk <= 6; wk++) {
        assert.equal(evaluationTabHtml.includes(`الأسبوع ${wk}`), true);
      }
      assert.equal(evaluationTabHtml.includes(`${expectedSummary.overall}%`), true);
      assert.equal(evaluationTabHtml.includes(`${expectedSummary.behaviorScore}%`), true);
      assert.equal(evaluationTabHtml.includes(`${expectedWeek5.overall}%`), true);

      // Fallback when activeCycle is null should still render cleanly
      const evaluationNoCycleHtml = renderToStaticMarkup(
        React.createElement(
          CircleSettingsProvider,
          null,
          React.createElement(StudentDetailFullView, {
            student: evalStudent,
            students: [evalStudent],
            records: evalAttendance,
            circles: [sampleCircle],
            teachers: [sampleTeacher],
            markAttendance: () => {},
            onBack: () => {},
            initialTab: 'evaluation',
            activeCycle: null,
            holidays: [],
            cycleWeeks: [],
          }),
        ),
      );
      assert.equal(evaluationNoCycleHtml.includes('النسبة المعتمدة للفترة'), true);
    });
  } finally {
    io.close();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    fs.rmSync(isolatedTestDir, { recursive: true, force: true });
  }

  // Assert live app_data directories remain 100% untouched
  assert.equal(getDirectoryFingerprint(prodAppDataDir), beforeProdAppDataFp);
  assert.equal(getDirectoryFingerprint(prodSessionsAppDataDir), beforeProdSessionsAppDataFp);
  const afterProdAccountsMtime = fs.existsSync(prodAccountsFile) ? fs.statSync(prodAccountsFile).mtimeMs : -1;
  assert.equal(afterProdAccountsMtime, beforeProdAccountsMtime);

  console.log(`\n🎉 اكتملت جميع اختبارات المرحلة الثانية بنجاح (${passed} اختبارات محققة) دون المساس ببيانات الإنتاج!`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
