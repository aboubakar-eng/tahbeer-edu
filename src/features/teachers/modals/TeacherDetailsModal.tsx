import React, { useState } from "react";
import {
  Users, Trash2, CheckCircle, XCircle, Calendar, Clock, UserCheck, UserX, FileText, MessageSquare, ChevronUp, ChevronDown, Save, Plus, Edit2, Timer
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  Teacher, AttendanceStatus
} from "../../../types";
import { DetailItem } from "../../../components/CommonUI";
import { ConfirmDialog } from "../../shared/modals/ConfirmDialog";

export function TeacherDetailsModal({
  teacher,
  records,
  markAttendance,
  onClose,
  onEdit,
  onUpdateTeacher,
  activeTrackingYear,
  activeTrackingMonth,
  activeUserRole,
}: {
  teacher: Teacher;
  records: any[];
  markAttendance: (
    date: string,
    id: string,
    status: AttendanceStatus,
    note?: string,
  ) => void;
  onClose: () => void;
  onEdit: () => void;
  onUpdateTeacher?: (teacher: Teacher) => void;
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  activeUserRole?: string;
}) {
  const [activeTab, setActiveTab] = useState<"info" | "attendance" | "notes">(
    "info",
  );
  const [isCreatingNote, setIsCreatingNote] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(null);
  const [noteToDelete, setNoteToDelete] = useState<string | null>(null);
  const [newNote, setNewNote] = useState({
    title: "",
    description: "",
    pointsDeducted: 0,
    image: "",
    type: "positive" as "positive" | "negative",
    date: new Date().toISOString().split("T")[0],
  });

  const teacherRecords = records
    .filter((r) => r.teacherId === teacher.id)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 30 }}
        className="relative z-10 w-full max-w-2xl bg-white rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col mx-2 sm:mx-auto"
      >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md px-4 sm:px-6 py-3.5 sm:py-4 flex justify-between items-center border-b border-slate-100 shrink-0">
          <div>
            <h2 className="font-extrabold text-slate-800 text-base sm:text-lg">تفاصيل حساب المعلم</h2>
            <p className="text-[11px] text-slate-400 font-mono font-bold">
              معرف: {teacher.id}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer text-slate-400 hover:text-slate-700"
          >
            <XCircle size={22} />
          </button>
        </div>

        <div className="flex border-b border-slate-100 bg-slate-50/70 p-1 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab("info")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 sm:py-3 text-xs sm:text-sm font-extrabold transition-all rounded-xl cursor-pointer ${
              activeTab === "info"
                ? "bg-white text-indigo-700 shadow-2xs border border-indigo-100"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Users size={16} />
            <span>البيانات الأساسية</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("attendance")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 sm:py-3 text-xs sm:text-sm font-extrabold transition-all rounded-xl cursor-pointer ${
              activeTab === "attendance"
                ? "bg-white text-indigo-700 shadow-2xs border border-indigo-100"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <Calendar size={16} />
            <span>سجل الحضور</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 sm:py-3 text-xs sm:text-sm font-extrabold transition-all rounded-xl cursor-pointer ${
              activeTab === "notes"
                ? "bg-white text-indigo-700 shadow-2xs border border-indigo-100"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <MessageSquare size={16} />
            <span>الملاحظات</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 text-right space-y-6">
          {activeTab === "info" && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-right bg-slate-50/80 p-4 sm:p-5 rounded-2xl border border-slate-100">
                <div className="h-16 w-16 sm:h-20 sm:w-20 flex items-center justify-center rounded-2xl bg-indigo-600 text-white font-black text-2xl sm:text-3xl shadow-md shrink-0">
                  {(teacher?.fullName || 'م').charAt(0)}
                </div>
                <div className="flex-1 min-w-0 w-full">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-2">
                    <h3 className="text-lg sm:text-2xl font-extrabold text-slate-900 truncate">
                      {teacher.fullName}
                    </h3>
                    <button
                      type="button"
                      onClick={onEdit}
                      className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-extrabold transition-all cursor-pointer self-center sm:self-auto border border-indigo-100"
                    >
                      تعديل البيانات
                    </button>
                  </div>
                  <div
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${
                      teacher.status === "active"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {teacher.status === "active" ? (
                      <CheckCircle size={14} />
                    ) : (
                      <XCircle size={14} />
                    )}
                    <span>{teacher.status === "active" ? "حساب نشط" : "غير نشط"}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 bg-slate-50/60 rounded-2xl p-4 sm:p-5 border border-slate-100">
                <DetailItem label="التخصص" value={teacher.specialization || "غير محدد"} />
                <DetailItem label="رقم الهوية" value={teacher.idNumber || "غير مدخل"} />
                <DetailItem label="رقم الهاتف" value={teacher.phone || "غير مدخل"} copyable />
                <DetailItem label="الرقم الوظيفي" value={teacher.id} />
                <DetailItem
                  label="تاريخ الانضمام"
                  value={new Date(teacher.registrationDate).toLocaleDateString(
                    "ar-SA-u-ca-islamic-umalqura",
                  )}
                />
              </div>

              {teacher.notes && (
                <div className="space-y-2">
                  <h4 className="font-bold text-xs text-slate-400 uppercase tracking-widest">
                    ملاحظات إضافية
                  </h4>
                  <div className="p-4 bg-slate-50 rounded-xl text-sm text-slate-600 border border-slate-100 leading-relaxed">
                    {teacher.notes}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "attendance" && (
            <div className="space-y-4">
              {teacherRecords.length === 0 ? (
                <div className="py-24 text-center text-slate-400 border-2 border-dashed border-slate-100 rounded-3xl">
                  <FileText className="mx-auto mb-4 opacity-10" size={64} />
                  <p className="font-bold">
                    لا توجد سجلات حضور مسجلة لهذا المعلم{" "}
                  </p>
                  <p className="text-xs">
                    سيتم عرض السجلات هنا فور رصدها في سجل الحضور
                  </p>
                </div>
              ) : (
                <div className="grid gap-3">
                  {teacherRecords.map((record) => (
                    <div
                      key={record.id}
                      className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={`h-10 w-10 flex items-center justify-center rounded-xl text-white ${
                            record.status === "present"
                              ? "bg-emerald-500"
                              : record.status === "late"
                                ? "bg-amber-500"
                                : record.status === "absent"
                                  ? "bg-rose-500"
                                  : "bg-orange-500"
                          }`}
                        >
                          {record.status === "present" ? (
                            <UserCheck size={18} />
                          ) : record.status === "late" ? (
                            <Timer size={18} />
                          ) : record.status === "absent" ? (
                            <UserX size={18} />
                          ) : (
                            <Clock size={18} />
                          )}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 text-sm">
                            {(() => {
                              const [y, m, d] = (record.date || "").split("-");
                              if (!y || !m || !d) return "تاريخ غير معروف";
                              return new Date(
                                Number(y),
                                Number(m) - 1,
                                Number(d),
                              ).toLocaleDateString(
                                "ar-SA-u-ca-islamic-umalqura",
                                {
                                  weekday: "long",
                                  year: "numeric",
                                  month: "long",
                                  day: "numeric",
                                },
                              );
                            })()}
                          </p>
                          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                            {record.status === "present"
                              ? "حاضر"
                              : record.status === "late"
                                ? "متأخر"
                                : record.status === "absent"
                                  ? "غائب"
                                  : "بعذر"}{" "}
                            {record.note && `• ${record.note}`}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === "notes" && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 bg-slate-50 rounded-[32px] border border-slate-100">
                <div className="flex items-center gap-4">
                  <div className="relative h-16 w-16 bg-white rounded-2xl flex items-center justify-center text-slate-400 shadow-sm shrink-0">
                    <MessageSquare size={32} />
                    {teacher.behaviorNotes &&
                      teacher.behaviorNotes.length > 0 && (
                        <div
                          className={`absolute -top-2 -right-2 font-black text-xs px-2 py-1.5 rounded-xl shadow-sm border ${
                            teacher.behaviorNotes.reduce(
                              (sum, count) => sum + count.pointsDeducted,
                              0,
                            ) >= 0
                              ? "bg-emerald-50 text-emerald-600 border-emerald-200"
                              : "bg-rose-50 text-rose-600 border-rose-200"
                          }`}
                        >
                          {teacher.behaviorNotes.reduce(
                            (sum, count) => sum + count.pointsDeducted,
                            0,
                          ) > 0
                            ? "+"
                            : ""}
                          {teacher.behaviorNotes.reduce(
                            (sum, count) => sum + count.pointsDeducted,
                            0,
                          )}
                        </div>
                      )}
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-800">
                      سجل الملاحظات
                    </h3>
                    <p className="text-sm text-slate-500 font-bold">
                      إضافة واستعراض الملاحظات التوجيهية والنقاط
                    </p>
                  </div>
                </div>
                {!isCreatingNote && (
                  <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 flex-wrap sm:flex-nowrap">
                    <button
                      onClick={() => setIsCreatingNote(true)}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-indigo-600 text-white px-5 py-3 rounded-2xl text-sm font-bold shadow-md shadow-indigo-100 hover:bg-indigo-700 active:scale-95 transition-all"
                    >
                      <Plus size={18} />
                      إضافة ملاحظة جديدة
                    </button>
                  </div>
                )}
              </div>

              {isCreatingNote && (
                <div className="bg-white border-2 border-indigo-100 rounded-[2rem] p-6 shadow-lg shadow-indigo-50/50 animate-in slide-in-from-top-4 duration-300">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                        <MessageSquare size={20} />
                      </div>
                      <h4 className="font-black text-slate-800 text-lg">
                        {editingNoteId
                          ? "تعديل الملاحظة"
                          : "إضافة ملاحظة جديدة"}
                      </h4>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="md:col-span-1">
                        <label className="block text-sm font-black text-slate-700 mb-2">
                          عنوان الملاحظة
                        </label>
                        <input
                          type="text"
                          value={newNote.title}
                          onChange={(e) =>
                            setNewNote({ ...newNote, title: e.target.value })
                          }
                          placeholder="مثال: تميز في الحلقة، تأخر مستمر..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-100"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-black text-slate-700 mb-2">
                          التاريخ
                        </label>
                        <input
                          type="date"
                          value={newNote.date?.split("T")[0] || new Date().toISOString().split("T")[0]}
                          onChange={(e) =>
                            setNewNote({ ...newNote, date: e.target.value })
                          }
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-100"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-black text-slate-700 mb-2">
                          نقاط الخصم أو الإضافة
                        </label>
                        <input
                          type="number"
                          value={newNote.pointsDeducted}
                          onChange={(e) =>
                            setNewNote({
                              ...newNote,
                              pointsDeducted: parseInt(e.target.value) || 0,
                            })
                          }
                          placeholder="مثال: -5 (للخصم) أو 10 (للإضافة)"
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-100"
                          dir="ltr"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-black text-slate-700 mb-2">
                        التفاصيل (اختياري)
                      </label>
                      <textarea
                        value={newNote.description}
                        onChange={(e) =>
                          setNewNote({
                            ...newNote,
                            description: e.target.value,
                          })
                        }
                        placeholder="أضف تفاصيل أكثر حول الملاحظة..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-100 h-24 resize-none"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-3 mt-6">
                    <button
                      onClick={() => {
                        setIsCreatingNote(false);
                        setEditingNoteId(null);
                        setNewNote({
                          title: "",
                          description: "",
                          pointsDeducted: 0,
                          image: "",
                          type: "positive",
                        });
                      }}
                      className="px-6 py-3 rounded-xl bg-slate-100 text-slate-600 font-bold hover:bg-slate-200 active:scale-95 transition-all text-sm"
                    >
                      إلغاء
                    </button>
                    <button
                      onClick={() => {
                        if (onUpdateTeacher && newNote.title) {
                          const numericPoints =
                            parseInt(newNote.pointsDeducted as any) || 0;
                          if (editingNoteId) {
                            onUpdateTeacher({
                              ...teacher,
                              behaviorNotes: teacher.behaviorNotes?.map((n) =>
                                n.id === editingNoteId
                                  ? {
                                      ...n,
                                      ...newNote,
                                      pointsDeducted: numericPoints,
                                      date: newNote.date || n.date,
                                    }
                                  : n,
                              ),
                            });
                          } else {
                            const note = {
                              id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).substring(2, 11),
                              ...newNote,
                              pointsDeducted: numericPoints,
                              date: newNote.date || new Date().toISOString(),
                              trackingYear: activeTrackingYear,
                              trackingMonth: activeTrackingMonth,
                            };
                            onUpdateTeacher({
                              ...teacher,
                              behaviorNotes: [
                                note,
                                ...(teacher.behaviorNotes || []),
                              ],
                            });
                          }
                          setIsCreatingNote(false);
                          setEditingNoteId(null);
                          setNewNote({
                            title: "",
                            description: "",
                            pointsDeducted: 0,
                            image: "",
                            type: "positive",
                          });
                        }
                      }}
                      disabled={!newNote.title}
                      className="px-8 py-3 rounded-xl bg-indigo-600 text-white font-bold disabled:opacity-50 hover:bg-indigo-700 shadow-md shadow-indigo-100 active:scale-95 transition-all text-sm flex items-center gap-2"
                    >
                      <Save size={16} />
                      حفظ الملاحظة
                    </button>
                  </div>
                </div>
              )}

              {(!teacher.behaviorNotes || teacher.behaviorNotes.length === 0) &&
              !isCreatingNote ? (
                <div className="py-16 text-center text-slate-400 border-2 border-dashed border-slate-200 rounded-[2rem] bg-slate-50/50">
                  <MessageSquare
                    className="mx-auto mb-4 text-slate-300"
                    size={56}
                  />
                  <p className="font-black text-lg text-slate-500 mb-1">
                    لا يوجد ملاحظات مسجلة
                  </p>
                  <p className="text-sm font-medium">
                    يمكنك إضافة ملاحظات توجيهية للمعلم لتسجيلها.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {teacher.behaviorNotes?.map((note) => {
                    const isExpanded = expandedNoteId === note.id;
                    const isPositive = note.pointsDeducted >= 0;

                    return (
                      <div
                        key={note.id}
                        className="bg-white border-2 border-slate-100 rounded-[2rem] p-6 shadow-sm relative overflow-hidden group hover:border-indigo-100 transition-all"
                      >
                        <div
                          className={`absolute top-0 right-0 w-2 h-full ${isPositive ? "bg-emerald-500" : "bg-rose-500"}`}
                        />

                        <div
                          className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pr-3 cursor-pointer"
                          onClick={() =>
                            setExpandedNoteId(isExpanded ? null : note.id)
                          }
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h4 className="font-black text-slate-800 text-lg">
                                {note.title}
                              </h4>
                              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 bg-slate-100 px-2 py-1 rounded-lg">
                                {new Date(note.date).toLocaleDateString(
                                  "ar-SA-u-ca-islamic-umalqura",
                                )}
                              </span>
                            </div>

                            <p
                              className={`text-sm font-medium text-slate-500 ${!isExpanded ? "line-clamp-2" : ""}`}
                            >
                              {note.description || "لا توجد تفاصيل إضافية."}
                            </p>
                          </div>

                          <div className="flex items-center gap-4 shrink-0">
                            <div
                              className={`flex flex-col items-center justify-center h-16 w-16 rounded-2xl border-2 ${
                                isPositive
                                  ? "border-emerald-100 bg-emerald-50 text-emerald-600"
                                  : "border-rose-100 bg-rose-50 text-rose-600"
                              }`}
                            >
                              <span className="font-black text-xl leading-none">
                                {isPositive ? "+" : ""}
                                {note.pointsDeducted}
                              </span>
                              <span className="text-[10px] font-bold mt-1">
                                نقطة
                              </span>
                            </div>
                            <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all">
                              {isExpanded ? (
                                <ChevronUp size={20} />
                              ) : (
                                <ChevronDown size={20} />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Expanded Actions */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mt-6 pt-6 border-t border-slate-100 flex items-center justify-end gap-3 pr-3"
                            >
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingNoteId(note.id);
                                  setNewNote({
                                    title: note.title,
                                    description: note.description,
                                    pointsDeducted: note.pointsDeducted,
                                    image: note.image,
                                    type: note.type || "positive",
                                    date: note.date?.split("T")[0] || new Date().toISOString().split("T")[0],
                                  });
                                  setIsCreatingNote(true);
                                  setExpandedNoteId(null);
                                }}
                                className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-bold hover:bg-indigo-100 transition-all"
                              >
                                <Edit2 size={14} />
                                تعديل الملاحظة
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setNoteToDelete(note.id);
                                }}
                                className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-600 rounded-xl text-xs font-bold hover:bg-rose-100 transition-all"
                              >
                                <Trash2 size={14} />
                                حذف الملاحظة
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>

      <ConfirmDialog
        isOpen={!!noteToDelete}
        onClose={() => setNoteToDelete(null)}
        onConfirm={() => {
          if (onUpdateTeacher && noteToDelete) {
            onUpdateTeacher({
              ...teacher,
              behaviorNotes: teacher.behaviorNotes?.filter(
                (n) => n.id !== noteToDelete,
              ),
            });
          }
          setNoteToDelete(null);
        }}
        title="تأكيد حذف الملاحظة"
        message="هل أنت متأكد من حذف هذه الملاحظة التوجيهية وتعديلات نقاطها؟"
        confirmText="نعم، احذف الملاحظة"
        type="danger"
      />
    </div>
  );
}
