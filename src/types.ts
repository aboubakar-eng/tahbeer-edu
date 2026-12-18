/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface SidebarCategory {
  id: string;
  name: string;
  views: string[];
}

export interface MoveStudentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  search: string;
  setSearch: (value: string) => void;
  circleFilter: string;
  setCircleFilter: (value: string) => void;
  circles: any[]; // Ideally replace with specific type
  filteredStudents: any[]; // Ideally replace with specific type
  selectedStudents: string[];
  setSelectedStudents: (ids: string[]) => void;
  handleSelectAll: () => void;
  handleSelectStudent: (id: string) => void;
  targetCircleId: string;
  setTargetCircleId: (id: string) => void;
  targetPeriod: string;
  setTargetPeriod: (period: string) => void;
  transferDate?: string;
  setTransferDate?: (date: string) => void;
  onConfirm: () => void;
}

export interface CloseMonthModalProps {
  onClose: () => void;
  onConfirm: (name: string, isResetOnly: boolean, newStartDate: string, newTrackingMonth: number, newTrackingYear: number) => void;
  currentTrackingMonth: number;
  currentTrackingYear: number;
  activeCycle?: AcademicCycle | null;
  onCloseActiveCycle?: (payload: {
    archiveName: string;
    nextCycle?: {
      name: string;
      startDate: string;
      durationMethod?: CycleDurationMethod;
      weeksCount?: number;
      durationPreset?: CycleDurationPreset;
      endDate?: string;
    };
  }) => Promise<void> | void;
}

export interface StudentModalProps {
  student: Student | null;
  circles?: Circle[];
  onClose: () => void;
  onSave: (student: Student) => void;
}

export type StudentStatus = 'active' | 'inactive';

export interface StudentCircleHistoryEntry {
  id: string;
  studentId: string;
  circleId: string;
  circleName?: string;
  period?: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string;  // YYYY-MM-DD (undefined while currently active in this circle)
  reason?: 'enrollment' | 'transfer' | 'manual_edit' | 'cycle_sync';
  notes?: string;
  createdAt: string;
}

export interface Student {
  id: string; // University ID / Serial Number
  registrationDate: string;
  isNew?: boolean;
  behaviorNotes?: BehaviorNote[];
  status: StudentStatus;
  
  // Personal Data
  fullName: string;
  age: number;
  gradeLevel: string;
  language: string;
  nationality: string;
  idNumber: string; // National ID or Passport
  
  // Contact Data
  phone: string;
  guardianName: string;
  guardianPhone: string;
  guardianRelation: string;
  emergencyPhone: string;
  emergencyRelation: string;
  receiveMessages: boolean;
  guardianReceiveMessages: boolean;
  isVerified?: boolean;
  
  // Future Expansion Placeholder
  notes?: string;
  circleId?: string;
  joinCircleDate?: string;
  circleHistory?: StudentCircleHistoryEntry[];
  trackingData?: Record<string, string>;
  manualTrackingData?: Record<string, string>;
  weeklySchedule?: WeeklySchedule;
  fees?: Record<string, { amount: number, date: string }>;
  advanceFeeMonths?: number;
  siblingGroupId?: string;
  period?: string;
  isDeleted?: boolean;
  updatedAt?: string;
  syncStatus?: 'pending' | 'synced';
  complexId?: string;
  smartPlan?: StudentSmartPlan;
  dailyProgressRecords?: DailyProgressRecord[];
  mushafNotes?: MushafNoteItem[];
  enrollmentStatus?: 'regular' | 'discontinued' | 'on_leave';
  onLeaveStartDate?: string;
  onLeaveEndDate?: string;
}

export type MushafNoteType = 'error' | 'hesitation' | 'warning';
export type MushafTrackType = 'memorization' | 'cumulative' | 'review';

export interface MushafNoteItem {
  id: string;
  surah: string;
  surahNumber: number;
  ayah: number;
  ayahText: string;
  selectedWords: string[]; // مفتاح فريد لكل كلمة: `${idx}:${word}`
  teacherComment: string;
  pageNumber: number;
  type: MushafNoteType;
  trackType: MushafTrackType;
  date: string; // YYYY-MM-DD
  cycleId?: string;
  timestamp: string;
  handled?: boolean;
  handledAt?: string;
}

export type TrackingMode = 'classic' | 'smart';

export type ReviewTrackType = 'juz' | 'half_juz' | 'hizb' | 'rub';

export interface QuranBlock {
  id: string;
  name: string; // e.g. "الجزء 30 (عمّ)" or "نصف جزء (الأعلى - الناس)"
  type: ReviewTrackType;
  juzNumber?: number;
  hizbNumber?: number;
  startSurah: number;
  startAyah: number;
  startPage: number;
  endSurah: number;
  endAyah: number;
  endPage: number;
  totalPages: number;
}

export interface CurriculumSegment {
  fromSurah: number;
  fromAyah: number;
  toSurah: number;
  toAyah: number;
  linesCount: number;
  pagesCount: number;
  displayText: string;
  snappedToEndOfSurah?: boolean;
  basmalahOffsetApplied?: number;
  note?: string;
}

export type TrackTier = 'advanced' | 'general' | 'support' | 'custom' | string;

export interface TrackDefinition {
  id: string;
  name: string; // e.g. "المسار المتقدم", "المسار العام", "مسار الهمم", "مسار التأسيس"
  description?: string;
  linesPerDay: number; // مثلاً 30 سطراً (المتقدم)، 15 سطراً (العام)، 7 أو 8 أسطر (الدعم)
  cumulativeCapPages?: number; // سقف التراكمي (افتراضياً 10 أوجه)
  cumulativeDailyLines?: number; // مقدار التسميع اليومي للتراكمي بالأسطر
  cumulativeDailyPages?: number; // مقدار التسميع اليومي للتراكمي بالأوجه
  cumulativeUnit?: 'lines' | 'pages'; // وحدة مقدار التراكمي اليومي
  reviewPagesPerDay: number; // أوجه المراجعة اليومية: 20 وجه (جزء)، 10 أوجه (نصف جزء)، 5 أوجه (حزب)
  reviewTrackType: ReviewTrackType; // 'juz' | 'half_juz' | 'hizb' | 'rub'
  defaultDirection?: 'forward' | 'backward'; // الاتجاه الافتراضي للمسار: تصاعدي أم تنازلي
  circleId?: string; // الحلقة التي ينتمي إليها المسار
  color?: string; // لون الشارة
  createdAt?: string;
}

export interface CircleTracksConfig {
  advanced?: TrackDefinition;
  general?: TrackDefinition;
  support?: TrackDefinition;
  [trackId: string]: TrackDefinition | undefined;
}

export interface StudentSmartPlan {
  // هل تم تخصيص وحفظ مقرر للطالب فعلياً (false يعني لم يُعدّ بعد، بينما غيابها في السجلات القديمة يعني مقرر قائم)
  isConfigured?: boolean;
  // المسار المحدد للطالب (موروث من الحلقة أو مخصص)
  assignedTrack?: TrackTier; // 'advanced' | 'general' | 'support' | 'custom' or any custom circle track id
  assignedTrackName?: string; // اسم المسار المختار للعرض السريع

  // مسار الحفظ الجديد (New Memorization Track)
  enableMemorization?: boolean; // تفعيل/تعطيل الحفظ الجديد (افتراضياً true)
  currentSurah?: number;
  currentAyah?: number;
  targetLinesPerDay?: number; // مثلاً 15 سطراً (وجه كامل) أو 8 أسطر (نصف وجه)
  targetUnit?: 'lines' | 'pages'; // الوحدة المختارة
  targetPagesDisplay?: number; // القيمة بالأوجه للعرض (مثل 0.5 أو 1)
  memorizationDirection?: 'forward' | 'backward'; // 'forward' = تصاعدي (من الفاتحة للناس), 'backward' = تنازلي (من الناس للفاتحة)
  customMemorizationSegment?: CurriculumSegment; // مقرر الحفظ المعدل يدوياً والمحفوظ للجلسة الحالية (دون تسجيل إنجاز)
  
  // مسار التراكمي / التثبيت (Cumulative Bridging & Shadowing)
  enableCumulative?: boolean; // تفعيل/تعطيل التراكمي (افتراضياً true)
  cumulativeMode?: 'accumulative' | 'gap_bridging' | 'shadowing'; // تراكمي مستمر حتى 10 أوجه (افتراضي)، أو إغلاق فجوة، أو ظل مصاحب لحفظ الأمس
  cumulativeDirection?: 'forward' | 'backward'; // اتجاه السير التراكمي
  cumulativeStartSurah?: number; // بداية الدورة التراكمية الحالية (مثلاً الناس 1 أو الطارق 1)
  cumulativeStartAyah?: number;
  cumulativeAnchorSurah?: number; // السورة التي يبدأ منها مقدار التراكمي اليومي القادم (نفس فكرة الحفظ)
  cumulativeAnchorAyah?: number; // الآية التي يبدأ منها مقدار التراكمي اليومي القادم (يحسب منها المحرك النهاية حسب المقدار)
  cumulativeEndSurah?: number; // نهاية نطاق الفجوة المستهدف
  cumulativeEndAyah?: number;
  cumulativeCurrentEndSurah?: number; // نهاية مقرر التراكمي لليوم الحالي داخل الدورة التراكمية
  cumulativeCurrentEndAyah?: number;
  cumulativeTargetEndSurah?: number; // الهدف النهائي لكامل الفجوة
  cumulativeTargetEndAyah?: number;
  cumulativeGapDailyLines?: number; // مقدار التسميع اليومي المخصص لسد الفجوة (مثلاً 15 سطراً أو 8 أسطر)
  cumulativeDailyLines?: number; // مقدار التسميع اليومي للتراكمي
  cumulativeDailyPages?: number;
  cumulativeGapDailyUnit?: 'lines' | 'pages'; // وحدة مقدار الفجوة اليومي
  cumulativeGapDailyPagesDisplay?: number; // قيمة الأوجه للعرض
  customCumulativeSegment?: CurriculumSegment; // مقرر التراكمي المعدل يدوياً والمحفوظ للجلسة الحالية
  cumulativePagesAccumulated?: number; // عدد الأوجه المتراكمة في الدورة الحالية
  cumulativeCapPages?: number; // السقف قبل الترحيل للقديم (الافتراضي 10 أوجه)
  pendingBufferPages?: number; // وعاء التجميع المؤقت للأوجه الفائضة حتى تكتمل كتلة مراجعة كاملة
  yesterdayMemorizedSegment?: CurriculumSegment; // حفظ الأمس لاستخدامه في وضعية الظل المصاحب
  cumulativeHasTargetEnd?: boolean; // هل الفجوة محددة بنهاية مغلقة (true) أم تراكمي مستمر ومفتوح (false)
  cumulativeFinished?: boolean; // هل تم إنجاز الفجوة المحددة بالكامل والوقوف عندها
  lastCompletedGapMessage?: string; // رسالة إتمام الفجوة الأخيرة للعرض والتكريم
  currentCumulativeBlockId?: string; // معرّف الحزب/الكتلة التي يجري فيها التراكمي حالياً
  currentCumulativeBlockName?: string; // اسم اسم الحزب/الكتلة الحالية للتراكمي
  
  // مسار المراجعة القديمة (Old Review Track)
  enableReview?: boolean; // تفعيل/تعطيل المراجعة القديمة (افتراضياً true)
  reviewTrack?: ReviewTrackType; // 'half_juz' | 'juz' | 'hizb' | 'rub'
  currentReviewBlockId?: string;
  reviewDirection?: 'forward' | 'backward'; // من الفاتحة للناس أو العكس
  masteredReviewBlocks?: string[]; // الكتل والأحزاب المكتملة والمرحلة فقط من التراكمي والتي يحق للطالب مراجعتها دورياً
  
  // خطة مخصصة للطالب (Custom Override)
  customTarget?: {
    isCustom: boolean;
    targetLinesPerDay?: number;
    dailyReviewPages?: number;
    weeklyMemorizationPages?: number;
    weeklyReviewPages?: number;
    notes?: string;
  };

  updatedAt?: string;
}

export interface CircleTrackingSettings {
  trackingMode: TrackingMode; // 'classic' | 'smart'
  workingDaysPerWeek: number; // عدد أيام التسميع في الأسبوع (مثلاً 4 أو 5 أيام)
  circleTracks: CircleTracksConfig; // إعدادات المسارات الثلاثة للحلقة (الحدود الدنيا)
  
  // حقول إضافية وتوافقية
  defaultLinesPerDay?: number; // للتوافق العكسي (15)
  defaultReviewTrack?: ReviewTrackType; // للتوافق العكسي ('half_juz')
  weeklyWorkingDays?: number; // مرادف للتوافق العكسي
  cumulativeCapPages?: number; // سقف التراكمي (10 أوجه)
}

export interface VerseRangeRef {
  fromSurah: number;
  fromAyah: number;
  toSurah: number;
  toAyah: number;
  linesCount: number;
  pagesCount: number;
  displayText: string;
  blockId?: string;
  blockName?: string;
}

export interface UnifiedTrackSnapshot {
  enabled: boolean;
  approved: boolean;
  targetLines: number;
  targetPages: number;
  targetRange?: VerseRangeRef;
  completedLines: number;
  completedPages: number;
  completedRange?: VerseRangeRef;
  /** null for legacy records where per-track mistakes were never recorded */
  mistakes: number | null;
}

export interface UnifiedTrackingTracks {
  memorization: UnifiedTrackSnapshot;
  cumulative: UnifiedTrackSnapshot;
  review: UnifiedTrackSnapshot;
}

export interface DailyProgressRecord {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  trackingYear: number;
  trackingMonth: number;
  trackingMode: TrackingMode;
  schemaVersion?: 1 | 2;
  cycleId?: string;
  cycleWeekNum?: number;
  attendanceStatus?: AttendanceStatus;
  updatedAt?: string;

  // المقادير الفعلية المحسوبة بوحدة الأوجه الموحدة
  memorizationPages: number;
  cumulativePages: number;
  reviewPages: number;
  totalPages: number;

  // النموذج الموحد للمطلوب والمنجز ونطاق الآيات والأخطاء لكل مسار
  tracks?: UnifiedTrackingTracks;

  // تفاصيل المقاطع المسجلة (توافقية)
  memorizationDetails?: {
    fromSurah: number;
    fromAyah: number;
    toSurah: number;
    toAyah: number;
    linesCount: number;
    surahName?: string;
    displayText: string;
  };
  cumulativeDetails?: {
    fromSurah: number;
    fromAyah: number;
    toSurah: number;
    toAyah: number;
    linesCount: number;
    displayText: string;
  };
  reviewDetails?: {
    blockId?: string;
    blockName: string;
    displayText: string;
    pagesCount: number;
    fromSurah?: number;
    fromAyah?: number;
    toSurah?: number;
    toAyah?: number;
    linesCount?: number;
  };

  // التقييمات والأخطاء والاعتماد
  mistakesCount: number;
  memorizationMistakes?: number;
  cumulativeMistakes?: number;
  reviewMistakes?: number;
  reviewBlockId?: string;
  warningCount?: number;
  rating?: 'excellent' | 'very_good' | 'good' | 'acceptable';
  notes?: string;
  isApproved?: boolean;
  isAbsent?: boolean;
  statusType?: string;
  createdAt: string;
}

export interface WeeklySchedule {
  sunday: WeeklyScheduleDay;
  monday: WeeklyScheduleDay;
  tuesday: WeeklyScheduleDay;
  wednesday: WeeklyScheduleDay;
  thursday: WeeklyScheduleDay;
}

export interface WeeklyScheduleDay {
  memorization: string;
  cumulative: string;
  revision: string;
}

export interface BehaviorNote {
  id: string;
  title: string;
  description: string;
  image?: string; // Base64 or URL
  pointsDeducted: number;
  date: string;
  trackingYear?: number;
  trackingMonth?: number;
  type?: 'positive' | 'negative';
  handled?: boolean;
  handledAt?: string;
}

export interface ProgressLog {
  id: string;
  studentId: string;
  date: string;
  trackingYear?: number;
  trackingMonth?: number;
  activityType: string;
  rating: number;
  trainerNotes: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface AttendanceRecord {
  id: string;
  date: string;
  trackingYear?: number;
  trackingMonth?: number; // ISO date string (YYYY-MM-DD)
  cycleId?: string;
  cycleWeekNum?: number;
  studentId: string;
  status: AttendanceStatus;
  note?: string;
  isDeleted?: boolean;
  updatedAt?: string;
  syncStatus?: 'pending' | 'synced';
  complexId?: string;
}

export interface ComplexFeatures {
  smartTracking: boolean;        // الرصد الذكي
  parentPortal: boolean;         // بوابة أولياء الأمور
  whatsappGateway: boolean;      // بوابة ورسائل الواتساب
  expensesManagement: boolean;   // إدارة الرسوم والمصروفات
  groupChallenges: boolean;      // التحديات والمنافسات
  advancedReports: boolean;      // تصدير التقارير المتقدمة PDF
}

export type ComplexPlanTier = 'basic' | 'pro' | 'enterprise';

export interface ComplexRegistrationRequest {
  complexName: string;
  supervisorName: string;
  supervisorPhone: string;
  plan: ComplexPlanTier;
  requestedDuration: 'trial_30_days' | 'annual';
  deviceFingerprint: string;
}

export interface ComplexInfo {
  id: string;
  name: string;
  status: 'active' | 'inactive' | 'pending_approval' | 'suspended';
  supervisorName?: string;
  supervisorPhone?: string;
  plan?: ComplexPlanTier;
  features?: ComplexFeatures;
  deviceFingerprint?: string;
  subscriptionExpiresAt?: string;
  isTrial?: boolean;
  activatedAt: string;
  createdAt?: string;
  lastSyncAt?: any;
  rejectionReason?: string;
  suspensionReason?: string;
  suspendedAt?: string;
  stats?: {
    studentsCount?: number;
    teachersCount?: number;
    circlesCount?: number;
    supervisorsCount?: number;
    lastPushedAt?: string;
    lastCalculatedAt?: string;
  };
}

export interface Teacher {
  id: string;
  fullName: string;
  name?: string;
  idNumber: string;
  phone: string;
  receiveMessages: boolean;
  specialization: string;
  status: 'active' | 'inactive';
  registrationDate: string;
  behaviorNotes?: BehaviorNote[];
  notes?: string;
  waEnabled?: boolean;
  username?: string;
  password?: string;
  role?: 'teacher' | 'supervisor' | 'admin';
  email?: string;
  hasAccount?: boolean;
  isSuperAdmin?: boolean;
  period?: string;
  isDeleted?: boolean;
  updatedAt?: string;
  syncStatus?: 'pending' | 'synced';
  complexId?: string;
}

export interface Circle {
  id: string;
  name: string;
  type: string;
  ageGroup: string;
  teacherId?: string;
  createdAt: string;
  period?: string;
  isDeleted?: boolean;
  updatedAt?: string;
  syncStatus?: 'pending' | 'synced';
  complexId?: string;
  trackingSettings?: CircleTrackingSettings;
}

export interface TeacherAttendanceRecord {
  id: string;
  date: string;
  trackingYear?: number;
  trackingMonth?: number;
  teacherId: string;
  status: AttendanceStatus;
  note?: string;
  isDeleted?: boolean;
  updatedAt?: string;
  syncStatus?: 'pending' | 'synced';
}

export type CycleDurationMethod =
  | 'start_and_weeks'
  | 'custom_dates';

export type CycleDurationPreset =
  | '2_weeks'
  | '4_weeks'
  | '6_weeks'
  | '8_weeks'
  | '12_weeks'
  | '16_weeks'
  | 'custom';

export type HolidayScope = 'complex' | 'circle';

export interface HolidayEntry {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  scope: HolidayScope;
  circleId?: string;
  cycleId?: string;
  complexId?: string;
  createdAt: string;
  updatedAt?: string;
  isDeleted?: boolean;
}

export interface CycleWeek {
  weekNumber: number;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  dates: string[];
  schoolDates: string[];
  weekendDates: string[];
  holidayDates: string[];
  workingDaysCount: number;
}

export interface AcademicCycle {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  durationMethod?: CycleDurationMethod;
  weeksCount?: number;
  durationPreset: CycleDurationPreset;
  status: 'active' | 'closed';
  holidays?: HolidayEntry[];
  complexId?: string;
  trackingYear?: number;
  trackingMonth?: number;
  createdAt: string;
  closedAt?: string;
  archiveId?: string;
  updatedAt?: string;
  isDeleted?: boolean;
}

export interface MonthArchive {
  id: string;
  name: string;
  timestamp: string;
  archiveType?: 'cycle' | 'legacy_month';
  cycleId?: string;
  studentsSnapshot: Student[];
  attendanceSnapshot: AttendanceRecord[];
  teacherAttendanceSnapshot?: TeacherAttendanceRecord[];
  circlesSnapshot?: Circle[];
  teachersSnapshot?: Teacher[];
  cycleSnapshot?: AcademicCycle;
  weeksSnapshot?: CycleWeek[];
  holidaysSnapshot?: HolidayEntry[];
  circleSettingsSnapshot?: {
    global?: CircleTrackingSettings;
    circleGeneralSettings?: Record<string, any>;
    circleTracks?: Record<string, TrackDefinition[]>;
  };
  overallPerformanceSnapshot?: number;
  trackingYear?: number;
  trackingMonth?: number;
  startDate?: string;
  endDate?: string;
  period?: string;
  isDeleted?: boolean;
  updatedAt?: string;
  syncStatus?: 'pending' | 'synced';
}

export interface ParentReportSnapshot {
  studentId: string;
  studentName: string;
  circleName: string;
  reportType: 'weekly' | 'monthly';
  monthName: string;
  month?: string;
  weekNumber: number | null;
  reportText: string;
  stats: {
    completionPercentage: number;
    memTotal: number;
    memTargetTotal: number;
    revTotal: number;
    revTargetTotal: number;
    cumTotal: number;
    cumTargetTotal: number;
    positiveNotes: number;
    negativeNotes: number;
    absencesCount: number;
    presentCount: number;
    lateCount: number;
    excusedCount?: number;
    purePresentCount?: number;
    attendanceRate?: number;
    circleRank?: number;
    totalCircleStudents?: number;
    periodRank?: number;
    totalPeriodStudents?: number;
    periodName?: string;
    globalRank?: number;
    totalGlobalStudents?: number;
  };
  weeklySchedule?: WeeklySchedule;
  teacherMessage?: string;
  generatedAt?: string;
  trendData?: {
    academic: { 
      name: string; 
      score: number | null;
      memAmount?: number;
      memExpected?: number;
      cumAmount?: number;
      cumExpected?: number;
      revAmount?: number;
      revExpected?: number;
      mistakes?: number;
    }[];
    attendance: { 
      name: string; 
      score: number; 
      pointColor?: string; 
      streak?: number;
      presence?: number;
    }[];
  };
}

export interface ParentLink {
  id?: string;
  token: string;
  parentName: string;
  studentIds?: string[];
  expiryDate?: string;
  expiresAt?: string;
  createdAt?: string;
  durationDays?: number;
  status?: 'active' | 'inactive';
  clickCount?: number;
  lastOpenedAt?: string;
  reports: ParentReportSnapshot[];
}

export interface ExpenseTransaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  description: string;
  date: string;
  addedBy?: string;
  addedAt: string;
  period?: string;
  isDeleted?: boolean;
  updatedAt?: string;
  syncStatus?: 'pending' | 'synced';
}

export type ChallengeType = 'memorization' | 'review' | 'cumulative' | 'comprehensive';

export interface ChallengeTarget {
  memorization?: number;
  review?: number;
  cumulative?: number;
}

export interface Challenge {
  id: string;
  title: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  type: ChallengeType;
  targets: ChallengeTarget;
  studentIds: string[];
  createdAt: string;
  period?: string;
  isDeleted?: boolean;
  updatedAt?: string;
  syncStatus?: 'pending' | 'synced';
}

export type ProgramCriterionType = 'auto_memorization' | 'auto_review' | 'auto_cumulative' | 'manual';

export interface ProgramCriterion {
  id: string;
  programId: string;
  name: string;
  type: ProgramCriterionType;
  points: number;
  period?: string;
  isDeleted?: boolean;
  updatedAt?: string;
  syncStatus?: 'pending' | 'synced';
}

export interface ProgramParticipant {
  id: string;
  programId: string;
  studentId: string;
  period?: string;
  isDeleted?: boolean;
  updatedAt?: string;
  syncStatus?: 'pending' | 'synced';
}

export interface ProgramRecord {
  id: string;
  programId: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  criteriaId: string;
  isChecked: boolean;
  isManualOverride?: boolean;
  period?: string;
  isDeleted?: boolean;
  updatedAt?: string;
  syncStatus?: 'pending' | 'synced';
}

export interface Program {
  id: string;
  name: string;
  isActive: boolean;
  period?: string;
  isDeleted?: boolean;
  updatedAt?: string;
  syncStatus?: 'pending' | 'synced';
}
