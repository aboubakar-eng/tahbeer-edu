import React, { useState } from "react";
import {
  XCircle
} from "lucide-react";
import { motion } from "motion/react";
import {
  Student, Teacher, Circle
} from "../../../types";

export function ManageCircleModal({
  circle,
  teachers,
  students,
  circles,
  onClose,
  onSave,
}: {
  circle: Circle;
  teachers: Teacher[];
  students: Student[];
  circles: Circle[];
  onClose: () => void;
  onSave: (teacherId: string | undefined, studentIds: string[]) => void;
}) {
  const [selectedTeacherId, setSelectedTeacherId] = useState(circle.teacherId || "");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>(
    students.filter((s) => s.circleId === circle.id).map((s) => s.id)
  );
  const [search, setSearch] = useState("");
  const [filterCircle, setFilterCircle] = useState("all");

  const filteredStudents = students.filter((s) => {
    const matchesSearch = s.fullName.toLowerCase().includes(search.toLowerCase());
    if (filterCircle === "all") return matchesSearch;
    if (filterCircle === "unassigned") return matchesSearch && !s.circleId;
    if (filterCircle === "current") return matchesSearch && s.circleId === circle.id;
    return matchesSearch && s.circleId === filterCircle;
  });

  const toggleStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((sId) => sId !== id) : [...prev, id]
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]"
      >
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/60">
          <div>
            <h3 className="text-base font-extrabold text-slate-800">
              إدارة أعضاء الحلقة: {circle.name}
            </h3>
            <p className="text-xs text-slate-400 font-medium mt-0.5">
              تعيين المعلم المسؤول وتحديد الطلاب المنضمين للحلقة
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-slate-200/60 rounded-lg text-slate-400 hover:text-slate-600 transition-all cursor-pointer"
          >
            <XCircle size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-2">
              المعلم المسؤول عن الحلقة
            </label>
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="form-input w-full px-3 py-2.5 border border-slate-200 rounded-xl focus:border-indigo-500 font-bold text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500/10 transition-all bg-white text-right"
            >
              <option value="">-- بدون معلم محدد --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName} ({t.phone || "بدون هاتف"})
                </option>
              ))}
            </select>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-3">
              <div>
                <label className="block text-xs font-extrabold text-slate-700">
                  الطلاب المنضمون ({selectedStudentIds.length} طالب)
                </label>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  placeholder="بحث عن طالب..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="form-input px-3 py-1.5 border border-slate-200 rounded-lg text-xs"
                />
                <select
                  value={filterCircle}
                  onChange={(e) => setFilterCircle(e.target.value)}
                  className="form-input px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs"
                >
                  <option value="all">كل الطلاب</option>
                  <option value="current">طلاب هذه الحلقة فقط</option>
                  <option value="unassigned">طلاب بدون حلقة</option>
                </select>
              </div>
            </div>

            <div className="border border-slate-100 rounded-xl divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {filteredStudents.length === 0 ? (
                <p className="text-center py-6 text-xs text-slate-400 font-bold">لا يوجد طلاب يطابقون البحث</p>
              ) : (
                filteredStudents.map((s) => {
                  const isSelected = selectedStudentIds.includes(s.id);
                  const currentCircle = circles.find((c) => c.id === s.circleId);
                  return (
                    <div
                      key={s.id}
                      onClick={() => toggleStudent(s.id)}
                      className={`flex items-center justify-between p-3 cursor-pointer transition-colors ${
                        isSelected ? "bg-indigo-50/60" : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                          className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 pointer-events-none"
                        />
                        <div>
                          <p className="text-xs font-bold text-slate-800">{s.fullName}</p>
                          <p className="text-[10px] text-slate-400">
                            {currentCircle ? `الحلقة الحالية: ${currentCircle.name}` : "غير مسجل بحلقة"}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-slate-400">{s.gradeLevel || ""}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 p-4 border-t border-slate-100 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs transition-colors cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={() => onSave(selectedTeacherId || undefined, selectedStudentIds)}
            className="px-5 py-2 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 font-bold text-xs shadow-xs transition-all cursor-pointer"
          >
            حفظ التغييرات
          </button>
        </div>
      </motion.div>
    </div>
  );
}
