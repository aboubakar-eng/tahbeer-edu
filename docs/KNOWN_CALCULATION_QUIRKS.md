# سجل الملاحظات والأخطاء الحسابية الموروثة (Known Calculation Quirks & Audit Log)

> **حالة المستند:** مرجع هندسي للمرحلة الثانية (`Phase 2: Core Calculation & Data Engines`).
> **القاعدة الإلزامية:** وفقاً للتوجيه الهندسي، **يُمنع إصلاح أو تعديل هذه السلوكيات أثناء مرحلة نقل وتقسيم المحركات (`src/core/engines/`)** للحفاظ على تطابق المخرجات المرجعية 100% (`1:1 Parity`). تُعالج هذه الملاحظات في مرحلة هندسية مستقلة ومعتمدة لاحقاً.

---

## 1. الخروج المبكر في `getStudentAttendanceFast` عند تمرير مصفوفة طالب واحد ($\le 35$ سجلاً)

* **الموقع الحالي:** `src/core/engines/scoring/scoringConfigAndIndexes.ts` (المنقول من `src/utils/scoringEngine.ts`، الأسطر `158-162`).
* **الكود:**
  ```ts
  if (attendanceRecords.length <= 35 && attendanceRecords[0]?.studentId === studentId) {
    const allSame = attendanceRecords.every((r) => r.studentId === studentId);
    if (allSame) return attendanceRecords;
  }
  ```
* **توصيف السلوك الحالي (Quirk):**
  1. عند استدعاء `getStudentAttendanceFast(records, studentId)` بمصفوفة صغيرة ($\le 35$ سجلاً) تخص طالباً واحداً فقط، تعيد الدالة المصفوفة فوراً قبل بناء خريطة البحث السريع بالتاريخ `_attendanceByStudentDateWeakMap`.
  2. عندما تستدعي `calculateDailyStudentScore` دالة `getStudentAttendanceForDateFast(attendanceRecords, student.id, dateStr)` على نفس هذه المصفوفة، فإن `getStudentAttendanceForDateFast` تستدعي `getStudentAttendanceFast` لتعبئة `_attendanceByStudentDateWeakMap`، لكن الخروج المبكر يمنع تعبئة الخريطة!
  3. **النتيجة:** تعيد `getStudentAttendanceForDateFast` القيمة `undefined`، فيُعامل اليوم على أنه `unrecorded` بدلاً من حالته المسجلة (`present` / `absent` / `late`).
  4. **أثر متسلسل في `calculateStudentWeekScore` (`src/core/engines/scoring/periodScoring.ts`):**
     * في بداية `calculateStudentWeekScore`، يتم استخراج `const studentAttendance = getStudentAttendanceFast(attendanceRecords, student.id);`.
     * المصفوفة الناتجة `studentAttendance` هي مصفوفة جديدة تخص طالباً واحداً فقط، وفي أغلب الأحيان يكون طولها $\le 35$ سجلاً!
     * عند تمرير `studentAttendance` إلى `getStudentAttendanceForDateFast` و`calculateDailyStudentScore` داخل حلقة أيام الأسبوع، يتفعّل الخروج المبكر على `studentAttendance` فلا تُقرأ حالة الحضور المسجلة إلا إذا كان للطالب أكثر من 35 سجل حضور في المصفوفة أو وُجد سجل إنجاز يومي (`DailyProgressRecord`).
* **الحل المقترح لمرحلة الإصلاح المستقلة:**
  * إزالة الخروج المبكر قبل تعبئة `_attendanceByStudentDateWeakMap`، أو تعبئة `_attendanceByStudentDateWeakMap` دائماً عند أول وصول للمصفوفة.

---

## 2. خصم الأخطاء في التقييم اليومي (`calculateDailyStudentScore`) يطبّق على مسار الحفظ فقط

* **الموقع الحالي:** `src/core/engines/scoring/dailyScoring.ts` (الأسطر `125-136`).
* **توصيف السلوك الحالي:**
  * يُمرَّر إجمالي عدد الأخطاء اليومية (`mistakesCount`) بالكامل إلى معادلة مسار الحفظ الجديد (`calcTrack(memP, memTarget, mistakes)`)، بينما يُمرَّر `0` أخطاء لمسار التراكمي (`calcTrack(cumP, cumTarget, 0)`) ومسار المراجعة (`calcTrack(revP, revTarget, 0)`).
  * إذا كان الطالب معفى من الحفظ الجديد في يوم التثبيت الأسبوعي (`isMemorizationOffDay === true` $\rightarrow$ `memTarget = 0` و`memP = 0`)، فإن `calcTrack(0, 0, mistakes)` يعيد `null`، وبالتالي **لا يُخصم أي شيء مقابل الأخطاء المسجلة في ذلك اليوم** على التراكمي أو المراجعة.
* **الحل المقترح لمرحلة الإصلاح المستقلة:**
  * توزيع خصم الأخطاء على المسارات النشطة أو خصمه من المتوسط الأكاديمي اليومي بعد حساب نسبة الإنجاز.

---

## 3. حساب المتوسط الشهري عند عدم تطابق تواريخ السجلات مع بداية الدورة (`getSchoolWeeksInMonth`)

* **الموقع الحالي:** `src/core/engines/calendar/academicCycles.ts` و`src/core/engines/scoring/periodScoring.ts`.
* **توصيف السلوك الحالي:**
  * تعتمد `getSchoolWeeksInMonth` على مفتاح `localStorage.getItem('sms_academic_month_start_date')` عند عدم تمرير `customStartDate`. إذا لم يكن المفتاح مضبوطاً، تعيد الدالة مصفوفة فارغة `[]`، مما يجعل `calculateStudentWeekScore` تعيد `hasData: false` ودرجة `0` حتى لو كان للطالب سجلات حضور وتسميع في ذلك الشهر.
* **الحل المقترح لمرحلة الإصلاح المستقلة (ضمن نظام الدورات المستقلة `AcademicCycle`):**
  * ربط كل دورة بمعرّف `cycleId` وتاريخ بداية صريح، واستنتاج تاريخ البداية تلقائياً عبر `inferStartDateFromAttendance` أو من أول سجل `DailyProgressRecord` كاحتياط آمن عند غياب `customStartDate`.

---

## 4. ثبات أوزان المسارات الفرعية داخل التقييم الأكاديمي اليومي (`40 / 30 / 30`)

* **الموقع الحالي:** `src/core/engines/scoring/dailyScoring.ts` (السطر `122`).
* **توصيف السلوك الحالي:**
  * الأوزان الفرعية للمسارات الثلاثة داخل `calculateDailyStudentScore` مكتوبة كقيم ثابتة (`const wMem = 40, wCum = 30, wRev = 30;`) ولا تقرأ من مفاتيح `localStorage` (`sms_weight_memorization`, `sms_weight_cumulative`, `sms_weight_review`) التي تستخدمها بعض شاشات الرسوم البيانية (`GraphicalCharts.tsx`).
* **الحل المقترح لمرحلة الإصلاح المستقلة:**
  * توحيد قراءة أوزان المسارات الفرعية داخل `loadScoringSettings()` بعد مراجعة أثرها على التقارير الحالية.
