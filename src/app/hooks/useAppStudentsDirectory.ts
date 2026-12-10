import { useState, useMemo } from 'react';
import { AttendanceRecord, Circle, Student, Teacher } from '../../types';
import { DownloadDataFields } from '../types';
import { getRecordsForDateO1 } from '../../core/engines/data';
import { getHijriParts, recordStudentCircleMembershipChange, resetStudentCurrentMonthRecords } from '../../core/engines/calendar';
import { buildBatchLinkSiblingsUpdates } from '../../features/students/components/SiblingManagement';

export interface UseAppStudentsDirectoryOptions {
  students: Student[];
  studentsToDisplay: Student[];
  teachers: Teacher[];
  circles: Circle[];
  studentRecords: AttendanceRecord[];
  setStudentRecords: (records: AttendanceRecord[]) => void;
  attendanceDate: string;
  activeTrackingYear: number;
  activeTrackingMonth: number;
  updateMultipleStudents: (students: Student[]) => void;
  isArchiveMode?: boolean;
}

export function useAppStudentsDirectory({
  students,
  studentsToDisplay,
  teachers,
  circles,
  studentRecords,
  setStudentRecords,
  attendanceDate,
  activeTrackingYear,
  activeTrackingMonth,
  updateMultipleStudents,
  isArchiveMode = false,
}: UseAppStudentsDirectoryOptions) {
  const [searchQuery, setSearchQuery] = useState('');
  const [studentCircleFilter, setStudentCircleFilter] = useState<string>('all');
  const [studentAttendanceFilter, setStudentAttendanceFilter] = useState<string>('all');
  const [studentStatusFilter, setStudentStatusFilter] = useState<string>('all');
  const [showStudentFilters, setShowStudentFilters] = useState<boolean>(false);
  const [studentVerificationFilter, setStudentVerificationFilter] = useState<string>('all');
  const [studentRegistrationFilter, setStudentRegistrationFilter] = useState<string>('all');
  const [studentDateFrom, setStudentDateFrom] = useState<string>('');
  const [studentDateTo, setStudentDateTo] = useState<string>('');
  const [studentIsNewFilter, setStudentIsNewFilter] = useState<boolean>(false);

  const [selectedStudentsList, setSelectedStudentsList] = useState<string[]>([]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  const [isCustomDateModalOpen, setIsCustomDateModalOpen] = useState(false);
  const [tempDateFrom, setTempDateFrom] = useState('');
  const [tempDateTo, setTempDateTo] = useState('');

  const [isDownloadDataModalOpen, setIsDownloadDataModalOpen] = useState(false);
  const [downloadDataFields, setDownloadDataFields] = useState<DownloadDataFields>({
    studentData: false,
    absences: true,
    lateness: true,
    excused: true,
    attendance: true,
    registrationDate: true,
    circleName: true,
    percentage: true,
    notes: true,
  });
  const [downloadDataSort, setDownloadDataSort] = useState<'circle' | 'alphabet' | 'newest' | 'oldest'>(
    'circle',
  );
  const [downloadDataDateFilter, setDownloadDataDateFilter] = useState<'all' | 'month' | 'custom'>('all');
  const [downloadDataMonth, setDownloadDataMonth] = useState('');
  const [downloadDataFrom, setDownloadDataFrom] = useState('');
  const [downloadDataTo, setDownloadDataTo] = useState('');
  const [downloadDataResultText, setDownloadDataResultText] = useState('');

  const [isBatchStatusModalOpen, setIsBatchStatusModalOpen] = useState(false);
  const [isBatchResetRecordsModalOpen, setIsBatchResetRecordsModalOpen] = useState(false);
  const [isBatchPerformanceReportModalOpen, setIsBatchPerformanceReportModalOpen] = useState(false);
  const [batchStatusNotice, setBatchStatusNotice] = useState<string | null>(null);

  const [isMoveStudentsModalOpen, setIsMoveStudentsModalOpen] = useState(false);
  const [moveStudentsSearch, setMoveStudentsSearch] = useState('');
  const [moveStudentsCircleFilter, setMoveStudentsCircleFilter] = useState('all');
  const [selectedStudentsToMove, setSelectedStudentsToMove] = useState<string[]>([]);
  const [targetMoveCircleId, setTargetMoveCircleId] = useState('');
  const [targetMovePeriod, setTargetMovePeriod] = useState<string>('none');
  const [transferDate, setTransferDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [showMoveConfirmation, setShowMoveConfirmation] = useState(false);

  const moveModalFilteredStudents = useMemo(() => {
    if (!isMoveStudentsModalOpen) return [];
    const q = moveStudentsSearch.toLowerCase();
    return studentsToDisplay.filter((s) => {
      const matchesSearch =
        !q ||
        s.fullName?.toLowerCase().includes(q) ||
        s.idNumber?.toLowerCase().includes(q) ||
        s.phone?.toLowerCase().includes(q);
      const matchesCircle =
        moveStudentsCircleFilter === 'all' ||
        (moveStudentsCircleFilter === 'none' && !s.circleId) ||
        s.circleId === moveStudentsCircleFilter;
      return matchesSearch && matchesCircle;
    });
  }, [isMoveStudentsModalOpen, studentsToDisplay, moveStudentsSearch, moveStudentsCircleFilter]);

  const handleSelectStudentToMove = (id: string) => {
    setSelectedStudentsToMove((prev) =>
      prev.includes(id) ? prev.filter((sId) => sId !== id) : [...prev, id],
    );
  };

  const handleSelectAllToMove = () => {
    if (
      selectedStudentsToMove.length === moveModalFilteredStudents.length &&
      moveModalFilteredStudents.length > 0
    ) {
      setSelectedStudentsToMove([]);
    } else {
      setSelectedStudentsToMove(moveModalFilteredStudents.map((s) => s.id));
    }
  };

  const executeMoveStudents = () => {
    if (isArchiveMode) return;
    const targetId = targetMoveCircleId === 'none' ? undefined : targetMoveCircleId;
    const targetCircleName = targetId ? circles.find((c) => c.id === targetId)?.name : undefined;
    const resolvedPeriod = targetMovePeriod === 'none' ? undefined : targetMovePeriod;

    const updatedStudents = selectedStudentsToMove
      .map((studentId) => {
        const student = students.find((s) => s.id === studentId);
        if (student) {
          let updatedSmartPlan = student.smartPlan ? { ...student.smartPlan } : undefined;
          if (student.circleId !== targetId && updatedSmartPlan) {
            if (
              updatedSmartPlan.assignedTrack &&
              updatedSmartPlan.assignedTrack !== 'none' &&
              updatedSmartPlan.assignedTrack !== 'custom'
            ) {
              updatedSmartPlan = {
                ...updatedSmartPlan,
                assignedTrack: 'none',
                assignedTrackName: undefined,
                customTarget: {
                  isCustom: true,
                  targetLinesPerDay: updatedSmartPlan.targetLinesPerDay || 15,
                },
              };
            }
          }
          const prevCircleName = student.circleId ? circles.find((c) => c.id === student.circleId)?.name : undefined;
          const membership = recordStudentCircleMembershipChange(student, targetId, {
            previousCircleName: prevCircleName,
            nextCircleName: targetCircleName,
            nextPeriod: resolvedPeriod ?? student.period,
            changeDate: transferDate,
            reason: 'transfer',
          });
          return {
            ...student,
            circleId: membership.circleId,
            joinCircleDate: membership.joinCircleDate,
            circleHistory: membership.circleHistory,
            period: membership.period,
            ...(updatedSmartPlan ? { smartPlan: updatedSmartPlan } : {}),
          };
        }
        return null;
      })
      .filter(Boolean) as Student[];

    if (updatedStudents.length > 0) {
      updateMultipleStudents(updatedStudents);
    }

    setShowMoveConfirmation(false);
    setIsMoveStudentsModalOpen(false);
    setSelectedStudentsToMove([]);
    setTargetMoveCircleId('');
    setMoveStudentsSearch('');
    setMoveStudentsCircleFilter('all');
  };

  const filteredStudents = useMemo(() => {
    const q = searchQuery.toLowerCase();
    const todayStr = attendanceDate || new Date().toISOString().split('T')[0];
    let todayAttByStudent: Map<string, AttendanceRecord> | null = null;
    if (studentAttendanceFilter !== 'all') {
      const todayRecs = getRecordsForDateO1(studentRecords, todayStr);
      todayAttByStudent = new Map();
      for (let i = 0; i < todayRecs.length; i++) {
        todayAttByStudent.set(todayRecs[i].studentId, todayRecs[i]);
      }
    }

    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    const fromTime = studentDateFrom ? new Date(studentDateFrom).getTime() : 0;
    const toTime = studentDateTo ? new Date(studentDateTo).getTime() + day : Infinity;

    return studentsToDisplay.filter((s) => {
      const matchesSearch =
        !q ||
        s.fullName?.toLowerCase().includes(q) ||
        s.id?.toLowerCase().includes(q) ||
        s.idNumber?.toLowerCase().includes(q);
      if (!matchesSearch) return false;

      const matchesCircle =
        studentCircleFilter === 'all' ||
        (studentCircleFilter === 'none' && !s.circleId) ||
        s.circleId === studentCircleFilter;
      if (!matchesCircle) return false;

      const matchesVerification =
        studentVerificationFilter === 'all' ||
        (studentVerificationFilter === 'verified' && s.isVerified) ||
        (studentVerificationFilter === 'unverified' && !s.isVerified);
      if (!matchesVerification) return false;

      const matchesIsNew = !studentIsNewFilter || s.isNew;
      if (!matchesIsNew) return false;

      const matchesStatus =
        studentStatusFilter === 'all' ||
        (studentStatusFilter === 'regular' &&
          (s.enrollmentStatus === 'regular' || (!s.enrollmentStatus && s.status !== 'inactive'))) ||
        (studentStatusFilter === 'discontinued' &&
          (s.enrollmentStatus === 'discontinued' || s.status === 'inactive')) ||
        (studentStatusFilter === 'on_leave' && s.enrollmentStatus === 'on_leave');
      if (!matchesStatus) return false;

      if (studentRegistrationFilter !== 'all' && s.registrationDate) {
        const regDate = new Date(s.registrationDate).getTime();
        if (studentRegistrationFilter === 'last_week' && now - regDate > 7 * day) return false;
        if (studentRegistrationFilter === 'last_month' && now - regDate > 30 * day) return false;
        if (studentRegistrationFilter === 'last_3_months' && now - regDate > 90 * day) return false;
        if (studentRegistrationFilter === 'custom' && (regDate < fromTime || regDate > toTime)) {
          return false;
        }
      }

      if (studentAttendanceFilter !== 'all' && todayAttByStudent) {
        const rec = todayAttByStudent.get(s.id);
        if (studentAttendanceFilter === 'unrecorded') {
          if (rec && rec.status) return false;
        } else if (rec?.status !== studentAttendanceFilter) {
          return false;
        }
      }

      return true;
    });
  }, [
    studentsToDisplay,
    searchQuery,
    studentCircleFilter,
    studentVerificationFilter,
    studentRegistrationFilter,
    studentDateFrom,
    studentDateTo,
    studentStatusFilter,
    attendanceDate,
    studentAttendanceFilter,
    studentRecords,
    studentIsNewFilter,
  ]);

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.fullName?.toLowerCase().includes(q) ||
        t.id?.toLowerCase().includes(q) ||
        t.idNumber?.toLowerCase().includes(q) ||
        t.specialization?.toLowerCase().includes(q),
    );
  }, [teachers, searchQuery]);

  const handleSelectAllStudents = () => {
    if (selectedStudentsList.length === filteredStudents.length && filteredStudents.length > 0) {
      setSelectedStudentsList([]);
    } else {
      setSelectedStudentsList(filteredStudents.map((s) => s.id));
    }
  };

  const handleDownloadSelected = () => {
    if (selectedStudentsList.length === 0) return;
    const selected = studentsToDisplay.filter((s) => selectedStudentsList.includes(s.id));
    let text = 'قائمة الطلاب المحددين:';
    selected.forEach((s, i) => {
      text += `${i + 1}. ${s.fullName} - ${s.idNumber || s.id}`;
    });
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'الطلاب_المحددين.txt';
    link.click();
    URL.revokeObjectURL(url);
    setSelectedStudentsList([]);
    setIsSelectionMode(false);
  };

  const handleGenerateStudentData = () => {
    if (selectedStudentsList.length === 0) return;
    const selected = students.filter((s) => selectedStudentsList.includes(s.id));

    const sorted = [...selected];
    if (downloadDataSort === 'alphabet') {
      sorted.sort((a, b) => a.fullName.localeCompare(b.fullName, 'ar'));
    } else if (downloadDataSort === 'circle') {
      sorted.sort((a, b) => {
        const cA = circles.find((c) => c.id === a.circleId)?.name || '';
        const cB = circles.find((c) => c.id === b.circleId)?.name || '';
        return cA.localeCompare(cB, 'ar');
      });
    } else if (downloadDataSort === 'newest') {
      sorted.sort(
        (a, b) =>
          new Date(b.registrationDate || 0).getTime() - new Date(a.registrationDate || 0).getTime(),
      );
    } else if (downloadDataSort === 'oldest') {
      sorted.sort(
        (a, b) =>
          new Date(a.registrationDate || 0).getTime() - new Date(b.registrationDate || 0).getTime(),
      );
    }

    let text = '📄 *بيانات الطلاب المحددين*';
    if (downloadDataDateFilter === 'month' && downloadDataMonth) {
      text += `📅 *الفترة:* شهر ${downloadDataMonth}`;
    } else if (downloadDataDateFilter === 'custom') {
      text += `📅 *الفترة:* من ${downloadDataFrom || '-'} إلى ${downloadDataTo || '-'}`;
    } else {
      text += `📅 *الفترة:* كل الأوقات`;
    }

    let currentCircle = '';
    sorted.forEach((student, index) => {
      if (downloadDataSort === 'circle') {
        const circleName = circles.find((c) => c.id === student.circleId)?.name || 'بدون حلقة';
        if (circleName !== currentCircle) {
          text += `> 🕋 *${circleName}*`;
          currentCircle = circleName;
        }
      }

      const indexPrefix = downloadDataSort === 'circle' ? '•' : `${index + 1}.`;
      text += `${indexPrefix} 👤 *الاسم:* ${student.fullName}`;

      let filterStart = 0;
      let filterEnd = Infinity;
      if (downloadDataDateFilter === 'month' && downloadDataMonth) {
        const [yyyy, mm] = downloadDataMonth.split('-');
        filterStart = new Date(Number(yyyy), Number(mm) - 1, 1).getTime();
        filterEnd = new Date(Number(yyyy), Number(mm), 1).getTime() - 1;
      } else if (downloadDataDateFilter === 'custom') {
        if (downloadDataFrom) filterStart = new Date(downloadDataFrom).getTime();
        if (downloadDataTo) filterEnd = new Date(downloadDataTo).getTime() + 24 * 60 * 60 * 1000 - 1;
      }

      let absences = 0;
      let lateness = 0;
      let excused = 0;
      let presents = 0;
      const stdRecords = studentRecords.filter((r) => {
        if (r.studentId !== student.id) return false;
        const d = new Date(r.date).getTime();
        return d >= filterStart && d <= filterEnd;
      });
      stdRecords.forEach((r) => {
        if (r.status === 'absent') absences++;
        if (r.status === 'late') lateness++;
        if (r.status === 'excused') excused++;
        if (r.status === 'present') presents++;
      });

      if (downloadDataFields.studentData) {
        text += `  👤 *العمر:* ${student.age} سنة`;
        text += `  🆔 *رقم الهوية:* ${student.idNumber}`;
        text += `  🌐 *الجنسية:* ${student.nationality || 'غير محدد'}`;
        text += `  🎓 *المرحلة:* ${student.gradeLevel || 'غير محدد'}`;
        text += `  📞 *رقم الهاتف:* ${student.phone}`;
        text += `  👨‍👩‍👦 *ولي الأمر:* ${student.guardianName || 'غير محدد'} (${student.guardianPhone || 'غير محدد'})`;
      }
      if (downloadDataFields.absences) text += `  📉 *عدد الغيابات:* ${absences}`;
      if (downloadDataFields.lateness) text += `  ⏰ *عدد التأخير:* ${lateness}`;
      if (downloadDataFields.excused) text += `  📬 *عدد الغياب بعذر:* ${excused}`;
      if (downloadDataFields.attendance) text += `  ✅ *إجمالي الحضور:* ${presents}`;

      if (downloadDataFields.registrationDate) {
        const regDate = student.registrationDate
          ? new Date(student.registrationDate).toLocaleDateString('ar-EG')
          : 'غير محدد';
        text += `  🗓️ *تاريخ التسجيل:* ${regDate}`;
      }

      if (downloadDataFields.circleName && downloadDataSort !== 'circle') {
        const circleName = circles.find((c) => c.id === student.circleId)?.name || 'بدون حلقة';
        text += `  🕋 *اسم الحلقة:* ${circleName}`;
      }

      if (downloadDataFields.percentage) {
        const total = presents + absences + lateness + excused;
        const attPercent = total > 0 ? Math.round(((presents + lateness) / total) * 100) : 0;
        text += `  📊 *نسبة المواظبة:* ${attPercent}%`;
      }

      if (downloadDataFields.notes) {
        const notes = student.behaviorNotes?.filter((n) => {
          if (!n.date) return true;
          const d = new Date(n.date).getTime();
          return d >= filterStart && d <= filterEnd;
        });
        if (notes && notes.length > 0) {
          text += `  📝 *الملاحظات:* ${notes.map((n) => n.title).join(' | ')}`;
        } else {
          text += `  📝 *الملاحظات:* لا يوجد`;
        }
      }
    });

    setDownloadDataResultText(text);
  };

  const handleRemoveNewBadge = () => {
    if (isArchiveMode) return;
    const updated = students
      .filter((s) => selectedStudentsList.includes(s.id))
      .map((s) => ({ ...s, isNew: false }));
    if (updated.length > 0) {
      updateMultipleStudents(updated);
      setSelectedStudentsList([]);
      setIsSelectionMode(false);
    }
  };

  const handleLinkSiblings = () => {
    if (isArchiveMode) return;
    if (selectedStudentsList.length < 2) {
      setBatchStatusNotice('الرجاء تحديد طالبين أو أكثر لربطهم كإخوة');
      setTimeout(() => setBatchStatusNotice(null), 4000);
      return;
    }
    const updated = buildBatchLinkSiblingsUpdates(students, selectedStudentsList);
    if (updated.length > 0) {
      updateMultipleStudents(updated);
      setSelectedStudentsList([]);
      setIsSelectionMode(false);
      setBatchStatusNotice('تم ربط الطلاب المحددين كإخوة بنجاح');
      setTimeout(() => setBatchStatusNotice(null), 4000);
    }
  };

  const handleUnlinkSiblings = () => {
    if (isArchiveMode) return;
    const updated = students
      .filter((s) => selectedStudentsList.includes(s.id))
      .map((s) => ({ ...s, siblingGroupId: undefined }));
    if (updated.length > 0) {
      updateMultipleStudents(updated);
      setSelectedStudentsList([]);
      setIsSelectionMode(false);
      setBatchStatusNotice('تم إلغاء ربط الإخوة للطلاب المحددين');
      setTimeout(() => setBatchStatusNotice(null), 4000);
    }
  };

  const handleApplyBatchStatus = (newStatus: 'regular' | 'discontinued' | 'on_leave') => {
    if (isArchiveMode) return;
    if (selectedStudentsList.length === 0) return;
    const todayStr = new Date().toISOString().split('T')[0];
    const updated = students
      .filter((s) => selectedStudentsList.includes(s.id))
      .map((s) => {
        if (newStatus === 'discontinued') {
          return {
            ...s,
            enrollmentStatus: 'discontinued' as const,
            status: 'inactive' as const,
            circleId: '',
            onLeaveStartDate: undefined,
            onLeaveEndDate: undefined,
            updatedAt: new Date().toISOString(),
          };
        }
        if (newStatus === 'on_leave') {
          return {
            ...s,
            enrollmentStatus: 'on_leave' as const,
            status: 'active' as const,
            onLeaveStartDate: todayStr,
            onLeaveEndDate: undefined,
            updatedAt: new Date().toISOString(),
          };
        }
        return {
          ...s,
          enrollmentStatus: 'regular' as const,
          status: 'active' as const,
          onLeaveStartDate: undefined,
          onLeaveEndDate: undefined,
          updatedAt: new Date().toISOString(),
        };
      });

    if (updated.length > 0) {
      updateMultipleStudents(updated);

      if (newStatus === 'on_leave' && studentRecords && studentRecords.length > 0) {
        const updatedRecords = studentRecords.map((r) => {
          if (selectedStudentsList.includes(r.studentId) && r.date >= todayStr && r.status === 'absent') {
            return { ...r, status: 'excused' as const, reason: 'إجازة رسمية' };
          }
          return r;
        });
        setStudentRecords(updatedRecords);
      }

      const label =
        newStatus === 'discontinued'
          ? 'منقطع (تم سحبه من حلقته فوراً)'
          : newStatus === 'on_leave'
            ? 'في إجازة (يُحتسب الغياب بعذر)'
            : 'منتظم';

      setBatchStatusNotice(`تم تحديث حالة (${updated.length}) طالب إلى «${label}» بنجاح!`);
      setTimeout(() => setBatchStatusNotice(null), 4000);
      setIsBatchStatusModalOpen(false);
      setSelectedStudentsList([]);
      setIsSelectionMode(false);
    }
  };

  const handleBatchResetRecords = () => {
    if (isArchiveMode) return;
    if (selectedStudentsList.length === 0) return;
    const curHijri = getHijriParts(new Date().toISOString());
    const liveYear = activeTrackingYear ?? curHijri.year;
    const liveMonth = activeTrackingMonth ?? curHijri.month;

    const updated = students
      .filter((s) => selectedStudentsList.includes(s.id))
      .map((s) => resetStudentCurrentMonthRecords(s, liveYear, liveMonth));

    if (updated.length > 0) {
      updateMultipleStudents(updated);
      setBatchStatusNotice(
        `تم تصفير سجلات الحفظ والمراجعة لـ (${updated.length}) طالب بنجاح للشهر الأكاديمي الحالي.`,
      );
      setTimeout(() => setBatchStatusNotice(null), 5000);
    }
    setIsBatchResetRecordsModalOpen(false);
    setSelectedStudentsList([]);
    setIsSelectionMode(false);
  };

  const clearAllFilters = () => {
    setStudentCircleFilter('all');
    setStudentAttendanceFilter('all');
    setStudentStatusFilter('all');
    setStudentVerificationFilter('all');
    setStudentRegistrationFilter('all');
    setStudentIsNewFilter(false);
    setStudentDateFrom('');
    setStudentDateTo('');
  };

  return {
    searchQuery,
    setSearchQuery,
    studentCircleFilter,
    setStudentCircleFilter,
    studentAttendanceFilter,
    setStudentAttendanceFilter,
    studentStatusFilter,
    setStudentStatusFilter,
    showStudentFilters,
    setShowStudentFilters,
    studentVerificationFilter,
    setStudentVerificationFilter,
    studentRegistrationFilter,
    setStudentRegistrationFilter,
    studentDateFrom,
    setStudentDateFrom,
    studentDateTo,
    setStudentDateTo,
    studentIsNewFilter,
    setStudentIsNewFilter,
    clearAllFilters,
    selectedStudentsList,
    setSelectedStudentsList,
    isSelectionMode,
    setIsSelectionMode,
    isCustomDateModalOpen,
    setIsCustomDateModalOpen,
    tempDateFrom,
    setTempDateFrom,
    tempDateTo,
    setTempDateTo,
    isDownloadDataModalOpen,
    setIsDownloadDataModalOpen,
    downloadDataFields,
    setDownloadDataFields,
    downloadDataSort,
    setDownloadDataSort,
    downloadDataDateFilter,
    setDownloadDataDateFilter,
    downloadDataMonth,
    setDownloadDataMonth,
    downloadDataFrom,
    setDownloadDataFrom,
    downloadDataTo,
    setDownloadDataTo,
    downloadDataResultText,
    setDownloadDataResultText,
    isBatchStatusModalOpen,
    setIsBatchStatusModalOpen,
    isBatchResetRecordsModalOpen,
    setIsBatchResetRecordsModalOpen,
    isBatchPerformanceReportModalOpen,
    setIsBatchPerformanceReportModalOpen,
    batchStatusNotice,
    setBatchStatusNotice,
    isMoveStudentsModalOpen,
    setIsMoveStudentsModalOpen,
    moveStudentsSearch,
    setMoveStudentsSearch,
    moveStudentsCircleFilter,
    setMoveStudentsCircleFilter,
    selectedStudentsToMove,
    setSelectedStudentsToMove,
    targetMoveCircleId,
    setTargetMoveCircleId,
    targetMovePeriod,
    setTargetMovePeriod,
    transferDate,
    setTransferDate,
    showMoveConfirmation,
    setShowMoveConfirmation,
    moveModalFilteredStudents,
    handleSelectStudentToMove,
    handleSelectAllToMove,
    executeMoveStudents,
    filteredStudents,
    filteredTeachers,
    handleSelectAllStudents,
    handleDownloadSelected,
    handleGenerateStudentData,
    handleRemoveNewBadge,
    handleLinkSiblings,
    handleUnlinkSiblings,
    handleApplyBatchStatus,
    handleBatchResetRecords,
  };
}
