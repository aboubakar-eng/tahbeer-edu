/**
 * @module scripts/tests/phase6-server-architecture.test
 * اختبارات التكامل الفعلية للمرحلة السادسة (Phase 6 Server Modular Architecture & API Integration Tests).
 * تختبر: المصادقة، الصلاحيات، الطلاب، الحلقات، الحضور، الرصد، التزامن الفوري لمستخدمين عبر Socket.IO،
 * الأرشفة والتعافي الذاتي، النسخ الاحتياطي والاستعادة الجزئية حسب الفترات، وطابور واتساب وإخفاء البيانات،
 * في مجلد تخزين مؤقت ومعزول بالكامل (`os.tmpdir()`) دون لمس بيانات الإنتاج.
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { io as ioClient, Socket as ClientSocket } from 'socket.io-client';
import {
  buildStandaloneDispatchHtml,
  encodeDispatchPayloadToBase64,
  decodeDispatchPayloadFromBase64,
} from '../../src/features/communication/portableSender';

function assert(condition: unknown, message: string): void {
  if (!condition) {
    console.error(`❌ فشل الاختبار: ${message}`);
    process.exit(1);
  }
}

function getDirectoryFingerprint(dirPath: string): string {
  if (!fs.existsSync(dirPath)) return 'NON_EXISTENT';
  const entries = fs
    .readdirSync(dirPath)
    .sort()
    .map((f) => {
      const full = path.join(dirPath, f);
      const st = fs.statSync(full);
      return `${f}:${st.size}:${Math.floor(st.mtimeMs)}`;
    });
  return entries.join('|');
}

async function requestJson(
  baseUrl: string,
  endpoint: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: any;
  } = {}
): Promise<{ status: number; data: any }> {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    method: options.method || 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined
  });
  let data: any = null;
  try {
    data = await res.json();
  } catch (e) {
    data = null;
  }
  return { status: res.status, data };
}

async function runTests() {
  console.log('🚀 بدء اختبارات المرحلة السادسة: تفكيك الخادم، الصلاحيات، التزامن، النسخ الاحتياطي، والأرشفة...\n');

  // 0. أخذ بصمة مجلدات الإنتاج قبل الاختبار للتأكد من عدم لمسها نهائياً
  const prodAppDataDir = path.join(process.cwd(), 'app_data');
  const prodSessionsAppDataDir = path.join(process.cwd(), 'whatsapp_sessions', 'app_data');
  const prodAccountsFile = path.join(process.cwd(), 'whatsapp_sessions', 'user_accounts.json');

  const beforeProdAppDataFp = getDirectoryFingerprint(prodAppDataDir);
  const beforeProdSessionsAppDataFp = getDirectoryFingerprint(prodSessionsAppDataDir);
  const beforeProdAccountsMtime = fs.existsSync(prodAccountsFile) ? fs.statSync(prodAccountsFile).mtimeMs : -1;

  // إنشاء مجلد تخزين مؤقت ومعزول بالكامل في os.tmpdir()
  const isolatedTestDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tahbeer-phase6-isolated-'));
  process.env.TAHBEER_DATA_DIR = isolatedTestDir;
  process.env.TAHBEER_SKIP_AUTO_LISTEN = 'true';

  const { loadUserAccounts, getStorageDirectory } = await import('../../src/server/auth');
  const { createTahbeerServerApp } = await import('../../src/server/app');

  assert(
    getStorageDirectory() === isolatedTestDir,
    'يجب أن يشير getStorageDirectory() إلى مجلد الاختبار المؤقت المعزول حصراً'
  );
  loadUserAccounts();

  // 1. التحقق من البنية المعيارية وتفكيك server.ts
  const serverTsLines = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf8').split('\n').length;
  assert(
    serverTsLines < 180,
    `يجب أن يكون server.ts نقطة دخول رشيقة (<180 سطراً)، الحالي: ${serverTsLines} سطراً`
  );

  const requiredServerModules = [
    'src/server/app.ts',
    'src/server/auth.ts',
    'src/server/email.ts',
    'src/server/security.ts',
    'src/server/storage/fileStore.ts',
    'src/server/middlewares/authMiddleware.ts',
    'src/server/middlewares/rateLimiter.ts',
    'src/server/modules/permissions/permissionsService.ts',
    'src/server/modules/auth/authService.ts',
    'src/server/modules/auth/authAdminService.ts',
    'src/server/modules/auth/authRoutes.ts',
    'src/server/modules/complex/complexService.ts',
    'src/server/modules/complex/complexRoutes.ts',
    'src/server/modules/tracking/trackingSettingsService.ts',
    'src/server/modules/tracking/trackingSettingsRoutes.ts',
    'src/server/modules/archives/archivesService.ts',
    'src/server/modules/archives/archivesRoutes.ts',
    'src/server/modules/data/collectionsService.ts',
    'src/server/modules/data/collectionsRoutes.ts',
    'src/server/modules/backup/backupService.ts',
    'src/server/modules/backup/restoreService.ts',
    'src/server/modules/backup/wipeService.ts',
    'src/server/modules/backup/backupRoutes.ts',
    'src/server/modules/whatsapp/whatsappMasking.ts',
    'src/server/modules/whatsapp/whatsappStorage.ts',
    'src/server/modules/whatsapp/whatsappEngine.ts',
    'src/server/modules/whatsapp/whatsappRoutes.ts',
    'src/server/modules/parentReports/parentReportsRoutes.ts',
    'src/server/modules/notifications/notificationsRoutes.ts'
  ];

  for (const modPath of requiredServerModules) {
    assert(fs.existsSync(path.join(process.cwd(), modPath)), `الملف الخادمي المعياري مفقود: ${modPath}`);
  }
  console.log(`✅ [1/7] نجاح التحقق من تفكيك server.ts (${serverTsLines} سطراً) وتنظيم 29 وحدة خادم مستقلة.`);

  // تشغيل خادم الاختبار الفعلي على منفذ عشوائي حر
  const { httpServer, io } = createTahbeerServerApp();
  await new Promise<void>((resolve) => {
    httpServer.listen(0, '127.0.0.1', () => resolve());
  });
  const address = httpServer.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}`;

  let clientA: ClientSocket | null = null;
  let clientB: ClientSocket | null = null;

  try {
    const headerCheckRes = await fetch(`${baseUrl}/api/complex-info`);
    assert(
      !headerCheckRes.headers.get('x-frame-options'),
      `يجب عدم إرسال X-Frame-Options حتى لا تُحجب شاشة المعاينة داخل iframe (الحالي: ${headerCheckRes.headers.get('x-frame-options')})`,
    );

    // =========================================================================
    // 2. اختبار المصادقة، JWT، إدارة الحسابات، والصلاحيات (Auth & Permissions)
    // =========================================================================
    const regRes = await requestJson(baseUrl, '/api/auth/register', { method: 'POST', body: {} });
    assert(regRes.status === 403, 'يجب أن يرفض مسار التسجيل الذاتي /api/auth/register بحالة 403');

    const badLogin = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { username: 'admin', password: 'wrong_password' }
    });
    assert(badLogin.status === 401, 'يجب رفض كلمة المرور الخاطئة بحالة 401');

    const adminLogin = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { username: 'admin', password: '1234' }
    });
    assert(
      adminLogin.status === 200 && adminLogin.data?.success && adminLogin.data?.token,
      'يجب نجاح تسجيل دخول المشرف العام على الشبكة المحلية وإصدار رمز JWT'
    );
    const adminToken = adminLogin.data.token as string;
    const adminHeaders = { Authorization: `Bearer ${adminToken}` };

    const meRes = await requestJson(baseUrl, '/api/auth/me', { headers: adminHeaders });
    assert(meRes.status === 200 && meRes.data?.user?.username === 'admin', 'يجب أن يعيد /api/auth/me بيانات المشرف');

    // إنشاء حساب معلم
    const createTeacherRes = await requestJson(baseUrl, '/api/admin/users/create', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        teacherId: 'TCH-P6-1',
        username: 'teacher_p6',
        email: 'teacher_p6@example.com',
        password: 'pass1234',
        role: 'teacher'
      }
    });
    assert(createTeacherRes.status === 200 && createTeacherRes.data?.success, 'يجب نجاح إنشاء حساب معلم جديد');

    const teacherLogin = await requestJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { username: 'teacher_p6', password: 'pass1234' }
    });
    assert(teacherLogin.status === 200 && teacherLogin.data?.token, 'يجب نجاح تسجيل دخول المعلم وإصدار رمز JWT');
    const teacherToken = teacherLogin.data.token as string;
    const teacherHeaders = { Authorization: `Bearer ${teacherToken}` };

    // التحقق من منع المعلم من الوصول لمسارات المشرف العام
    const forbiddenAdminRes = await requestJson(baseUrl, '/api/admin/users', { headers: teacherHeaders });
    assert(forbiddenAdminRes.status === 403, 'يجب أن يمنع requireAdmin المعلم من الوصول إلى /api/admin/users بحالة 403');

    // تعطيل صلاحية الحضور للمعلمين في permissions.json واختبار فرضها على الخادم
    await requestJson(baseUrl, '/api/data/permissions', {
      method: 'POST',
      headers: adminHeaders,
      body: [{ id: 'global_teacher', role: 'teacher', views: ['dashboard', 'students'] }]
    });

    const forbiddenAttPost = await requestJson(baseUrl, '/api/data/attendance', {
      method: 'POST',
      headers: teacherHeaders,
      body: [{ id: 'ATT-1', studentId: 'STU-1', date: '2026-03-01', status: 'present' }]
    });
    assert(forbiddenAttPost.status === 403, 'يجب منع المعلم من تعديل الحضور عند تعطيل صلاحية attendance في النظام');

    const emptyAttGet = await requestJson(baseUrl, '/api/data/attendance', { headers: teacherHeaders });
    assert(
      emptyAttGet.status === 200 && Array.isArray(emptyAttGet.data) && emptyAttGet.data.length === 0,
      'يجب إرجاع مصفوفة فارغة للمعلم عند طلب الحضور بدون صلاحية'
    );

    console.log('✅ [2/7] نجاح اختبارات المصادقة التكيفية، JWT، إدارة الحسابات، وعزل صلاحيات المشرف والمعلم.');

    // =========================================================================
    // 3. اختبار الحفظ والاسترجاع (الطلاب، الحلقات، الحضور، الرصد، والتقويم الهجري المحلي)
    // =========================================================================
    const hijriRes = await requestJson(baseUrl, '/api/time/hijri');
    assert(
      hijriRes.status === 200 && hijriRes.data?.success && hijriRes.data?.data?.year >= 1446,
      'يجب أن يعمل مزود التقويم الهجري المحلي (أم القرى) بدون إنترنت'
    );

    const netRes = await requestJson(baseUrl, '/api/network-info');
    assert(netRes.status === 200 && netRes.data?.success && netRes.data?.httpPort === 3000, 'يجب نجاح جلب معلومات LAN');

    const complexRes = await requestJson(baseUrl, '/api/complex-info', {
      method: 'POST',
      body: { complexId: 'CMP-P6-TEST', name: 'مجمع الاختبار المعزول', status: 'active', plan: 'enterprise' }
    });
    assert(complexRes.status === 200 && complexRes.data?.complexInfo?.complexId === 'CMP-P6-TEST', 'يجب حفظ بيانات المجمع');

    const acadRes = await requestJson(baseUrl, '/api/academic-settings', {
      method: 'POST',
      body: {
        complexId: 'CMP-P6-TEST',
        academicMonthStartDate: '2026-03-01',
        activeTrackingMonth: 8,
        activeTrackingYear: 1447
      }
    });
    assert(
      acadRes.status === 200 && acadRes.data?.settings?.academicMonthStartDate === '2026-03-01',
      'يجب حفظ إعدادات الشهر الأكاديمي'
    );

    const penRes = await requestJson(baseUrl, '/api/penalties-settings', {
      method: 'POST',
      body: { penaltyMistake: '4', penaltyAbsence: '5', weightAcademic: '65' }
    });
    assert(penRes.status === 200 && penRes.data?.settings?.penaltyMistake === '4', 'يجب حفظ إعدادات الخصومات والأوزان');

    const trackSetRes = await requestJson(baseUrl, '/api/circle-tracking-settings', {
      method: 'POST',
      body: {
        circleGeneralSettings: { 'CIR-ASR': { smartTrackingEnabled: true } },
        circleTracks: { 'CIR-ASR': [{ id: 'TRK-1', name: 'مسار الحفظ' }] }
      }
    });
    assert(
      trackSetRes.status === 200 && trackSetRes.data?.data?.circleGeneralSettings?.['CIR-ASR']?.smartTrackingEnabled,
      'يجب حفظ إعدادات الرصد ومسارات الحلقات'
    );

    // حفظ الحلقات والطلاب (مع سجل محذوف isDeleted: true لاختبار Tombstone Safeguard)
    await requestJson(baseUrl, '/api/data/circles', {
      method: 'POST',
      headers: adminHeaders,
      body: [
        { id: 'CIR-ASR', name: 'حلقة أبي بكر الصديق', period: 'العصر', teacherId: 'TCH-P6-1' },
        { id: 'CIR-MAGHRIB', name: 'حلقة عمر بن الخطاب', period: 'المغرب', teacherId: 'admin' }
      ]
    });

    await requestJson(baseUrl, '/api/data/students', {
      method: 'POST',
      headers: adminHeaders,
      body: [
        { id: 'STU-P6-1', fullName: 'عبدالرحمن السديس', circleId: 'CIR-ASR', period: 'العصر', memorizationPages: 10 },
        { id: 'STU-P6-2', fullName: 'ماهر المعيقلي', circleId: 'CIR-MAGHRIB', period: 'المغرب', memorizationPages: 8 },
        { id: 'STU-DELETED', fullName: 'طالب محذوف', circleId: 'CIR-ASR', period: 'العصر', isDeleted: true }
      ]
    });

    const studentsGet = await requestJson(baseUrl, '/api/data/students', { headers: adminHeaders });
    assert(
      studentsGet.status === 200 && Array.isArray(studentsGet.data) && studentsGet.data.length === 2,
      'يجب أن يستبعد الخادم السجلات المحذوفة منطقياً (isDeleted: true) عند الحفظ والاسترجاع'
    );

    const singleStudentGet = await requestJson(baseUrl, '/api/data/students?ids=STU-P6-1', { headers: adminHeaders });
    assert(
      singleStudentGet.status === 200 &&
        singleStudentGet.data.length === 1 &&
        singleStudentGet.data[0].id === 'STU-P6-1',
      'يجب أن يدعم GET /api/data/students?ids= التصفية بمعرفات محددة'
    );

    console.log('✅ [3/7] نجاح اختبارات الحفظ والاسترجاع للطلاب والحلقات وإعدادات الرصد وتصفية Tombstone.');

    // =========================================================================
    // 4. اختبار التزامن الفوري لمستخدمين متزامنين (Multi-User Concurrency & Socket.IO Delta Sync)
    // =========================================================================
    clientA = ioClient(baseUrl, { transports: ['websocket'], forceNew: true });
    clientB = ioClient(baseUrl, { transports: ['websocket'], forceNew: true });

    await Promise.all([
      new Promise<void>((resolve) => clientA!.on('connect', () => resolve())),
      new Promise<void>((resolve) => clientB!.on('connect', () => resolve()))
    ]);

    const deltasReceivedByA: any[] = [];
    const deltasReceivedByB: any[] = [];
    clientA.on('db-update-delta', (payload) => deltasReceivedByA.push(payload));
    clientB.on('db-update-delta', (payload) => deltasReceivedByB.push(payload));

    // إرسال تحديثين متزامنين (Concurrent Delta PATCH) من مستخدمين مختلفين في نفس اللحظة
    const [patchResA, patchResB] = await Promise.all([
      requestJson(baseUrl, '/api/data/students', {
        method: 'PATCH',
        headers: adminHeaders,
        body: {
          upserts: [
            { id: 'STU-P6-1', fullName: 'عبدالرحمن السديس', circleId: 'CIR-ASR', period: 'العصر', memorizationPages: 15 },
            { id: 'STU-P6-3', fullName: 'ياسر الدوسري', circleId: 'CIR-ASR', period: 'العصر', memorizationPages: 20 }
          ],
          deletes: []
        }
      }),
      requestJson(baseUrl, '/api/data/students', {
        method: 'PATCH',
        headers: teacherHeaders,
        body: {
          upserts: [
            { id: 'STU-P6-2', fullName: 'ماهر المعيقلي', circleId: 'CIR-MAGHRIB', period: 'المغرب', memorizationPages: 12 },
            { id: 'STU-P6-4', fullName: 'بندر بليلة', circleId: 'CIR-MAGHRIB', period: 'المغرب', memorizationPages: 18 }
          ],
          deletes: []
        }
      })
    ]);

    assert(patchResA.status === 200 && patchResB.status === 200, 'يجب نجاح طلبي المزامنة الجزئية المتزامنين');

    // انتظار قصير لوصول أحداث Socket.IO
    await new Promise((r) => setTimeout(r, 120));

    assert(
      deltasReceivedByA.length >= 2 && deltasReceivedByB.length >= 2,
      'يجب أن يستقبل كلا المستخدمين المتصلين أحداث db-update-delta عبر Socket.IO فوراً'
    );

    const syncedStudents = await requestJson(baseUrl, '/api/data/students', { headers: adminHeaders });
    assert(
      Array.isArray(syncedStudents.data) && syncedStudents.data.length === 4,
      `يجب أن تحفظ المزامنة المتزامنة جميع الطلاب الأربعة دون فقدان، العدد الفعلي: ${syncedStudents.data?.length}`
    );
    const stu1 = syncedStudents.data.find((s: any) => s.id === 'STU-P6-1');
    const stu2 = syncedStudents.data.find((s: any) => s.id === 'STU-P6-2');
    assert(
      stu1?.memorizationPages === 15 && stu2?.memorizationPages === 12,
      'يجب حفظ تعديلات الرصد لكلا المستخدمين بدقة'
    );

    console.log('✅ [4/7] نجاح اختبارات تزامن مستخدمين في وقت واحد (Concurrent Delta PATCH & Socket.IO Broadcast).');

    // =========================================================================
    // 5. اختبار الأرشفة الذرية والتعافي الذاتي (Atomic Month Archiving & Self-Healing)
    // =========================================================================
    const archiveMonthRes = await requestJson(baseUrl, '/api/admin/archive-month', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        archive: {
          id: 'ARC-1447-08',
          name: 'شهر شعبان 1447 هـ',
          trackingMonth: 7,
          trackingYear: 1447,
          studentsSnapshot: syncedStudents.data,
          attendanceSnapshot: [{ id: 'ATT-ARC-1', studentId: 'STU-P6-1', date: '2026-02-15', status: 'present' }]
        }
      }
    });

    assert(
      archiveMonthRes.status === 200 &&
        archiveMonthRes.data?.success &&
        archiveMonthRes.data?.safetySnapshotId?.startsWith('SNAP-PREARCHIVE-'),
      'يجب أن ينشئ مسار أرشفة الشهر لقطة أمان تلقائية قبل حفظ الأرشيف'
    );

    // اختبار عدم مسح الأرشيف القديم عند إرسال POST /api/data/archives بأرشيف جديد
    await requestJson(baseUrl, '/api/data/archives', {
      method: 'POST',
      headers: adminHeaders,
      body: [
        {
          id: 'ARC-1447-09',
          name: 'شهر رمضان 1447 هـ',
          trackingMonth: 8,
          trackingYear: 1447,
          studentsSnapshot: syncedStudents.data,
          attendanceSnapshot: []
        }
      ]
    });

    const archivesAfterMerge = await requestJson(baseUrl, '/api/data/archives', { headers: adminHeaders });
    assert(
      Array.isArray(archivesAfterMerge.data) && archivesAfterMerge.data.length === 2,
      'يجب دمج الأرشيف الجديد مع الأرشيفات السابقة وعدم مسح أي أرشيف قديم'
    );

    // اختبار التعافي الذاتي (Self-Healing) إذا تم تفريغ ملف archives.json بالخطأ
    const archivesJsonPath = path.join(isolatedTestDir, 'app_data', 'archives.json');
    fs.writeFileSync(archivesJsonPath, '[]', 'utf8');

    const selfHealedArchives = await requestJson(baseUrl, '/api/data/archives', { headers: adminHeaders });
    assert(
      Array.isArray(selfHealedArchives.data) && selfHealedArchives.data.length === 2,
      'يجب أن يستعيد نظام التعافي الذاتي الأرشيفات تلقائياً من archives_safety_backup.json'
    );

    console.log('✅ [5/7] نجاح اختبارات أرشفة الشهر الذرية، لقطة الأمان المسبقة، والتعافي الذاتي للأرشيف.');

    // =========================================================================
    // 6. اختبار النسخ الاحتياطي، اللقطات، والاستعادة الجزئية حسب الفترات (Backup & Period Restore)
    // =========================================================================
    const createSnapRes = await requestJson(baseUrl, '/api/admin/system/snapshots', {
      method: 'POST',
      headers: adminHeaders,
      body: { name: 'نسخة اختبار المرحلة السادسة' }
    });
    assert(createSnapRes.status === 200 && createSnapRes.data?.snapshot?.id, 'يجب نجاح إنشاء لقطة احتياطية على الخادم');
    const manualSnapId = createSnapRes.data.snapshot.id as string;

    const listSnapsRes = await requestJson(baseUrl, '/api/admin/system/snapshots', { headers: adminHeaders });
    assert(
      listSnapsRes.status === 200 &&
        Array.isArray(listSnapsRes.data) &&
        listSnapsRes.data.some((s: any) => s.id === manualSnapId),
      'يجب ظهور اللقطة الاحتياطية في قائمة النسخ على الخادم'
    );

    const renameSnapRes = await requestJson(baseUrl, `/api/admin/system/snapshots/${manualSnapId}`, {
      method: 'PATCH',
      headers: adminHeaders,
      body: { name: 'نسخة المرحلة السادسة المحدثة' }
    });
    assert(renameSnapRes.status === 200 && renameSnapRes.data?.name === 'نسخة المرحلة السادسة المحدثة', 'يجب نجاح إعادة تسمية اللقطة');

    const fullBackupRes = await requestJson(baseUrl, '/api/admin/system/backup', { headers: adminHeaders });
    assert(
      fullBackupRes.status === 200 &&
        fullBackupRes.data?.version === '2.1' &&
        Array.isArray(fullBackupRes.data?.data?.students),
      'يجب أن يصدر /api/admin/system/backup حزمة النسخة الاحتياطية الكاملة'
    );

    // اختبار الاستعادة الجزئية لفترة العصر فقط دون المساس بطلاب وحلقات فترة المغرب
    const partialRestoreRes = await requestJson(baseUrl, '/api/admin/system/restore', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        targetPeriods: ['العصر'],
        data: {
          circles: [{ id: 'CIR-ASR', name: 'حلقة أبي بكر الصديق (محدثة)', period: 'العصر', teacherId: 'TCH-P6-1' }],
          students: [
            {
              id: 'STU-P6-1',
              fullName: 'عبدالرحمن السديس (مستعاد)',
              circleId: 'CIR-ASR',
              period: 'العصر',
              memorizationPages: 30
            }
          ]
        }
      }
    });

    assert(
      partialRestoreRes.status === 200 && partialRestoreRes.data?.mode === 'partial',
      'يجب تنفيذ الاستعادة الجزئية بوضع partial'
    );

    const studentsAfterPartialRestore = await requestJson(baseUrl, '/api/data/students', { headers: adminHeaders });
    const asrStudents = studentsAfterPartialRestore.data.filter((s: any) => s.period === 'العصر');
    const maghribStudents = studentsAfterPartialRestore.data.filter((s: any) => s.period === 'المغرب');
    assert(
      asrStudents.length === 1 && asrStudents[0].memorizationPages === 30,
      'يجب تحديث طلاب فترة العصر وفق النسخة المستعادة'
    );
    assert(
      maghribStudents.length === 2,
      'يجب بقاء طلاب فترة المغرب (STU-P6-2 و STU-P6-4) محفوظين بنسبة 100% دون أي مساس أثناء استعادة فترة العصر'
    );

    // اختبار المسح الجزئي لفترة العصر فقط مع التحقق من بقاء فترة المغرب
    const partialWipeRes = await requestJson(baseUrl, '/api/admin/system/wipe', {
      method: 'POST',
      headers: adminHeaders,
      body: { targetPeriods: ['العصر'], saveBackupBeforeWipe: true }
    });
    assert(
      partialWipeRes.status === 200 &&
        partialWipeRes.data?.mode === 'partial' &&
        partialWipeRes.data?.safetySnapshotId?.startsWith('SNAP-PREWIPE-'),
      'يجب نجاح المسح الجزئي لفترة العصر مع إنشاء نسخة أمان تلقائية'
    );

    const studentsAfterPartialWipe = await requestJson(baseUrl, '/api/data/students', { headers: adminHeaders });
    assert(
      studentsAfterPartialWipe.data.length === 2 &&
        studentsAfterPartialWipe.data.every((s: any) => s.period === 'المغرب'),
      'يجب أن يبقي المسح الجزئي لفترة العصر على طلاب فترة المغرب بالكامل'
    );

    console.log('✅ [6/7] نجاح اختبارات النسخ الاحتياطي، اللقطات، والاستعادة/المسح الجزئي المعزول حسب الفترات.');

    // =========================================================================
    // 7. اختبار طابور واتساب وإخفاء البيانات، تقارير أولياء الأمور، والإشعارات
    // =========================================================================
    const queueAddRes = await requestJson(baseUrl, '/api/queue/add', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        teacherId: 'admin_instance',
        items: [
          {
            phone: '0551234567',
            recipientName: 'محمد عبدالله العتيبي',
            message: 'تقرير الطالب اليومي'
          }
        ]
      }
    });
    assert(queueAddRes.status === 200 && queueAddRes.data?.count === 1, 'يجب نجاح إضافة الرسالة لطابور واتساب');

    const queueGetRes = await requestJson(baseUrl, '/api/queue/admin_instance', { headers: adminHeaders });
    assert(
      queueGetRes.status === 200 &&
        queueGetRes.data?.queue?.length === 1 &&
        queueGetRes.data.queue[0].phone.includes('*') &&
        queueGetRes.data.queue[0].recipientName.includes('*'),
      'يجب إخفاء رقم الهاتف واسم المستلم (Data Masking) في استجابة واجهة طابور واتساب'
    );

    const parentCreateRes = await requestJson(baseUrl, '/api/admin/parent-reports/create', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        token: 'TOKEN-P6-PARENT-1',
        parentName: 'ولي أمر الطالب',
        studentIds: ['STU-P6-2'],
        status: 'active'
      }
    });
    assert(parentCreateRes.status === 200 && parentCreateRes.data?.success, 'يجب نجاح إنشاء رابط تقرير ولي الأمر');

    const parentPublicRes = await requestJson(baseUrl, '/api/public/parent-report?token=TOKEN-P6-PARENT-1');
    assert(
      parentPublicRes.status === 200 && parentPublicRes.data?.clickCount === 1,
      'يجب فتح رابط تقرير ولي الأمر العام وتسجيل عدد المشاهدات'
    );

    const notifRes = await requestJson(baseUrl, '/api/notifications', {
      method: 'POST',
      body: {
        senderId: 'admin',
        senderName: 'المشرف العام',
        title: 'تعميم اختباري',
        content: 'تم اجتياز اختبارات المرحلة السادسة بنجاح'
      }
    });
    assert(
      notifRes.status === 200 && notifRes.data?.notification?.id?.startsWith('NOTIF-'),
      'يجب نجاح إنشاء وبث الإشعار الداخلي'
    );

    // اختبار الشات العام للمعلمين وصلاحيات الخادم (OWASP Access Control)
    const generalChatTeacherHeaders = { 'x-user-role': 'teacher' };
    const teacherAnnouncementBlocked = await requestJson(baseUrl, '/api/notifications', {
      method: 'POST',
      headers: generalChatTeacherHeaders,
      body: {
        senderId: 'TCH-P6-1',
        senderName: 'أ. معلم اختباري',
        senderRole: 'teacher',
        targetType: 'all',
        content: 'محاولة غير مصرح بها لإرسال تعميم'
      }
    });
    assert(
      teacherAnnouncementBlocked.status === 403,
      'يجب منع المعلم على الخادم (403) من إرسال التعاميم الرسمية'
    );

    const teacherChatRes = await requestJson(baseUrl, '/api/notifications', {
      method: 'POST',
      headers: generalChatTeacherHeaders,
      body: {
        senderId: 'TCH-P6-1',
        senderName: 'أ. معلم اختباري',
        senderRole: 'teacher',
        targetType: 'general_chat',
        content: 'السلام عليكم، رسالة من المعلم في الشات العام'
      }
    });
    assert(
      teacherChatRes.status === 200 &&
        teacherChatRes.data?.notification?.targetType === 'general_chat',
      'يجب السماح للمعلم بالإرسال في الشات العام'
    );

    const teacherDeleteAdminBlocked = await requestJson(
      baseUrl,
      `/api/notifications/${notifRes.data.notification.id}?userId=TCH-P6-1`,
      { method: 'DELETE', headers: generalChatTeacherHeaders }
    );
    assert(
      teacherDeleteAdminBlocked.status === 403,
      'يجب منع المعلم من حذف تعميمات المشرفين (403)'
    );

    const teacherDeleteAllBlocked = await requestJson(baseUrl, '/api/notifications/all', {
      method: 'DELETE',
      headers: generalChatTeacherHeaders
    });
    assert(
      teacherDeleteAllBlocked.status === 403,
      'يجب منع المعلم من مسح سجل الإشعارات بالكامل (403)'
    );

    const teacherDeleteOwnChat = await requestJson(
      baseUrl,
      `/api/notifications/${teacherChatRes.data.notification.id}?userId=TCH-P6-1`,
      { method: 'DELETE', headers: generalChatTeacherHeaders }
    );
    assert(
      teacherDeleteOwnChat.status === 200 && teacherDeleteOwnChat.data?.success === true,
      'يجب السماح للمعلم بحذف رسالته الخاصة في الشات العام'
    );

    // اختبار Web Push (VAPID public key + SSRF endpoint guard + subscribe + mute toggle)
    const pushKeyRes = await requestJson(baseUrl, '/api/notifications/push/public-key');
    assert(
      pushKeyRes.status === 200 &&
        typeof pushKeyRes.data?.publicKey === 'string' &&
        pushKeyRes.data.publicKey.length > 20 &&
        !('privateKey' in (pushKeyRes.data || {})),
      'يجب إرجاع المفتاح العام لـ VAPID فقط دون تسريب المفتاح الخاص'
    );

    const ssrfSubscribeRes = await requestJson(baseUrl, '/api/notifications/push/subscribe', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        userId: 'admin',
        role: 'admin',
        subscription: {
          endpoint: 'https://169.254.169.254/latest/meta-data/',
          keys: { p256dh: 'test-p256dh-key', auth: 'test-auth-key' }
        }
      }
    });
    assert(
      ssrfSubscribeRes.status === 400,
      'يجب رفض روابط Web Push الداخلية أو غير الآمنة لمنع SSRF'
    );

    const validPushEndpoint = 'https://fcm.googleapis.com/fcm/send/test-tahbeer-device-token';
    const validSubscribeRes = await requestJson(baseUrl, '/api/notifications/push/subscribe', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        userId: 'admin',
        username: 'admin',
        role: 'admin',
        muted: false,
        subscription: {
          endpoint: validPushEndpoint,
          keys: { p256dh: 'test-p256dh-key', auth: 'test-auth-key' }
        }
      }
    });
    assert(
      validSubscribeRes.status === 200 && validSubscribeRes.data?.muted === false,
      'يجب حفظ اشتراك Web Push الصالح بنجاح'
    );

    const mutePushRes = await requestJson(baseUrl, '/api/notifications/push/preference', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        userId: 'admin',
        endpoint: validPushEndpoint,
        muted: true
      }
    });
    assert(
      mutePushRes.status === 200 &&
        mutePushRes.data?.muted === true &&
        mutePushRes.data?.updatedCount >= 1,
      'يجب تحديث حالة كتم إشعارات الخلفية عند الضغط على زر الصوت'
    );

    // اختبار حفظ قالب الغياب بعذر (excusedAttendance) في /api/settings
    const settingsSaveRes = await requestJson(baseUrl, '/api/settings', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        templates: {
          excusedAttendance: 'نفيدكم بتسجيل غياب الطالب {name} بعذر اليوم {day}.',
        },
      },
    });
    assert(
      settingsSaveRes.status === 200 &&
        settingsSaveRes.data?.templates?.excusedAttendance === 'نفيدكم بتسجيل غياب الطالب {name} بعذر اليوم {day}.',
      'يجب حفظ واسترجاع قالب رسالة الغياب بعذر في إعدادات المركز'
    );

    // اختبار رابط الإرسال المحمول (POST & GET /api/whatsapp/dispatch-batch) ومولد ملف HTML المستقل
    const dispatchCreateRes = await requestJson(baseUrl, '/api/whatsapp/dispatch-batch', {
      method: 'POST',
      headers: adminHeaders,
      body: {
        title: 'دفعة غياب اليوم',
        siteName: 'مجمع تحبير',
        items: [
          {
            id: 'msg-1',
            recipientName: 'ولي أمر سعد بن معاذ',
            phone: '0551234567',
            message: 'نفيدكم بتسجيل غياب الطالب سعد بعذر اليوم الأحد.',
            type: 'attendance',
            attendanceStatus: 'excused',
            circleName: 'حلقة الإتقان',
          },
        ],
      },
    });
    assert(
      dispatchCreateRes.status === 201 && typeof dispatchCreateRes.data?.token === 'string',
      'يجب إنشاء رابط الإرسال المحمول وإرجاع رمز الدفعة'
    );

    const dispatchGetRes = await requestJson(
      baseUrl,
      `/api/whatsapp/dispatch-batch/${dispatchCreateRes.data.token}`
    );
    assert(
      dispatchGetRes.status === 200 &&
        dispatchGetRes.data?.items?.length === 1 &&
        dispatchGetRes.data.items[0].attendanceStatus === 'excused',
      'يجب استرجاع دفعة الإرسال المحمول عبر الرمز العام'
    );

    const standaloneHtml = buildStandaloneDispatchHtml({
      batchId: dispatchCreateRes.data.token,
      title: 'دفعة غياب اليوم',
      siteName: 'مجمع تحبير',
      webBaseUrl: 'https://example.com/',
      items: dispatchGetRes.data.items,
    });
    assert(
      standaloneHtml.includes('<!DOCTYPE html>') &&
        standaloneHtml.includes('966551234567') &&
        standaloneHtml.includes('ولي أمر سعد بن معاذ') &&
        standaloneHtml.includes('https://api.whatsapp.com/send?phone=') &&
        standaloneHtml.includes('confirmItemSent') &&
        standaloneHtml.includes('<a class="btn-primary-wa"') &&
        standaloneHtml.includes('safari-launch-link') &&
        standaloneHtml.includes('#064E3B'),
      'يجب توليد ملف HTML المستقل بالرابط الرسمي api.whatsapp.com/send وتأكيد الإرسال الصريح'
    );

    const encodedPayload = encodeDispatchPayloadToBase64({
      batchId: dispatchCreateRes.data.token,
      title: 'دفعة غياب اليوم',
      siteName: 'مجمع تحبير',
      items: dispatchGetRes.data.items,
    });
    const decodedPayload = decodeDispatchPayloadFromBase64(encodedPayload);
    assert(
      decodedPayload !== null &&
        decodedPayload.items.length === 1 &&
        decodedPayload.items[0].recipientName === 'ولي أمر سعد بن معاذ' &&
        decodedPayload.items[0].phone === '966551234567',
      'يجب نجاح التشفير وفك التشفير الذاتي للبيانات في رابط سفاري (#data=...)'
    );

    console.log('✅ [7/7] نجاح اختبارات طابور واتساب وإخفاء البيانات الشخصية، تقارير أولياء الأمور، والإشعارات.');
  } finally {
    if (clientA) clientA.close();
    if (clientB) clientB.close();
    io.close();
    await new Promise<void>((resolve) => httpServer.close(() => resolve()));
    try {
      fs.rmSync(isolatedTestDir, { recursive: true, force: true });
    } catch (e) {}
  }

  // التحقق الصارم من عدم المساس بملفات الإنتاج
  const afterProdAppDataFp = getDirectoryFingerprint(prodAppDataDir);
  const afterProdSessionsAppDataFp = getDirectoryFingerprint(prodSessionsAppDataDir);
  const afterProdAccountsMtime = fs.existsSync(prodAccountsFile) ? fs.statSync(prodAccountsFile).mtimeMs : -1;

  assert(
    beforeProdAppDataFp === afterProdAppDataFp &&
      beforeProdSessionsAppDataFp === afterProdSessionsAppDataFp &&
      beforeProdAccountsMtime === afterProdAccountsMtime,
    'انتهاك حماية بيانات الإنتاج: تم تعديل ملفات الإنتاج أثناء الاختبار!'
  );

  console.log('\n🎉 اكتملت جميع اختبارات المرحلة السادسة (7/7) بنجاح تام وفي عزلة كاملة عن بيانات الإنتاج!');
  process.exit(0);
}

runTests().catch((err) => {
  console.error('❌ خطأ غير متوقع في اختبارات المرحلة السادسة:', err);
  process.exit(1);
});
