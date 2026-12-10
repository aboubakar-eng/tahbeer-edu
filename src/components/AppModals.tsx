/**
 * @module src/components/AppModals
 * واجهة توافق خلفية (Compatibility Facade) بعد تفكيك النوافذ المنبثقة في المرحلة الرابعة
 * وتوزيعها على مجلدات الميزات المستقلة (`src/features/{shared,students,attendance,teachers,circles,reports}/modals`).
 * يُمنع إضافة نوافذ جديدة في هذا الملف وفق قواعد `AGENTS.md`.
 */

export {
  ReportCircleModal,
  CertificateModal,
  ExportOptionsModal,
} from "../features/reports";

export {
  ConfirmDialog,
  EditCategoryModal,
} from "../features/shared/modals";

export {
  StudentStatsModal,
  DetailsModal,
  ChangeStudentStatusModal,
  _StudentModal_Deprecated,
} from "../features/students/modals";

export {
  ResetAttendanceModal,
  _InternalCloseMonthModal,
} from "../features/attendance/modals";

export {
  TeacherDetailsModal,
  TeacherSetupModal,
  TeacherModal,
} from "../features/teachers/modals";

export {
  CircleModal,
  ManageCircleModal,
} from "../features/circles/modals";
