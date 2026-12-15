import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Target,
  Plus,
  Users,
  UserPlus,
  UserMinus,
  CheckCircle2,
  Trash2,
  Edit2,
  BookOpen,
  Layers,
  Sparkles,
  Info,
  Search,
  CheckSquare,
  Square,
  X,
  Flame,
  Award,
  ShieldCheck,
  ChevronRight,
  Sliders,
  Calendar,
  HelpCircle,
  ArrowRightLeft
} from 'lucide-react';
import { Circle, Student, TrackDefinition, ReviewTrackType, StudentSmartPlan } from '../types';
import { useCircleSettings, getInitialCircleTracks } from '../context/CircleSettingsContext';
import { POPULAR_HALF_JUZ_BLOCKS, QURAN_AJZAA } from '../data/quranBlocks';
import { getSurahByNumber } from '../data/quranMetadata';
import {
  pagesToLines,
  linesToFriendlyPages,
  parseArabicDecimalInput,
} from '../core/engines/quran';

interface CircleTracksManagerProps {
  circle: Circle;
  students: Student[];
  onUpdateStudent: (student: Student) => void;
  onBulkUpdateStudents?: (students: Student[]) => void;
  onClose?: () => void;
}

export const CircleTracksManager: React.FC<CircleTracksManagerProps> = ({
  circle,
  students,
  onUpdateStudent,
  onBulkUpdateStudents,
  onClose,
}) => {
  const {
    getCircleTracks,
    addCircleTrack,
    updateCircleTrack,
    deleteCircleTrack,
    getCircleGeneralSettings,
    updateCircleGeneralSettings,
    toggleTrackingMode,
    tracksVersion,
  } = useCircleSettings();

  const circleTracks = useMemo(() => {
    return getCircleTracks(circle.id);
  }, [circle.id, getCircleTracks, tracksVersion]);

  const circleGeneralSettings = useMemo(() => {
    return getCircleGeneralSettings(circle.id);
  }, [circle.id, getCircleGeneralSettings, tracksVersion]);

  const handleUpdateCircleWorkingDays = (days: number) => {
    updateCircleGeneralSettings(circle.id, { workingDaysPerWeek: days });
    showToast(`تم ضبط أيام التسميع لحلقة "${circle.name}" إلى ${days} أيام`);
  };

  const handleToggleWeeklyConsolidation = (enabled: boolean) => {
    updateCircleGeneralSettings(circle.id, { enableWeeklyConsolidation: enabled });
    showToast(`تم ${enabled ? 'تفعيل' : 'تعطيل'} بروتوكول المراجعة التجميعية الأسبوعية لحلقة "${circle.name}"`);
  };

  const handleUpdateCircleTrackingMode = (mode: 'smart' | 'classic') => {
    updateCircleGeneralSettings(circle.id, { trackingMode: mode });
    toggleTrackingMode(mode);
    showToast(`تم تعيين نمط الرصد لحلقة "${circle.name}" إلى: ${mode === 'smart' ? 'الرصد الذكي' : 'الرصد الكلاسيكي (اليدوي)'}`);
  };

  // Students belonging to this circle
  const circleStudents = useMemo(() => {
    return students.filter((s) => s.circleId === circle.id && !s.isDeleted);
  }, [students, circle.id]);

  // Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Create / Edit Track Modal State
  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false);
  const [editingTrack, setEditingTrack] = useState<TrackDefinition | null>(null);
  const [trackForm, setTrackForm] = useState<{
    name: string;
    description: string;
    targetUnit: 'lines' | 'pages';
    pagesValue: number;
    linesPerDay: number;
    cumulativeUnit: 'lines' | 'pages';
    cumulativeDailyPages: number;
    cumulativeDailyLines: number;
    cumulativeCapPages: number;
    reviewTrackType: ReviewTrackType;
    reviewPagesPerDay: number;
    color: string;
    defaultDirection: 'forward' | 'backward';
  }>({
    name: '',
    description: '',
    targetUnit: 'pages',
    pagesValue: 1,
    linesPerDay: 15,
    cumulativeUnit: 'pages',
    cumulativeDailyPages: 1,
    cumulativeDailyLines: 15,
    cumulativeCapPages: 10,
    reviewTrackType: 'half_juz',
    reviewPagesPerDay: 10,
    color: 'emerald',
    defaultDirection: 'forward',
  });

  const [trackDrafts, setTrackDrafts] = useState<{
    pagesValue: string;
    linesPerDay: string;
    cumulativeDailyPages: string;
    cumulativeDailyLines: string;
    cumulativeCapPages: string;
    reviewPagesPerDay: string;
  }>({
    pagesValue: '1',
    linesPerDay: '15',
    cumulativeDailyPages: '1',
    cumulativeDailyLines: '15',
    cumulativeCapPages: '10',
    reviewPagesPerDay: '10',
  });

  // Bulk Assignment Modal State
  const [bulkAssignTrack, setBulkAssignTrack] = useState<TrackDefinition | null>(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState<Set<string>>(new Set());
  const [studentSearchQuery, setStudentSearchQuery] = useState('');
  const [showAllStudentsToggle, setShowAllStudentsToggle] = useState(false);

  // View / Remove Enrolled Students Modal State
  const [viewingStudentsTrack, setViewingStudentsTrack] = useState<TrackDefinition | null>(null);
  const [enrolledSearchQuery, setEnrolledSearchQuery] = useState('');
  const [selectedEnrolledIds, setSelectedEnrolledIds] = useState<Set<string>>(new Set());

  // Filter students for bulk assignment:
  // By default, show students who DO NOT have a track assigned currently
  const unassignedStudents = useMemo(() => {
    return circleStudents.filter((s) => {
      const assigned = s.smartPlan?.assignedTrack;
      return !assigned || assigned === '' || assigned === 'none';
    });
  }, [circleStudents]);

  // Enrolled students for the track currently being viewed
  const currentlyEnrolledStudents = useMemo(() => {
    if (!viewingStudentsTrack) return [];
    return circleStudents.filter(
      (s) => s.smartPlan?.assignedTrack === viewingStudentsTrack.id
    );
  }, [circleStudents, viewingStudentsTrack]);

  const filteredEnrolledStudents = useMemo(() => {
    if (!enrolledSearchQuery.trim()) return currentlyEnrolledStudents;
    const q = enrolledSearchQuery.toLowerCase().trim();
    return currentlyEnrolledStudents.filter(
      (s) =>
        s.fullName?.toLowerCase().includes(q) ||
        s.id?.toLowerCase().includes(q)
    );
  }, [currentlyEnrolledStudents, enrolledSearchQuery]);

  const candidatesForAssignment = useMemo(() => {
    const base = showAllStudentsToggle ? circleStudents : unassignedStudents;
    if (!studentSearchQuery.trim()) return base;
    const query = studentSearchQuery.toLowerCase().trim();
    return base.filter(
      (s) =>
        s.fullName?.toLowerCase().includes(query) ||
        s.id?.toLowerCase().includes(query)
    );
  }, [showAllStudentsToggle, circleStudents, unassignedStudents, studentSearchQuery]);

  // Open modal to create track
  const handleOpenCreateTrack = () => {
    setEditingTrack(null);
    setTrackForm({
      name: '',
      description: '',
      targetUnit: 'pages',
      pagesValue: 1,
      linesPerDay: 15,
      cumulativeUnit: 'pages',
      cumulativeDailyPages: 1,
      cumulativeDailyLines: 15,
      cumulativeCapPages: 10,
      reviewTrackType: 'half_juz',
      reviewPagesPerDay: 10,
      color: 'indigo',
      defaultDirection: 'forward',
    });
    setTrackDrafts({
      pagesValue: '1',
      linesPerDay: '15',
      cumulativeDailyPages: '1',
      cumulativeDailyLines: '15',
      cumulativeCapPages: '10',
      reviewPagesPerDay: '10',
    });
    setIsTrackModalOpen(true);
  };

  // Open modal to edit track
  const handleOpenEditTrack = (track: TrackDefinition) => {
    setEditingTrack(track);
    const pagesVal = linesToFriendlyPages(track.linesPerDay);
    const cumLines = track.cumulativeDailyLines || track.linesPerDay;
    const cumPagesVal =
      track.cumulativeDailyPages !== undefined
        ? track.cumulativeDailyPages
        : linesToFriendlyPages(cumLines);
    const cumUnit = track.cumulativeUnit || (cumLines % 15 === 0 || cumLines === 8 ? 'pages' : 'lines');

    setTrackForm({
      name: track.name,
      description: track.description || '',
      targetUnit: track.linesPerDay % 15 === 0 || track.linesPerDay === 8 ? 'pages' : 'lines',
      pagesValue: pagesVal,
      linesPerDay: track.linesPerDay,
      cumulativeUnit: cumUnit,
      cumulativeDailyPages: cumPagesVal,
      cumulativeDailyLines: cumLines,
      cumulativeCapPages: track.cumulativeCapPages || 10,
      reviewTrackType: track.reviewTrackType,
      reviewPagesPerDay: track.reviewPagesPerDay,
      color: track.color || 'emerald',
      defaultDirection: track.defaultDirection || 'forward',
    });
    setTrackDrafts({
      pagesValue: String(pagesVal),
      linesPerDay: String(track.linesPerDay),
      cumulativeDailyPages: String(cumPagesVal),
      cumulativeDailyLines: String(cumLines),
      cumulativeCapPages: String(track.cumulativeCapPages || 10),
      reviewPagesPerDay: String(track.reviewPagesPerDay),
    });
    setIsTrackModalOpen(true);
  };

  // Save Track (Create or Edit)
  const handleSaveTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackForm.name.trim()) return;

    const parsedMemPages = parseArabicDecimalInput(trackDrafts.pagesValue);
    const safeMemPages =
      Number.isFinite(parsedMemPages) && parsedMemPages > 0
        ? Number(parsedMemPages.toFixed(2))
        : 1;
    const parsedMemLines = parseInt(trackDrafts.linesPerDay, 10);
    const safeMemLines = Number.isFinite(parsedMemLines) && parsedMemLines >= 1 ? parsedMemLines : 1;

    let computedLines = safeMemLines;
    if (trackForm.targetUnit === 'pages') {
      computedLines = pagesToLines(safeMemPages);
    }

    const parsedCumPages = parseArabicDecimalInput(trackDrafts.cumulativeDailyPages);
    const safeCumPages =
      Number.isFinite(parsedCumPages) && parsedCumPages > 0
        ? Number(parsedCumPages.toFixed(2))
        : 1;
    const parsedCumLines = parseInt(trackDrafts.cumulativeDailyLines, 10);
    const safeCumLines = Number.isFinite(parsedCumLines) && parsedCumLines >= 1 ? parsedCumLines : 1;

    let computedCumLines = safeCumLines;
    const finalCumDailyPages =
      trackForm.cumulativeUnit === 'pages' ? safeCumPages : linesToFriendlyPages(safeCumLines);
    if (trackForm.cumulativeUnit === 'pages') {
      computedCumLines = pagesToLines(safeCumPages);
    }

    const parsedCapPages = parseInt(trackDrafts.cumulativeCapPages, 10);
    const safeCapPages = Number.isFinite(parsedCapPages) && parsedCapPages >= 1 ? parsedCapPages : 1;

    const parsedReviewPages = parseArabicDecimalInput(trackDrafts.reviewPagesPerDay);
    const safeReviewPages =
      Number.isFinite(parsedReviewPages) && parsedReviewPages >= 1 ? parsedReviewPages : 1;

    if (editingTrack) {
      const updatedData = {
        name: trackForm.name.trim(),
        description: trackForm.description.trim(),
        linesPerDay: computedLines,
        cumulativeCapPages: safeCapPages,
        cumulativeDailyLines: computedCumLines,
        cumulativeDailyPages: finalCumDailyPages,
        cumulativeUnit: trackForm.cumulativeUnit,
        reviewTrackType: trackForm.reviewTrackType,
        reviewPagesPerDay: safeReviewPages,
        color: trackForm.color,
        defaultDirection: trackForm.defaultDirection,
      };
      updateCircleTrack(circle.id, editingTrack.id, updatedData);

      // Sync enrolled students with updated track direction and goals
      const enrolled = circleStudents.filter((s) => s.smartPlan?.assignedTrack === editingTrack.id);
      if (enrolled.length > 0) {
        const updatedList: Student[] = [];
        const dir = trackForm.defaultDirection || 'forward';
        enrolled.forEach((student) => {
          const plan = student.smartPlan;
          if (plan) {
            const updatedStudent: Student = {
              ...student,
              smartPlan: {
                ...plan,
                assignedTrackName: trackForm.name.trim(),
                targetLinesPerDay: computedLines,
                targetUnit: trackForm.targetUnit,
                targetPagesDisplay:
                  trackForm.targetUnit === 'pages'
                    ? safeMemPages
                    : linesToFriendlyPages(computedLines),
                reviewTrack: trackForm.reviewTrackType,
                cumulativeCapPages: safeCapPages,
                cumulativeGapDailyLines: computedCumLines,
                cumulativeGapDailyPagesDisplay: finalCumDailyPages,
                cumulativeGapDailyUnit: trackForm.cumulativeUnit,
                memorizationDirection: dir,
                cumulativeDirection: dir,
                reviewDirection: dir,
                updatedAt: new Date().toISOString(),
              },
            };
            onUpdateStudent(updatedStudent);
            updatedList.push(updatedStudent);
          }
        });
        if (onBulkUpdateStudents && updatedList.length > 0) {
          onBulkUpdateStudents(updatedList);
        }
      }

      showToast(`تم تحديث المسار "${trackForm.name}" وتطبيق الأهداف والاتجاه على طلابه`);
    } else {
      addCircleTrack(circle.id, {
        name: trackForm.name.trim(),
        description: trackForm.description.trim(),
        linesPerDay: computedLines,
        cumulativeCapPages: safeCapPages,
        cumulativeDailyLines: computedCumLines,
        cumulativeDailyPages: finalCumDailyPages,
        cumulativeUnit: trackForm.cumulativeUnit,
        reviewTrackType: trackForm.reviewTrackType,
        reviewPagesPerDay: safeReviewPages,
        color: trackForm.color,
        defaultDirection: trackForm.defaultDirection,
      });
      showToast(`تم إنشاء المسار الجديد "${trackForm.name}" بنجاح`);
    }

    setIsTrackModalOpen(false);
  };

  // Delete Track
  const handleDeleteTrack = (track: TrackDefinition) => {
    const enrolled = circleStudents.filter((s) => s.smartPlan?.assignedTrack === track.id);
    const confirmMsg = enrolled.length > 0
      ? `هل أنت متأكد من حذف مسار "${track.name}"؟ يوجد (${enrolled.length}) طالب مسجلين بهذا المسار وسيتم فك ارتباطهم ليصبحوا بدون مسار.`
      : `هل أنت متأكد من حذف مسار "${track.name}" من هذه الحلقة؟`;

    if (confirm(confirmMsg)) {
      if (enrolled.length > 0) {
        const updatedList: Student[] = [];
        enrolled.forEach((s) => {
          const updated: Student = {
            ...s,
            smartPlan: s.smartPlan
              ? {
                  ...s.smartPlan,
                  assignedTrack: 'none',
                  assignedTrackName: undefined,
                  updatedAt: new Date().toISOString(),
                }
              : undefined,
          };
          onUpdateStudent(updated);
          updatedList.push(updated);
        });
        if (onBulkUpdateStudents && updatedList.length > 0) {
          onBulkUpdateStudents(updatedList);
        }
      }
      deleteCircleTrack(circle.id, track.id);
      showToast(`تم حذف مسار "${track.name}" بنجاح`);
    }
  };

  // Open Bulk Assignment Modal for a track
  const handleOpenBulkAssign = (track: TrackDefinition) => {
    setBulkAssignTrack(track);
    setSelectedStudentIds(new Set());
    setStudentSearchQuery('');
    setShowAllStudentsToggle(false);
  };

  // Toggle selection for bulk assign
  const handleToggleSelectStudent = (studentId: string) => {
    setSelectedStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
      } else {
        next.add(studentId);
      }
      return next;
    });
  };

  const handleSelectAllCandidates = () => {
    if (selectedStudentIds.size === candidatesForAssignment.length) {
      setSelectedStudentIds(new Set());
    } else {
      setSelectedStudentIds(new Set(candidatesForAssignment.map((s) => s.id)));
    }
  };

  // Commit Bulk Assignment
  const handleConfirmBulkAssignment = () => {
    if (!bulkAssignTrack || selectedStudentIds.size === 0) return;

    const updatedList: Student[] = [];
    const dir = bulkAssignTrack.defaultDirection || 'forward';

    candidatesForAssignment.forEach((student) => {
      if (selectedStudentIds.has(student.id)) {
        const existingPlan: StudentSmartPlan = student.smartPlan || {
          currentSurah: dir === 'backward' ? 114 : 78,
          currentAyah: 1,
          targetLinesPerDay: bulkAssignTrack.linesPerDay,
          cumulativePagesAccumulated: 0,
          cumulativeCapPages: bulkAssignTrack.cumulativeCapPages || 10,
          reviewTrack: bulkAssignTrack.reviewTrackType,
          memorizationDirection: dir,
          cumulativeDirection: dir,
          reviewDirection: dir,
        };

        const updatedStudent: Student = {
          ...student,
          smartPlan: {
            ...existingPlan,
            assignedTrack: bulkAssignTrack.id,
            assignedTrackName: bulkAssignTrack.name,
            targetLinesPerDay: bulkAssignTrack.linesPerDay,
            reviewTrack: bulkAssignTrack.reviewTrackType,
            memorizationDirection: dir,
            cumulativeDirection: dir,
            reviewDirection: dir,
            cumulativeCapPages: bulkAssignTrack.cumulativeCapPages || 10,
            updatedAt: new Date().toISOString(),
          },
        };

        onUpdateStudent(updatedStudent);
        updatedList.push(updatedStudent);
      }
    });

    if (onBulkUpdateStudents && updatedList.length > 0) {
      onBulkUpdateStudents(updatedList);
    }

    showToast(`تم ربط ${selectedStudentIds.size} طالب بنجاح بـ "${bulkAssignTrack.name}" وتطبيق المقرر والاتجاه (${dir === 'backward' ? 'تنازلي' : 'تصاعدي'})`);
    setBulkAssignTrack(null);
  };

  // Open View Enrolled Students Modal
  const handleOpenViewStudents = (track: TrackDefinition) => {
    setViewingStudentsTrack(track);
    setEnrolledSearchQuery('');
    setSelectedEnrolledIds(new Set());
  };

  // Toggle selection in enrolled modal
  const handleToggleSelectEnrolled = (studentId: string) => {
    setSelectedEnrolledIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
      } else {
        next.add(studentId);
      }
      return next;
    });
  };

  const handleSelectAllEnrolled = () => {
    if (selectedEnrolledIds.size === filteredEnrolledStudents.length) {
      setSelectedEnrolledIds(new Set());
    } else {
      setSelectedEnrolledIds(new Set(filteredEnrolledStudents.map((s) => s.id)));
    }
  };

  // Remove single student from track
  const handleRemoveSingleStudent = (student: Student) => {
    if (!viewingStudentsTrack) return;
    const existingPlan = student.smartPlan;
    const updatedStudent: Student = {
      ...student,
      smartPlan: existingPlan
        ? {
            ...existingPlan,
            assignedTrack: 'none',
            assignedTrackName: undefined,
            updatedAt: new Date().toISOString(),
          }
        : undefined,
    };
    onUpdateStudent(updatedStudent);
    showToast(`تمت إزالة الطالب "${student.fullName}" من مسار "${viewingStudentsTrack.name}"`);
  };

  // Bulk remove selected students from track
  const handleBulkRemoveStudents = () => {
    if (!viewingStudentsTrack || selectedEnrolledIds.size === 0) return;
    const updatedList: Student[] = [];
    circleStudents.forEach((s) => {
      if (selectedEnrolledIds.has(s.id)) {
        const existingPlan = s.smartPlan;
        const updatedStudent: Student = {
          ...s,
          smartPlan: existingPlan
            ? {
                ...existingPlan,
                assignedTrack: 'none',
                assignedTrackName: undefined,
                updatedAt: new Date().toISOString(),
              }
            : undefined,
        };
        onUpdateStudent(updatedStudent);
        updatedList.push(updatedStudent);
      }
    });
    if (onBulkUpdateStudents && updatedList.length > 0) {
      onBulkUpdateStudents(updatedList);
    }
    showToast(`تمت إزالة ${selectedEnrolledIds.size} طالب من المسار بنجاح`);
    setSelectedEnrolledIds(new Set());
  };

  // Reassign single student to another track
  const handleReassignStudent = (student: Student, targetTrack: TrackDefinition) => {
    const dir = targetTrack.defaultDirection || 'forward';
    const existingPlan = student.smartPlan || {
      currentSurah: dir === 'backward' ? 114 : 78,
      currentAyah: 1,
      targetLinesPerDay: targetTrack.linesPerDay,
      cumulativePagesAccumulated: 0,
      cumulativeCapPages: targetTrack.cumulativeCapPages || 10,
      reviewTrack: targetTrack.reviewTrackType,
      memorizationDirection: dir,
      cumulativeDirection: dir,
      reviewDirection: dir,
    };
    const updatedStudent: Student = {
      ...student,
      smartPlan: {
        ...existingPlan,
        assignedTrack: targetTrack.id,
        assignedTrackName: targetTrack.name,
        targetLinesPerDay: targetTrack.linesPerDay,
        reviewTrack: targetTrack.reviewTrackType,
        cumulativeCapPages: targetTrack.cumulativeCapPages || 10,
        memorizationDirection: dir,
        cumulativeDirection: dir,
        reviewDirection: dir,
        updatedAt: new Date().toISOString(),
      },
    };
    onUpdateStudent(updatedStudent);
    showToast(`تم نقل الطالب "${student.fullName}" إلى مسار "${targetTrack.name}" وتطبيق المقرر والاتجاه`);
  };

  // Color helper for badges
  const getBadgeStyle = (color?: string) => {
    switch (color) {
      case 'emerald':
        return {
          bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          badge: 'bg-emerald-500',
          gradient: 'from-emerald-500/10 via-emerald-500/5 to-transparent',
        };
      case 'purple':
        return {
          bg: 'bg-purple-50 text-purple-800 border-purple-200',
          badge: 'bg-purple-500',
          gradient: 'from-purple-500/10 via-purple-500/5 to-transparent',
        };
      case 'amber':
        return {
          bg: 'bg-amber-50 text-amber-800 border-amber-200',
          badge: 'bg-amber-500',
          gradient: 'from-amber-500/10 via-amber-500/5 to-transparent',
        };
      case 'rose':
        return {
          bg: 'bg-rose-50 text-rose-800 border-rose-200',
          badge: 'bg-rose-500',
          gradient: 'from-rose-500/10 via-rose-500/5 to-transparent',
        };
      case 'indigo':
      default:
        return {
          bg: 'bg-indigo-50 text-indigo-800 border-indigo-200',
          badge: 'bg-indigo-500',
          gradient: 'from-indigo-500/10 via-indigo-500/5 to-transparent',
        };
    }
  };

  return (
    <div className="space-y-6" dir="rtl">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.95 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] flex items-center gap-2.5 bg-slate-900 text-white text-xs font-black px-4 py-2.5 rounded-2xl shadow-xl border border-slate-700"
          >
            <CheckCircle2 size={18} className="text-emerald-400" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Header & Actions */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center shadow-md shadow-indigo-100 shrink-0">
            <Target size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-black text-slate-800">
                إدارة مسارات وأهداف الحلقة: {circle.name}
              </h2>
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                مخصصة لهذه الحلقة
              </span>
            </div>
            <p className="text-xs text-slate-500 font-bold mt-1">
              حدد مسارات الحفظ والمراجعة لحلقتك، وقم بربط الطلاب بمساراتهم المناسبة بنقرة واحدة (إسناد جماعي).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end md:self-auto">
          {onClose && (
            <button
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
            >
              رجوع
            </button>
          )}
          <button
            onClick={handleOpenCreateTrack}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl shadow-sm transition-all active:scale-[0.98] cursor-pointer"
          >
            <Plus size={16} />
            <span>إنشاء مسار جديد للحلقة</span>
          </button>
        </div>
      </div>

      {/* ⚙️ Circle General Settings & Recitation Days Control Panel */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 shrink-0">
              <Sliders size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-slate-800">
                  الضبط العام وأيام التسميع للحلقة
                </h3>
                <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  مستقل لحلقة {circle.name}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-bold mt-0.5">
                تحديد أيام الدوام الأسبوعية ونمط الرصد المعتمد لهذه الحلقة دون التأثير على الحلقات الأخرى
              </p>
            </div>
          </div>

          {/* Circle Mode Switch */}
          <div className="flex items-center gap-1.5 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => handleUpdateCircleTrackingMode('smart')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 touch-manipulation select-none active:scale-95 ${
                circleGeneralSettings.trackingMode === 'smart'
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200 ring-2 ring-indigo-400/30'
                  : 'text-slate-600 hover:text-slate-900 bg-white/70 hover:bg-white'
              }`}
            >
              <Sparkles size={13} className={circleGeneralSettings.trackingMode === 'smart' ? 'text-amber-300' : ''} />
              <span>الرصد الذكي</span>
            </button>
            <button
              type="button"
              onClick={() => handleUpdateCircleTrackingMode('classic')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 touch-manipulation select-none active:scale-95 ${
                circleGeneralSettings.trackingMode === 'classic'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-300 ring-2 ring-slate-400/20'
                  : 'text-slate-600 hover:text-slate-900 bg-white/70 hover:bg-white'
              }`}
            >
              <span>كلاسيكي (يدوي)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {/* Working Days per week */}
          <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 flex flex-col justify-between space-y-2">
            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-800 flex items-center gap-2">
                  <Calendar size={16} className="text-indigo-600" />
                  <span>أيام دوام وتسميع الحلقة بالأسبوع:</span>
                </label>
                <span className="text-xs font-mono font-black text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-lg border border-indigo-100">
                  {circleGeneralSettings.workingDaysPerWeek} أيام
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-bold leading-relaxed mt-1">
                يُعتمد هذا الرقم كمعامل ضرب لحساب «المتوقع الأسبوعي» لطلاب هذه الحلقة فقط، ولا تتأثر به الحلقات الأخرى.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              {[3, 4, 5, 6].map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => handleUpdateCircleWorkingDays(days)}
                  className={`flex-1 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                    circleGeneralSettings.workingDaysPerWeek === days
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {days} أيام
                </button>
              ))}
            </div>

            {/* Toggle Weekly Consolidation & Off-Day Behavior */}
            <div className="pt-3 border-t border-slate-200/80 mt-2">
              <label className="flex items-start justify-between gap-3 cursor-pointer group">
                <div className="flex-1">
                  <span className="text-xs font-black text-slate-800 flex items-center gap-1.5 group-hover:text-indigo-600 transition-colors">
                    <Sparkles size={14} className="text-amber-500" />
                    <span>تفعيل بروتوكول أيام التسميع والمراجعة التراكمية الأسبوعية</span>
                  </span>
                  <p className="text-[11px] text-slate-500 font-bold leading-relaxed mt-0.5">
                    عند التفعيل، يكون يوم الخميس مخصصاً للمراجعة التجميعية الأسبوعية: المقدار المطلوب في الحفظ الجديد والتراكمي (0) دون خصم أي درجات، ويُسمّع الطالب في المراجعة القديمة من أول سورة بدأ بها يوم الأحد إلى آخر سورة وصلها يوم الأربعاء.
                  </p>
                </div>
                <div className="relative mt-1">
                  <input
                    type="checkbox"
                    checked={Boolean(circleGeneralSettings.enableWeeklyConsolidation)}
                    onChange={(e) => handleToggleWeeklyConsolidation(e.target.checked)}
                    className="w-5 h-5 rounded-md text-indigo-600 focus:ring-indigo-500 border-slate-300 cursor-pointer"
                  />
                </div>
              </label>
            </div>
          </div>

          {/* Cumulative Cap Notice Card */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-indigo-50/60 to-purple-50/40 border border-indigo-100 flex flex-col justify-between space-y-2">
            <div>
              <div className="flex items-center gap-2 text-xs font-black text-indigo-900">
                <Layers size={16} className="text-indigo-600" />
                <span>سقف التراكمي محدد وموزع داخل كل مسار</span>
              </div>
              <p className="text-[11px] text-slate-600 font-bold leading-relaxed mt-1">
                سقف التراكمي قبل الترحيل محدد لكل مسار بشكل طبيعي ومستقل (في بطاقات المسارات بالأسفل)، حيث يمكنك تعيين سقف مخصص لكل مستوى حفظ (مثل 5 أو 10 أو 15 وجهاً) عند إنشاء أو تعديل أي مسار.
              </p>
            </div>
            <div className="flex items-center gap-2 text-[10px] font-black text-indigo-700 pt-1">
              <span className="w-2 h-2 rounded-full bg-indigo-500" />
              <span>ترحيل تلقائي للمراجعة عند بلوغ السقف الخاص بكل مسار</span>
            </div>
          </div>
        </div>
      </div>

      {/* Unassigned Students Alert Callout (If Any) */}
      {unassignedStudents.length > 0 && (
        <div className="bg-amber-50/80 border border-amber-200/90 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-900 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-amber-200/80 text-amber-800 flex items-center justify-center shrink-0">
              <Users size={18} />
            </div>
            <div>
              <p className="text-xs font-black">
                يوجد {unassignedStudents.length} طالب في هذه الحلقة ليس لديهم مسار محدد بعد!
              </p>
              <p className="text-[11px] text-amber-700 font-medium">
                اضغط على زر "إضافة طلاب لهذا المسار" في أي بطاقة بالأسفل لربطهم فوراً دفعة واحدة.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-black bg-white/80 border border-amber-200 px-3 py-1.5 rounded-xl self-start sm:self-auto">
            <span>الطلاب بدون مسار: {unassignedStudents.length}</span>
          </div>
        </div>
      )}

      {/* Tracks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {circleTracks.map((track) => {
          const style = getBadgeStyle(track.color);
          
          // Count enrolled students in this track
          const enrolledStudents = circleStudents.filter(
            (s) => s.smartPlan?.assignedTrack === track.id
          );

          // Calculate estimated pages
          const memPages = (track.linesPerDay / 15).toFixed(1);

          return (
            <motion.div
              layout
              key={`track-card-${track.id}`}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
            >
              {/* Card Header */}
              <div className={`p-4 border-b border-slate-100 bg-gradient-to-b ${style.gradient}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`w-3 h-3 rounded-full ${style.badge}`} />
                    <h3 className="font-black text-slate-800 text-sm">
                      {track.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEditTrack(track)}
                      className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      title="تعديل أهداف المسار"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteTrack(track)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="حذف المسار"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {track.description && (
                  <p className="text-[11px] text-slate-500 font-bold mt-1.5 line-clamp-2">
                    {track.description}
                  </p>
                )}
              </div>

              {/* Card Body: 3 Goals Summary */}
              <div className="p-4 space-y-3 flex-1">
                {/* 1. New Memorization Goal */}
                <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen size={16} className="text-emerald-600" />
                    <div>
                      <p className="text-[10px] text-emerald-800 font-black">هدف الحفظ اليومي</p>
                      <p className="text-xs font-black text-emerald-900">
                        {track.linesPerDay} سطراً{' '}
                        <span className="text-[10px] font-bold text-emerald-700">
                          (~{memPages} وجه)
                        </span>
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-200/60 text-emerald-800">
                    جديد
                  </span>
                </div>

                {/* 2. Cumulative Goal */}
                <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers size={16} className="text-amber-600" />
                    <div>
                      <p className="text-[10px] text-amber-800 font-black">هدف وسقف التراكمي</p>
                      <p className="text-xs font-black text-amber-900">
                        {track.cumulativeDailyPages !== undefined ? `${track.cumulativeDailyPages} وجه/يومياً` : (track.cumulativeDailyLines ? `${track.cumulativeDailyLines} س/يومياً` : `${memPages} وجه/يومياً`)}
                        <span className="text-[10px] font-bold text-amber-700 mx-1">
                          • سقف {track.cumulativeCapPages || 10} أوجه
                        </span>
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-200/60 text-amber-800">
                    تثبيت
                  </span>
                </div>

                {/* 3. Review Goal */}
                <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-100 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award size={16} className="text-indigo-600" />
                    <div>
                      <p className="text-[10px] text-indigo-800 font-black">هدف المراجعة القديمة</p>
                      <p className="text-xs font-black text-indigo-900">
                        {track.reviewPagesPerDay} أوجه{' '}
                        <span className="text-[10px] font-bold text-indigo-600">
                          (
                          {track.reviewTrackType === 'juz'
                            ? 'جزء كامل'
                            : track.reviewTrackType === 'half_juz'
                            ? 'نصف جزء'
                            : track.reviewTrackType === 'hizb'
                            ? 'حزب'
                            : 'ربع حزب'}
                          )
                        </span>
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-indigo-200/60 text-indigo-800">
                    دوري
                  </span>
                </div>

                {/* Enrolled Students Count */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-bold">
                  <span className="flex items-center gap-1.5">
                    <Users size={14} className="text-slate-400" />
                    الطلاب المسجلون:
                  </span>
                  <span className="font-black text-indigo-600 px-2 py-0.5 rounded-md bg-slate-100">
                    {enrolledStudents.length} طالب
                  </span>
                </div>
              </div>

              {/* Card Footer: Fast Actions */}
              <div className="p-3 bg-slate-50 border-t border-slate-100 grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleOpenViewStudents(track)}
                  className="flex items-center justify-center gap-1.5 py-2 px-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-black rounded-xl shadow-2xs transition-all active:scale-[0.98] cursor-pointer"
                  title="استعراض وحذف طلاب هذا المسار"
                >
                  <Users size={14} className="text-indigo-600" />
                  <span>الطلاب ({enrolledStudents.length})</span>
                </button>
                <button
                  onClick={() => handleOpenBulkAssign(track)}
                  className="flex items-center justify-center gap-1.5 py-2 px-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl shadow-2xs transition-all active:scale-[0.98] cursor-pointer"
                  title="إضافة وتعيين طلاب لهذا المسار"
                >
                  <UserPlus size={14} />
                  <span>إضافة طلاب</span>
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: Create / Edit Track Modal                                         */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {isTrackModalOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsTrackModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative z-10 w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden max-h-[90vh] flex flex-col"
            >
              {/* Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-indigo-600 text-white">
                    <Target size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-slate-800">
                      {editingTrack ? 'تعديل أهداف المسار' : 'إنشاء مسار جديد للحلقة'}
                    </h3>
                    <p className="text-[11px] text-slate-500 font-bold">
                      حلقة: {circle.name}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsTrackModalOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Form Content */}
              <form onSubmit={handleSaveTrack} className="p-5 overflow-y-auto space-y-4">
                {/* Track Name */}
                <div>
                  <label className="block text-xs font-black text-slate-700 mb-1">
                    اسم المسار <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: مسار الهمم، مسار التأسيس، مسار الحفاظ"
                    className="w-full px-3.5 py-2.5 text-xs font-bold bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800"
                    value={trackForm.name}
                    onChange={(e) => setTrackForm({ ...trackForm, name: e.target.value })}
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-black text-slate-700 mb-1">
                    وصف المسار والفئة المستهدفة
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: للطلاب المتميزين والسريعين في الإنجاز"
                    className="w-full px-3.5 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800"
                    value={trackForm.description}
                    onChange={(e) => setTrackForm({ ...trackForm, description: e.target.value })}
                  />
                </div>

                {/* Goal 1: New Memorization */}
                <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-100/90 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                      <BookOpen size={16} className="text-emerald-600" />
                      مقدار الحفظ اليومي
                    </span>

                    {/* Unit Switcher: Lines vs Pages */}
                    <div className="flex items-center bg-white p-0.5 rounded-lg border border-emerald-200 text-[11px] font-black">
                      <button
                        type="button"
                        onClick={() => {
                          const nextPages = linesToFriendlyPages(trackForm.linesPerDay) || 1;
                          setTrackForm({
                            ...trackForm,
                            targetUnit: 'pages',
                            pagesValue: nextPages,
                          });
                          setTrackDrafts((prev) => ({
                            ...prev,
                            pagesValue: String(nextPages),
                          }));
                        }}
                        className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                          trackForm.targetUnit === 'pages'
                            ? 'bg-emerald-600 text-white shadow-2xs font-black'
                            : 'text-emerald-800 hover:bg-emerald-50 font-bold'
                        }`}
                      >
                        أوجه
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const nextLines = pagesToLines(trackForm.pagesValue) || 15;
                          setTrackForm({
                            ...trackForm,
                            targetUnit: 'lines',
                            linesPerDay: nextLines,
                          });
                          setTrackDrafts((prev) => ({
                            ...prev,
                            linesPerDay: String(nextLines),
                          }));
                        }}
                        className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                          trackForm.targetUnit === 'lines'
                            ? 'bg-emerald-600 text-white shadow-2xs font-black'
                            : 'text-emerald-800 hover:bg-emerald-50 font-bold'
                        }`}
                      >
                        أسطر
                      </button>
                    </div>
                  </div>

                  {trackForm.targetUnit === 'pages' ? (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          inputMode="decimal"
                          placeholder="0.5"
                          className="w-24 px-2.5 py-1.5 text-xs font-black bg-white border border-emerald-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-center tabular-nums"
                          value={trackDrafts.pagesValue}
                          onChange={(e) => {
                            const raw = e.target.value;
                            const parsed = parseArabicDecimalInput(raw);
                            if (raw.trim() === '' || !Number.isFinite(parsed) || parsed <= 0) {
                              setTrackDrafts((prev) => ({ ...prev, pagesValue: raw }));
                              return;
                            }
                            const safeVal = Number(parsed.toFixed(2));
                            const lines = pagesToLines(safeVal);
                            setTrackDrafts((prev) => ({
                              ...prev,
                              pagesValue: raw,
                              linesPerDay: String(lines),
                            }));
                            setTrackForm({
                              ...trackForm,
                              pagesValue: safeVal,
                              linesPerDay: lines,
                            });
                          }}
                        />
                        <span className="text-xs font-black text-emerald-950">وجه يومياً</span>
                      </div>
                      <p className="text-[11px] font-bold text-emerald-800 pt-0.5 tabular-nums">
                        💡 يعادل تقريباً: <strong className="font-black text-emerald-950">{trackForm.linesPerDay || pagesToLines(trackForm.pagesValue)} سطراً</strong>
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          inputMode="numeric"
                          className="w-24 px-2.5 py-1.5 text-xs font-black bg-white border border-emerald-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-emerald-500 text-center tabular-nums"
                          value={trackDrafts.linesPerDay}
                          onChange={(e) => {
                            const raw = e.target.value;
                            const parsed = parseInt(raw, 10);
                            if (raw.trim() === '' || !Number.isFinite(parsed) || parsed < 1) {
                              setTrackDrafts((prev) => ({ ...prev, linesPerDay: raw }));
                              return;
                            }
                            const nextPages = linesToFriendlyPages(parsed);
                            setTrackDrafts((prev) => ({
                              ...prev,
                              linesPerDay: raw,
                              pagesValue: String(nextPages),
                            }));
                            setTrackForm({
                              ...trackForm,
                              linesPerDay: parsed,
                              pagesValue: nextPages,
                            });
                          }}
                        />
                        <span className="text-xs font-black text-emerald-950">سطراً يومياً</span>
                      </div>
                      <p className="text-[11px] font-bold text-emerald-800 pt-0.5 tabular-nums">
                        💡 يعادل تقريباً: <strong className="font-black text-emerald-950">{linesToFriendlyPages(trackForm.linesPerDay || 15)} وجه</strong>
                      </p>
                    </div>
                  )}
                </div>

                {/* Goal 2: Cumulative Goal (المقدار اليومي وسقف الترحيل) */}
                <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-100/90 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-black text-amber-900">
                      <Layers size={16} className="text-amber-600" />
                      هدف التراكمي والتثبيت
                    </div>

                    {/* Small Toggle Unit: [ أوجه | أسطر ] */}
                    <div className="flex items-center bg-white p-0.5 rounded-lg border border-amber-200 text-xs font-black">
                      <button
                        type="button"
                        onClick={() => {
                          const nextCumPages =
                            pagesToLines(trackForm.cumulativeDailyPages) === trackForm.cumulativeDailyLines
                              ? trackForm.cumulativeDailyPages
                              : linesToFriendlyPages(trackForm.cumulativeDailyLines);
                          setTrackForm({
                            ...trackForm,
                            cumulativeUnit: 'pages',
                            cumulativeDailyPages: nextCumPages,
                          });
                          setTrackDrafts((prev) => ({
                            ...prev,
                            cumulativeDailyPages: String(nextCumPages),
                          }));
                        }}
                        className={`px-2.5 py-1 rounded-md transition-all cursor-pointer text-[11px] ${
                          trackForm.cumulativeUnit === 'pages'
                            ? 'bg-amber-600 text-white shadow-2xs font-black'
                            : 'text-amber-800 hover:bg-amber-50 font-bold'
                        }`}
                      >
                        أوجه
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTrackForm({ ...trackForm, cumulativeUnit: 'lines' });
                          setTrackDrafts((prev) => ({
                            ...prev,
                            cumulativeDailyLines: String(trackForm.cumulativeDailyLines),
                          }));
                        }}
                        className={`px-2.5 py-1 rounded-md transition-all cursor-pointer text-[11px] ${
                          trackForm.cumulativeUnit === 'lines'
                            ? 'bg-amber-600 text-white shadow-2xs font-black'
                            : 'text-amber-800 hover:bg-amber-50 font-bold'
                        }`}
                      >
                        أسطر
                      </button>
                    </div>
                  </div>

                  {/* Daily Recitation Amount */}
                  {trackForm.cumulativeUnit === 'pages' ? (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          inputMode="decimal"
                          placeholder="0.5"
                          className="w-24 px-2.5 py-1.5 text-xs font-black bg-white border border-amber-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-center tabular-nums"
                          value={trackDrafts.cumulativeDailyPages}
                          onChange={(e) => {
                            const raw = e.target.value;
                            const parsed = parseArabicDecimalInput(raw);
                            if (raw.trim() === '' || !Number.isFinite(parsed) || parsed <= 0) {
                              setTrackDrafts((prev) => ({ ...prev, cumulativeDailyPages: raw }));
                              return;
                            }
                            const safeP = Number(parsed.toFixed(2));
                            const lines = pagesToLines(safeP);
                            setTrackDrafts((prev) => ({
                              ...prev,
                              cumulativeDailyPages: raw,
                              cumulativeDailyLines: String(lines),
                            }));
                            setTrackForm({
                              ...trackForm,
                              cumulativeDailyPages: safeP,
                              cumulativeDailyLines: lines,
                            });
                          }}
                        />
                        <span className="text-xs font-black text-amber-950">وجه يومياً</span>
                      </div>
                      <p className="text-[11px] font-bold text-amber-800 pt-0.5 tabular-nums">
                        💡 يعادل تقريباً: <strong className="font-black text-amber-950">{trackForm.cumulativeDailyLines || pagesToLines(trackForm.cumulativeDailyPages)} سطراً</strong>
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          inputMode="numeric"
                          className="w-24 px-2.5 py-1.5 text-xs font-black bg-white border border-amber-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-center tabular-nums"
                          value={trackDrafts.cumulativeDailyLines}
                          onChange={(e) => {
                            const raw = e.target.value;
                            const parsed = parseInt(raw, 10);
                            if (raw.trim() === '' || !Number.isFinite(parsed) || parsed < 1) {
                              setTrackDrafts((prev) => ({ ...prev, cumulativeDailyLines: raw }));
                              return;
                            }
                            const nextPages = linesToFriendlyPages(parsed);
                            setTrackDrafts((prev) => ({
                              ...prev,
                              cumulativeDailyLines: raw,
                              cumulativeDailyPages: String(nextPages),
                            }));
                            setTrackForm({
                              ...trackForm,
                              cumulativeDailyLines: parsed,
                              cumulativeDailyPages: nextPages,
                            });
                          }}
                        />
                        <span className="text-xs font-black text-amber-950">سطراً يومياً</span>
                      </div>
                      <p className="text-[11px] font-bold text-amber-800 pt-0.5 tabular-nums">
                        💡 يعادل تقريباً: <strong className="font-black text-amber-950">{linesToFriendlyPages(trackForm.cumulativeDailyLines || 15)} وجه</strong>
                      </p>
                    </div>
                  )}

                  {/* Compact Cap Pages */}
                  <div className="pt-2 border-t border-amber-200/60 flex items-center justify-between gap-2 flex-wrap">
                    <label className="text-[11px] font-black text-amber-950">
                      سقف التراكمي قبل الترحيل للقديم:
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        inputMode="numeric"
                        className="w-20 px-2 py-1.5 text-xs font-black bg-white border border-amber-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-amber-500 text-center"
                        value={trackDrafts.cumulativeCapPages}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const parsed = parseInt(raw, 10);
                          const safeCap = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
                          setTrackDrafts((prev) => ({
                            ...prev,
                            cumulativeCapPages: raw,
                          }));
                          setTrackForm({
                            ...trackForm,
                            cumulativeCapPages: safeCap,
                          });
                        }}
                      />
                      <span className="text-[11px] font-bold text-amber-900">أوجه</span>
                    </div>
                  </div>
                </div>

                {/* Goal 3: Review Goal */}
                <div className="p-3.5 bg-indigo-50/60 border border-indigo-200/80 rounded-xl space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-black text-indigo-900">
                    <Award size={16} className="text-indigo-600" />
                    هدف المراجعة القديمة
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-black text-indigo-900 mb-1">
                        نوع مسار المراجعة
                      </label>
                      <select
                        className="w-full px-3 py-2 text-xs font-black bg-white border border-indigo-300 rounded-xl focus:outline-hidden"
                        value={trackForm.reviewTrackType === 'juz' ? 'juz' : 'half_juz'}
                        onChange={(e) => {
                          const type = e.target.value as ReviewTrackType;
                          const pages = type === 'juz' ? 20 : 10;
                          setTrackForm({
                            ...trackForm,
                            reviewTrackType: type,
                            reviewPagesPerDay: pages,
                          });
                          setTrackDrafts((prev) => ({
                            ...prev,
                            reviewPagesPerDay: String(pages),
                          }));
                        }}
                      >
                        <option value="half_juz">مسار حزب (10 أوجه)</option>
                        <option value="juz">مسار جزء (20 وجهاً)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-black text-indigo-900 mb-1">
                        الأوجه اليومية للمراجعة
                      </label>
                      <input
                        type="number"
                        step="any"
                        inputMode="decimal"
                        className="w-full px-3 py-2 text-xs font-black bg-white border border-indigo-300 rounded-xl focus:outline-hidden"
                        value={trackDrafts.reviewPagesPerDay}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const parsed = parseFloat(raw);
                          const safeReview = Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
                          setTrackDrafts((prev) => ({
                            ...prev,
                            reviewPagesPerDay: raw,
                          }));
                          setTrackForm({
                            ...trackForm,
                            reviewPagesPerDay: safeReview,
                          });
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Direction Selector: تصاعدي أم تنازلي كـ سويتش مبسط وأنيق */}
                <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-black text-slate-800">
                      اتجاه السير الافتراضي للمسار
                    </label>

                    {/* Small Segmented Switch */}
                    <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200 text-xs font-black">
                      <button
                        type="button"
                        onClick={() => setTrackForm({ ...trackForm, defaultDirection: 'forward' })}
                        className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 text-[11px] ${
                          trackForm.defaultDirection !== 'backward'
                            ? 'bg-indigo-600 text-white shadow-2xs font-black'
                            : 'text-slate-600 hover:bg-slate-50 font-bold'
                        }`}
                      >
                        <span>تصاعدي</span>
                        <span>🔼</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setTrackForm({ ...trackForm, defaultDirection: 'backward' })}
                        className={`px-3 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 text-[11px] ${
                          trackForm.defaultDirection === 'backward'
                            ? 'bg-indigo-600 text-white shadow-2xs font-black'
                            : 'text-slate-600 hover:bg-slate-50 font-bold'
                        }`}
                      >
                        <span>تنازلي</span>
                        <span>🔽</span>
                      </button>
                    </div>
                  </div>

                  {/* Note below the switch */}
                  <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1 pt-0.5">
                    <span>💡</span>
                    <span>
                      {trackForm.defaultDirection === 'backward'
                        ? 'تنازلي: من جزء عمّ نحو البقرة (114 ➔ 1)'
                        : 'تصاعدي: من الفاتحة نحو الناس (1 ➔ 114)'}
                    </span>
                  </p>
                </div>

                {/* Color Selector */}
                <div>
                  <label className="block text-xs font-black text-slate-700 mb-1.5">
                    لون شارة المسار
                  </label>
                  <div className="flex items-center gap-3">
                    {[
                      { id: 'emerald', label: 'أخضر', bg: 'bg-emerald-500' },
                      { id: 'indigo', label: 'أزرق', bg: 'bg-indigo-500' },
                      { id: 'purple', label: 'بنفسجي', bg: 'bg-purple-500' },
                      { id: 'amber', label: 'ذهبي', bg: 'bg-amber-500' },
                      { id: 'rose', label: 'وردي', bg: 'bg-rose-500' },
                    ].map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setTrackForm({ ...trackForm, color: c.id })}
                        className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                          trackForm.color === c.id
                            ? 'border-slate-800 ring-2 ring-slate-800/20 bg-slate-50'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <span className={`w-3 h-3 rounded-full ${c.bg}`} />
                        <span>{c.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Footer Buttons */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsTrackModalOpen(false)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    {editingTrack ? 'حفظ التعديلات' : 'إنشاء المسار'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================================= */}
      {/* MODAL 2: Bulk Student Assignment Modal                                      */}
      {/* ========================================================================= */}
      <AnimatePresence>
        {bulkAssignTrack && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setBulkAssignTrack(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden max-h-[85vh] flex flex-col"
            >
              {/* Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-indigo-600 text-white">
                    <UserPlus size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-slate-800">
                      إضافة طلاب إلى: {bulkAssignTrack.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 font-bold">
                      حلقة: {circle.name} • المقدار: {bulkAssignTrack.linesPerDay} سطراً حفظ + {bulkAssignTrack.reviewPagesPerDay} أوجه مراجعة
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setBulkAssignTrack(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Filter / Search Bar */}
              <div className="p-3.5 border-b border-slate-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search size={14} className="absolute right-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    placeholder="ابحث باسم الطالب أو الرقم..."
                    className="w-full pr-8 pl-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden focus:bg-white focus:ring-2 focus:ring-indigo-500"
                    value={studentSearchQuery}
                    onChange={(e) => setStudentSearchQuery(e.target.value)}
                  />
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                  {/* Toggle: Show unassigned only vs all students */}
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showAllStudentsToggle}
                      onChange={(e) => setShowAllStudentsToggle(e.target.checked)}
                      className="rounded text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                    />
                    <span>عرض جميع طلاب الحلقة</span>
                  </label>

                  {/* Select All */}
                  {candidatesForAssignment.length > 0 && (
                    <button
                      type="button"
                      onClick={handleSelectAllCandidates}
                      className="flex items-center gap-1.5 text-xs font-black text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
                    >
                      {selectedStudentIds.size === candidatesForAssignment.length ? (
                        <>
                          <CheckSquare size={14} />
                          <span>إلغاء التحديد</span>
                        </>
                      ) : (
                        <>
                          <Square size={14} />
                          <span>تحديد الكل ({candidatesForAssignment.length})</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Student List */}
              <div className="p-4 overflow-y-auto flex-1 space-y-2">
                {candidatesForAssignment.length === 0 ? (
                  <div className="py-12 text-center">
                    <CheckCircle2 size={40} className="mx-auto text-emerald-400 mb-2.5" />
                    <p className="text-sm font-black text-slate-700">
                      {showAllStudentsToggle
                        ? 'لا يوجد طلاب مطابقين للبحث'
                        : 'رائع! جميع طلاب هذه الحلقة مرتبطون بمسارات حالياً'}
                    </p>
                    {!showAllStudentsToggle && (
                      <p className="text-xs text-slate-400 font-bold mt-1">
                        يمكنك تفعيل خيار "عرض جميع طلاب الحلقة" بالأعلى لنقل طلاب من مسارات أخرى إلى هذا المسار.
                      </p>
                    )}
                  </div>
                ) : (
                  candidatesForAssignment.map((student) => {
                    const isSelected = selectedStudentIds.has(student.id);
                    const currentTrack = student.smartPlan?.assignedTrack;

                    return (
                      <div
                        key={`candidate-${student.id}`}
                        onClick={() => handleToggleSelectStudent(student.id)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-indigo-50/90 border-indigo-300 shadow-2xs'
                            : 'bg-white border-slate-200/80 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors ${
                              isSelected
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {isSelected && <CheckSquare size={14} />}
                          </div>

                          <div className="h-8 w-8 rounded-lg bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center">
                            {(student.fullName || 'ط').charAt(0)}
                          </div>

                          <div>
                            <p className="text-xs font-black text-slate-800">
                              {student.fullName}
                            </p>
                            <p className="text-[10px] text-slate-400 font-mono">
                              #{student.id} {student.gradeLevel ? `• ${student.gradeLevel}` : ''}
                            </p>
                          </div>
                        </div>

                        <div>
                          {currentTrack ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                              المسار الحالي: {student.smartPlan?.assignedTrackName || currentTrack}
                            </span>
                          ) : (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-200">
                              بدون مسار
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <div className="text-xs font-black text-slate-700">
                  تم تحديد:{' '}
                  <span className="text-indigo-600 text-sm">{selectedStudentIds.size}</span> طالب
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBulkAssignTrack(null)}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    disabled={selectedStudentIds.size === 0}
                    onClick={handleConfirmBulkAssignment}
                    className="flex items-center gap-1.5 px-5 py-2 text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-xs transition-all active:scale-[0.98] cursor-pointer"
                  >
                    <CheckCircle2 size={16} />
                    <span>حفظ وربط الطلاب المحددين ({selectedStudentIds.size})</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL 3: View & Remove Enrolled Students Modal                             */}
        {/* ========================================================================= */}
        {viewingStudentsTrack && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setViewingStudentsTrack(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden max-h-[90vh] flex flex-col"
            >
              {/* Header */}
              <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-indigo-600 text-white">
                    <Users size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-slate-800 flex items-center gap-2">
                      <span>الطلاب المسجلون في: {viewingStudentsTrack.name}</span>
                      <span className="text-xs bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full font-bold">
                        {currentlyEnrolledStudents.length} طالب
                      </span>
                    </h3>
                    <p className="text-[11px] text-slate-500 font-bold">
                      يمكنك استعراض طلاب هذا المسار، نقلهم لمسار آخر، أو إزالتهم من المسار بنقرة واحدة.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setViewingStudentsTrack(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Search & Actions Bar */}
              <div className="p-3 sm:p-4 border-b border-slate-100 bg-white space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  {/* Search Input */}
                  <div className="relative flex-1">
                    <Search
                      size={16}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="text"
                      placeholder="البحث بالاسم أو رقم الطالب..."
                      value={enrolledSearchQuery}
                      onChange={(e) => setEnrolledSearchQuery(e.target.value)}
                      className="w-full pr-9 pl-4 py-2 text-xs font-bold border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {/* Bulk Select All / Remove */}
                  <div className="flex items-center gap-2">
                    {filteredEnrolledStudents.length > 0 && (
                      <button
                        type="button"
                        onClick={handleSelectAllEnrolled}
                        className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer shrink-0"
                      >
                        {selectedEnrolledIds.size === filteredEnrolledStudents.length ? (
                          <CheckSquare size={14} className="text-indigo-600" />
                        ) : (
                          <Square size={14} />
                        )}
                        <span>تحديد الكل ({filteredEnrolledStudents.length})</span>
                      </button>
                    )}

                    {selectedEnrolledIds.size > 0 && (
                      <button
                        type="button"
                        onClick={handleBulkRemoveStudents}
                        className="flex items-center gap-1.5 px-3 py-2 text-xs font-black text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition-colors cursor-pointer shrink-0"
                      >
                        <UserMinus size={14} />
                        <span>إزالة المحددين ({selectedEnrolledIds.size})</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Students List */}
              <div className="p-3 sm:p-4 overflow-y-auto max-h-[50vh] space-y-2">
                {filteredEnrolledStudents.length === 0 ? (
                  <div className="text-center py-10">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
                      <Users size={22} />
                    </div>
                    <p className="text-xs font-black text-slate-700">
                      {currentlyEnrolledStudents.length === 0
                        ? 'لا يوجد أي طلاب منسوبين لهذا المسار حالياً'
                        : 'لا توجد نتائج مطابقة لبحثك'}
                    </p>
                    <p className="text-[11px] text-slate-400 font-bold mt-1">
                      {currentlyEnrolledStudents.length === 0
                        ? 'يمكنك إضافة طلاب لهذا المسار عبر زر "إضافة طلاب" في بطاقة المسار.'
                        : 'جرّب البحث باسم آخر.'}
                    </p>
                    {currentlyEnrolledStudents.length === 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const t = viewingStudentsTrack;
                          setViewingStudentsTrack(null);
                          if (t) handleOpenBulkAssign(t);
                        }}
                        className="mt-3 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded-xl shadow-2xs transition-all cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <UserPlus size={14} />
                        <span>إضافة طلاب لهذا المسار الآن</span>
                      </button>
                    )}
                  </div>
                ) : (
                  filteredEnrolledStudents.map((student) => {
                    const isSelected = selectedEnrolledIds.has(student.id);
                    const currentSurah = student.smartPlan?.currentSurah
                      ? getSurahByNumber(student.smartPlan.currentSurah)?.name
                      : null;
                    const otherTracks = circleTracks.filter(
                      (t) => t.id !== viewingStudentsTrack.id
                    );

                    return (
                      <div
                        key={`enrolled-${student.id}`}
                        className={`p-3 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-rose-50/50 border-rose-300 shadow-2xs'
                            : 'bg-white border-slate-200/80 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleToggleSelectEnrolled(student.id)}
                            className={`w-5 h-5 rounded-md flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${
                              isSelected
                                ? 'bg-rose-600 border-rose-600 text-white'
                                : 'border-slate-300 bg-white hover:border-slate-400'
                            }`}
                          >
                            {isSelected && <CheckSquare size={14} />}
                          </button>

                          <div className="h-9 w-9 rounded-xl bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center shrink-0">
                            {(student.fullName || 'ط').charAt(0)}
                          </div>

                          <div>
                            <p className="text-xs font-black text-slate-800">
                              {student.fullName}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-500 font-bold flex-wrap">
                              <span className="font-mono text-slate-400">#{student.id}</span>
                              {currentSurah && (
                                <span className="bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded-md border border-emerald-100 font-black">
                                  الحفظ: سورة {currentSurah} ({student.smartPlan?.currentAyah || 1})
                                </span>
                              )}
                              {student.smartPlan?.targetLinesPerDay && (
                                <span className="text-slate-600 font-bold">
                                  {student.smartPlan.targetLinesPerDay} س/يوم
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Student Actions */}
                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                          {/* Reassign to another track */}
                          {otherTracks.length > 0 && (
                            <div className="relative group">
                              <select
                                className="text-[11px] font-bold bg-white border border-slate-200 rounded-lg px-2 py-1 text-slate-700 hover:border-indigo-300 outline-none cursor-pointer"
                                value=""
                                onChange={(e) => {
                                  const targetT = circleTracks.find(
                                    (t) => t.id === e.target.value
                                  );
                                  if (targetT) handleReassignStudent(student, targetT);
                                }}
                              >
                                <option value="" disabled>
                                  نقل لمسار آخر...
                                </option>
                                {otherTracks.map((t) => (
                                  <option key={`move-to-${t.id}`} value={t.id}>
                                    ➔ {t.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}

                          {/* Remove Student Button */}
                          <button
                            type="button"
                            onClick={() => handleRemoveSingleStudent(student)}
                            className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-black text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors cursor-pointer"
                            title="إزالة الطالب من هذا المسار وجعله بدون مسار"
                          >
                            <UserMinus size={13} />
                            <span>إزالة من المسار</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Modal Footer */}
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
                <div className="text-xs font-bold text-slate-500">
                  إجمالي الطلاب في هذا المسار:{' '}
                  <span className="font-black text-slate-800">{currentlyEnrolledStudents.length}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setViewingStudentsTrack(null)}
                  className="px-5 py-2 text-xs font-black text-white bg-slate-800 hover:bg-slate-900 rounded-xl transition-colors cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const AllCirclesTracksView: React.FC<{
  circles: Circle[];
  students: Student[];
  onUpdateStudent: (student: Student) => void;
  selectedCircleId?: string | null;
  onSelectCircle?: (circle: Circle | null) => void;
}> = ({ circles, students, onUpdateStudent, selectedCircleId: initialId, onSelectCircle }) => {
  const [internalCircleId, setInternalCircleId] = useState<string>(initialId || circles[0]?.id || '');
  const selectedCircleId = initialId || internalCircleId;

  const activeCircle = circles.find(c => c.id === selectedCircleId) || circles[0];

  if (!activeCircle) {
    return (
      <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-sm text-slate-500 font-bold">
        لا توجد حلقات متاحة حالياً
      </div>
    );
  }

  return (
    <div className="space-y-4" dir="rtl">
      {circles.length > 1 && (
        <div className="bg-white p-3 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-2 overflow-x-auto custom-scrollbar">
          <span className="text-xs font-bold text-slate-500 shrink-0 px-2 flex items-center gap-1.5">
            <Target size={16} className="text-indigo-600" />
            الحلقة المحددة:
          </span>
          {circles.map(c => {
            const isSelected = activeCircle.id === c.id;
            return (
              <button
                key={c.id}
                onClick={() => {
                  setInternalCircleId(c.id);
                  if (onSelectCircle) onSelectCircle(c);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-sm scale-[1.02]'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200/60'
                }`}
              >
                <span>{c.name}</span>
                {c.period && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-slate-200/70 text-slate-600'
                  }`}>
                    {c.period}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
      <CircleTracksManager
        circle={activeCircle}
        students={students}
        onUpdateStudent={onUpdateStudent}
      />
    </div>
  );
};

