import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit,
  Minus,
  Plus,
  Search,
  User,
  Users,
  X,
} from 'lucide-react';
import type { Circle, Student } from '../../../types';

export function generateSiblingGroupId(): string {
  const ts = Date.now().toString(36);
  const rnd =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().split('-')[0]
      : Math.random().toString(36).substring(2, 9);
  return `sib_${ts}_${rnd}`;
}

/**
 * Builds the atomic list of updated students when linking 2+ students together as siblings.
 * Preserves and merges any existing sibling groups among the selected students.
 */
export function buildBatchLinkSiblingsUpdates(
  allStudents: Student[],
  selectedIds: string[],
): Student[] {
  const selectedSet = new Set(selectedIds);
  const selectedStudents = allStudents.filter((s) => selectedSet.has(s.id));
  if (selectedStudents.length < 2) return [];

  const existingGroupIds = new Set<string>();
  selectedStudents.forEach((s) => {
    if (s.siblingGroupId) existingGroupIds.add(s.siblingGroupId);
  });

  const targetGroupId =
    existingGroupIds.size > 0
      ? Array.from(existingGroupIds)[0]
      : generateSiblingGroupId();

  return allStudents
    .filter(
      (s) =>
        selectedSet.has(s.id) ||
        (s.siblingGroupId && existingGroupIds.has(s.siblingGroupId)),
    )
    .map((s) => ({
      ...s,
      siblingGroupId: targetGroupId,
    }));
}

export interface ConfirmLinkSiblingsModalProps {
  isOpen: boolean;
  selectedStudents: Student[];
  circles?: Circle[];
  onConfirm: () => void;
  onEditSelection: () => void;
  onCancelAll: () => void;
}

export const ConfirmLinkSiblingsModal: React.FC<ConfirmLinkSiblingsModalProps> = ({
  isOpen,
  selectedStudents,
  circles = [],
  onConfirm,
  onEditSelection,
  onCancelAll,
}) => {
  const circleMap = useMemo(
    () => new Map(circles.map((c) => [c.id, c.name])),
    [circles],
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      dir="rtl"
      onClick={onEditSelection}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0F172A] text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
              <Users size={18} />
            </div>
            <div>
              <h3 className="text-sm font-black">تأكيد ربط الطلاب كإخوة</h3>
              <p className="text-[11px] text-slate-300 font-bold">
                تم تحديد {selectedStudents.length} طلاب للربط في مجموعة إخوة واحدة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onEditSelection}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs font-black text-slate-700">
            هل تريد تأكيد ربط الطلاب التالية أسماؤهم كإخوة؟
          </p>

          <div className="max-h-60 overflow-y-auto space-y-2 bg-amber-50/50 border border-amber-200/70 rounded-xl p-3">
            {selectedStudents.map((st, idx) => (
              <div
                key={st.id}
                className="bg-white border border-amber-200/80 rounded-xl px-3 py-2 flex items-center justify-between gap-2 shadow-2xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-5 h-5 rounded-md bg-amber-100 text-amber-800 text-[11px] font-black flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-xs font-black text-slate-900 truncate">
                    {st.fullName}
                  </span>
                </div>
                <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md shrink-0">
                  {circleMap.get(st.circleId) || st.gradeLevel || 'طالب'}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onCancelAll}
              className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-black transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={onEditSelection}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black transition-colors cursor-pointer"
            >
              تعديل
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="px-4 py-2 rounded-xl bg-[#064E3B] hover:bg-emerald-900 text-white text-xs font-black flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Check size={14} />
              <span>نعم، تأكيد الربط</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export interface StudentSiblingsSectionProps {
  student: Student;
  students?: Student[];
  circles?: Circle[];
  isReadOnly?: boolean;
  compact?: boolean;
  onUpdateStudent?: (student: Student) => void;
  onUpdateMultipleStudents?: (students: Student[]) => void;
  onSelectStudent?: (student: Student) => void;
}

export const StudentSiblingsSection: React.FC<StudentSiblingsSectionProps> = ({
  student,
  students = [],
  circles = [],
  isReadOnly = false,
  compact = false,
  onUpdateStudent,
  onUpdateMultipleStudents,
  onSelectStudent,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIdsToAdd, setSelectedIdsToAdd] = useState<string[]>([]);
  const [isConfirmingAdd, setIsConfirmingAdd] = useState(false);

  const circleMap = useMemo(
    () => new Map(circles.map((c) => [c.id, c.name])),
    [circles],
  );

  const linkedSiblings = useMemo(() => {
    if (!student.siblingGroupId) return [];
    return students.filter(
      (s) =>
        !s.isDeleted &&
        s.siblingGroupId === student.siblingGroupId &&
        s.id !== student.id,
    );
  }, [student.id, student.siblingGroupId, students]);

  const candidateStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (!s || s.isDeleted || s.id === student.id) return false;
      if (student.siblingGroupId && s.siblingGroupId === student.siblingGroupId) {
        return false;
      }
      if (!q) return true;
      const circleName = (circleMap.get(s.circleId) || '').toLowerCase();
      return (
        s.fullName.toLowerCase().includes(q) || circleName.includes(q)
      );
    });
  }, [students, student.id, student.siblingGroupId, searchQuery, circleMap]);

  const selectedCandidateObjects = useMemo(() => {
    const set = new Set(selectedIdsToAdd);
    return students.filter((s) => set.has(s.id));
  }, [students, selectedIdsToAdd]);

  const applyStudentsBatchUpdate = (updatedList: Student[]) => {
    if (updatedList.length === 0) return;
    if (onUpdateMultipleStudents) {
      onUpdateMultipleStudents(updatedList);
    } else if (onUpdateStudent) {
      updatedList.forEach((u) => onUpdateStudent(u));
    }
  };

  const handleUnlinkSibling = (siblingToRemove: Student) => {
    if (isReadOnly) return;
    const remainingSiblingsCount = linkedSiblings.filter(
      (s) => s.id !== siblingToRemove.id,
    ).length;

    const updates: Student[] = [
      { ...siblingToRemove, siblingGroupId: undefined },
    ];

    if (remainingSiblingsCount === 0 && student.siblingGroupId) {
      updates.push({ ...student, siblingGroupId: undefined });
    }

    applyStudentsBatchUpdate(updates);
  };

  const handleOpenAddModal = () => {
    setSearchQuery('');
    setSelectedIdsToAdd([]);
    setIsConfirmingAdd(false);
    setIsAddModalOpen(true);
  };

  const handleToggleSelectCandidate = (id: string) => {
    setSelectedIdsToAdd((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleConfirmAddSiblings = () => {
    if (isReadOnly || selectedIdsToAdd.length === 0) return;
    const updates = buildBatchLinkSiblingsUpdates(students, [
      student.id,
      ...selectedIdsToAdd,
    ]);
    applyStudentsBatchUpdate(updates);
    setIsAddModalOpen(false);
    setIsConfirmingAdd(false);
    setSelectedIdsToAdd([]);
  };

  const canEdit = !isReadOnly && Boolean(onUpdateMultipleStudents || onUpdateStudent);

  if (!student.siblingGroupId && !canEdit) {
    return null;
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <h4
          className={`font-black text-xs text-amber-600 uppercase tracking-wider flex items-center gap-2 ${
            compact ? 'border-b border-amber-100/60 pb-1.5' : ''
          }`}
        >
          <Users size={14} />
          <span>الإخوة المرتبطون</span>
          {linkedSiblings.length > 0 && (
            <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-black">
              {linkedSiblings.length}
            </span>
          )}
        </h4>

        {canEdit && (
          <div className="flex items-center gap-1.5">
            {isEditing && (
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="px-2.5 py-1 rounded-lg bg-[#064E3B] hover:bg-emerald-900 text-white text-[11px] font-black flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
              >
                <Plus size={12} />
                <span>إضافة</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-black flex items-center gap-1 border transition-colors cursor-pointer ${
                isEditing
                  ? 'bg-amber-100 border-amber-300 text-amber-900'
                  : 'bg-white hover:bg-amber-50 border-amber-200 text-amber-700'
              }`}
            >
              <Edit size={12} />
              <span>{isEditing ? 'تم' : 'تعديل'}</span>
            </button>
          </div>
        )}
      </div>

      <div
        className={`flex flex-wrap items-center gap-2.5 ${
          compact
            ? 'bg-amber-50/40 p-3 rounded-xl border border-amber-100'
            : 'bg-amber-50/50 p-4 rounded-2xl border border-amber-100'
        }`}
      >
        {linkedSiblings.map((sib) => (
          <div
            key={sib.id}
            onClick={() => {
              if (!isEditing && onSelectStudent) {
                onSelectStudent(sib);
              }
            }}
            className={`bg-white text-amber-900 px-3 py-2 rounded-xl text-xs font-black border border-amber-200 shadow-2xs flex items-center gap-2 ${
              !isEditing && onSelectStudent
                ? 'hover:border-amber-400 cursor-pointer'
                : ''
            }`}
          >
            <User size={13} className="text-amber-600 shrink-0" />
            <span>{sib.fullName}</span>
            <span className="text-[10px] text-slate-400">
              ({circleMap.get(sib.circleId) || sib.gradeLevel || 'طالب'})
            </span>

            {isEditing && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleUnlinkSibling(sib);
                }}
                title={`فك ربط ${sib.fullName}`}
                className="ms-1 w-5 h-5 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-2xs transition-colors cursor-pointer shrink-0"
              >
                <Minus size={12} strokeWidth={3} />
              </button>
            )}
          </div>
        ))}

        {linkedSiblings.length === 0 && (
          <span className="text-xs text-slate-400 font-bold">
            لا يوجد إخوة مرتبطون حالياً
          </span>
        )}

        {isEditing && (
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="px-3 py-2 rounded-xl border border-dashed border-amber-400 bg-white/80 hover:bg-amber-50 text-amber-800 text-xs font-black flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus size={13} />
            <span>إضافة إخوة</span>
          </button>
        )}
      </div>

      {/* نافذة البحث واختيار الطلاب لإضافتهم كإخوة */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-[130] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          dir="rtl"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#0F172A] text-white px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                  <Users size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black">
                    {isConfirmingAdd
                      ? 'تأكيد إضافة الإخوة'
                      : `إضافة إخوة للطالب: ${student.fullName}`}
                  </h3>
                  <p className="text-[11px] text-slate-300 font-bold">
                    {isConfirmingAdd
                      ? 'راجع الأسماء المحددة قبل اعتماد الربط'
                      : 'ابحث وحدد الطلاب المطلوب ربطهم كإخوة'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {!isConfirmingAdd ? (
              <div className="p-5 space-y-4">
                <div className="relative">
                  <Search
                    size={15}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث باسم الطالب أو الحلقة..."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl ps-9 pe-3 py-2 text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-[#064E3B]"
                  />
                </div>

                <div className="max-h-64 overflow-y-auto space-y-1.5 border border-slate-100 rounded-xl p-2 bg-slate-50/50">
                  {candidateStudents.map((cand) => {
                    const isChecked = selectedIdsToAdd.includes(cand.id);
                    return (
                      <label
                        key={cand.id}
                        onClick={() => handleToggleSelectCandidate(cand.id)}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                          isChecked
                            ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 font-black'
                            : 'bg-white hover:bg-slate-50 border-slate-200/80 text-slate-800 font-bold'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {}}
                            className="rounded border-slate-300 text-[#064E3B] focus:ring-[#064E3B] cursor-pointer"
                          />
                          <span className="truncate">{cand.fullName}</span>
                        </div>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md shrink-0">
                          {circleMap.get(cand.circleId) || cand.gradeLevel || 'طالب'}
                        </span>
                      </label>
                    );
                  })}

                  {candidateStudents.length === 0 && (
                    <div className="py-8 text-center text-xs font-bold text-slate-400">
                      لا يوجد طلاب مطابقون للبحث
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-xs font-black text-slate-600">
                    تم تحديد: {selectedIdsToAdd.length} طالب
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(false)}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black transition-colors cursor-pointer"
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      disabled={selectedIdsToAdd.length === 0}
                      onClick={() => setIsConfirmingAdd(true)}
                      className="px-4 py-2 rounded-xl bg-[#064E3B] hover:bg-emerald-900 disabled:opacity-50 text-white text-xs font-black transition-colors cursor-pointer"
                    >
                      تم
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-5 space-y-4">
                <p className="text-xs font-black text-slate-700">
                  هل تريد تأكيد إضافة وربط هؤلاء الطلاب كإخوة للطالب (
                  <span className="text-[#064E3B]">{student.fullName}</span>)؟
                </p>

                <div className="max-h-56 overflow-y-auto space-y-2 bg-amber-50/50 border border-amber-200/70 rounded-xl p-3">
                  {selectedCandidateObjects.map((st, idx) => (
                    <div
                      key={st.id}
                      className="bg-white border border-amber-200/80 rounded-xl px-3 py-2 flex items-center justify-between gap-2 shadow-2xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-5 h-5 rounded-md bg-amber-100 text-amber-800 text-[11px] font-black flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="text-xs font-black text-slate-900 truncate">
                          {st.fullName}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md shrink-0">
                        {circleMap.get(st.circleId) || st.gradeLevel || 'طالب'}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-black transition-colors cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsConfirmingAdd(false)}
                    className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black transition-colors cursor-pointer"
                  >
                    تعديل
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmAddSiblings}
                    className="px-4 py-2 rounded-xl bg-[#064E3B] hover:bg-emerald-900 text-white text-xs font-black flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                  >
                    <Check size={14} />
                    <span>نعم، تأكيد الإضافة</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
