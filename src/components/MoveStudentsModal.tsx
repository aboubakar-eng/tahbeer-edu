
import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Search, Check } from 'lucide-react';
import { MoveStudentsModalProps } from '../types';
import { PeriodSelect } from './PeriodSelect';

export const MoveStudentsModal: React.FC<MoveStudentsModalProps> = ({
  isOpen,
  onClose,
  search,
  setSearch,
  circleFilter,
  setCircleFilter,
  circles,
  filteredStudents,
  selectedStudents,
  setSelectedStudents,
  handleSelectAll,
  handleSelectStudent,
  targetCircleId,
  setTargetCircleId,
  targetPeriod,
  setTargetPeriod,
  transferDate,
  setTransferDate,
  onConfirm
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 15 }}
            className="bg-white rounded-2xl shadow-xl border border-slate-100 w-full max-w-3xl overflow-hidden flex flex-col max-h-[85vh]"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 bg-slate-50/80">
              <div className="flex flex-col">
                <h2 className="text-base font-extrabold text-slate-800 tracking-tight">
                  نقل الطلاب
                </h2>
                <p className="text-xs text-slate-500 font-bold mt-0.5">
                  اختر الطلاب وحدد الحلقة المراد نقلهم إليها
                </p>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-4 sm:p-5 flex-1 overflow-y-auto bg-slate-50/50">
              <div className="flex flex-col sm:flex-row gap-2.5 mb-4">
                <div className="relative flex-1">
                  <Search
                    size={16}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    placeholder="ابحث بالاسم، السجل المدني، أو الجوال..."
                    className="w-full pl-3 pr-9 py-2 rounded-lg border border-slate-200/80 bg-white text-xs outline-none focus:border-indigo-500 transition-all font-bold"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <select
                  value={circleFilter}
                  onChange={(e) => setCircleFilter(e.target.value)}
                  className="w-full sm:w-56 bg-white border border-slate-200/80 rounded-lg px-3 py-2 text-xs font-bold text-slate-700 outline-none cursor-pointer hover:border-indigo-300 transition-colors"
                >
                  <option value="all">جميع الحلقات</option>
                  <option value="none">غير مسجل بحلقة</option>
                  {circles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-2xs">
                <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/80">
                  <label className="flex items-center gap-2.5 cursor-pointer group">
                    <div className="relative flex items-center justify-center">
                      <input
                        type="checkbox"
                        checked={
                          filteredStudents.length > 0 &&
                          selectedStudents.length === filteredStudents.length
                        }
                        onChange={handleSelectAll}
                        className="peer sr-only"
                      />
                      <div className="w-4 h-4 border border-slate-300 rounded peer-checked:bg-indigo-600 peer-checked:border-indigo-600 transition-colors"></div>
                      <Check
                        size={12}
                        className="absolute text-white opacity-0 peer-checked:opacity-100 transition-opacity"
                      />
                    </div>
                    <span className="font-extrabold text-xs text-slate-600 group-hover:text-indigo-600 transition-colors">
                      تحديد الكل ({filteredStudents.length})
                    </span>
                  </label>
                  <span className="text-[11px] font-extrabold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md">
                    المحدد: {selectedStudents.length}
                  </span>
                </div>

                <div className="max-h-[35vh] overflow-y-auto">
                  {filteredStudents.length > 0 ? (
                    <div className="divide-y divide-slate-100">
                      {filteredStudents.map((student) => (
                        <label
                          key={student.id}
                          className={`flex items-center gap-3 p-3 cursor-pointer transition-colors ${
                            selectedStudents.includes(student.id)
                              ? "bg-indigo-50/50"
                              : "hover:bg-slate-50/80"
                          }`}
                        >
                          <div className="relative flex items-center justify-center">
                            <input
                              type="checkbox"
                              checked={selectedStudents.includes(student.id)}
                              onChange={() => handleSelectStudent(student.id)}
                              className="peer sr-only"
                            />
                            <div className="w-4 h-4 border border-slate-300 rounded peer-checked:bg-indigo-600 peer-checked:border-indigo-600 transition-colors"></div>
                            <Check
                              size={12}
                              className="absolute text-white opacity-0 peer-checked:opacity-100 transition-opacity"
                            />
                          </div>
                          <div className="flex-1">
                            <div className="font-extrabold text-xs text-slate-800">
                              {student.fullName}
                            </div>
                            <div className="text-[10px] text-slate-500 font-bold mt-0.5 flex items-center gap-1.5">
                              <span>{student.idNumber}</span>
                              <span>•</span>
                              <span className="text-indigo-600">
                                {student.circleId
                                  ? circles.find((c: any) => c.id === student.circleId)?.name || "غير معروف"
                                  : "غير مسجل بحلقة"}
                              </span>
                            </div>
                          </div>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <div className="p-6 text-center text-slate-400 text-xs font-bold">
                      لا يوجد طلاب متطابقين مع البحث
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-white flex flex-col sm:flex-row items-center justify-between gap-3 flex-wrap">
              <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto flex-1">
                <div className="w-full sm:w-40">
                  <PeriodSelect
                    value={targetPeriod}
                    onChange={(val) => setTargetPeriod(val)}
                    allowNone
                    noneLabel="بدون فترة"
                    showDelete={false}
                    className="w-full bg-white border border-indigo-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-700 outline-none cursor-pointer focus:border-indigo-500 transition-colors"
                  />
                </div>
                <select
                  value={targetCircleId}
                  onChange={(e) => {
                    const newId = e.target.value;
                    setTargetCircleId(newId);
                    if (newId !== "none" && newId !== "") {
                      const circle = circles.find(c => c.id === newId);
                      if (circle && circle.period) {
                        setTargetPeriod(circle.period);
                      }
                    }
                  }}
                  className="w-full sm:w-52 bg-white border border-indigo-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-700 outline-none cursor-pointer focus:border-indigo-500 transition-colors"
                >
                  <option value="" disabled>
                    اختر الحلقة المراد النقل إليها
                  </option>
                  <option value="none">غير مسجل بحلقة</option>
                  {circles.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                {transferDate !== undefined && setTransferDate && (
                  <div className="flex items-center gap-1.5">
                    <label className="text-[11px] font-bold text-slate-500 whitespace-nowrap">
                      تاريخ النقل:
                    </label>
                    <input
                      type="date"
                      value={transferDate}
                      onChange={(e) => setTransferDate(e.target.value)}
                      className="bg-white border border-indigo-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-indigo-500 font-mono tabular-nums"
                    />
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={onClose}
                  className="flex-1 sm:flex-none px-4 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  onClick={onConfirm}
                  disabled={selectedStudents.length === 0 || !targetCircleId}
                  className="flex-1 sm:flex-none px-5 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-extrabold shadow-2xs hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  حفظ ونقل
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
