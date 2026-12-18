<!-- CODEMAP_FINGERPRINT: cd71de392b4c23a032626860 -->
# خريطة الاعتماديات ونطاق التأثير (DEPENDENCY_MAP.md)

> **مستند مولّد آلياً عبر `ts-morph` (`npm run codemap`).**
> يوضح العلاقات بين الوحدات، والملفات التي تتأثر عند تعديل أي ملف (`Used By / Blast Radius`)، والقنوات المشتركة.

## ⚠️ حدود تحليل الاعتماديات الثابت (Limitations of Static Analysis)
1. **التحليل الثابت ليس ضماناً شاملاً لكشف جميع الآثار الجانبية:** يعتمد هذا الفهرس على تحليل شجرة `import/export` الثابتة ومسح الأنماط النصية.
2. **الاقتران الديناميكي في وقت التشغيل (Runtime Coupling):** الأحداث المرسلة عبر `window.dispatchEvent(new CustomEvent(...))`، ومفاتيح `localStorage`، وأحداث `Socket.IO`، ومستمعات `Firestore onSnapshot` قد تنشئ ترابطاً بين ملفين لا يستورد أحدهما الآخر مباشرة.
3. **واجب المطور / الـ AI Agent:** راجع دائماً قسم **"قنوات الاقتران الديناميكي"** أدناه وشغّل الاختبارات المرجعية والوظيفية بعد كل تعديل.

- **حالة حدود الطبقات المعمارية:** `سليمة (0 مخالفات)`
- **البصمة الهيكلية (AST Fingerprint):** `cd71de392b4c23a032626860`

---

## 1. الوحدات ذات نطاق التأثير الأعلى (High Blast-Radius Modules)

| الملف | النطاق | عدد الملفات المعتمدة عليه | مستوى الحساسية |
| :--- | :--- | :---: | :--- |
| `src/types.ts` | Application/Root | **146** | `🔴 HIGH_IMPACT` |
| `src/core/engines/calendar/index.ts` | Core/Engines | **58** | `🔴 HIGH_IMPACT` |
| `src/core/engines/quran/index.ts` | Core/Engines | **34** | `🔴 HIGH_IMPACT` |
| `src/utils/api.ts` | Core/Engines & Utils | **32** | `🔴 HIGH_IMPACT` |
| `src/context/CircleSettingsContext.tsx` | Client/Context | **27** | `🔴 HIGH_IMPACT` |
| `src/utils/complexManager.ts` | Core/Engines & Utils | **26** | `🔴 HIGH_IMPACT` |
| `src/core/engines/scoring/index.ts` | Core/Engines | **24** | `🔴 HIGH_IMPACT` |
| `src/firebase.ts` | Application/Root | **19** | `🔴 HIGH_IMPACT` |
| `src/server/storage/fileStore.ts` | Server/Backend | **17** | `🔴 HIGH_IMPACT` |
| `src/data/quranBlocks.ts` | Core/QuranData | **15** | `🔴 HIGH_IMPACT` |
| `src/data/quranMetadata.ts` | Core/QuranData | **15** | `🔴 HIGH_IMPACT` |
| `src/app/types.ts` | Application/Shell | **14** | `🔴 HIGH_IMPACT` |
| `src/features/reports/index.ts` | Features/Reports | **14** | `🔴 HIGH_IMPACT` |
| `src/config/navigation.tsx` | Application/Root | **12** | `🔴 HIGH_IMPACT` |
| `src/features/shared/modals/index.ts` | Features/Shared | **12** | `🔴 HIGH_IMPACT` |
| `src/components/PeriodSelect.tsx` | Features/Components | **10** | `🔴 HIGH_IMPACT` |
| `src/config.ts` | Application/Root | **10** | `🔴 HIGH_IMPACT` |
| `src/features/supervision/types.ts` | Application/Root | **10** | `🔴 HIGH_IMPACT` |
| `src/hooks/useSharedDB.ts` | Client/Hooks | **10** | `🔴 HIGH_IMPACT` |
| `src/server/auth.ts` | Server/Backend | **10** | `🔴 HIGH_IMPACT` |
| `src/server/middlewares/authMiddleware.ts` | Server/Backend | **10** | `🔴 HIGH_IMPACT` |
| `src/features/tour/tourConfig.ts` | Application/Root | **9** | `🔴 HIGH_IMPACT` |
| `src/features/tracking/index.ts` | Features/Tracking | **9** | `🔴 HIGH_IMPACT` |
| `src/features/tracking/types.ts` | Features/Tracking | **9** | `🔴 HIGH_IMPACT` |
| `src/AppComponents.tsx` | Application/Root | **8** | `🔴 HIGH_IMPACT` |
| `src/components/CommonUI.tsx` | Features/Components | **8** | `🔴 HIGH_IMPACT` |
| `src/components/FormField.tsx` | Features/Components | **8** | `🔴 HIGH_IMPACT` |
| `src/core/engines/data/index.ts` | Core/Engines | **8** | `🔴 HIGH_IMPACT` |
| `src/features/statistics/types.ts` | Application/Root | **8** | `🔴 HIGH_IMPACT` |
| `src/services/cloudSync.ts` | Client/Services | **8** | `🔴 HIGH_IMPACT` |
| `src/utils/adminPermissionsGuard.ts` | Core/Engines & Utils | **8** | `🔴 HIGH_IMPACT` |
| `src/components/AttendanceView.tsx` | Features/Components | **7** | `🟡 MEDIUM_IMPACT` |
| `src/features/mushaf/types.ts` | Application/Root | **7** | `🟡 MEDIUM_IMPACT` |
| `src/features/tracking/services/smartTrackingService.ts` | Features/Tracking | **7** | `🟡 MEDIUM_IMPACT` |
| `src/components/BrandComponents.tsx` | Features/Components | **6** | `🟡 MEDIUM_IMPACT` |
| `src/core/engines/tracking/index.ts` | Core/Engines | **6** | `🟡 MEDIUM_IMPACT` |
| `src/features/mushaf/engine/mushafEngine.ts` | Application/Root | **6** | `🟡 MEDIUM_IMPACT` |
| `src/features/settings/types.ts` | Features/Settings | **6** | `🟡 MEDIUM_IMPACT` |
| `src/features/students/modals/index.ts` | Features/Students | **6** | `🟡 MEDIUM_IMPACT` |
| `packages/ui/index.ts` | DesignSystem/Core | **5** | `🟡 MEDIUM_IMPACT` |
| `src/components/StudentSmartSetup.tsx` | Features/Components | **5** | `🟡 MEDIUM_IMPACT` |
| `src/core/engines/quran/mushafLines.ts` | Core/Engines | **5** | `🟡 MEDIUM_IMPACT` |
| `src/core/engines/scoring/scoringConfigAndIndexes.ts` | Core/Engines | **5** | `🟡 MEDIUM_IMPACT` |
| `src/features/circles/modals/index.ts` | Features/Circles | **5** | `🟡 MEDIUM_IMPACT` |
| `src/features/students/components/UnconfiguredCurriculumCard.tsx` | Features/Students | **5** | `🟡 MEDIUM_IMPACT` |
| `src/features/tour/components/TahbeerStarMark.tsx` | Application/Root | **5** | `🟡 MEDIUM_IMPACT` |
| `src/utils/localAuth.ts` | Core/Engines & Utils | **5** | `🟡 MEDIUM_IMPACT` |
| `src/core/engines/calendar/cyclesEngine.ts` | Core/Engines | **4** | `🟡 MEDIUM_IMPACT` |
| `src/features/attendance/modals/index.ts` | Features/Attendance | **4** | `🟡 MEDIUM_IMPACT` |
| `src/features/cycles/CycleFormFields.tsx` | Application/Root | **4** | `🟡 MEDIUM_IMPACT` |
| `src/features/mushaf/index.ts` | Application/Root | **4** | `🟡 MEDIUM_IMPACT` |
| `src/features/reports/metrics/studentFollowupSheetEngine.ts` | Features/Reports | **4** | `🟡 MEDIUM_IMPACT` |
| `src/features/settings/index.ts` | Features/Settings | **4** | `🟡 MEDIUM_IMPACT` |
| `src/features/students/components/SiblingManagement.tsx` | Features/Students | **4** | `🟡 MEDIUM_IMPACT` |
| `src/features/teachers/modals/index.ts` | Features/Teachers | **4** | `🟡 MEDIUM_IMPACT` |
| `src/features/tour/components/SpotlightCoachmarkLayer.tsx` | Application/Root | **4** | `🟡 MEDIUM_IMPACT` |
| `src/server/email.ts` | Server/Backend | **4** | `🟡 MEDIUM_IMPACT` |
| `src/server/modules/archives/archivesService.ts` | Server/Backend | **4** | `🟡 MEDIUM_IMPACT` |
| `src/server/modules/backup/backupService.ts` | Server/Backend | **4** | `🟡 MEDIUM_IMPACT` |
| `src/server/modules/cycles/cyclesMigrationService.ts` | Server/Backend | **4** | `🟡 MEDIUM_IMPACT` |
| `src/services/offlineSyncQueue.ts` | Client/Services | **4** | `🟡 MEDIUM_IMPACT` |
| `packages/ui/tokens/tokens.ts` | DesignSystem/Tokens | **3** | `🟢 LOW_IMPACT` |
| `src/app/index.ts` | Application/Shell | **3** | `🟢 LOW_IMPACT` |
| `src/app/services/studentStatsResolver.ts` | Application/Shell | **3** | `🟢 LOW_IMPACT` |
| `src/app/views/DashboardCirclesView.tsx` | Application/Shell | **3** | `🟢 LOW_IMPACT` |
| `src/components/GraphicalCharts.tsx` | Features/Components | **3** | `🟢 LOW_IMPACT` |
| `src/components/ManualTrackingView.tsx` | Features/Components | **3** | `🟢 LOW_IMPACT` |
| `src/components/StatisticsView.tsx` | Features/Components | **3** | `🟢 LOW_IMPACT` |
| `src/components/WelcomeReturnCelebrationModal.tsx` | Features/Components | **3** | `🟢 LOW_IMPACT` |
| `src/core/engines/scoring/dailyScoring.ts` | Core/Engines | **3** | `🟢 LOW_IMPACT` |
| `src/core/engines/scoring/unifiedEvaluation.ts` | Core/Engines | **3** | `🟢 LOW_IMPACT` |
| `src/features/communication/portableSender.ts` | Application/Root | **3** | `🟢 LOW_IMPACT` |
| `src/features/mushaf/components/AyahNoteSheet.tsx` | Application/Root | **3** | `🟢 LOW_IMPACT` |
| `src/features/mushaf/components/MushafPageCanvas.tsx` | Application/Root | **3** | `🟢 LOW_IMPACT` |
| `src/features/reports/parent-portal/ParentReportView.tsx` | Features/Reports | **3** | `🟢 LOW_IMPACT` |
| `src/features/settings/tabs/GeneralIdentityTab.tsx` | Features/Settings | **3** | `🟢 LOW_IMPACT` |
| `src/features/shared/modals/ConfirmDialog.tsx` | Features/Shared | **3** | `🟢 LOW_IMPACT` |
| `src/features/statistics/index.ts` | Application/Root | **3** | `🟢 LOW_IMPACT` |
| `src/features/statistics/services/statisticsAdapter.ts` | Application/Root | **3** | `🟢 LOW_IMPACT` |
| `src/features/students/components/CurriculumQuickSetupView.tsx` | Features/Students | **3** | `🟢 LOW_IMPACT` |
| `src/features/supervision/components/SupervisorPaginationBar.tsx` | Application/Root | **3** | `🟢 LOW_IMPACT` |
| `src/features/tour/index.ts` | Application/Root | **3** | `🟢 LOW_IMPACT` |
| `src/hooks/useStudents.ts` | Client/Hooks | **3** | `🟢 LOW_IMPACT` |
| `src/server/middlewares/rateLimiter.ts` | Server/Backend | **3** | `🟢 LOW_IMPACT` |
| `src/server/security.ts` | Server/Backend | **3** | `🟢 LOW_IMPACT` |
| `src/services/dirtyQueue.ts` | Client/Services | **3** | `🟢 LOW_IMPACT` |
| `src/utils/phone.ts` | Core/Engines & Utils | **3** | `🟢 LOW_IMPACT` |
| `src/utils/versionManager.ts` | Core/Engines & Utils | **3** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/Alert.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/Badge.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/Button.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/Card.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/Dialog.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/DropdownMenu.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/EmptyState.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/FormField.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/Input.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/Label.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/Skeleton.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/Table.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/Tabs.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/ThemeToggle.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `packages/ui/primitives/Toast.tsx` | DesignSystem/Primitives | **2** | `🟢 LOW_IMPACT` |
| `scripts/codemap/analyzer.ts` | Tooling & Verification | **2** | `🟢 LOW_IMPACT` |
| `src/app/components/ArchiveModeBanner.tsx` | Application/Shell | **2** | `🟢 LOW_IMPACT` |
| `src/app/layout/AppHeader.tsx` | Application/Shell | **2** | `🟢 LOW_IMPACT` |
| `src/app/layout/AppMobileNav.tsx` | Application/Shell | **2** | `🟢 LOW_IMPACT` |
| `src/app/layout/AppSidebar.tsx` | Application/Shell | **2** | `🟢 LOW_IMPACT` |
| `src/app/views/StudentsAndTeachersDirectoryView.tsx` | Application/Shell | **2** | `🟢 LOW_IMPACT` |
| `src/components/AppModals.tsx` | Features/Components | **2** | `🟢 LOW_IMPACT` |
| `src/components/ArchivesView.tsx` | Features/Components | **2** | `🟢 LOW_IMPACT` |
| `src/components/CircleTracksManager.tsx` | Features/Components | **2** | `🟢 LOW_IMPACT` |
| `src/components/CloseMonthModal.tsx` | Features/Components | **2** | `🟢 LOW_IMPACT` |
| `src/components/ForgotPasswordModal.tsx` | Features/Components | **2** | `🟢 LOW_IMPACT` |
| `src/components/PrivacyComponents.tsx` | Features/Components | **2** | `🟢 LOW_IMPACT` |
| `src/components/StudentDetailFullView.tsx` | Features/Components | **2** | `🟢 LOW_IMPACT` |
| `src/components/StudentModal.tsx` | Features/Components | **2** | `🟢 LOW_IMPACT` |
| `src/components/StudentSchedulesView.tsx` | Features/Components | **2** | `🟢 LOW_IMPACT` |
| `src/context/FeatureFlagsContext.tsx` | Client/Context | **2** | `🟢 LOW_IMPACT` |
| `src/core/engines/data/dataIndexing.ts` | Core/Engines | **2** | `🟢 LOW_IMPACT` |
| `src/core/engines/quran/curriculumSegments.ts` | Core/Engines | **2** | `🟢 LOW_IMPACT` |
| `src/core/engines/scoring/periodScoring.ts` | Core/Engines | **2** | `🟢 LOW_IMPACT` |
| `src/data/quranLayout.ts` | Core/QuranData | **2** | `🟢 LOW_IMPACT` |
| `src/features/cycles/CycleSetupModal.tsx` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/cycles/index.ts` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/mushaf/components/InteractiveMushafModal.tsx` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/mushaf/components/StudentMushafReview.tsx` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/mushaf/services/mushafDataStore.ts` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/reports/components/BulkFollowupSheetsPdfModal.tsx` | Features/Reports | **2** | `🟢 LOW_IMPACT` |
| `src/features/reports/components/StudentFollowupSheetView.tsx` | Features/Reports | **2** | `🟢 LOW_IMPACT` |
| `src/features/reports/digital-reports/DigitalReports.tsx` | Features/Reports | **2** | `🟢 LOW_IMPACT` |
| `src/features/reports/exporters/csvExporter.ts` | Features/Reports | **2** | `🟢 LOW_IMPACT` |
| `src/features/reports/metrics/customStudentReportEngine.ts` | Features/Reports | **2** | `🟢 LOW_IMPACT` |
| `src/features/reports/metrics/studentReportMetrics.ts` | Features/Reports | **2** | `🟢 LOW_IMPACT` |
| `src/features/reports/modals/BatchPerformanceReportModal.tsx` | Features/Reports | **2** | `🟢 LOW_IMPACT` |
| `src/features/reports/modals/CsvStudentsImportModal.tsx` | Features/Reports | **2** | `🟢 LOW_IMPACT` |
| `src/features/reports/modals/CustomStudentsReportSection.tsx` | Features/Reports | **2** | `🟢 LOW_IMPACT` |
| `src/features/reports/modals/StatisticalReportModal.tsx` | Features/Reports | **2** | `🟢 LOW_IMPACT` |
| `src/features/settings/modals/BackupRestoreModals.tsx` | Features/Settings | **2** | `🟢 LOW_IMPACT` |
| `src/features/settings/modals/MaintenanceModals.tsx` | Features/Settings | **2** | `🟢 LOW_IMPACT` |
| `src/features/settings/SettingsView.tsx` | Features/Settings | **2** | `🟢 LOW_IMPACT` |
| `src/features/settings/tabs/BackupRestoreTab.tsx` | Features/Settings | **2** | `🟢 LOW_IMPACT` |
| `src/features/settings/tabs/CloudSyncTab.tsx` | Features/Settings | **2** | `🟢 LOW_IMPACT` |
| `src/features/settings/tabs/ComplexSecurityTab.tsx` | Features/Settings | **2** | `🟢 LOW_IMPACT` |
| `src/features/settings/tabs/DangerZoneTab.tsx` | Features/Settings | **2** | `🟢 LOW_IMPACT` |
| `src/features/settings/utils/backupStorageUtils.ts` | Features/Settings | **2** | `🟢 LOW_IMPACT` |
| `src/features/statistics/components/AcademicMonitoringChart.tsx` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/statistics/components/AttendanceMonitoringChart.tsx` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/statistics/components/BehaviorMonitoringChart.tsx` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/supervision/components/SupervisionCategoryFilter.tsx` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/supervision/hooks/useSupervisorFollowupData.ts` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/tour/components/TourGuidePath.tsx` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/tour/components/TourOpeningStage.tsx` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/tour/curriculumTourSteps.ts` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/tour/mushafTourSteps.ts` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/tour/tourStorage.ts` | Application/Root | **2** | `🟢 LOW_IMPACT` |
| `src/features/tracking/components/CumulativeTrackCard.tsx` | Features/Tracking | **2** | `🟢 LOW_IMPACT` |
| `src/features/tracking/components/MemorizationTrackCard.tsx` | Features/Tracking | **2** | `🟢 LOW_IMPACT` |
| `src/features/tracking/components/RecordedSessionView.tsx` | Features/Tracking | **2** | `🟢 LOW_IMPACT` |
| `src/features/tracking/components/ReviewTrackCard.tsx` | Features/Tracking | **2** | `🟢 LOW_IMPACT` |
| `src/features/tracking/components/SessionOverlays.tsx` | Features/Tracking | **2** | `🟢 LOW_IMPACT` |
| `src/features/tracking/components/SmartTrackingFooter.tsx` | Features/Tracking | **2** | `🟢 LOW_IMPACT` |
| `src/features/tracking/components/SmartTrackingHeader.tsx` | Features/Tracking | **2** | `🟢 LOW_IMPACT` |
| `src/features/tracking/components/StudentProfileBanner.tsx` | Features/Tracking | **2** | `🟢 LOW_IMPACT` |
| `src/features/tracking/hooks/useSmartTrackingSession.ts` | Features/Tracking | **2** | `🟢 LOW_IMPACT` |
| `src/hooks/useArchives.ts` | Client/Hooks | **2** | `🟢 LOW_IMPACT` |
| `src/hooks/useAttendance.ts` | Client/Hooks | **2** | `🟢 LOW_IMPACT` |
| `src/hooks/useCircles.ts` | Client/Hooks | **2** | `🟢 LOW_IMPACT` |
| `src/hooks/useLandingSettings.ts` | Client/Hooks | **2** | `🟢 LOW_IMPACT` |
| `src/hooks/usePermissions.ts` | Client/Hooks | **2** | `🟢 LOW_IMPACT` |
| `src/hooks/usePrivacyMode.ts` | Client/Hooks | **2** | `🟢 LOW_IMPACT` |
| `src/hooks/useSendingTracker.ts` | Client/Hooks | **2** | `🟢 LOW_IMPACT` |
| `src/hooks/useTeachers.ts` | Client/Hooks | **2** | `🟢 LOW_IMPACT` |
| `src/server/modules/auth/authService.ts` | Server/Backend | **2** | `🟢 LOW_IMPACT` |
| `src/server/modules/tracking/trackingSettingsService.ts` | Server/Backend | **2** | `🟢 LOW_IMPACT` |
| `src/server/modules/whatsapp/whatsappEngine.ts` | Server/Backend | **2** | `🟢 LOW_IMPACT` |
| `src/server/modules/whatsapp/whatsappMasking.ts` | Server/Backend | **2** | `🟢 LOW_IMPACT` |
| `src/server/modules/whatsapp/whatsappStorage.ts` | Server/Backend | **2** | `🟢 LOW_IMPACT` |
| `src/services/academicCalendarSync.ts` | Client/Services | **2** | `🟢 LOW_IMPACT` |
| `src/services/cloudDirectSync.ts` | Client/Services | **2** | `🟢 LOW_IMPACT` |
| `src/utils/date.ts` | Core/Engines & Utils | **2** | `🟢 LOW_IMPACT` |
| `src/utils/imageSecurity.ts` | Core/Engines & Utils | **2** | `🟢 LOW_IMPACT` |
| `src/utils/quranLinesEngine.ts` | Core/Engines & Utils | **2** | `🟢 LOW_IMPACT` |
| `src/utils/scoringEngine.ts` | Core/Engines & Utils | **2** | `🟢 LOW_IMPACT` |

---

## 2. تفاصيل الاعتماديات وقنوات الاقتران لكل ملف

### `packages/ui/index.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 17):** `packages/ui/primitives/Alert.tsx`, `packages/ui/primitives/Badge.tsx`, `packages/ui/primitives/Button.tsx`, `packages/ui/primitives/Card.tsx`, `packages/ui/primitives/Dialog.tsx`, `packages/ui/primitives/DropdownMenu.tsx`, `packages/ui/primitives/EmptyState.tsx`, `packages/ui/primitives/FormField.tsx`, `packages/ui/primitives/Input.tsx`, `packages/ui/primitives/Label.tsx`, `packages/ui/primitives/Skeleton.tsx`, `packages/ui/primitives/Table.tsx`, `packages/ui/primitives/Tabs.tsx`, `packages/ui/primitives/ThemeToggle.tsx`, `packages/ui/primitives/Toast.tsx`, `packages/ui/showcase/DesignSystemShowcase.tsx`, `packages/ui/tokens/tokens.ts`
- **يتأثر بتعديله (`Used By` — 5):** `scripts/tests/ui-design-system.test.ts`, `src/features/statistics/components/AcademicMonitoringChart.tsx`, `src/features/statistics/components/AttendanceMonitoringChart.tsx`, `src/features/statistics/components/BehaviorMonitoringChart.tsx`, `src/features/statistics/components/RankingsSection.tsx`

### `packages/ui/primitives/Alert.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `packages/ui/primitives/Badge.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `packages/ui/primitives/Button.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `packages/ui/primitives/Card.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `packages/ui/primitives/Dialog.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `packages/ui/primitives/DropdownMenu.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `packages/ui/primitives/EmptyState.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `packages/ui/primitives/FormField.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `packages/ui/primitives/Label.tsx`
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `packages/ui/primitives/Input.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `packages/ui/primitives/Label.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/primitives/FormField.tsx`

### `packages/ui/primitives/Skeleton.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `packages/ui/primitives/Table.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `packages/ui/primitives/Tabs.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `packages/ui/primitives/ThemeToggle.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `packages/ui/tokens/tokens.ts`
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `packages/ui/primitives/Toast.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `packages/ui/index.ts`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `packages/ui/showcase/DesignSystemShowcase.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 15):** `packages/ui/primitives/Alert.tsx`, `packages/ui/primitives/Badge.tsx`, `packages/ui/primitives/Button.tsx`, `packages/ui/primitives/Card.tsx`, `packages/ui/primitives/Dialog.tsx`, `packages/ui/primitives/DropdownMenu.tsx`, `packages/ui/primitives/EmptyState.tsx`, `packages/ui/primitives/FormField.tsx`, `packages/ui/primitives/Input.tsx`, `packages/ui/primitives/Skeleton.tsx`, `packages/ui/primitives/Table.tsx`, `packages/ui/primitives/Tabs.tsx`, `packages/ui/primitives/ThemeToggle.tsx`, `packages/ui/primitives/Toast.tsx`, `packages/ui/tokens/tokens.ts`
- **يتأثر بتعديله (`Used By` — 1):** `packages/ui/index.ts`

### `packages/ui/tokens/tokens.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 3):** `packages/ui/index.ts`, `packages/ui/primitives/ThemeToggle.tsx`, `packages/ui/showcase/DesignSystemShowcase.tsx`

### `scripts/codemap/analyzer.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `scripts/codemap/generator.ts`, `scripts/codemap/verifier.ts`

### `scripts/codemap/generator.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `scripts/codemap/analyzer.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `scripts/codemap/verifier.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `scripts/codemap/analyzer.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `scripts/tests/e2e-harness.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/features/circles/modals/index.ts`, `src/features/reports/index.ts`, `src/features/settings/index.ts`, `src/features/shared/modals/index.ts`, `src/features/students/modals/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `scripts/tests/e2e-phase5-harness.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 7):** `src/app/index.ts`, `src/components/AttendanceView.tsx`, `src/components/ManualTrackingView.tsx`, `src/config/navigation.tsx`, `src/context/CircleSettingsContext.tsx`, `src/features/tracking/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*
- **مفاتيح `localStorage` المرتبطة:** `sms_e2e_phase5_attendance`, `sms_e2e_phase5_students`

### `scripts/tests/engines-equivalence.test.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 9):** `src/core/engines/calendar/index.ts`, `src/core/engines/data/index.ts`, `src/core/engines/quran/index.ts`, `src/core/engines/scoring/index.ts`, `src/services/dataProcessor.ts`, `src/types.ts`, `src/utils/date.ts`, `src/utils/quranLinesEngine.ts`, `src/utils/scoringEngine.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `scripts/tests/phase1-unified-tracking.test.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/context/CircleSettingsContext.tsx`, `src/core/engines/quran/index.ts`, `src/core/engines/tracking/index.ts`, `src/data/quranBlocks.ts`, `src/features/tracking/services/smartTrackingService.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `scripts/tests/phase2-cycles-archives.test.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 16):** `src/app/components/ArchiveModeBanner.tsx`, `src/app/layout/AppHeader.tsx`, `src/components/ArchivesView.tsx`, `src/components/StatisticsView.tsx`, `src/components/StudentDetailFullView.tsx`, `src/context/CircleSettingsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/core/engines/quran/index.ts`, `src/core/engines/scoring/index.ts`, `src/data/quranBlocks.ts`, `src/features/cycles/index.ts`, `src/features/settings/tabs/GeneralIdentityTab.tsx`, `src/features/tracking/index.ts`, `src/features/tracking/services/smartTrackingService.ts`, `src/server/modules/cycles/cyclesMigrationService.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*
- **مسارات `REST API` المرتبطة:** `/api/admin/users/create`, `/api/auth/login`, `/api/cycles`, `/api/cycles/CYC-LIVE-1`, `/api/cycles/CYC-LIVE-1/close`, `/api/data/attendance`, `/api/data/circles`, `/api/data/cycles`, `/api/data/students`, `/api/data/teachers`, `/api/holidays`

### `scripts/tests/phase4-modals-settings.test.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 10):** `src/components/AppModals.tsx`, `src/components/SettingsView.tsx`, `src/features/attendance/modals/index.ts`, `src/features/circles/modals/index.ts`, `src/features/reports/index.ts`, `src/features/settings/index.ts`, `src/features/shared/modals/index.ts`, `src/features/students/modals/index.ts`, `src/features/teachers/modals/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`, `sms_site_name`, `sms_students_data`

### `scripts/tests/phase5-app-tracking.test.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 13):** `src/AppComponents.tsx`, `src/app/index.ts`, `src/components/AttendanceView.tsx`, `src/components/ManualTrackingView.tsx`, `src/components/SmartTrackingSession.tsx`, `src/components/StudentSmartSetup.tsx`, `src/config/navigation.tsx`, `src/context/CircleSettingsContext.tsx`, `src/core/engines/quran/index.ts`, `src/core/engines/scoring/index.ts`, `src/features/students/components/CurriculumQuickSetupView.tsx`, `src/features/tracking/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `scripts/tests/phase6-server-architecture.test.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/features/communication/portableSender.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*
- **مسارات `REST API` المرتبطة:** `/api/academic-settings`, `/api/admin/archive-month`, `/api/admin/parent-reports/create`, `/api/admin/system/backup`, `/api/admin/system/restore`, `/api/admin/system/snapshots`, `/api/admin/system/wipe`, `/api/admin/users`, `/api/admin/users/create`, `/api/auth/login`, `/api/auth/me`, `/api/auth/register` (+19 مسار)

### `scripts/tests/reports-system.test.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 9):** `src/components/AppModals.tsx`, `src/components/BatchPerformanceReportModal.tsx`, `src/components/CsvStudentsImportModal.tsx`, `src/components/DigitalReports.tsx`, `src/components/ParentReportView.tsx`, `src/components/StatisticalReportModal.tsx`, `src/context/CircleSettingsContext.tsx`, `src/features/reports/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `scripts/tests/scoring-baseline.test.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/types.ts`, `src/utils/quranLinesEngine.ts`, `src/utils/scoringEngine.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `scripts/tests/smart-tracking-stages.test.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/core/engines/quran/index.ts`, `src/core/engines/scoring/index.ts`, `src/data/quranBlocks.ts`, `src/features/reports/metrics/studentFollowupSheetEngine.ts`, `src/features/tracking/services/smartTrackingService.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `scripts/tests/statistics-scoring-unified.test.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 7):** `src/app/services/studentStatsResolver.ts`, `src/components/GraphicalCharts.tsx`, `src/components/StatisticsView.tsx`, `src/context/CircleSettingsContext.tsx`, `src/core/engines/scoring/unifiedEvaluation.ts`, `src/features/statistics/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*
- **مفاتيح `localStorage` المرتبطة:** `sms_penalty_absence`, `sms_penalty_excused`, `sms_penalty_late`, `sms_penalty_mistake`, `sms_weight_academic`, `sms_weight_attendance`, `sms_weight_behavior`, `sms_weight_cumulative`, `sms_weight_memorization`, `sms_weight_review`

### `scripts/tests/tahbeer-release-tour.test.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 13):** `src/app/layout/AppMobileNav.tsx`, `src/app/layout/AppSidebar.tsx`, `src/app/views/DashboardCirclesView.tsx`, `src/config/navigation.tsx`, `src/context/CircleSettingsContext.tsx`, `src/features/mushaf/components/AyahNoteSheet.tsx`, `src/features/mushaf/components/InteractiveMushafModal.tsx`, `src/features/mushaf/components/MushafPageCanvas.tsx`, `src/features/reports/index.ts`, `src/features/students/components/CurriculumQuickSetupView.tsx`, `src/features/tour/index.ts`, `src/features/tracking/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `scripts/tests/ui-design-system.test.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `packages/ui/index.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `server.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/server/app.ts`, `src/server/email.ts`, `src/server/middlewares/authMiddleware.ts`, `src/server/middlewares/rateLimiter.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `src/App.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 17):** `src/app/index.ts`, `src/components/WelcomeReturnCelebrationModal.tsx`, `src/context/CircleSettingsContext.tsx`, `src/context/FeatureFlagsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/core/engines/quran/index.ts`, `src/features/tour/index.ts`, `src/hooks/useAcademicCycles.ts`, `src/hooks/useArchives.ts`, `src/hooks/useAttendance.ts`, `src/hooks/useCircles.ts`, `src/hooks/usePermissions.ts`, `src/hooks/useStudents.ts`, `src/hooks/useTeacherAttendance.ts`, `src/hooks/useTeachers.ts`, `src/types.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/main.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`
- **أحداث `CustomEvent` المشتركة:** `sms-preview-welcome-celebration`, `sms-tour-close-a4-preview`
- **مسارات `REST API` المرتبطة:** `/api/admin/users/delete`

### `src/app/components/ArchiveModeBanner.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `scripts/tests/phase2-cycles-archives.test.ts`, `src/app/index.ts`

### `src/app/hooks/useAppAcademicState.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 9):** `src/app/services/studentStatsResolver.ts`, `src/app/types.ts`, `src/core/engines/calendar/index.ts`, `src/core/engines/scoring/index.ts`, `src/core/engines/tracking/index.ts`, `src/services/academicCalendarSync.ts`, `src/types.ts`, `src/utils/api.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_academic_month_start_date`, `sms_active_tracking_month`, `sms_active_tracking_year`, `sms_manual_tracking_enabled`
- **أحداث `CustomEvent` المشتركة:** `sms-academic-settings-updated`, `sms-server-save-error`
- **مسارات `REST API` المرتبطة:** `/api/admin/archive-month`, `/api/admin/system/snapshots`, `/api/time/hijri`

### `src/app/hooks/useAppAuthAndGates.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/app/types.ts`, `src/utils/adminPermissionsGuard.ts`, `src/utils/complexManager.ts`, `src/utils/versionManager.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`, `sms_logged_in_user`, `sms_logout_save_error_reason`, `sms_site_logo`, `sms_site_name`, `sms_user_role`
- **أحداث `CustomEvent` المشتركة:** `sms-complex-activated`, `sms-complex-status-changed`, `sms-complex-unlinked`, `sms-open-master`, `sms-server-save-error`, `sms-trigger-version-check`, `sms-unauthorized-auth`

### `src/app/hooks/useAppCloudSync.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/services/cloudSync.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/index.ts`

### `src/app/hooks/useAppNavigation.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/app/types.ts`, `src/config/navigation.tsx`, `src/types.ts`, `src/utils/adminPermissionsGuard.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_lite_mode`, `sms_sidebar_categories`, `sms_sidebar_collapsed`

### `src/app/hooks/useAppStudentsDirectory.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/app/types.ts`, `src/core/engines/calendar/index.ts`, `src/core/engines/data/index.ts`, `src/features/students/components/SiblingManagement.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/index.ts`

### `src/app/index.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 16):** `src/app/components/ArchiveModeBanner.tsx`, `src/app/hooks/useAppAcademicState.ts`, `src/app/hooks/useAppAuthAndGates.ts`, `src/app/hooks/useAppCloudSync.ts`, `src/app/hooks/useAppNavigation.ts`, `src/app/hooks/useAppStudentsDirectory.ts`, `src/app/layout/AppAccessGates.tsx`, `src/app/layout/AppHeader.tsx`, `src/app/layout/AppMobileNav.tsx`, `src/app/layout/AppSidebar.tsx`, `src/app/modals/AppShellModals.tsx`, `src/app/services/studentStatsResolver.ts`, `src/app/types.ts`, `src/app/views/AppViewRouter.tsx`, `src/app/views/DashboardCirclesView.tsx`, `src/app/views/StudentsAndTeachersDirectoryView.tsx`
- **يتأثر بتعديله (`Used By` — 3):** `scripts/tests/e2e-phase5-harness.tsx`, `scripts/tests/phase5-app-tracking.test.ts`, `src/App.tsx`

### `src/app/layout/AppAccessGates.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 9):** `src/app/types.ts`, `src/components/ComplexActivationModal.tsx`, `src/components/ComplexSuspendedScreen.tsx`, `src/components/LandingView.tsx`, `src/components/LoginView.tsx`, `src/components/master-portal/TahbeerMasterDashboard.tsx`, `src/features/communication/PortableDispatchPortal.tsx`, `src/features/reports/index.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/index.ts`

### `src/app/layout/AppHeader.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 8):** `src/app/types.ts`, `src/components/BellNotificationsSystem.tsx`, `src/components/NetworkStatusWidget.tsx`, `src/components/PeriodSelect.tsx`, `src/config.ts`, `src/config/navigation.tsx`, `src/core/engines/calendar/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `scripts/tests/phase2-cycles-archives.test.ts`, `src/app/index.ts`

### `src/app/layout/AppMobileNav.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/AppComponents.tsx`, `src/app/types.ts`, `src/config/navigation.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `scripts/tests/tahbeer-release-tour.test.ts`, `src/app/index.ts`

### `src/app/layout/AppSidebar.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/AppComponents.tsx`, `src/app/types.ts`, `src/components/BrandComponents.tsx`, `src/config/navigation.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `scripts/tests/tahbeer-release-tour.test.ts`, `src/app/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_complex_plan`

### `src/app/modals/AppShellModals.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 11):** `src/AppComponents.tsx`, `src/app/types.ts`, `src/components/CloseMonthModal.tsx`, `src/components/MoveStudentsModal.tsx`, `src/components/StudentModal.tsx`, `src/components/SystemMaintenanceGate.tsx`, `src/components/sending-monitor/FloatingSendingTracker.tsx`, `src/core/engines/calendar/index.ts`, `src/features/reports/index.ts`, `src/types.ts`, `src/utils/versionManager.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/index.ts`

### `src/app/services/studentStatsResolver.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/core/engines/calendar/index.ts`, `src/core/engines/data/index.ts`, `src/core/engines/quran/index.ts`, `src/core/engines/scoring/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 3):** `scripts/tests/statistics-scoring-unified.test.ts`, `src/app/hooks/useAppAcademicState.ts`, `src/app/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_penalty_excused`, `sms_penalty_late`, `sms_penalty_mistake`, `sms_weight_academic`, `sms_weight_attendance`, `sms_weight_behavior`, `sms_weight_cumulative`, `sms_weight_memorization`, `sms_weight_review`

### `src/app/types.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 14):** `src/app/hooks/useAppAcademicState.ts`, `src/app/hooks/useAppAuthAndGates.ts`, `src/app/hooks/useAppNavigation.ts`, `src/app/hooks/useAppStudentsDirectory.ts`, `src/app/index.ts`, `src/app/layout/AppAccessGates.tsx`, `src/app/layout/AppHeader.tsx`, `src/app/layout/AppMobileNav.tsx`, `src/app/layout/AppSidebar.tsx`, `src/app/modals/AppShellModals.tsx`, `src/app/views/AppViewRouter.tsx`, `src/app/views/DashboardCirclesView.tsx`, `src/app/views/StudentsAndTeachersDirectoryView.tsx`, `src/features/tour/tourConfig.ts`

### `src/app/views/AppViewRouter.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 23):** `src/AppComponents.tsx`, `src/app/types.ts`, `src/app/views/DashboardCirclesView.tsx`, `src/app/views/StudentsAndTeachersDirectoryView.tsx`, `src/components/AbsencesView.tsx`, `src/components/CommunicationCenter.tsx`, `src/components/DataCorrectionView.tsx`, `src/components/ExpensesView.tsx`, `src/components/FeesView.tsx`, `src/components/ManualTrackingView.tsx`, `src/components/PenaltiesSettingsView.tsx`, `src/components/ProfileSettings.tsx`, `src/components/RecycleBinView.tsx`, `src/features/cycles/index.ts`, `src/features/mushaf/index.ts`, `src/features/reports/index.ts`, `src/features/settings/index.ts`, `src/features/students/components/CurriculumQuickSetupView.tsx`, `src/features/supervision/index.ts`, `src/firebase.ts`, `src/services/cloudSync.ts`, `src/types.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/index.ts`

### `src/app/views/DashboardCirclesView.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/AppComponents.tsx`, `src/app/types.ts`, `src/core/engines/tracking/index.ts`, `src/features/tracking/services/smartTrackingService.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 3):** `scripts/tests/tahbeer-release-tour.test.ts`, `src/app/index.ts`, `src/app/views/AppViewRouter.tsx`

### `src/app/views/StudentsAndTeachersDirectoryView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/AppComponents.tsx`, `src/app/types.ts`, `src/core/engines/calendar/index.ts`, `src/core/engines/quran/index.ts`, `src/features/students/components/SiblingManagement.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/app/index.ts`, `src/app/views/AppViewRouter.tsx`

### `src/AppComponents.tsx` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 20):** `src/components/ArchivesView.tsx`, `src/components/AttendanceView.tsx`, `src/components/CircleDetailView.tsx`, `src/components/CircleTracksManager.tsx`, `src/components/CommonUI.tsx`, `src/components/GraphicalCharts.tsx`, `src/components/GroupChallengesView.tsx`, `src/components/ProgramsView.tsx`, `src/components/StatisticsView.tsx`, `src/components/StudentDetailFullView.tsx`, `src/components/StudentSchedulesView.tsx`, `src/components/StudentTrackingWrapper.tsx`, `src/components/TeachersListView.tsx`, `src/features/attendance/modals/index.ts`, `src/features/circles/modals/index.ts`, `src/features/reports/index.ts`, `src/features/shared/modals/index.ts`, `src/features/students/modals/index.ts`, `src/features/teachers/modals/index.ts`, `src/features/tracking/index.ts`
- **يتأثر بتعديله (`Used By` — 8):** `scripts/tests/phase5-app-tracking.test.ts`, `src/app/layout/AppMobileNav.tsx`, `src/app/layout/AppSidebar.tsx`, `src/app/modals/AppShellModals.tsx`, `src/app/views/AppViewRouter.tsx`, `src/app/views/DashboardCirclesView.tsx`, `src/app/views/StudentsAndTeachersDirectoryView.tsx`, `src/features/reports/digital-reports/DigitalReports.tsx`

### `src/components/AbsencesView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/types.ts`, `src/utils/phone.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/views/AppViewRouter.tsx`

### `src/components/AccessCodesModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/services/accessCodesService.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/settings/SettingsView.tsx`

### `src/components/AppModals.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/features/attendance/modals/index.ts`, `src/features/circles/modals/index.ts`, `src/features/reports/index.ts`, `src/features/shared/modals/index.ts`, `src/features/students/modals/index.ts`, `src/features/teachers/modals/index.ts`
- **يتأثر بتعديله (`Used By` — 2):** `scripts/tests/phase4-modals-settings.test.ts`, `scripts/tests/reports-system.test.ts`

### `src/components/ArchivesView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 7):** `src/components/StudentModal.tsx`, `src/core/engines/calendar/index.ts`, `src/core/engines/scoring/index.ts`, `src/features/reports/index.ts`, `src/features/shared/modals/index.ts`, `src/features/students/modals/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `scripts/tests/phase2-cycles-archives.test.ts`, `src/AppComponents.tsx`

### `src/components/AttendanceView.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 13):** `src/components/BrandComponents.tsx`, `src/components/CloseMonthModal.tsx`, `src/components/CommonUI.tsx`, `src/components/FormField.tsx`, `src/components/PeriodSelect.tsx`, `src/config/navigation.tsx`, `src/core/engines/calendar/index.ts`, `src/core/engines/data/index.ts`, `src/features/attendance/modals/index.ts`, `src/features/shared/modals/index.ts`, `src/features/students/modals/index.ts`, `src/types.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 7):** `scripts/tests/e2e-phase5-harness.tsx`, `scripts/tests/phase5-app-tracking.test.ts`, `src/AppComponents.tsx`, `src/components/CircleDetailView.tsx`, `src/components/StudentDetailFullView.tsx`, `src/components/StudentTrackingWrapper.tsx`, `src/features/students/modals/DetailsModal.tsx`

### `src/components/BatchPerformanceReportModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/features/reports/modals/BatchPerformanceReportModal.tsx`
- **يتأثر بتعديله (`Used By` — 1):** `scripts/tests/reports-system.test.ts`

### `src/components/BellNotificationsSystem.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/types.ts`, `src/utils/api.ts`, `src/utils/webPushClient.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/layout/AppHeader.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_site_notifications_cache_v1`, `sms_site_notifications_muted`
- **مسارات `REST API` المرتبطة:** `/api/notifications`, `/api/notifications/read`

### `src/components/BrandComponents.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 6):** `src/app/layout/AppSidebar.tsx`, `src/components/AttendanceView.tsx`, `src/components/CommonUI.tsx`, `src/components/LoginView.tsx`, `src/components/StudentSchedulesView.tsx`, `src/features/reports/modals/BatchPerformanceReportModal.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_site_logo`
- **أحداث `CustomEvent` المشتركة:** `sms-settings-updated`

### `src/components/CircleDetailView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 9):** `src/components/AttendanceView.tsx`, `src/components/CircleTracksManager.tsx`, `src/components/StudentSchedulesView.tsx`, `src/core/engines/calendar/index.ts`, `src/core/engines/quran/index.ts`, `src/features/circles/modals/index.ts`, `src/features/shared/modals/index.ts`, `src/types.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/AppComponents.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`
- **مسارات `REST API` المرتبطة:** `/api/queue/clear`, `/api/settings`, `/api/whatsapp/instances`

### `src/components/CircleTrackingSettingsPanel.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/context/CircleSettingsContext.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `src/components/CircleTracksManager.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/context/CircleSettingsContext.tsx`, `src/core/engines/quran/index.ts`, `src/data/quranBlocks.ts`, `src/data/quranMetadata.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/AppComponents.tsx`, `src/components/CircleDetailView.tsx`

### `src/components/CloseMonthModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/core/engines/calendar/index.ts`, `src/features/cycles/CycleFormFields.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/app/modals/AppShellModals.tsx`, `src/components/AttendanceView.tsx`

### `src/components/CommonUI.tsx` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 7):** `src/components/BrandComponents.tsx`, `src/components/FormField.tsx`, `src/components/PeriodSelect.tsx`, `src/config/navigation.tsx`, `src/core/engines/calendar/index.ts`, `src/types.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 8):** `src/AppComponents.tsx`, `src/components/AttendanceView.tsx`, `src/components/StatisticsView.tsx`, `src/components/StudentDetailFullView.tsx`, `src/components/TeachersListView.tsx`, `src/features/students/modals/DetailsModal.tsx`, `src/features/students/modals/StudentStatsModal.tsx`, `src/features/teachers/modals/TeacherDetailsModal.tsx`

### `src/components/CommunicationCenter.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 12):** `src/components/ConnectionManager.tsx`, `src/components/sending-monitor/SendingMonitor.tsx`, `src/context/CircleSettingsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/features/communication/PortableSenderModal.tsx`, `src/features/communication/missedRecitationHelper.ts`, `src/features/reports/index.ts`, `src/firebase.ts`, `src/types.ts`, `src/utils/api.ts`, `src/utils/complexManager.ts`, `src/utils/phone.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/views/AppViewRouter.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`, `sms_communication_settings`, `sms_pairing_code_response`, `sms_pairing_method`, `sms_pairing_phone`, `sms_whatsapp_instances`
- **مسارات `REST API` المرتبطة:** `/api/history-all`, `/api/queue/clear`, `/api/settings`, `/api/whatsapp/init`, `/api/whatsapp/instances`, `/api/whatsapp/reset`, `/api/whatsapp/reset-all`

### `src/components/ComplexActivationModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/services/cloudSync.ts`, `src/types.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/layout/AppAccessGates.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_complex_suspension_reason`, `sms_site_name`, `sms_supervisor_name`

### `src/components/ComplexSuspendedScreen.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/features/shared/modals/index.ts`, `src/firebase.ts`, `src/utils/api.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/layout/AppAccessGates.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_complex_status`, `sms_complex_suspension_reason`, `sms_subscription_expires_at`
- **أحداث `CustomEvent` المشتركة:** `sms-complex-status-changed`
- **مسارات `REST API` المرتبطة:** `/api/complex-info`

### `src/components/ConnectionManager.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/firebase.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/components/CommunicationCenter.tsx`

### `src/components/CsvStudentsImportModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/features/reports/modals/CsvStudentsImportModal.tsx`
- **يتأثر بتعديله (`Used By` — 1):** `scripts/tests/reports-system.test.ts`

### `src/components/DataCorrectionView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/core/engines/calendar/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/views/AppViewRouter.tsx`

### `src/components/DigitalReports.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/features/reports/digital-reports/DigitalReports.tsx`
- **يتأثر بتعديله (`Used By` — 1):** `scripts/tests/reports-system.test.ts`

### `src/components/ExpensesView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/components/PrivacyComponents.tsx`, `src/hooks/useArchives.ts`, `src/hooks/useExpenses.ts`, `src/hooks/useStudents.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/views/AppViewRouter.tsx`

### `src/components/FeesView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/components/PrivacyComponents.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/views/AppViewRouter.tsx`

### `src/components/ForgotPasswordModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/components/LoginView.tsx`, `src/components/ProfileSettings.tsx`
- **مسارات `REST API` المرتبطة:** `/api/auth/forgot-password-request`, `/api/auth/forgot-password-verify`

### `src/components/FormField.tsx` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 8):** `src/components/AttendanceView.tsx`, `src/components/CommonUI.tsx`, `src/components/StudentModal.tsx`, `src/components/StudentSchedulesView.tsx`, `src/features/circles/modals/CircleModal.tsx`, `src/features/students/modals/StudentModalDeprecated.tsx`, `src/features/teachers/modals/TeacherModal.tsx`, `src/features/teachers/modals/TeacherSetupModal.tsx`

### `src/components/GraphicalCharts.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/context/CircleSettingsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/features/statistics/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 3):** `scripts/tests/statistics-scoring-unified.test.ts`, `src/AppComponents.tsx`, `src/components/StatisticsView.tsx`
- **أحداث `CustomEvent` المشتركة:** `sms-penalties-settings-updated`

### `src/components/GroupChallengesView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/core/engines/calendar/index.ts`, `src/hooks/useChallenges.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/AppComponents.tsx`

### `src/components/LandingView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/hooks/useLandingSettings.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/layout/AppAccessGates.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_site_logo`, `sms_site_name`

### `src/components/LoginView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/components/BrandComponents.tsx`, `src/components/ForgotPasswordModal.tsx`, `src/components/WelcomeReturnCelebrationModal.tsx`, `src/utils/adminPermissionsGuard.ts`, `src/utils/api.ts`, `src/utils/localAuth.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/layout/AppAccessGates.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`, `sms_logged_in_user`, `sms_logout_save_error_reason`, `sms_site_logo`, `sms_site_name`, `sms_teachers`, `sms_user_role`
- **أحداث `CustomEvent` المشتركة:** `sms-login-success`
- **مسارات `REST API` المرتبطة:** `/api/auth/login`, `/api/auth/verify-otp`

### `src/components/ManualTrackingView.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/context/CircleSettingsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/core/engines/quran/index.ts`, `src/features/tracking/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 3):** `scripts/tests/e2e-phase5-harness.tsx`, `scripts/tests/phase5-app-tracking.test.ts`, `src/app/views/AppViewRouter.tsx`
- **أحداث `CustomEvent` المشتركة:** `sms-academic-settings-updated`

### `src/components/master-portal/TahbeerMasterDashboard.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/firebase.ts`, `src/types.ts`, `src/utils/api.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/layout/AppAccessGates.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_complex_id`, `sms_complex_status`, `sms_complex_suspension_reason`, `sms_subscription_expires_at`
- **أحداث `CustomEvent` المشتركة:** `sms-complex-status-changed`
- **مسارات `REST API` المرتبطة:** `/api/complex-info`

### `src/components/master-portal/TahbeerMasterDashboardStub.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `src/components/MoveStudentsModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/components/PeriodSelect.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/modals/AppShellModals.tsx`

### `src/components/MushafViewerModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `src/components/NetworkStatusWidget.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/services/offlineSyncQueue.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/layout/AppHeader.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_simulated_offline`
- **أحداث `CustomEvent` المشتركة:** `sms-offline-queue-changed`, `sms-sync-flushed`
- **مسارات `REST API` المرتبطة:** `/api/network-info`

### `src/components/ParentReportView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/features/reports/parent-portal/ParentReportView.tsx`
- **يتأثر بتعديله (`Used By` — 1):** `scripts/tests/reports-system.test.ts`

### `src/components/PenaltiesSettingsView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/utils/api.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/views/AppViewRouter.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_penalty_absence`, `sms_penalty_excused`, `sms_penalty_late`, `sms_penalty_mistake`, `sms_weight_academic`, `sms_weight_attendance`, `sms_weight_behavior`, `sms_weight_cumulative`, `sms_weight_memorization`, `sms_weight_review`
- **أحداث `CustomEvent` المشتركة:** `sms-penalties-settings-updated`
- **مسارات `REST API` المرتبطة:** `/api/penalties-settings`

### `src/components/PeriodSelect.tsx` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 10):** `src/app/layout/AppHeader.tsx`, `src/components/AttendanceView.tsx`, `src/components/CommonUI.tsx`, `src/components/MoveStudentsModal.tsx`, `src/components/StudentSchedulesView.tsx`, `src/features/circles/modals/CircleModal.tsx`, `src/features/settings/hooks/useSettingsBackupAndMaintenance.ts`, `src/features/settings/modals/BackupRestoreModals.tsx`, `src/features/settings/modals/MaintenanceModals.tsx`, `src/features/settings/tabs/BackupRestoreTab.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_challenges_data`, `sms_circles_data`, `sms_custom_periods`, `sms_expenses_data`, `sms_hidden_periods`, `sms_students_data`, `sms_teachers_data`

### `src/components/PermissionsSettingsView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 7):** `src/config/navigation.tsx`, `src/firebase.ts`, `src/hooks/usePermissions.ts`, `src/hooks/useTeachers.ts`, `src/utils/adminPermissionsGuard.ts`, `src/utils/api.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/settings/SettingsView.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`
- **مسارات `REST API` المرتبطة:** `/api/data/permissions`

### `src/components/PrivacyComponents.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/hooks/usePrivacyMode.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/components/ExpensesView.tsx`, `src/components/FeesView.tsx`

### `src/components/ProfileSettings.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/components/ForgotPasswordModal.tsx`, `src/services/cloudSync.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/views/AppViewRouter.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`, `sms_logged_in_user`
- **مسارات `REST API` المرتبطة:** `/api/admin/users`, `/api/admin/users/create`, `/api/admin/users/delete`, `/api/admin/users/unfreeze`, `/api/admin/users/update`, `/api/auth/change-password-request`, `/api/auth/change-password-verify`, `/api/auth/enable-2fa`, `/api/auth/me`, `/api/auth/verify-enable-2fa`

### `src/components/ProgramsView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/core/engines/calendar/index.ts`, `src/hooks/usePrograms.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/AppComponents.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_current_user`

### `src/components/RecycleBinView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/views/AppViewRouter.tsx`

### `src/components/sending-monitor/FloatingSendingTracker.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/hooks/useSendingTracker.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/modals/AppShellModals.tsx`

### `src/components/sending-monitor/SendingMonitor.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/firebase.ts`, `src/hooks/useSendingTracker.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/components/CommunicationCenter.tsx`

### `src/components/SettingsPrivacySection.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/hooks/usePrivacyMode.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/settings/tabs/ComplexSecurityTab.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_privacy_duration`, `sms_privacy_enabled`, `sms_privacy_password`

### `src/components/SettingsView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/settings/SettingsView.tsx`, `src/features/settings/index.ts`
- **يتأثر بتعديله (`Used By` — 1):** `scripts/tests/phase4-modals-settings.test.ts`

### `src/components/SmartTrackingSession.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/features/tracking/index.ts`
- **يتأثر بتعديله (`Used By` — 1):** `scripts/tests/phase5-app-tracking.test.ts`

### `src/components/StatisticalReportModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/features/reports/modals/StatisticalReportModal.tsx`
- **يتأثر بتعديله (`Used By` — 1):** `scripts/tests/reports-system.test.ts`

### `src/components/StatisticsView.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 8):** `src/components/CommonUI.tsx`, `src/components/GraphicalCharts.tsx`, `src/components/TeacherRecordingStats.tsx`, `src/context/CircleSettingsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/features/reports/index.ts`, `src/features/statistics/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 3):** `scripts/tests/phase2-cycles-archives.test.ts`, `scripts/tests/statistics-scoring-unified.test.ts`, `src/AppComponents.tsx`
- **أحداث `CustomEvent` المشتركة:** `sms-academic-settings-updated`, `sms-penalties-settings-updated`

### `src/components/StudentDetailFullView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 15):** `src/components/AttendanceView.tsx`, `src/components/CommonUI.tsx`, `src/components/StudentSmartSetup.tsx`, `src/context/CircleSettingsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/core/engines/quran/index.ts`, `src/features/mushaf/index.ts`, `src/features/reports/index.ts`, `src/features/shared/modals/index.ts`, `src/features/students/components/SiblingManagement.tsx`, `src/features/students/components/StudentEvaluationTab.tsx`, `src/features/students/components/StudentNotesTab.tsx`, `src/features/students/components/UnconfiguredCurriculumCard.tsx`, `src/features/tracking/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `scripts/tests/phase2-cycles-archives.test.ts`, `src/AppComponents.tsx`

### `src/components/StudentModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/components/FormField.tsx`, `src/components/StudentSmartSetup.tsx`, `src/context/CircleSettingsContext.tsx`, `src/core/engines/quran/index.ts`, `src/features/students/components/UnconfiguredCurriculumCard.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/app/modals/AppShellModals.tsx`, `src/components/ArchivesView.tsx`

### `src/components/StudentSchedulesView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 7):** `src/components/BrandComponents.tsx`, `src/components/FormField.tsx`, `src/components/PeriodSelect.tsx`, `src/config/navigation.tsx`, `src/core/engines/calendar/index.ts`, `src/types.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/AppComponents.tsx`, `src/components/CircleDetailView.tsx`

### `src/components/StudentSmartSetup.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/context/CircleSettingsContext.tsx`, `src/core/engines/quran/index.ts`, `src/data/quranBlocks.ts`, `src/data/quranMetadata.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 5):** `scripts/tests/phase5-app-tracking.test.ts`, `src/components/StudentDetailFullView.tsx`, `src/components/StudentModal.tsx`, `src/features/students/components/CurriculumQuickSetupView.tsx`, `src/features/students/modals/DetailsModal.tsx`
- **أحداث `CustomEvent` المشتركة:** `sms-tour-curriculum-section`, `sms-tour-curriculum-section-toggled`

### `src/components/StudentTrackingWrapper.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/components/AttendanceView.tsx`, `src/context/CircleSettingsContext.tsx`, `src/features/tracking/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/AppComponents.tsx`

### `src/components/SystemMaintenanceGate.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/utils/versionManager.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/modals/AppShellModals.tsx`

### `src/components/TeacherRecordingStats.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/context/CircleSettingsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/core/engines/quran/index.ts`, `src/core/engines/scoring/index.ts`, `src/data/quranBlocks.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/components/StatisticsView.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_academic_month_start_date`, `sms_penalty_mistake`, `sms_weight_cumulative`, `sms_weight_memorization`, `sms_weight_review`

### `src/components/TeachersListView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/components/CommonUI.tsx`, `src/core/engines/calendar/index.ts`, `src/features/shared/modals/index.ts`, `src/features/teachers/modals/index.ts`, `src/types.ts`, `src/utils/phone.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/AppComponents.tsx`

### `src/components/WelcomeReturnCelebrationModal.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/features/tour/index.ts`
- **يتأثر بتعديله (`Used By` — 3):** `src/App.tsx`, `src/components/LoginView.tsx`, `src/features/settings/tabs/GeneralIdentityTab.tsx`

### `src/config.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 10):** `src/app/layout/AppHeader.tsx`, `src/features/settings/tabs/CloudSyncTab.tsx`, `src/firebase.ts`, `src/hooks/usePrivacyMode.ts`, `src/services/academicCalendarSync.ts`, `src/services/accessCodesService.ts`, `src/services/cloudDirectSync.ts`, `src/services/cloudSync.ts`, `src/utils/complexManager.ts`, `src/utils/versionManager.ts`

### `src/config/navigation.tsx` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/types.ts`
- **يتأثر بتعديله (`Used By` — 12):** `scripts/tests/e2e-phase5-harness.tsx`, `scripts/tests/phase5-app-tracking.test.ts`, `scripts/tests/tahbeer-release-tour.test.ts`, `src/app/hooks/useAppNavigation.ts`, `src/app/layout/AppHeader.tsx`, `src/app/layout/AppMobileNav.tsx`, `src/app/layout/AppSidebar.tsx`, `src/components/AttendanceView.tsx`, `src/components/CommonUI.tsx`, `src/components/PermissionsSettingsView.tsx`, `src/components/StudentSchedulesView.tsx`, `src/features/shared/modals/EditCategoryModal.tsx`

### `src/context/CircleSettingsContext.tsx` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/types.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 27):** `scripts/tests/e2e-phase5-harness.tsx`, `scripts/tests/phase1-unified-tracking.test.ts`, `scripts/tests/phase2-cycles-archives.test.ts`, `scripts/tests/phase5-app-tracking.test.ts`, `scripts/tests/reports-system.test.ts`, `scripts/tests/statistics-scoring-unified.test.ts`, `scripts/tests/tahbeer-release-tour.test.ts`, `src/App.tsx`, `src/components/CircleTrackingSettingsPanel.tsx`, `src/components/CircleTracksManager.tsx`, `src/components/CommunicationCenter.tsx`, `src/components/GraphicalCharts.tsx`, `src/components/ManualTrackingView.tsx`, `src/components/StatisticsView.tsx`, `src/components/StudentDetailFullView.tsx`, `src/components/StudentModal.tsx`, `src/components/StudentSmartSetup.tsx`, `src/components/StudentTrackingWrapper.tsx`, `src/components/TeacherRecordingStats.tsx`, `src/features/reports/digital-reports/DigitalReports.tsx`, `src/features/reports/modals/BatchPerformanceReportModal.tsx`, `src/features/reports/modals/CustomStudentsReportSection.tsx`, `src/features/reports/modals/StatisticalReportModal.tsx`, `src/features/students/components/StudentEvaluationTab.tsx`, `src/features/supervision/SupervisorFollowupView.tsx`, `src/features/tracking/hooks/useSmartTrackingSession.ts`, `src/main.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_circle_settings_`, `sms_circle_tracking_settings`, `sms_circle_tracks_`, `sms_tracking_mode`
- **مسارات `REST API` المرتبطة:** `/api/circle-tracking-settings`

### `src/context/FeatureFlagsContext.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/types.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/App.tsx`, `src/main.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_is_trial`
- **أحداث `CustomEvent` المشتركة:** `sms-complex-activated`, `sms-complex-status-changed`, `sms-complex-unlinked`

### `src/core/engines/calendar/academicCycles.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 1):** `src/core/engines/calendar/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_academic_month_start_date`

### `src/core/engines/calendar/cycleArchiveBuilder.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/core/engines/calendar/cyclesEngine.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/core/engines/calendar/index.ts`

### `src/core/engines/calendar/cyclesEngine.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/types.ts`
- **يتأثر بتعديله (`Used By` — 4):** `src/core/engines/calendar/cycleArchiveBuilder.ts`, `src/core/engines/calendar/index.ts`, `src/core/engines/calendar/legacyArchiveMigration.ts`, `src/core/engines/calendar/studentCircleHistory.ts`

### `src/core/engines/calendar/hijriCalendar.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 1):** `src/core/engines/calendar/index.ts`

### `src/core/engines/calendar/index.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/core/engines/calendar/academicCycles.ts`, `src/core/engines/calendar/cycleArchiveBuilder.ts`, `src/core/engines/calendar/cyclesEngine.ts`, `src/core/engines/calendar/hijriCalendar.ts`, `src/core/engines/calendar/legacyArchiveMigration.ts`, `src/core/engines/calendar/studentCircleHistory.ts`
- **يتأثر بتعديله (`Used By` — 58):** `scripts/tests/engines-equivalence.test.ts`, `scripts/tests/phase2-cycles-archives.test.ts`, `src/App.tsx`, `src/app/hooks/useAppAcademicState.ts`, `src/app/hooks/useAppStudentsDirectory.ts`, `src/app/layout/AppHeader.tsx`, `src/app/modals/AppShellModals.tsx`, `src/app/services/studentStatsResolver.ts`, `src/app/views/StudentsAndTeachersDirectoryView.tsx`, `src/components/ArchivesView.tsx`, `src/components/AttendanceView.tsx`, `src/components/CircleDetailView.tsx`, `src/components/CloseMonthModal.tsx`, `src/components/CommonUI.tsx`, `src/components/CommunicationCenter.tsx`, `src/components/DataCorrectionView.tsx`, `src/components/GraphicalCharts.tsx`, `src/components/GroupChallengesView.tsx`, `src/components/ManualTrackingView.tsx`, `src/components/ProgramsView.tsx`, `src/components/StatisticsView.tsx`, `src/components/StudentDetailFullView.tsx`, `src/components/StudentSchedulesView.tsx`, `src/components/TeacherRecordingStats.tsx`, `src/components/TeachersListView.tsx`, `src/core/engines/index.ts`, `src/core/engines/scoring/cohortScoring.ts`, `src/core/engines/scoring/index.ts`, `src/core/engines/scoring/periodScoring.ts`, `src/core/engines/scoring/unifiedEvaluation.ts`, `src/features/cycles/CycleFormFields.tsx`, `src/features/cycles/CycleSetupModal.tsx`, `src/features/cycles/CyclesManagementView.tsx`, `src/features/reports/digital-reports/DigitalReports.tsx`, `src/features/reports/metrics/customStudentReportEngine.ts`, `src/features/reports/metrics/studentFollowupSheetEngine.ts`, `src/features/reports/modals/BatchPerformanceReportModal.tsx`, `src/features/reports/modals/CustomStudentsReportSection.tsx`, `src/features/reports/modals/StatisticalReportModal.tsx`, `src/features/settings/hooks/useSettingsIdentityAndAcademic.ts`, `src/features/settings/tabs/GeneralIdentityTab.tsx`, `src/features/settings/utils/backupStorageUtils.ts`, `src/features/statistics/services/statisticsAdapter.ts`, `src/features/students/components/StudentEvaluationTab.tsx`, `src/features/students/modals/DetailsModal.tsx`, `src/features/students/modals/StudentStatsModal.tsx`, `src/features/supervision/SupervisorFollowupView.tsx`, `src/features/supervision/hooks/useSupervisorFollowupData.ts`, `src/features/tracking/components/StudentProfileBanner.tsx`, `src/features/tracking/hooks/useSmartTrackingSession.ts`, `src/features/tracking/services/smartTrackingService.ts`, `src/hooks/useAcademicCycles.ts`, `src/hooks/useAttendance.ts`, `src/hooks/useStudents.ts`, `src/server/modules/cycles/cyclesMigrationService.ts`, `src/server/modules/cycles/cyclesService.ts`, `src/services/academicCalendarSync.ts`, `src/utils/date.ts`

### `src/core/engines/calendar/legacyArchiveMigration.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/core/engines/calendar/cyclesEngine.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/core/engines/calendar/index.ts`

### `src/core/engines/calendar/studentCircleHistory.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/core/engines/calendar/cyclesEngine.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/core/engines/calendar/index.ts`

### `src/core/engines/data/dataIndexing.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/core/engines/scoring/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/core/engines/data/index.ts`, `src/core/engines/scoring/unifiedEvaluation.ts`
- **أحداث `CustomEvent` المشتركة:** `sms-penalties-settings-updated`

### `src/core/engines/data/index.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/core/engines/data/dataIndexing.ts`
- **يتأثر بتعديله (`Used By` — 8):** `scripts/tests/engines-equivalence.test.ts`, `src/app/hooks/useAppStudentsDirectory.ts`, `src/app/services/studentStatsResolver.ts`, `src/components/AttendanceView.tsx`, `src/core/engines/index.ts`, `src/features/reports/modals/BatchPerformanceReportModal.tsx`, `src/hooks/useComputedData.ts`, `src/services/dataProcessor.ts`

### `src/core/engines/index.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/core/engines/calendar/index.ts`, `src/core/engines/data/index.ts`, `src/core/engines/quran/index.ts`, `src/core/engines/scoring/index.ts`, `src/core/engines/tracking/index.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `src/core/engines/quran/curriculumSegments.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/core/engines/quran/mushafLines.ts`, `src/data/quranBlocks.ts`, `src/data/quranLayout.ts`, `src/data/quranMetadata.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/core/engines/quran/index.ts`, `src/core/engines/quran/planProgression.ts`

### `src/core/engines/quran/index.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/core/engines/quran/curriculumSegments.ts`, `src/core/engines/quran/mushafLines.ts`, `src/core/engines/quran/planProgression.ts`, `src/core/engines/quran/weeklyTargets.ts`
- **يتأثر بتعديله (`Used By` — 34):** `scripts/tests/engines-equivalence.test.ts`, `scripts/tests/phase1-unified-tracking.test.ts`, `scripts/tests/phase2-cycles-archives.test.ts`, `scripts/tests/phase5-app-tracking.test.ts`, `scripts/tests/smart-tracking-stages.test.ts`, `src/App.tsx`, `src/app/services/studentStatsResolver.ts`, `src/app/views/StudentsAndTeachersDirectoryView.tsx`, `src/components/CircleDetailView.tsx`, `src/components/CircleTracksManager.tsx`, `src/components/ManualTrackingView.tsx`, `src/components/StudentDetailFullView.tsx`, `src/components/StudentModal.tsx`, `src/components/StudentSmartSetup.tsx`, `src/components/TeacherRecordingStats.tsx`, `src/core/engines/index.ts`, `src/core/engines/scoring/dailyScoring.ts`, `src/core/engines/scoring/periodScoring.ts`, `src/core/engines/scoring/unifiedEvaluation.ts`, `src/features/communication/missedRecitationHelper.ts`, `src/features/reports/metrics/studentFollowupSheetEngine.ts`, `src/features/reports/metrics/studentReportMetrics.ts`, `src/features/reports/modals/BatchPerformanceReportModal.tsx`, `src/features/students/components/CurriculumQuickSetupView.tsx`, `src/features/students/modals/DetailsModal.tsx`, `src/features/supervision/components/SupervisorDetailOverlay.tsx`, `src/features/supervision/components/SupervisorProgressTab.tsx`, `src/features/supervision/components/SupervisorStrugglingTab.tsx`, `src/features/supervision/hooks/useSupervisorFollowupData.ts`, `src/features/tracking/SmartTrackingSession.tsx`, `src/features/tracking/components/StudentProfileBanner.tsx`, `src/features/tracking/hooks/useSmartTrackingSession.ts`, `src/features/tracking/services/smartTrackingService.ts`, `src/utils/quranLinesEngine.ts`

### `src/core/engines/quran/mushafLines.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/data/quranLayout.ts`, `src/data/quranMetadata.ts`
- **يتأثر بتعديله (`Used By` — 5):** `src/core/engines/quran/curriculumSegments.ts`, `src/core/engines/quran/index.ts`, `src/core/engines/quran/planProgression.ts`, `src/core/engines/quran/weeklyTargets.ts`, `src/core/engines/tracking/unifiedProgressRecord.ts`

### `src/core/engines/quran/planProgression.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/core/engines/quran/curriculumSegments.ts`, `src/core/engines/quran/mushafLines.ts`, `src/data/quranBlocks.ts`, `src/data/quranMetadata.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/core/engines/quran/index.ts`

### `src/core/engines/quran/weeklyTargets.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/core/engines/quran/mushafLines.ts`, `src/data/quranBlocks.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/core/engines/quran/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_circle_tracking_settings`

### `src/core/engines/scoring/cohortScoring.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/core/engines/calendar/index.ts`, `src/core/engines/scoring/dailyScoring.ts`, `src/core/engines/scoring/periodScoring.ts`, `src/core/engines/scoring/scoringConfigAndIndexes.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/core/engines/scoring/index.ts`

### `src/core/engines/scoring/dailyScoring.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/core/engines/quran/index.ts`, `src/core/engines/scoring/scoringConfigAndIndexes.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 3):** `src/core/engines/scoring/cohortScoring.ts`, `src/core/engines/scoring/index.ts`, `src/core/engines/scoring/periodScoring.ts`

### `src/core/engines/scoring/index.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/core/engines/calendar/index.ts`, `src/core/engines/scoring/cohortScoring.ts`, `src/core/engines/scoring/dailyScoring.ts`, `src/core/engines/scoring/periodScoring.ts`, `src/core/engines/scoring/scoringConfigAndIndexes.ts`, `src/core/engines/scoring/unifiedEvaluation.ts`
- **يتأثر بتعديله (`Used By` — 24):** `scripts/tests/engines-equivalence.test.ts`, `scripts/tests/phase2-cycles-archives.test.ts`, `scripts/tests/phase5-app-tracking.test.ts`, `scripts/tests/smart-tracking-stages.test.ts`, `src/app/hooks/useAppAcademicState.ts`, `src/app/services/studentStatsResolver.ts`, `src/components/ArchivesView.tsx`, `src/components/TeacherRecordingStats.tsx`, `src/core/engines/data/dataIndexing.ts`, `src/core/engines/index.ts`, `src/features/communication/missedRecitationHelper.ts`, `src/features/reports/components/BulkFollowupSheetsPdfModal.tsx`, `src/features/reports/components/StudentFollowupSheetView.tsx`, `src/features/reports/metrics/studentFollowupSheetEngine.ts`, `src/features/reports/modals/BatchPerformanceReportModal.tsx`, `src/features/reports/modals/StatisticalReportModal.tsx`, `src/features/statistics/services/statisticsAdapter.ts`, `src/features/statistics/types.ts`, `src/features/students/components/StudentEvaluationTab.tsx`, `src/features/students/modals/DetailsModal.tsx`, `src/features/students/modals/StudentStatsModal.tsx`, `src/features/supervision/hooks/useSupervisorFollowupData.ts`, `src/features/supervision/types.ts`, `src/utils/scoringEngine.ts`

### `src/core/engines/scoring/periodScoring.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/core/engines/calendar/index.ts`, `src/core/engines/quran/index.ts`, `src/core/engines/scoring/dailyScoring.ts`, `src/core/engines/scoring/scoringConfigAndIndexes.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/core/engines/scoring/cohortScoring.ts`, `src/core/engines/scoring/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_active_tracking_month`, `sms_active_tracking_year`

### `src/core/engines/scoring/scoringConfigAndIndexes.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/types.ts`
- **يتأثر بتعديله (`Used By` — 5):** `src/core/engines/scoring/cohortScoring.ts`, `src/core/engines/scoring/dailyScoring.ts`, `src/core/engines/scoring/index.ts`, `src/core/engines/scoring/periodScoring.ts`, `src/core/engines/scoring/unifiedEvaluation.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_academic_month_start_date`, `sms_penalty_excused`, `sms_penalty_late`, `sms_penalty_mistake`, `sms_penalty_unexcused`, `sms_weight_academic`, `sms_weight_attendance`, `sms_weight_behavior`
- **أحداث `CustomEvent` المشتركة:** `sms-penalties-settings-updated`

### `src/core/engines/scoring/unifiedEvaluation.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/core/engines/calendar/index.ts`, `src/core/engines/data/dataIndexing.ts`, `src/core/engines/quran/index.ts`, `src/core/engines/scoring/scoringConfigAndIndexes.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 3):** `scripts/tests/statistics-scoring-unified.test.ts`, `src/core/engines/scoring/index.ts`, `src/features/reports/metrics/customStudentReportEngine.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_penalty_absence`, `sms_penalty_excused`, `sms_penalty_late`, `sms_penalty_mistake`, `sms_weight_academic`, `sms_weight_attendance`, `sms_weight_behavior`, `sms_weight_cumulative`, `sms_weight_memorization`, `sms_weight_review`

### `src/core/engines/tracking/index.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/core/engines/tracking/unifiedProgressRecord.ts`
- **يتأثر بتعديله (`Used By` — 6):** `scripts/tests/phase1-unified-tracking.test.ts`, `src/app/hooks/useAppAcademicState.ts`, `src/app/views/DashboardCirclesView.tsx`, `src/core/engines/index.ts`, `src/features/tracking/hooks/useSmartTrackingSession.ts`, `src/features/tracking/services/smartTrackingService.ts`

### `src/core/engines/tracking/unifiedProgressRecord.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/core/engines/quran/mushafLines.ts`, `src/data/quranMetadata.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/core/engines/tracking/index.ts`

### `src/data/quranBlocks.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/data/quranMetadata.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 15):** `scripts/tests/phase1-unified-tracking.test.ts`, `scripts/tests/phase2-cycles-archives.test.ts`, `scripts/tests/smart-tracking-stages.test.ts`, `src/components/CircleTracksManager.tsx`, `src/components/StudentSmartSetup.tsx`, `src/components/TeacherRecordingStats.tsx`, `src/core/engines/quran/curriculumSegments.ts`, `src/core/engines/quran/planProgression.ts`, `src/core/engines/quran/weeklyTargets.ts`, `src/features/communication/missedRecitationHelper.ts`, `src/features/reports/metrics/studentFollowupSheetEngine.ts`, `src/features/reports/metrics/studentReportMetrics.ts`, `src/features/reports/modals/BatchPerformanceReportModal.tsx`, `src/features/reports/modals/StatisticalReportModal.tsx`, `src/features/tracking/hooks/useSmartTrackingSession.ts`

### `src/data/quranLayout.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `src/core/engines/quran/curriculumSegments.ts`, `src/core/engines/quran/mushafLines.ts`

### `src/data/quranMetadata.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 15):** `src/components/CircleTracksManager.tsx`, `src/components/StudentSmartSetup.tsx`, `src/core/engines/quran/curriculumSegments.ts`, `src/core/engines/quran/mushafLines.ts`, `src/core/engines/quran/planProgression.ts`, `src/core/engines/tracking/unifiedProgressRecord.ts`, `src/data/quranBlocks.ts`, `src/features/communication/missedRecitationHelper.ts`, `src/features/reports/metrics/studentFollowupSheetEngine.ts`, `src/features/reports/metrics/studentReportMetrics.ts`, `src/features/reports/modals/BatchPerformanceReportModal.tsx`, `src/features/tracking/components/CumulativeTrackCard.tsx`, `src/features/tracking/components/MemorizationTrackCard.tsx`, `src/features/tracking/hooks/useSmartTrackingSession.ts`, `src/features/tracking/services/smartTrackingService.ts`

### `src/features/attendance/modals/index.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/attendance/modals/InternalCloseMonthModal.tsx`, `src/features/attendance/modals/ResetAttendanceModal.tsx`
- **يتأثر بتعديله (`Used By` — 4):** `scripts/tests/phase4-modals-settings.test.ts`, `src/AppComponents.tsx`, `src/components/AppModals.tsx`, `src/components/AttendanceView.tsx`

### `src/features/attendance/modals/InternalCloseMonthModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 1):** `src/features/attendance/modals/index.ts`

### `src/features/attendance/modals/ResetAttendanceModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 1):** `src/features/attendance/modals/index.ts`

### `src/features/circles/modals/CircleModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/components/FormField.tsx`, `src/components/PeriodSelect.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/circles/modals/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_custom_age_groups`, `sms_hidden_age_groups`

### `src/features/circles/modals/index.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/circles/modals/CircleModal.tsx`, `src/features/circles/modals/ManageCircleModal.tsx`
- **يتأثر بتعديله (`Used By` — 5):** `scripts/tests/e2e-harness.tsx`, `scripts/tests/phase4-modals-settings.test.ts`, `src/AppComponents.tsx`, `src/components/AppModals.tsx`, `src/components/CircleDetailView.tsx`

### `src/features/circles/modals/ManageCircleModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/circles/modals/index.ts`

### `src/features/communication/missedRecitationHelper.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/core/engines/quran/index.ts`, `src/core/engines/scoring/index.ts`, `src/data/quranBlocks.ts`, `src/data/quranMetadata.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/components/CommunicationCenter.tsx`

### `src/features/communication/PortableDispatchPortal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/communication/portableSender.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/layout/AppAccessGates.tsx`

### `src/features/communication/portableSender.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 3):** `scripts/tests/phase6-server-architecture.test.ts`, `src/features/communication/PortableDispatchPortal.tsx`, `src/features/communication/PortableSenderModal.tsx`

### `src/features/communication/PortableSenderModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/communication/portableSender.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/components/CommunicationCenter.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`
- **مسارات `REST API` المرتبطة:** `/api/whatsapp/dispatch-batch`

### `src/features/cycles/CycleFormFields.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/core/engines/calendar/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 4):** `src/components/CloseMonthModal.tsx`, `src/features/cycles/CycleSetupModal.tsx`, `src/features/cycles/CyclesManagementView.tsx`, `src/features/cycles/index.ts`

### `src/features/cycles/CycleSetupModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/core/engines/calendar/index.ts`, `src/features/cycles/CycleFormFields.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/cycles/index.ts`, `src/features/settings/tabs/GeneralIdentityTab.tsx`

### `src/features/cycles/CyclesManagementView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/core/engines/calendar/index.ts`, `src/features/cycles/CycleFormFields.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/cycles/index.ts`

### `src/features/cycles/index.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/features/cycles/CycleFormFields.tsx`, `src/features/cycles/CycleSetupModal.tsx`, `src/features/cycles/CyclesManagementView.tsx`
- **يتأثر بتعديله (`Used By` — 2):** `scripts/tests/phase2-cycles-archives.test.ts`, `src/app/views/AppViewRouter.tsx`

### `src/features/mushaf/components/AyahNoteSheet.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/mushaf/engine/mushafEngine.ts`, `src/features/mushaf/types.ts`
- **يتأثر بتعديله (`Used By` — 3):** `scripts/tests/tahbeer-release-tour.test.ts`, `src/features/mushaf/components/InteractiveMushafModal.tsx`, `src/features/mushaf/index.ts`
- **أحداث `CustomEvent` المشتركة:** `sms-tour-mushaf-note-saved`, `sms-tour-mushaf-trigger-save`

### `src/features/mushaf/components/InteractiveMushafModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/features/mushaf/components/AyahNoteSheet.tsx`, `src/features/mushaf/components/MushafPageCanvas.tsx`, `src/features/mushaf/engine/mushafEngine.ts`, `src/features/mushaf/services/mushafDataStore.ts`, `src/features/mushaf/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `scripts/tests/tahbeer-release-tour.test.ts`, `src/features/mushaf/index.ts`
- **أحداث `CustomEvent` المشتركة:** `sms-tour-close-mushaf`, `sms-tour-mushaf-select-demo-ayah`

### `src/features/mushaf/components/MushafPageCanvas.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/mushaf/engine/mushafEngine.ts`, `src/features/mushaf/types.ts`
- **يتأثر بتعديله (`Used By` — 3):** `scripts/tests/tahbeer-release-tour.test.ts`, `src/features/mushaf/components/InteractiveMushafModal.tsx`, `src/features/mushaf/index.ts`

### `src/features/mushaf/components/StudentMushafDirectoryView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/features/mushaf/components/StudentMushafReview.tsx`, `src/features/mushaf/engine/mushafEngine.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/mushaf/index.ts`

### `src/features/mushaf/components/StudentMushafReview.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/features/mushaf/engine/mushafEngine.ts`, `src/features/mushaf/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/mushaf/components/StudentMushafDirectoryView.tsx`, `src/features/mushaf/index.ts`

### `src/features/mushaf/engine/mushafEngine.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/mushaf/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 6):** `src/features/mushaf/components/AyahNoteSheet.tsx`, `src/features/mushaf/components/InteractiveMushafModal.tsx`, `src/features/mushaf/components/MushafPageCanvas.tsx`, `src/features/mushaf/components/StudentMushafDirectoryView.tsx`, `src/features/mushaf/components/StudentMushafReview.tsx`, `src/features/mushaf/index.ts`

### `src/features/mushaf/index.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 8):** `src/features/mushaf/components/AyahNoteSheet.tsx`, `src/features/mushaf/components/InteractiveMushafModal.tsx`, `src/features/mushaf/components/MushafPageCanvas.tsx`, `src/features/mushaf/components/StudentMushafDirectoryView.tsx`, `src/features/mushaf/components/StudentMushafReview.tsx`, `src/features/mushaf/engine/mushafEngine.ts`, `src/features/mushaf/services/mushafDataStore.ts`, `src/features/mushaf/types.ts`
- **يتأثر بتعديله (`Used By` — 4):** `src/app/views/AppViewRouter.tsx`, `src/components/StudentDetailFullView.tsx`, `src/features/tracking/components/SessionOverlays.tsx`, `src/features/tracking/hooks/useSmartTrackingSession.ts`

### `src/features/mushaf/services/mushafDataStore.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/mushaf/types.ts`, `src/utils/localAuth.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/mushaf/components/InteractiveMushafModal.tsx`, `src/features/mushaf/index.ts`
- **مسارات `REST API` المرتبطة:** `/api/mushaf/pages`

### `src/features/mushaf/types.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/types.ts`
- **يتأثر بتعديله (`Used By` — 7):** `src/features/mushaf/components/AyahNoteSheet.tsx`, `src/features/mushaf/components/InteractiveMushafModal.tsx`, `src/features/mushaf/components/MushafPageCanvas.tsx`, `src/features/mushaf/components/StudentMushafReview.tsx`, `src/features/mushaf/engine/mushafEngine.ts`, `src/features/mushaf/index.ts`, `src/features/mushaf/services/mushafDataStore.ts`

### `src/features/reports/components/BulkFollowupSheetsPdfModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/core/engines/scoring/index.ts`, `src/features/reports/components/StudentFollowupSheetView.tsx`, `src/features/reports/metrics/studentFollowupSheetEngine.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/reports/components/StudentFollowupSheetView.tsx`, `src/features/reports/index.ts`

### `src/features/reports/components/StudentFollowupSheetView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/core/engines/scoring/index.ts`, `src/features/reports/components/BulkFollowupSheetsPdfModal.tsx`, `src/features/reports/metrics/studentFollowupSheetEngine.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/reports/components/BulkFollowupSheetsPdfModal.tsx`, `src/features/reports/index.ts`
- **أحداث `CustomEvent` المشتركة:** `sms-tour-close-a4-preview`

### `src/features/reports/digital-reports/DigitalReports.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 7):** `src/AppComponents.tsx`, `src/context/CircleSettingsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/features/reports/parent-portal/ParentReportView.tsx`, `src/firebase.ts`, `src/types.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/components/DigitalReports.tsx`, `src/features/reports/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`, `sms_auto_sync_enabled`, `sms_penalty_mistake`
- **مسارات `REST API` المرتبطة:** `/api/admin/parent-reports/all`, `/api/admin/parent-reports/create`, `/api/admin/parent-reports/delete`, `/api/admin/parent-reports/update`

### `src/features/reports/exporters/csvExporter.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/reports/exporters/index.ts`, `src/features/reports/modals/ReportCircleModal.tsx`

### `src/features/reports/exporters/index.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/reports/exporters/csvExporter.ts`, `src/features/reports/exporters/pdfExporter.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/reports/index.ts`

### `src/features/reports/exporters/pdfExporter.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 1):** `src/features/reports/exporters/index.ts`

### `src/features/reports/index.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 15):** `src/features/reports/components/BulkFollowupSheetsPdfModal.tsx`, `src/features/reports/components/StudentFollowupSheetView.tsx`, `src/features/reports/digital-reports/DigitalReports.tsx`, `src/features/reports/exporters/index.ts`, `src/features/reports/metrics/customStudentReportEngine.ts`, `src/features/reports/metrics/studentFollowupSheetEngine.ts`, `src/features/reports/metrics/studentReportMetrics.ts`, `src/features/reports/modals/BatchPerformanceReportModal.tsx`, `src/features/reports/modals/CertificateModal.tsx`, `src/features/reports/modals/CsvStudentsImportModal.tsx`, `src/features/reports/modals/CustomStudentsReportSection.tsx`, `src/features/reports/modals/ExportOptionsModal.tsx`, `src/features/reports/modals/ReportCircleModal.tsx`, `src/features/reports/modals/StatisticalReportModal.tsx`, `src/features/reports/parent-portal/ParentReportView.tsx`
- **يتأثر بتعديله (`Used By` — 14):** `scripts/tests/e2e-harness.tsx`, `scripts/tests/phase4-modals-settings.test.ts`, `scripts/tests/reports-system.test.ts`, `scripts/tests/tahbeer-release-tour.test.ts`, `src/AppComponents.tsx`, `src/app/layout/AppAccessGates.tsx`, `src/app/modals/AppShellModals.tsx`, `src/app/views/AppViewRouter.tsx`, `src/components/AppModals.tsx`, `src/components/ArchivesView.tsx`, `src/components/CommunicationCenter.tsx`, `src/components/StatisticsView.tsx`, `src/components/StudentDetailFullView.tsx`, `src/features/students/modals/DetailsModal.tsx`

### `src/features/reports/metrics/customStudentReportEngine.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/core/engines/calendar/index.ts`, `src/core/engines/scoring/unifiedEvaluation.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/reports/index.ts`, `src/features/reports/modals/CustomStudentsReportSection.tsx`

### `src/features/reports/metrics/studentFollowupSheetEngine.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/core/engines/calendar/index.ts`, `src/core/engines/quran/index.ts`, `src/core/engines/scoring/index.ts`, `src/data/quranBlocks.ts`, `src/data/quranMetadata.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 4):** `scripts/tests/smart-tracking-stages.test.ts`, `src/features/reports/components/BulkFollowupSheetsPdfModal.tsx`, `src/features/reports/components/StudentFollowupSheetView.tsx`, `src/features/reports/index.ts`

### `src/features/reports/metrics/studentReportMetrics.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/core/engines/quran/index.ts`, `src/data/quranBlocks.ts`, `src/data/quranMetadata.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/reports/index.ts`, `src/features/reports/modals/BatchPerformanceReportModal.tsx`

### `src/features/reports/modals/BatchPerformanceReportModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 10):** `src/components/BrandComponents.tsx`, `src/context/CircleSettingsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/core/engines/data/index.ts`, `src/core/engines/quran/index.ts`, `src/core/engines/scoring/index.ts`, `src/data/quranBlocks.ts`, `src/data/quranMetadata.ts`, `src/features/reports/metrics/studentReportMetrics.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/components/BatchPerformanceReportModal.tsx`, `src/features/reports/index.ts`

### `src/features/reports/modals/CertificateModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 1):** `src/features/reports/index.ts`

### `src/features/reports/modals/CsvStudentsImportModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/firebase.ts`, `src/services/cloudSync.ts`, `src/types.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/components/CsvStudentsImportModal.tsx`, `src/features/reports/index.ts`

### `src/features/reports/modals/CustomStudentsReportSection.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/context/CircleSettingsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/features/reports/metrics/customStudentReportEngine.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/reports/index.ts`, `src/features/reports/modals/StatisticalReportModal.tsx`

### `src/features/reports/modals/ExportOptionsModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 1):** `src/features/reports/index.ts`

### `src/features/reports/modals/ReportCircleModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/reports/exporters/csvExporter.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/reports/index.ts`

### `src/features/reports/modals/StatisticalReportModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/context/CircleSettingsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/core/engines/scoring/index.ts`, `src/data/quranBlocks.ts`, `src/features/reports/modals/CustomStudentsReportSection.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/components/StatisticalReportModal.tsx`, `src/features/reports/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_academic_month_start_date`

### `src/features/reports/parent-portal/ParentReportView.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/firebase.ts`, `src/types.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 3):** `src/components/ParentReportView.tsx`, `src/features/reports/digital-reports/DigitalReports.tsx`, `src/features/reports/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_site_logo`, `sms_site_name`
- **مسارات `REST API` المرتبطة:** `/api/public/parent-report/track-open`

### `src/features/settings/hooks/useSettingsBackupAndMaintenance.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 8):** `src/components/PeriodSelect.tsx`, `src/features/settings/types.ts`, `src/features/settings/utils/backupStorageUtils.ts`, `src/hooks/useCircles.ts`, `src/hooks/useStudents.ts`, `src/services/cloudSync.ts`, `src/types.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/settings/SettingsView.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_archives_data`, `sms_attendance_data`, `sms_auth_token`, `sms_cache_col_archives`, `sms_cache_col_attendance`, `sms_cache_data_`, `sms_cache_data_archives`, `sms_cache_data_attendance`, `sms_cache_data_challenges`, `sms_cache_data_circles`, `sms_cache_data_expenses`, `sms_cache_data_programs`, `sms_cache_data_students`, `sms_cache_data_teacher_attendance`, `sms_cache_data_teachers`, `sms_challenges_data`, `sms_circle_general_settings`, `sms_circle_tracks`, `sms_circles_data`, `sms_data_snapshots`, `sms_expenses_data`, `sms_parent_reports`, `sms_programs_data`, `sms_students_data`, `sms_teacher_attendance_data`, `sms_teachers_data`
- **مسارات `REST API` المرتبطة:** `/api/admin/parent-reports/all`, `/api/admin/system/backup`, `/api/admin/system/restore`, `/api/admin/system/snapshots`, `/api/admin/system/wipe`

### `src/features/settings/hooks/useSettingsCloudSync.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/settings/types.ts`, `src/services/cloudSync.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/settings/SettingsView.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`, `sms_auto_sync_enabled`
- **مسارات `REST API` المرتبطة:** `/api/admin/parent-reports/all`

### `src/features/settings/hooks/useSettingsIdentityAndAcademic.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/core/engines/calendar/index.ts`, `src/features/settings/types.ts`, `src/hooks/useLandingSettings.ts`, `src/services/academicCalendarSync.ts`, `src/utils/complexManager.ts`, `src/utils/imageSecurity.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/settings/SettingsView.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_academic_month_start_date`, `sms_active_tracking_month`, `sms_active_tracking_year`, `sms_site_logo`
- **أحداث `CustomEvent` المشتركة:** `sms-academic-settings-updated`

### `src/features/settings/index.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 10):** `src/features/settings/SettingsView.tsx`, `src/features/settings/modals/BackupRestoreModals.tsx`, `src/features/settings/modals/MaintenanceModals.tsx`, `src/features/settings/tabs/BackupRestoreTab.tsx`, `src/features/settings/tabs/CloudSyncTab.tsx`, `src/features/settings/tabs/ComplexSecurityTab.tsx`, `src/features/settings/tabs/DangerZoneTab.tsx`, `src/features/settings/tabs/GeneralIdentityTab.tsx`, `src/features/settings/types.ts`, `src/features/settings/utils/backupStorageUtils.ts`
- **يتأثر بتعديله (`Used By` — 4):** `scripts/tests/e2e-harness.tsx`, `scripts/tests/phase4-modals-settings.test.ts`, `src/app/views/AppViewRouter.tsx`, `src/components/SettingsView.tsx`

### `src/features/settings/modals/BackupRestoreModals.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/components/PeriodSelect.tsx`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/settings/SettingsView.tsx`, `src/features/settings/index.ts`

### `src/features/settings/modals/MaintenanceModals.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/components/PeriodSelect.tsx`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/settings/SettingsView.tsx`, `src/features/settings/index.ts`

### `src/features/settings/SettingsView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 15):** `src/components/AccessCodesModal.tsx`, `src/components/PermissionsSettingsView.tsx`, `src/features/settings/hooks/useSettingsBackupAndMaintenance.ts`, `src/features/settings/hooks/useSettingsCloudSync.ts`, `src/features/settings/hooks/useSettingsIdentityAndAcademic.ts`, `src/features/settings/modals/BackupRestoreModals.tsx`, `src/features/settings/modals/MaintenanceModals.tsx`, `src/features/settings/tabs/BackupRestoreTab.tsx`, `src/features/settings/tabs/CloudSyncTab.tsx`, `src/features/settings/tabs/ComplexSecurityTab.tsx`, `src/features/settings/tabs/DangerZoneTab.tsx`, `src/features/settings/tabs/GeneralIdentityTab.tsx`, `src/features/settings/types.ts`, `src/features/shared/modals/index.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/components/SettingsView.tsx`, `src/features/settings/index.ts`
- **أحداث `CustomEvent` المشتركة:** `sms-complex-activated`

### `src/features/settings/tabs/BackupRestoreTab.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/components/PeriodSelect.tsx`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/settings/SettingsView.tsx`, `src/features/settings/index.ts`

### `src/features/settings/tabs/CloudSyncTab.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/config.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/settings/SettingsView.tsx`, `src/features/settings/index.ts`

### `src/features/settings/tabs/ComplexSecurityTab.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/components/SettingsPrivacySection.tsx`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/settings/SettingsView.tsx`, `src/features/settings/index.ts`

### `src/features/settings/tabs/DangerZoneTab.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `src/features/settings/SettingsView.tsx`, `src/features/settings/index.ts`

### `src/features/settings/tabs/GeneralIdentityTab.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/components/WelcomeReturnCelebrationModal.tsx`, `src/core/engines/calendar/index.ts`, `src/features/cycles/CycleSetupModal.tsx`, `src/types.ts`, `src/utils/imageSecurity.ts`
- **يتأثر بتعديله (`Used By` — 3):** `scripts/tests/phase2-cycles-archives.test.ts`, `src/features/settings/SettingsView.tsx`, `src/features/settings/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_site_logo`, `sms_site_name`
- **أحداث `CustomEvent` المشتركة:** `sms-preview-welcome-celebration`

### `src/features/settings/types.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/types.ts`
- **يتأثر بتعديله (`Used By` — 6):** `src/features/settings/SettingsView.tsx`, `src/features/settings/hooks/useSettingsBackupAndMaintenance.ts`, `src/features/settings/hooks/useSettingsCloudSync.ts`, `src/features/settings/hooks/useSettingsIdentityAndAcademic.ts`, `src/features/settings/index.ts`, `src/features/settings/utils/backupStorageUtils.ts`

### `src/features/settings/utils/backupStorageUtils.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/core/engines/calendar/index.ts`, `src/features/settings/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/settings/hooks/useSettingsBackupAndMaintenance.ts`, `src/features/settings/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_archives_data`, `sms_attendance_data`, `sms_auth_token`, `sms_cache_data_`, `sms_cache_ts_`, `sms_challenges_data`, `sms_circles_data`, `sms_data_snapshots`, `sms_expenses_data`, `sms_pending_sync_queue`, `sms_students_data`, `sms_teacher_attendance_data`, `sms_teachers_data`

### `src/features/shared/modals/ConfirmDialog.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 3):** `src/features/shared/modals/index.ts`, `src/features/students/modals/DetailsModal.tsx`, `src/features/teachers/modals/TeacherDetailsModal.tsx`

### `src/features/shared/modals/EditCategoryModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/config/navigation.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/shared/modals/index.ts`

### `src/features/shared/modals/index.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/shared/modals/ConfirmDialog.tsx`, `src/features/shared/modals/EditCategoryModal.tsx`
- **يتأثر بتعديله (`Used By` — 12):** `scripts/tests/e2e-harness.tsx`, `scripts/tests/phase4-modals-settings.test.ts`, `src/AppComponents.tsx`, `src/components/AppModals.tsx`, `src/components/ArchivesView.tsx`, `src/components/AttendanceView.tsx`, `src/components/CircleDetailView.tsx`, `src/components/ComplexSuspendedScreen.tsx`, `src/components/StudentDetailFullView.tsx`, `src/components/TeachersListView.tsx`, `src/features/settings/SettingsView.tsx`, `src/features/students/components/StudentNotesTab.tsx`

### `src/features/statistics/components/AcademicMonitoringChart.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `packages/ui/index.ts`, `src/features/statistics/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/statistics/components/MonitoringSection.tsx`, `src/features/statistics/index.ts`

### `src/features/statistics/components/AttendanceMonitoringChart.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `packages/ui/index.ts`, `src/features/statistics/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/statistics/components/MonitoringSection.tsx`, `src/features/statistics/index.ts`

### `src/features/statistics/components/BehaviorMonitoringChart.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `packages/ui/index.ts`, `src/features/statistics/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/statistics/components/MonitoringSection.tsx`, `src/features/statistics/index.ts`

### `src/features/statistics/components/MonitoringSection.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/features/statistics/components/AcademicMonitoringChart.tsx`, `src/features/statistics/components/AttendanceMonitoringChart.tsx`, `src/features/statistics/components/BehaviorMonitoringChart.tsx`, `src/features/statistics/services/statisticsAdapter.ts`, `src/features/statistics/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/statistics/index.ts`

### `src/features/statistics/components/RankingsSection.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `packages/ui/index.ts`, `src/features/statistics/services/statisticsAdapter.ts`, `src/features/statistics/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/statistics/index.ts`

### `src/features/statistics/components/StatisticsScopeBar.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/features/statistics/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/statistics/index.ts`

### `src/features/statistics/index.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 8):** `src/features/statistics/components/AcademicMonitoringChart.tsx`, `src/features/statistics/components/AttendanceMonitoringChart.tsx`, `src/features/statistics/components/BehaviorMonitoringChart.tsx`, `src/features/statistics/components/MonitoringSection.tsx`, `src/features/statistics/components/RankingsSection.tsx`, `src/features/statistics/components/StatisticsScopeBar.tsx`, `src/features/statistics/services/statisticsAdapter.ts`, `src/features/statistics/types.ts`
- **يتأثر بتعديله (`Used By` — 3):** `scripts/tests/statistics-scoring-unified.test.ts`, `src/components/GraphicalCharts.tsx`, `src/components/StatisticsView.tsx`

### `src/features/statistics/services/statisticsAdapter.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/core/engines/calendar/index.ts`, `src/core/engines/scoring/index.ts`, `src/features/statistics/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 3):** `src/features/statistics/components/MonitoringSection.tsx`, `src/features/statistics/components/RankingsSection.tsx`, `src/features/statistics/index.ts`

### `src/features/statistics/types.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/core/engines/scoring/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 8):** `src/features/statistics/components/AcademicMonitoringChart.tsx`, `src/features/statistics/components/AttendanceMonitoringChart.tsx`, `src/features/statistics/components/BehaviorMonitoringChart.tsx`, `src/features/statistics/components/MonitoringSection.tsx`, `src/features/statistics/components/RankingsSection.tsx`, `src/features/statistics/components/StatisticsScopeBar.tsx`, `src/features/statistics/index.ts`, `src/features/statistics/services/statisticsAdapter.ts`

### `src/features/students/components/CurriculumQuickSetupView.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/components/StudentSmartSetup.tsx`, `src/core/engines/quran/index.ts`, `src/features/students/components/UnconfiguredCurriculumCard.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 3):** `scripts/tests/phase5-app-tracking.test.ts`, `scripts/tests/tahbeer-release-tour.test.ts`, `src/app/views/AppViewRouter.tsx`
- **أحداث `CustomEvent` المشتركة:** `sms-tour-curriculum-student-switched`

### `src/features/students/components/SiblingManagement.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/types.ts`
- **يتأثر بتعديله (`Used By` — 4):** `src/app/hooks/useAppStudentsDirectory.ts`, `src/app/views/StudentsAndTeachersDirectoryView.tsx`, `src/components/StudentDetailFullView.tsx`, `src/features/students/modals/DetailsModal.tsx`

### `src/features/students/components/StudentEvaluationTab.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/context/CircleSettingsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/core/engines/scoring/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/components/StudentDetailFullView.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_academic_month_start_date`

### `src/features/students/components/StudentNotesTab.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/shared/modals/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/components/StudentDetailFullView.tsx`

### `src/features/students/components/UnconfiguredCurriculumCard.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 5):** `src/components/StudentDetailFullView.tsx`, `src/components/StudentModal.tsx`, `src/features/students/components/CurriculumQuickSetupView.tsx`, `src/features/students/modals/DetailsModal.tsx`, `src/features/tracking/SmartTrackingSession.tsx`

### `src/features/students/modals/ChangeStudentStatusModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/students/modals/index.ts`

### `src/features/students/modals/DetailsModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 11):** `src/components/AttendanceView.tsx`, `src/components/CommonUI.tsx`, `src/components/StudentSmartSetup.tsx`, `src/core/engines/calendar/index.ts`, `src/core/engines/quran/index.ts`, `src/core/engines/scoring/index.ts`, `src/features/reports/index.ts`, `src/features/shared/modals/ConfirmDialog.tsx`, `src/features/students/components/SiblingManagement.tsx`, `src/features/students/components/UnconfiguredCurriculumCard.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/students/modals/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_penalty_absence`, `sms_penalty_excused`, `sms_penalty_late`, `sms_penalty_mistake`, `sms_weight_academic`, `sms_weight_attendance`, `sms_weight_behavior`

### `src/features/students/modals/index.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/features/students/modals/ChangeStudentStatusModal.tsx`, `src/features/students/modals/DetailsModal.tsx`, `src/features/students/modals/StudentModalDeprecated.tsx`, `src/features/students/modals/StudentStatsModal.tsx`
- **يتأثر بتعديله (`Used By` — 6):** `scripts/tests/e2e-harness.tsx`, `scripts/tests/phase4-modals-settings.test.ts`, `src/AppComponents.tsx`, `src/components/AppModals.tsx`, `src/components/ArchivesView.tsx`, `src/components/AttendanceView.tsx`

### `src/features/students/modals/StudentModalDeprecated.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/components/FormField.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/students/modals/index.ts`

### `src/features/students/modals/StudentStatsModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/components/CommonUI.tsx`, `src/core/engines/calendar/index.ts`, `src/core/engines/scoring/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/students/modals/index.ts`

### `src/features/supervision/components/MobileFilterSheet.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/supervision/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/supervision/SupervisorFollowupView.tsx`

### `src/features/supervision/components/StruggleCategoryFilter.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/supervision/components/SupervisionCategoryFilter.tsx`, `src/features/supervision/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/supervision/components/SupervisorStrugglingTab.tsx`

### `src/features/supervision/components/SupervisionCategoryFilter.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `src/features/supervision/components/StruggleCategoryFilter.tsx`, `src/features/supervision/components/SupervisorProgressTab.tsx`

### `src/features/supervision/components/SupervisorCirclesTab.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/supervision/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/supervision/SupervisorFollowupView.tsx`

### `src/features/supervision/components/SupervisorDetailOverlay.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/core/engines/quran/index.ts`, `src/features/supervision/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/supervision/SupervisorFollowupView.tsx`

### `src/features/supervision/components/SupervisorNotesTab.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/features/supervision/components/SupervisorPaginationBar.tsx`, `src/features/supervision/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/supervision/SupervisorFollowupView.tsx`

### `src/features/supervision/components/SupervisorPaginationBar.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 3):** `src/features/supervision/components/SupervisorNotesTab.tsx`, `src/features/supervision/components/SupervisorProgressTab.tsx`, `src/features/supervision/components/SupervisorStrugglingTab.tsx`

### `src/features/supervision/components/SupervisorProgressTab.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/core/engines/quran/index.ts`, `src/features/supervision/components/SupervisionCategoryFilter.tsx`, `src/features/supervision/components/SupervisorPaginationBar.tsx`, `src/features/supervision/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/supervision/SupervisorFollowupView.tsx`

### `src/features/supervision/components/SupervisorStrugglingTab.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/core/engines/quran/index.ts`, `src/features/supervision/components/StruggleCategoryFilter.tsx`, `src/features/supervision/components/SupervisorPaginationBar.tsx`, `src/features/supervision/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/supervision/SupervisorFollowupView.tsx`

### `src/features/supervision/hooks/useIsDesktopViewport.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 1):** `src/features/supervision/SupervisorFollowupView.tsx`

### `src/features/supervision/hooks/useSupervisorFollowupData.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/core/engines/calendar/index.ts`, `src/core/engines/quran/index.ts`, `src/core/engines/scoring/index.ts`, `src/features/supervision/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/supervision/SupervisorFollowupView.tsx`, `src/features/supervision/index.ts`

### `src/features/supervision/index.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/features/supervision/SupervisorFollowupView.tsx`, `src/features/supervision/hooks/useSupervisorFollowupData.ts`, `src/features/supervision/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/app/views/AppViewRouter.tsx`

### `src/features/supervision/SupervisorFollowupView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 12):** `src/context/CircleSettingsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/features/supervision/components/MobileFilterSheet.tsx`, `src/features/supervision/components/SupervisorCirclesTab.tsx`, `src/features/supervision/components/SupervisorDetailOverlay.tsx`, `src/features/supervision/components/SupervisorNotesTab.tsx`, `src/features/supervision/components/SupervisorProgressTab.tsx`, `src/features/supervision/components/SupervisorStrugglingTab.tsx`, `src/features/supervision/hooks/useIsDesktopViewport.ts`, `src/features/supervision/hooks/useSupervisorFollowupData.ts`, `src/features/supervision/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/supervision/index.ts`

### `src/features/supervision/types.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/core/engines/scoring/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 10):** `src/features/supervision/SupervisorFollowupView.tsx`, `src/features/supervision/components/MobileFilterSheet.tsx`, `src/features/supervision/components/StruggleCategoryFilter.tsx`, `src/features/supervision/components/SupervisorCirclesTab.tsx`, `src/features/supervision/components/SupervisorDetailOverlay.tsx`, `src/features/supervision/components/SupervisorNotesTab.tsx`, `src/features/supervision/components/SupervisorProgressTab.tsx`, `src/features/supervision/components/SupervisorStrugglingTab.tsx`, `src/features/supervision/hooks/useSupervisorFollowupData.ts`, `src/features/supervision/index.ts`

### `src/features/teachers/modals/index.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/features/teachers/modals/TeacherDetailsModal.tsx`, `src/features/teachers/modals/TeacherModal.tsx`, `src/features/teachers/modals/TeacherSetupModal.tsx`
- **يتأثر بتعديله (`Used By` — 4):** `scripts/tests/phase4-modals-settings.test.ts`, `src/AppComponents.tsx`, `src/components/AppModals.tsx`, `src/components/TeachersListView.tsx`

### `src/features/teachers/modals/TeacherDetailsModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/components/CommonUI.tsx`, `src/features/shared/modals/ConfirmDialog.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/teachers/modals/index.ts`

### `src/features/teachers/modals/TeacherModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/components/FormField.tsx`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/teachers/modals/index.ts`

### `src/features/teachers/modals/TeacherSetupModal.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/components/FormField.tsx`, `src/services/cloudSync.ts`, `src/types.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/teachers/modals/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`
- **مسارات `REST API` المرتبطة:** `/api/admin/users/confirm-setup`, `/api/admin/users/setup-account`

### `src/features/tour/components/SpotlightCoachmarkLayer.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/features/tour/components/TahbeerStarMark.tsx`, `src/features/tour/components/TourGuidePath.tsx`, `src/features/tour/tourConfig.ts`
- **يتأثر بتعديله (`Used By` — 4):** `src/features/tour/TahbeerReleaseTour.tsx`, `src/features/tour/curriculumTourSteps.ts`, `src/features/tour/index.ts`, `src/features/tour/mushafTourSteps.ts`

### `src/features/tour/components/TahbeerStarMark.tsx` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/features/tour/tourConfig.ts`
- **يتأثر بتعديله (`Used By` — 5):** `src/features/tour/TahbeerReleaseTour.tsx`, `src/features/tour/components/SpotlightCoachmarkLayer.tsx`, `src/features/tour/components/TourGuidePath.tsx`, `src/features/tour/components/TourOpeningStage.tsx`, `src/features/tour/index.ts`

### `src/features/tour/components/TourGuidePath.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/tour/components/TahbeerStarMark.tsx`, `src/features/tour/tourConfig.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/tour/components/SpotlightCoachmarkLayer.tsx`, `src/features/tour/index.ts`

### `src/features/tour/components/TourOpeningStage.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/tour/components/TahbeerStarMark.tsx`, `src/features/tour/tourConfig.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/tour/TahbeerReleaseTour.tsx`, `src/features/tour/index.ts`

### `src/features/tour/curriculumTourSteps.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/tour/components/SpotlightCoachmarkLayer.tsx`, `src/features/tour/tourConfig.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/tour/TahbeerReleaseTour.tsx`, `src/features/tour/index.ts`
- **أحداث `CustomEvent` المشتركة:** `sms-tour-curriculum-section`

### `src/features/tour/index.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 9):** `src/features/tour/TahbeerReleaseTour.tsx`, `src/features/tour/components/SpotlightCoachmarkLayer.tsx`, `src/features/tour/components/TahbeerStarMark.tsx`, `src/features/tour/components/TourGuidePath.tsx`, `src/features/tour/components/TourOpeningStage.tsx`, `src/features/tour/curriculumTourSteps.ts`, `src/features/tour/mushafTourSteps.ts`, `src/features/tour/tourConfig.ts`, `src/features/tour/tourStorage.ts`
- **يتأثر بتعديله (`Used By` — 3):** `scripts/tests/tahbeer-release-tour.test.ts`, `src/App.tsx`, `src/components/WelcomeReturnCelebrationModal.tsx`

### `src/features/tour/mushafTourSteps.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/tour/components/SpotlightCoachmarkLayer.tsx`, `src/features/tour/tourConfig.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/tour/TahbeerReleaseTour.tsx`, `src/features/tour/index.ts`
- **أحداث `CustomEvent` المشتركة:** `sms-tour-close-mushaf`, `sms-tour-mushaf-select-demo-ayah`, `sms-tour-mushaf-trigger-save`, `sms-tour-open-mushaf`

### `src/features/tour/TahbeerReleaseTour.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 7):** `src/features/tour/components/SpotlightCoachmarkLayer.tsx`, `src/features/tour/components/TahbeerStarMark.tsx`, `src/features/tour/components/TourOpeningStage.tsx`, `src/features/tour/curriculumTourSteps.ts`, `src/features/tour/mushafTourSteps.ts`, `src/features/tour/tourConfig.ts`, `src/features/tour/tourStorage.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/tour/index.ts`
- **أحداث `CustomEvent` المشتركة:** `sms-tour-close-a4-preview`, `sms-tour-curriculum-section-toggled`, `sms-tour-curriculum-student-switched`, `sms-tour-mushaf-note-saved`

### `src/features/tour/tourConfig.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/app/types.ts`
- **يتأثر بتعديله (`Used By` — 9):** `src/features/tour/TahbeerReleaseTour.tsx`, `src/features/tour/components/SpotlightCoachmarkLayer.tsx`, `src/features/tour/components/TahbeerStarMark.tsx`, `src/features/tour/components/TourGuidePath.tsx`, `src/features/tour/components/TourOpeningStage.tsx`, `src/features/tour/curriculumTourSteps.ts`, `src/features/tour/index.ts`, `src/features/tour/mushafTourSteps.ts`, `src/features/tour/tourStorage.ts`

### `src/features/tour/tourStorage.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/features/tour/tourConfig.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/tour/TahbeerReleaseTour.tsx`, `src/features/tour/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_welcome_return_cohort_v`, `sms_welcome_return_enabled`, `sms_welcome_return_fresh_login`
- **أحداث `CustomEvent` المشتركة:** `sms-welcome-celebration-config-changed`

### `src/features/tracking/components/CumulativeTrackCard.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/data/quranMetadata.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/tracking/SmartTrackingSession.tsx`, `src/features/tracking/index.ts`

### `src/features/tracking/components/MemorizationTrackCard.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/data/quranMetadata.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/tracking/SmartTrackingSession.tsx`, `src/features/tracking/index.ts`

### `src/features/tracking/components/RecordedSessionView.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/tracking/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/tracking/SmartTrackingSession.tsx`, `src/features/tracking/index.ts`

### `src/features/tracking/components/ReviewTrackCard.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/tracking/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/tracking/SmartTrackingSession.tsx`, `src/features/tracking/index.ts`

### `src/features/tracking/components/SessionOverlays.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/features/mushaf/index.ts`, `src/features/tracking/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/tracking/SmartTrackingSession.tsx`, `src/features/tracking/index.ts`

### `src/features/tracking/components/SmartTrackingFooter.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/features/tracking/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/tracking/SmartTrackingSession.tsx`, `src/features/tracking/index.ts`

### `src/features/tracking/components/SmartTrackingHeader.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `src/features/tracking/SmartTrackingSession.tsx`, `src/features/tracking/index.ts`

### `src/features/tracking/components/StudentProfileBanner.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/core/engines/calendar/index.ts`, `src/core/engines/quran/index.ts`, `src/features/tracking/services/smartTrackingService.ts`, `src/features/tracking/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/tracking/SmartTrackingSession.tsx`, `src/features/tracking/index.ts`

### `src/features/tracking/hooks/useSmartTrackingSession.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 11):** `src/context/CircleSettingsContext.tsx`, `src/core/engines/calendar/index.ts`, `src/core/engines/quran/index.ts`, `src/core/engines/tracking/index.ts`, `src/data/quranBlocks.ts`, `src/data/quranMetadata.ts`, `src/features/mushaf/index.ts`, `src/features/tracking/services/smartTrackingService.ts`, `src/features/tracking/types.ts`, `src/hooks/useAttendance.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/features/tracking/SmartTrackingSession.tsx`, `src/features/tracking/index.ts`
- **أحداث `CustomEvent` المشتركة:** `sms-attendance-updated`, `sms-tour-close-mushaf`, `sms-tour-open-mushaf`

### `src/features/tracking/index.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 12):** `src/features/tracking/SmartTrackingSession.tsx`, `src/features/tracking/components/CumulativeTrackCard.tsx`, `src/features/tracking/components/MemorizationTrackCard.tsx`, `src/features/tracking/components/RecordedSessionView.tsx`, `src/features/tracking/components/ReviewTrackCard.tsx`, `src/features/tracking/components/SessionOverlays.tsx`, `src/features/tracking/components/SmartTrackingFooter.tsx`, `src/features/tracking/components/SmartTrackingHeader.tsx`, `src/features/tracking/components/StudentProfileBanner.tsx`, `src/features/tracking/hooks/useSmartTrackingSession.ts`, `src/features/tracking/services/smartTrackingService.ts`, `src/features/tracking/types.ts`
- **يتأثر بتعديله (`Used By` — 9):** `scripts/tests/e2e-phase5-harness.tsx`, `scripts/tests/phase2-cycles-archives.test.ts`, `scripts/tests/phase5-app-tracking.test.ts`, `scripts/tests/tahbeer-release-tour.test.ts`, `src/AppComponents.tsx`, `src/components/ManualTrackingView.tsx`, `src/components/SmartTrackingSession.tsx`, `src/components/StudentDetailFullView.tsx`, `src/components/StudentTrackingWrapper.tsx`

### `src/features/tracking/services/smartTrackingService.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/core/engines/calendar/index.ts`, `src/core/engines/quran/index.ts`, `src/core/engines/tracking/index.ts`, `src/data/quranMetadata.ts`, `src/features/tracking/types.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 7):** `scripts/tests/phase1-unified-tracking.test.ts`, `scripts/tests/phase2-cycles-archives.test.ts`, `scripts/tests/smart-tracking-stages.test.ts`, `src/app/views/DashboardCirclesView.tsx`, `src/features/tracking/components/StudentProfileBanner.tsx`, `src/features/tracking/hooks/useSmartTrackingSession.ts`, `src/features/tracking/index.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_active_tracking_month`, `sms_active_tracking_year`

### `src/features/tracking/SmartTrackingSession.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 12):** `src/core/engines/quran/index.ts`, `src/features/students/components/UnconfiguredCurriculumCard.tsx`, `src/features/tracking/components/CumulativeTrackCard.tsx`, `src/features/tracking/components/MemorizationTrackCard.tsx`, `src/features/tracking/components/RecordedSessionView.tsx`, `src/features/tracking/components/ReviewTrackCard.tsx`, `src/features/tracking/components/SessionOverlays.tsx`, `src/features/tracking/components/SmartTrackingFooter.tsx`, `src/features/tracking/components/SmartTrackingHeader.tsx`, `src/features/tracking/components/StudentProfileBanner.tsx`, `src/features/tracking/hooks/useSmartTrackingSession.ts`, `src/features/tracking/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/features/tracking/index.ts`

### `src/features/tracking/types.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/types.ts`
- **يتأثر بتعديله (`Used By` — 9):** `src/features/tracking/SmartTrackingSession.tsx`, `src/features/tracking/components/RecordedSessionView.tsx`, `src/features/tracking/components/ReviewTrackCard.tsx`, `src/features/tracking/components/SessionOverlays.tsx`, `src/features/tracking/components/SmartTrackingFooter.tsx`, `src/features/tracking/components/StudentProfileBanner.tsx`, `src/features/tracking/hooks/useSmartTrackingSession.ts`, `src/features/tracking/index.ts`, `src/features/tracking/services/smartTrackingService.ts`

### `src/firebase.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/config.ts`
- **يتأثر بتعديله (`Used By` — 19):** `src/app/views/AppViewRouter.tsx`, `src/components/CommunicationCenter.tsx`, `src/components/ComplexSuspendedScreen.tsx`, `src/components/ConnectionManager.tsx`, `src/components/PermissionsSettingsView.tsx`, `src/components/master-portal/TahbeerMasterDashboard.tsx`, `src/components/sending-monitor/SendingMonitor.tsx`, `src/features/reports/digital-reports/DigitalReports.tsx`, `src/features/reports/modals/CsvStudentsImportModal.tsx`, `src/features/reports/parent-portal/ParentReportView.tsx`, `src/hooks/usePermissions.ts`, `src/hooks/usePrivacyMode.ts`, `src/hooks/useSendingTracker.ts`, `src/services/academicCalendarSync.ts`, `src/services/accessCodesService.ts`, `src/services/cloudDirectSync.ts`, `src/services/cloudSync.ts`, `src/utils/complexManager.ts`, `src/utils/versionManager.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_complex_id`

### `src/hooks/useAcademicCycles.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/core/engines/calendar/index.ts`, `src/services/dirtyQueue.ts`, `src/services/offlineSyncQueue.ts`, `src/types.ts`, `src/utils/api.ts`, `src/utils/localAuth.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/App.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_academic_month_start_date`, `sms_auth_token`, `sms_cycles_cache`, `sms_holidays_cache`
- **أحداث `CustomEvent` المشتركة:** `sms-complex-activated`, `sms-login-success`
- **مسارات `REST API` المرتبطة:** `/api/cycles`, `/api/data/cycles`, `/api/data/holidays`, `/api/holidays`

### `src/hooks/useArchives.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/hooks/useSharedDB.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/App.tsx`, `src/components/ExpensesView.tsx`

### `src/hooks/useAttendance.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/core/engines/calendar/index.ts`, `src/hooks/useSharedDB.ts`, `src/types.ts`, `src/utils/adminPermissionsGuard.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/App.tsx`, `src/features/tracking/hooks/useSmartTrackingSession.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_active_tracking_month`, `sms_active_tracking_year`, `sms_logged_in_user`, `sms_permissions`

### `src/hooks/useChallenges.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/hooks/useSharedDB.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/components/GroupChallengesView.tsx`

### `src/hooks/useCircles.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/hooks/useSharedDB.ts`, `src/types.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/App.tsx`, `src/features/settings/hooks/useSettingsBackupAndMaintenance.ts`

### `src/hooks/useComputedData.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/core/engines/data/index.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `src/hooks/useExpenses.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/hooks/useSharedDB.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/components/ExpensesView.tsx`

### `src/hooks/useLandingSettings.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/components/LandingView.tsx`, `src/features/settings/hooks/useSettingsIdentityAndAcademic.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`
- **مسارات `REST API` المرتبطة:** `/api/admin/landing-settings`, `/api/public/landing-settings`

### `src/hooks/usePermissions.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/firebase.ts`, `src/hooks/useSharedDB.ts`, `src/utils/adminPermissionsGuard.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/App.tsx`, `src/components/PermissionsSettingsView.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_permissions_circletracks_migrated_v1`

### `src/hooks/usePrivacyMode.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/config.ts`, `src/firebase.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/components/PrivacyComponents.tsx`, `src/components/SettingsPrivacySection.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_privacy_duration`, `sms_privacy_enabled`, `sms_privacy_password`

### `src/hooks/usePrograms.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/hooks/useSharedDB.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/components/ProgramsView.tsx`

### `src/hooks/useSendingTracker.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/firebase.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/components/sending-monitor/FloatingSendingTracker.tsx`, `src/components/sending-monitor/SendingMonitor.tsx`

### `src/hooks/useSharedDB.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/services/cloudDirectSync.ts`, `src/services/dirtyQueue.ts`, `src/services/offlineSyncQueue.ts`, `src/utils/api.ts`, `src/utils/complexManager.ts`, `src/utils/localAuth.ts`
- **يتأثر بتعديله (`Used By` — 10):** `src/hooks/useArchives.ts`, `src/hooks/useAttendance.ts`, `src/hooks/useChallenges.ts`, `src/hooks/useCircles.ts`, `src/hooks/useExpenses.ts`, `src/hooks/usePermissions.ts`, `src/hooks/usePrograms.ts`, `src/hooks/useStudents.ts`, `src/hooks/useTeacherAttendance.ts`, `src/hooks/useTeachers.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`, `sms_logged_in_user`
- **أحداث `CustomEvent` المشتركة:** `sms-complex-activated`, `sms-login-success`, `sms-server-save-error`
- **مسارات `REST API` المرتبطة:** `/api/data/archives`

### `src/hooks/useStudents.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/core/engines/calendar/index.ts`, `src/hooks/useSharedDB.ts`, `src/types.ts`, `src/utils/api.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 3):** `src/App.tsx`, `src/components/ExpensesView.tsx`, `src/features/settings/hooks/useSettingsBackupAndMaintenance.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`
- **أحداث `CustomEvent` المشتركة:** `sms-challenges-updated`
- **مسارات `REST API` المرتبطة:** `/api/data/challenges`

### `src/hooks/useTeacherAttendance.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/hooks/useSharedDB.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/App.tsx`

### `src/hooks/useTeachers.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/hooks/useSharedDB.ts`, `src/types.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/App.tsx`, `src/components/PermissionsSettingsView.tsx`

### `src/main.tsx` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/App.tsx`, `src/context/CircleSettingsContext.tsx`, `src/context/FeatureFlagsContext.tsx`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `src/server/app.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 13):** `src/server/modules/archives/archivesRoutes.ts`, `src/server/modules/auth/authRoutes.ts`, `src/server/modules/backup/backupRoutes.ts`, `src/server/modules/complex/complexRoutes.ts`, `src/server/modules/cycles/cyclesMigrationService.ts`, `src/server/modules/cycles/cyclesRoutes.ts`, `src/server/modules/data/collectionsRoutes.ts`, `src/server/modules/notifications/notificationsRoutes.ts`, `src/server/modules/parentReports/parentReportsRoutes.ts`, `src/server/modules/tracking/trackingSettingsRoutes.ts`, `src/server/modules/whatsapp/whatsappEngine.ts`, `src/server/modules/whatsapp/whatsappRoutes.ts`, `src/server/storage/fileStore.ts`
- **يتأثر بتعديله (`Used By` — 1):** `server.ts`
- **مسارات `REST API` المرتبطة:** `/api/mushaf/pages`

### `src/server/auth.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 10):** `src/server/middlewares/authMiddleware.ts`, `src/server/modules/auth/authAdminService.ts`, `src/server/modules/auth/authRoutes.ts`, `src/server/modules/auth/authService.ts`, `src/server/modules/backup/backupService.ts`, `src/server/modules/backup/restoreService.ts`, `src/server/modules/backup/wipeService.ts`, `src/server/modules/notifications/notificationsRoutes.ts`, `src/server/modules/whatsapp/whatsappStorage.ts`, `src/server/storage/fileStore.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_management_permanent_jwt_secret_key_2026_quran_app`

### `src/server/email.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 4):** `server.ts`, `src/server/modules/auth/authAdminService.ts`, `src/server/modules/auth/authRoutes.ts`, `src/server/modules/auth/authService.ts`

### `src/server/middlewares/authMiddleware.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/server/auth.ts`
- **يتأثر بتعديله (`Used By` — 10):** `server.ts`, `src/server/modules/archives/archivesRoutes.ts`, `src/server/modules/auth/authRoutes.ts`, `src/server/modules/backup/backupRoutes.ts`, `src/server/modules/complex/complexRoutes.ts`, `src/server/modules/cycles/cyclesRoutes.ts`, `src/server/modules/data/collectionsRoutes.ts`, `src/server/modules/notifications/notificationsRoutes.ts`, `src/server/modules/parentReports/parentReportsRoutes.ts`, `src/server/modules/whatsapp/whatsappRoutes.ts`

### `src/server/middlewares/rateLimiter.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 3):** `server.ts`, `src/server/modules/auth/authRoutes.ts`, `src/server/modules/auth/authService.ts`

### `src/server/modules/archives/archivesRoutes.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/server/middlewares/authMiddleware.ts`, `src/server/modules/archives/archivesService.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/app.ts`
- **مسارات `REST API` المرتبطة:** `/api/admin/archive-month`

### `src/server/modules/archives/archivesService.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/server/modules/backup/backupService.ts`, `src/server/modules/cycles/cyclesMigrationService.ts`, `src/server/storage/fileStore.ts`
- **يتأثر بتعديله (`Used By` — 4):** `src/server/modules/archives/archivesRoutes.ts`, `src/server/modules/backup/restoreService.ts`, `src/server/modules/cycles/cyclesService.ts`, `src/server/modules/data/collectionsService.ts`

### `src/server/modules/auth/authAdminService.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/server/auth.ts`, `src/server/email.ts`, `src/server/modules/auth/authService.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/modules/auth/authRoutes.ts`

### `src/server/modules/auth/authRoutes.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/server/auth.ts`, `src/server/email.ts`, `src/server/middlewares/authMiddleware.ts`, `src/server/middlewares/rateLimiter.ts`, `src/server/modules/auth/authAdminService.ts`, `src/server/modules/auth/authService.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/app.ts`
- **مسارات `REST API` المرتبطة:** `/api/admin/users`, `/api/admin/users/confirm-setup`, `/api/admin/users/create`, `/api/admin/users/delete`, `/api/admin/users/export-for-sync`, `/api/admin/users/import-from-sync`, `/api/admin/users/setup-account`, `/api/admin/users/unfreeze`, `/api/admin/users/update`, `/api/auth/change-password-request`, `/api/auth/change-password-verify`, `/api/auth/enable-2fa` (+8 مسار)

### `src/server/modules/auth/authService.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/server/auth.ts`, `src/server/email.ts`, `src/server/middlewares/rateLimiter.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/server/modules/auth/authAdminService.ts`, `src/server/modules/auth/authRoutes.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_management_permanent_jwt_secret_key_2026_quran_app`

### `src/server/modules/backup/backupRoutes.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/server/middlewares/authMiddleware.ts`, `src/server/modules/backup/backupService.ts`, `src/server/modules/backup/restoreService.ts`, `src/server/storage/fileStore.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/app.ts`
- **مسارات `REST API` المرتبطة:** `/api/admin/system/backup`, `/api/admin/system/restore`, `/api/admin/system/snapshots`, `/api/admin/system/snapshots/:id`, `/api/admin/system/snapshots/:id/restore`, `/api/admin/system/wipe`

### `src/server/modules/backup/backupService.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/server/auth.ts`, `src/server/storage/fileStore.ts`
- **يتأثر بتعديله (`Used By` — 4):** `src/server/modules/archives/archivesService.ts`, `src/server/modules/backup/backupRoutes.ts`, `src/server/modules/backup/restoreService.ts`, `src/server/modules/backup/wipeService.ts`

### `src/server/modules/backup/restoreService.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/server/auth.ts`, `src/server/modules/archives/archivesService.ts`, `src/server/modules/backup/backupService.ts`, `src/server/modules/backup/wipeService.ts`, `src/server/storage/fileStore.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/modules/backup/backupRoutes.ts`

### `src/server/modules/backup/wipeService.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/server/auth.ts`, `src/server/modules/backup/backupService.ts`, `src/server/storage/fileStore.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/modules/backup/restoreService.ts`

### `src/server/modules/complex/complexRoutes.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/server/middlewares/authMiddleware.ts`, `src/server/modules/complex/complexService.ts`, `src/server/storage/fileStore.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/app.ts`
- **مسارات `REST API` المرتبطة:** `/api/admin/landing-settings`, `/api/complex-info`, `/api/complex/reset-local-data`, `/api/complex/unlink`, `/api/network-info`, `/api/public/landing-settings`, `/api/system/version-check`, `/api/time/hijri`

### `src/server/modules/complex/complexService.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/server/storage/fileStore.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/modules/complex/complexRoutes.ts`

### `src/server/modules/cycles/cyclesMigrationService.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/core/engines/calendar/index.ts`, `src/server/storage/fileStore.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 4):** `scripts/tests/phase2-cycles-archives.test.ts`, `src/server/app.ts`, `src/server/modules/archives/archivesService.ts`, `src/server/modules/cycles/cyclesService.ts`

### `src/server/modules/cycles/cyclesRoutes.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/server/middlewares/authMiddleware.ts`, `src/server/modules/cycles/cyclesService.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/app.ts`
- **مسارات `REST API` المرتبطة:** `/api/cycles`, `/api/cycles/:cycleId`, `/api/cycles/:cycleId/close`, `/api/holidays`, `/api/holidays/:holidayId`

### `src/server/modules/cycles/cyclesService.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/core/engines/calendar/index.ts`, `src/server/modules/archives/archivesService.ts`, `src/server/modules/cycles/cyclesMigrationService.ts`, `src/server/modules/tracking/trackingSettingsService.ts`, `src/server/storage/fileStore.ts`, `src/types.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/modules/cycles/cyclesRoutes.ts`

### `src/server/modules/data/collectionsRoutes.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/server/middlewares/authMiddleware.ts`, `src/server/modules/data/collectionsService.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/app.ts`
- **مسارات `REST API` المرتبطة:** `/api/data/:collection`, `/api/data/:collection/mark-synced`

### `src/server/modules/data/collectionsService.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/server/modules/archives/archivesService.ts`, `src/server/modules/permissions/permissionsService.ts`, `src/server/storage/fileStore.ts`, `src/utils/adminPermissionsGuard.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/modules/data/collectionsRoutes.ts`

### `src/server/modules/notifications/notificationsRoutes.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/server/auth.ts`, `src/server/middlewares/authMiddleware.ts`, `src/server/modules/notifications/webPushService.ts`, `src/server/storage/fileStore.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/app.ts`
- **مسارات `REST API` المرتبطة:** `/api/notifications`, `/api/notifications/:id`, `/api/notifications/push/preference`, `/api/notifications/push/public-key`, `/api/notifications/push/subscribe`, `/api/notifications/push/unsubscribe`, `/api/notifications/read`

### `src/server/modules/notifications/webPushService.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/server/storage/fileStore.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/modules/notifications/notificationsRoutes.ts`

### `src/server/modules/parentReports/parentReportsRoutes.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/server/middlewares/authMiddleware.ts`, `src/server/storage/fileStore.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/app.ts`
- **مسارات `REST API` المرتبطة:** `/api/admin/parent-reports/all`, `/api/admin/parent-reports/create`, `/api/admin/parent-reports/delete`, `/api/admin/parent-reports/sync`, `/api/admin/parent-reports/update`, `/api/public/parent-report`, `/api/public/parent-report/track-open`

### `src/server/modules/permissions/permissionsService.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/server/storage/fileStore.ts`, `src/utils/adminPermissionsGuard.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/modules/data/collectionsService.ts`

### `src/server/modules/tracking/trackingSettingsRoutes.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/server/modules/tracking/trackingSettingsService.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/app.ts`
- **مسارات `REST API` المرتبطة:** `/api/academic-settings`, `/api/circle-tracking-settings`, `/api/penalties-settings`

### `src/server/modules/tracking/trackingSettingsService.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/server/storage/fileStore.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/server/modules/cycles/cyclesService.ts`, `src/server/modules/tracking/trackingSettingsRoutes.ts`

### `src/server/modules/whatsapp/whatsappEngine.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/server/modules/whatsapp/whatsappMasking.ts`, `src/server/modules/whatsapp/whatsappStorage.ts`, `src/server/security.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/server/app.ts`, `src/server/modules/whatsapp/whatsappRoutes.ts`

### `src/server/modules/whatsapp/whatsappMasking.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `src/server/modules/whatsapp/whatsappEngine.ts`, `src/server/modules/whatsapp/whatsappRoutes.ts`

### `src/server/modules/whatsapp/whatsappRoutes.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 6):** `src/server/middlewares/authMiddleware.ts`, `src/server/modules/whatsapp/whatsappEngine.ts`, `src/server/modules/whatsapp/whatsappMasking.ts`, `src/server/modules/whatsapp/whatsappStorage.ts`, `src/server/security.ts`, `src/server/storage/fileStore.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/server/app.ts`
- **مسارات `REST API` المرتبطة:** `/api/history-all`, `/api/history/:teacherId`, `/api/queue/:teacherId`, `/api/queue/add`, `/api/queue/clear`, `/api/settings`, `/api/whatsapp/dispatch-batch`, `/api/whatsapp/dispatch-batch/:token`, `/api/whatsapp/init`, `/api/whatsapp/instances`, `/api/whatsapp/reset`, `/api/whatsapp/reset-all`

### `src/server/modules/whatsapp/whatsappStorage.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/server/auth.ts`, `src/server/security.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/server/modules/whatsapp/whatsappEngine.ts`, `src/server/modules/whatsapp/whatsappRoutes.ts`

### `src/server/security.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 3):** `src/server/modules/whatsapp/whatsappEngine.ts`, `src/server/modules/whatsapp/whatsappRoutes.ts`, `src/server/modules/whatsapp/whatsappStorage.ts`

### `src/server/storage/fileStore.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/server/auth.ts`
- **يتأثر بتعديله (`Used By` — 17):** `src/server/app.ts`, `src/server/modules/archives/archivesService.ts`, `src/server/modules/backup/backupRoutes.ts`, `src/server/modules/backup/backupService.ts`, `src/server/modules/backup/restoreService.ts`, `src/server/modules/backup/wipeService.ts`, `src/server/modules/complex/complexRoutes.ts`, `src/server/modules/complex/complexService.ts`, `src/server/modules/cycles/cyclesMigrationService.ts`, `src/server/modules/cycles/cyclesService.ts`, `src/server/modules/data/collectionsService.ts`, `src/server/modules/notifications/notificationsRoutes.ts`, `src/server/modules/notifications/webPushService.ts`, `src/server/modules/parentReports/parentReportsRoutes.ts`, `src/server/modules/permissions/permissionsService.ts`, `src/server/modules/tracking/trackingSettingsService.ts`, `src/server/modules/whatsapp/whatsappRoutes.ts`

### `src/services/academicCalendarSync.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 5):** `src/config.ts`, `src/core/engines/calendar/index.ts`, `src/firebase.ts`, `src/utils/api.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/app/hooks/useAppAcademicState.ts`, `src/features/settings/hooks/useSettingsIdentityAndAcademic.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_academic_month_start_date`, `sms_active_tracking_month`, `sms_active_tracking_year`, `sms_auth_token`
- **أحداث `CustomEvent` المشتركة:** `sms-academic-settings-updated`
- **مسارات `REST API` المرتبطة:** `/api/academic-settings`

### `src/services/accessCodesService.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/config.ts`, `src/firebase.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/components/AccessCodesModal.tsx`

### `src/services/cloudDirectSync.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/config.ts`, `src/firebase.ts`
- **يتأثر بتعديله (`Used By` — 2):** `src/hooks/useSharedDB.ts`, `src/services/cloudSync.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_cloud_web_mode`

### `src/services/cloudSync.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 7):** `src/config.ts`, `src/firebase.ts`, `src/services/cloudDirectSync.ts`, `src/services/dirtyQueue.ts`, `src/services/offlineSyncQueue.ts`, `src/utils/api.ts`, `src/utils/complexManager.ts`
- **يتأثر بتعديله (`Used By` — 8):** `src/app/hooks/useAppCloudSync.ts`, `src/app/views/AppViewRouter.tsx`, `src/components/ComplexActivationModal.tsx`, `src/components/ProfileSettings.tsx`, `src/features/reports/modals/CsvStudentsImportModal.tsx`, `src/features/settings/hooks/useSettingsBackupAndMaintenance.ts`, `src/features/settings/hooks/useSettingsCloudSync.ts`, `src/features/teachers/modals/TeacherSetupModal.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_academic_month_start_date`, `sms_active_tracking_month`, `sms_active_tracking_year`, `sms_auth_token`, `sms_calendar_hash`, `sms_circle_settings_`, `sms_circle_tracking_settings`, `sms_circle_tracks_`, `sms_custom_age_groups`, `sms_custom_periods`, `sms_hidden_age_groups`, `sms_hidden_periods`, `sms_last_cloud_sync`, `sms_logged_in_user`, `sms_manual_tracking_enabled`, `sms_penalty_absence`, `sms_penalty_excused`, `sms_penalty_late`, `sms_penalty_mistake`, `sms_privacy_duration`, `sms_privacy_enabled`, `sms_privacy_password`, `sms_settings_hash`, `sms_sidebar_categories`, `sms_site_logo`, `sms_site_name`, `sms_tracking_mode`, `sms_user_role`, `sms_users_hash`, `sms_weight_academic`, `sms_weight_attendance`, `sms_weight_behavior`, `sms_weight_cumulative`, `sms_weight_memorization`, `sms_weight_review`, `sms_whatsapp_instances`
- **أحداث `CustomEvent` المشتركة:** `sms-academic-settings-updated`, `sms-penalties-settings-updated`
- **مسارات `REST API` المرتبطة:** `/api/academic-settings`, `/api/admin/users/export-for-sync`, `/api/admin/users/import-from-sync`, `/api/penalties-settings`

### `src/services/dataProcessor.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/core/engines/data/index.ts`
- **يتأثر بتعديله (`Used By` — 1):** `scripts/tests/engines-equivalence.test.ts`

### `src/services/dirtyQueue.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 3):** `src/hooks/useAcademicCycles.ts`, `src/hooks/useSharedDB.ts`, `src/services/cloudSync.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_dirty_queue`

### `src/services/offlineSyncQueue.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 4):** `src/components/NetworkStatusWidget.tsx`, `src/hooks/useAcademicCycles.ts`, `src/hooks/useSharedDB.ts`, `src/services/cloudSync.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`, `sms_cache_data_`, `sms_data_snapshots`, `sms_pending_sync_queue`

### `src/types.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 146):** `scripts/tests/e2e-harness.tsx`, `scripts/tests/e2e-phase5-harness.tsx`, `scripts/tests/engines-equivalence.test.ts`, `scripts/tests/phase1-unified-tracking.test.ts`, `scripts/tests/phase2-cycles-archives.test.ts`, `scripts/tests/phase4-modals-settings.test.ts`, `scripts/tests/phase5-app-tracking.test.ts`, `scripts/tests/reports-system.test.ts`, `scripts/tests/scoring-baseline.test.ts`, `scripts/tests/smart-tracking-stages.test.ts`, `scripts/tests/statistics-scoring-unified.test.ts`, `scripts/tests/tahbeer-release-tour.test.ts`, `src/App.tsx`, `src/app/components/ArchiveModeBanner.tsx`, `src/app/hooks/useAppAcademicState.ts`, `src/app/hooks/useAppNavigation.ts`, `src/app/hooks/useAppStudentsDirectory.ts`, `src/app/layout/AppHeader.tsx`, `src/app/layout/AppMobileNav.tsx`, `src/app/layout/AppSidebar.tsx`, `src/app/modals/AppShellModals.tsx`, `src/app/services/studentStatsResolver.ts`, `src/app/views/AppViewRouter.tsx`, `src/app/views/DashboardCirclesView.tsx`, `src/app/views/StudentsAndTeachersDirectoryView.tsx`, `src/components/AbsencesView.tsx`, `src/components/ArchivesView.tsx`, `src/components/AttendanceView.tsx`, `src/components/BellNotificationsSystem.tsx`, `src/components/CircleDetailView.tsx`, `src/components/CircleTrackingSettingsPanel.tsx`, `src/components/CircleTracksManager.tsx`, `src/components/CloseMonthModal.tsx`, `src/components/CommonUI.tsx`, `src/components/CommunicationCenter.tsx`, `src/components/ComplexActivationModal.tsx`, `src/components/DataCorrectionView.tsx`, `src/components/ExpensesView.tsx`, `src/components/FeesView.tsx`, `src/components/GraphicalCharts.tsx`, `src/components/GroupChallengesView.tsx`, `src/components/ManualTrackingView.tsx`, `src/components/MoveStudentsModal.tsx`, `src/components/ProgramsView.tsx`, `src/components/RecycleBinView.tsx`, `src/components/StatisticsView.tsx`, `src/components/StudentDetailFullView.tsx`, `src/components/StudentModal.tsx`, `src/components/StudentSchedulesView.tsx`, `src/components/StudentSmartSetup.tsx`, `src/components/StudentTrackingWrapper.tsx`, `src/components/TeacherRecordingStats.tsx`, `src/components/TeachersListView.tsx`, `src/components/master-portal/TahbeerMasterDashboard.tsx`, `src/config/navigation.tsx`, `src/context/CircleSettingsContext.tsx`, `src/context/FeatureFlagsContext.tsx`, `src/core/engines/calendar/cycleArchiveBuilder.ts`, `src/core/engines/calendar/cyclesEngine.ts`, `src/core/engines/calendar/legacyArchiveMigration.ts`, `src/core/engines/calendar/studentCircleHistory.ts`, `src/core/engines/data/dataIndexing.ts`, `src/core/engines/quran/curriculumSegments.ts`, `src/core/engines/quran/planProgression.ts`, `src/core/engines/quran/weeklyTargets.ts`, `src/core/engines/scoring/cohortScoring.ts`, `src/core/engines/scoring/dailyScoring.ts`, `src/core/engines/scoring/periodScoring.ts`, `src/core/engines/scoring/scoringConfigAndIndexes.ts`, `src/core/engines/scoring/unifiedEvaluation.ts`, `src/core/engines/tracking/unifiedProgressRecord.ts`, `src/data/quranBlocks.ts`, `src/features/circles/modals/CircleModal.tsx`, `src/features/circles/modals/ManageCircleModal.tsx`, `src/features/communication/missedRecitationHelper.ts`, `src/features/cycles/CycleFormFields.tsx`, `src/features/cycles/CycleSetupModal.tsx`, `src/features/cycles/CyclesManagementView.tsx`, `src/features/mushaf/components/StudentMushafDirectoryView.tsx`, `src/features/mushaf/components/StudentMushafReview.tsx`, `src/features/mushaf/engine/mushafEngine.ts`, `src/features/mushaf/types.ts`, `src/features/reports/components/BulkFollowupSheetsPdfModal.tsx`, `src/features/reports/components/StudentFollowupSheetView.tsx`, `src/features/reports/digital-reports/DigitalReports.tsx`, `src/features/reports/exporters/csvExporter.ts`, `src/features/reports/metrics/customStudentReportEngine.ts`, `src/features/reports/metrics/studentFollowupSheetEngine.ts`, `src/features/reports/metrics/studentReportMetrics.ts`, `src/features/reports/modals/BatchPerformanceReportModal.tsx`, `src/features/reports/modals/CsvStudentsImportModal.tsx`, `src/features/reports/modals/CustomStudentsReportSection.tsx`, `src/features/reports/modals/ReportCircleModal.tsx`, `src/features/reports/modals/StatisticalReportModal.tsx`, `src/features/reports/parent-portal/ParentReportView.tsx`, `src/features/settings/hooks/useSettingsBackupAndMaintenance.ts`, `src/features/settings/tabs/GeneralIdentityTab.tsx`, `src/features/settings/types.ts`, `src/features/shared/modals/EditCategoryModal.tsx`, `src/features/statistics/components/MonitoringSection.tsx`, `src/features/statistics/components/RankingsSection.tsx`, `src/features/statistics/services/statisticsAdapter.ts`, `src/features/statistics/types.ts`, `src/features/students/components/CurriculumQuickSetupView.tsx`, `src/features/students/components/SiblingManagement.tsx`, `src/features/students/components/StudentEvaluationTab.tsx`, `src/features/students/components/StudentNotesTab.tsx`, `src/features/students/modals/ChangeStudentStatusModal.tsx`, `src/features/students/modals/DetailsModal.tsx`, `src/features/students/modals/StudentModalDeprecated.tsx`, `src/features/students/modals/StudentStatsModal.tsx`, `src/features/supervision/SupervisorFollowupView.tsx`, `src/features/supervision/components/MobileFilterSheet.tsx`, `src/features/supervision/components/SupervisorCirclesTab.tsx`, `src/features/supervision/components/SupervisorDetailOverlay.tsx`, `src/features/supervision/components/SupervisorNotesTab.tsx`, `src/features/supervision/hooks/useSupervisorFollowupData.ts`, `src/features/supervision/types.ts`, `src/features/teachers/modals/TeacherDetailsModal.tsx`, `src/features/teachers/modals/TeacherModal.tsx`, `src/features/teachers/modals/TeacherSetupModal.tsx`, `src/features/tracking/components/CumulativeTrackCard.tsx`, `src/features/tracking/components/MemorizationTrackCard.tsx`, `src/features/tracking/components/RecordedSessionView.tsx`, `src/features/tracking/components/ReviewTrackCard.tsx`, `src/features/tracking/components/SessionOverlays.tsx`, `src/features/tracking/components/SmartTrackingFooter.tsx`, `src/features/tracking/components/StudentProfileBanner.tsx`, `src/features/tracking/hooks/useSmartTrackingSession.ts`, `src/features/tracking/services/smartTrackingService.ts`, `src/features/tracking/types.ts`, `src/hooks/useAcademicCycles.ts`, `src/hooks/useArchives.ts`, `src/hooks/useAttendance.ts`, `src/hooks/useChallenges.ts`, `src/hooks/useCircles.ts`, `src/hooks/useComputedData.ts`, `src/hooks/useExpenses.ts`, `src/hooks/usePrograms.ts`, `src/hooks/useStudents.ts`, `src/hooks/useTeacherAttendance.ts`, `src/hooks/useTeachers.ts`, `src/server/modules/cycles/cyclesMigrationService.ts`, `src/server/modules/cycles/cyclesService.ts`, `src/utils/complexManager.ts`, `src/utils/seed100.ts`

### `src/utils/adminPermissionsGuard.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 8):** `src/app/hooks/useAppAuthAndGates.ts`, `src/app/hooks/useAppNavigation.ts`, `src/components/LoginView.tsx`, `src/components/PermissionsSettingsView.tsx`, `src/hooks/useAttendance.ts`, `src/hooks/usePermissions.ts`, `src/server/modules/data/collectionsService.ts`, `src/server/modules/permissions/permissionsService.ts`

### `src/utils/api.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/utils/localAuth.ts`
- **يتأثر بتعديله (`Used By` — 32):** `src/App.tsx`, `src/app/hooks/useAppAcademicState.ts`, `src/components/AttendanceView.tsx`, `src/components/BellNotificationsSystem.tsx`, `src/components/CircleDetailView.tsx`, `src/components/CommonUI.tsx`, `src/components/CommunicationCenter.tsx`, `src/components/ComplexSuspendedScreen.tsx`, `src/components/ForgotPasswordModal.tsx`, `src/components/LoginView.tsx`, `src/components/PenaltiesSettingsView.tsx`, `src/components/PermissionsSettingsView.tsx`, `src/components/ProfileSettings.tsx`, `src/components/StudentSchedulesView.tsx`, `src/components/master-portal/TahbeerMasterDashboard.tsx`, `src/context/CircleSettingsContext.tsx`, `src/features/communication/PortableDispatchPortal.tsx`, `src/features/communication/PortableSenderModal.tsx`, `src/features/reports/digital-reports/DigitalReports.tsx`, `src/features/reports/parent-portal/ParentReportView.tsx`, `src/features/settings/hooks/useSettingsBackupAndMaintenance.ts`, `src/features/teachers/modals/TeacherSetupModal.tsx`, `src/hooks/useAcademicCycles.ts`, `src/hooks/useLandingSettings.ts`, `src/hooks/useSharedDB.ts`, `src/hooks/useStudents.ts`, `src/services/academicCalendarSync.ts`, `src/services/cloudSync.ts`, `src/services/offlineSyncQueue.ts`, `src/utils/complexManager.ts`, `src/utils/versionManager.ts`, `src/utils/webPushClient.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_auth_token`, `sms_complex_id`, `sms_logged_in_user`, `sms_user_role`
- **أحداث `CustomEvent` المشتركة:** `sms-unauthorized-auth`

### `src/utils/complexManager.ts` — `[🔴 HIGH_IMPACT]`
- **يعتمد على (`Depends On` — 4):** `src/config.ts`, `src/firebase.ts`, `src/types.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 26):** `src/app/hooks/useAppAcademicState.ts`, `src/app/hooks/useAppAuthAndGates.ts`, `src/app/layout/AppAccessGates.tsx`, `src/app/views/AppViewRouter.tsx`, `src/components/AccessCodesModal.tsx`, `src/components/CommunicationCenter.tsx`, `src/components/ComplexActivationModal.tsx`, `src/components/ComplexSuspendedScreen.tsx`, `src/components/ConnectionManager.tsx`, `src/components/PenaltiesSettingsView.tsx`, `src/components/PermissionsSettingsView.tsx`, `src/components/master-portal/TahbeerMasterDashboard.tsx`, `src/context/FeatureFlagsContext.tsx`, `src/features/reports/modals/CsvStudentsImportModal.tsx`, `src/features/settings/SettingsView.tsx`, `src/features/settings/hooks/useSettingsIdentityAndAcademic.ts`, `src/features/settings/tabs/ComplexSecurityTab.tsx`, `src/hooks/useCircles.ts`, `src/hooks/usePermissions.ts`, `src/hooks/usePrivacyMode.ts`, `src/hooks/useSendingTracker.ts`, `src/hooks/useSharedDB.ts`, `src/hooks/useStudents.ts`, `src/hooks/useTeachers.ts`, `src/services/academicCalendarSync.ts`, `src/services/cloudSync.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_academic_calendar`, `sms_academic_month_start_date`, `sms_academic_settings`, `sms_active_tracking_month`, `sms_active_tracking_year`, `sms_active_user`, `sms_auth_token`, `sms_cache_col_`, `sms_complex_activated_at`, `sms_complex_features`, `sms_complex_id`, `sms_complex_plan`, `sms_complex_status`, `sms_complex_suspension_reason`, `sms_cycles_cache`, `sms_daily_logs`, `sms_device_fingerprint`, `sms_dirty_queue`, `sms_explicitly_unlinked`, `sms_holidays_cache`, `sms_is_trial`, `sms_last_sync_time`, `sms_last_verified_system_time`, `sms_logged_in_user`, `sms_parent_reports`, `sms_site_logo`, `sms_site_name`, `sms_subscription_expires_at`, `sms_supervisor_name`, `sms_supervisor_phone`
- **أحداث `CustomEvent` المشتركة:** `sms-complex-activated`, `sms-complex-status-changed`, `sms-complex-unlinked`
- **مسارات `REST API` المرتبطة:** `/api/complex-info`, `/api/complex/reset-local-data`, `/api/complex/unlink`

### `src/utils/date.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/core/engines/calendar/index.ts`
- **يتأثر بتعديله (`Used By` — 2):** `scripts/tests/engines-equivalence.test.ts`, `src/utils/seed100.ts`

### `src/utils/imageSecurity.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 2):** `src/features/settings/hooks/useSettingsIdentityAndAcademic.ts`, `src/features/settings/tabs/GeneralIdentityTab.tsx`

### `src/utils/localAuth.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 5):** `src/components/LoginView.tsx`, `src/features/mushaf/services/mushafDataStore.ts`, `src/hooks/useAcademicCycles.ts`, `src/hooks/useSharedDB.ts`, `src/utils/api.ts`
- **مفاتيح `localStorage` المرتبطة:** `sms_custom_server_url`, `sms_teachers`, `sms_users`

### `src/utils/phone.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 3):** `src/components/AbsencesView.tsx`, `src/components/CommunicationCenter.tsx`, `src/components/TeachersListView.tsx`

### `src/utils/quranLinesEngine.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/core/engines/quran/index.ts`
- **يتأثر بتعديله (`Used By` — 2):** `scripts/tests/engines-equivalence.test.ts`, `scripts/tests/scoring-baseline.test.ts`

### `src/utils/scoringEngine.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/core/engines/scoring/index.ts`
- **يتأثر بتعديله (`Used By` — 2):** `scripts/tests/engines-equivalence.test.ts`, `scripts/tests/scoring-baseline.test.ts`

### `src/utils/seed100.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 2):** `src/types.ts`, `src/utils/date.ts`
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*

### `src/utils/versionManager.ts` — `[🟡 MEDIUM_IMPACT]`
- **يعتمد على (`Depends On` — 3):** `src/config.ts`, `src/firebase.ts`, `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 3):** `src/app/hooks/useAppAuthAndGates.ts`, `src/app/modals/AppShellModals.tsx`, `src/components/SystemMaintenanceGate.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_cached_latest_version`, `sms_cached_min_version`, `sms_cached_release_url`, `sms_cached_update_notes`, `sms_last_online_heartbeat`
- **مسارات `REST API` المرتبطة:** `/api/system/version-check`

### `src/utils/webPushClient.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 1):** `src/utils/api.ts`
- **يتأثر بتعديله (`Used By` — 1):** `src/components/BellNotificationsSystem.tsx`
- **مفاتيح `localStorage` المرتبطة:** `sms_push_device_id_v1`
- **مسارات `REST API` المرتبطة:** `/api/notifications/push/preference`, `/api/notifications/push/public-key`, `/api/notifications/push/subscribe`

### `src/vite-env.d.ts` — `[🟢 LOW_IMPACT]`
- **يعتمد على (`Depends On` — 0):** *(لا يستورد وحدات داخلية)*
- **يتأثر بتعديله (`Used By` — 0):** *(نقطة طرفية / غير مستورد داخلياً)*
