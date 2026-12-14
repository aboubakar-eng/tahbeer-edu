import React, { useState } from 'react';
import { motion } from 'motion/react';
import { XCircle, User, Compass, Sparkles } from 'lucide-react';
import { Student, StudentModalProps, TrackTier, StudentSmartPlan } from '../types';
import { FormField } from './FormField';
import { useCircleSettings } from '../context/CircleSettingsContext';
import { StudentSmartSetup } from './StudentSmartSetup';
import { hasConfiguredSmartPlan, resolveStudentSmartPlan } from "../core/engines/quran";
import { UnconfiguredCurriculumCard } from "../features/students/components/UnconfiguredCurriculumCard";

export const StudentModal: React.FC<StudentModalProps> = ({ student, circles = [], onClose, onSave }) => {
  const { settings: circleSettings } = useCircleSettings();

  const [activeTab, setActiveTab] = useState<'profile' | 'curriculum'>('profile');
  const [isCreatingCurriculum, setIsCreatingCurriculum] = useState<boolean>(() =>
    Boolean(student && hasConfiguredSmartPlan(student))
  );

  const todayIso = new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState<Partial<Student>>(
    student || {
      fullName: "",
      age: 0,
      gradeLevel: "",
      language: "العربية",
      nationality: "",
      idNumber: "",
      phone: "",
      guardianName: "",
      guardianPhone: "",
      guardianRelation: "",
      emergencyPhone: "",
      emergencyRelation: "",
      joinCircleDate: todayIso,
      receiveMessages: student?.receiveMessages ?? true,
      guardianReceiveMessages: student?.guardianReceiveMessages ?? true,
      smartPlan: undefined,
    },
  );

  const smartPlan: StudentSmartPlan = formData.smartPlan || resolveStudentSmartPlan(null, circleSettings);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = { ...formData } as Student;
    if (student && student.circleId !== updated.circleId && updated.smartPlan) {
      if (
        updated.smartPlan.assignedTrack &&
        updated.smartPlan.assignedTrack !== 'none' &&
        updated.smartPlan.assignedTrack !== 'custom'
      ) {
        updated.smartPlan = {
          ...updated.smartPlan,
          assignedTrack: 'none',
          assignedTrackName: undefined,
          customTarget: {
            isCustom: true,
            targetLinesPerDay: updated.smartPlan.targetLinesPerDay || 15,
          },
        };
      }
    }
    if (
      student &&
      student.circleId === updated.circleId &&
      updated.joinCircleDate &&
      Array.isArray(updated.circleHistory) &&
      updated.circleHistory.length === 1 &&
      !updated.circleHistory[0].endDate
    ) {
      updated.circleHistory = [
        {
          ...updated.circleHistory[0],
          startDate: updated.joinCircleDate,
        },
      ];
    }
    onSave(updated);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative z-10 w-full max-w-3xl overflow-y-auto max-h-[88vh] rounded-2xl bg-white shadow-xl border border-slate-100 flex flex-col"
      >
        {/* Modal Top Bar */}
        <div className="border-b border-slate-100 bg-slate-50/80 px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
              <User size={16} />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-800">
                {student ? "ملف وتعديل بيانات الطالب" : "إضافة طالب جديد"}
              </h2>
              {formData.fullName && (
                <p className="text-[11px] text-slate-400 font-bold truncate max-w-xs">
                  {formData.fullName}
                </p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <XCircle size={20} />
          </button>
        </div>

        {/* Tab Switcher: [ البيانات الأساسية | إعداد المقررات ] */}
        <div className="flex items-center border-b border-slate-100 bg-white px-5 pt-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-2 pb-2.5 px-3 text-xs font-black border-b-2 transition-all cursor-pointer ${
              activeTab === 'profile'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <User size={15} />
            <span>البيانات الأساسية والتواصل</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('curriculum')}
            className={`flex items-center gap-2 pb-2.5 px-3 text-xs font-black border-b-2 transition-all cursor-pointer relative ${
              activeTab === 'curriculum'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Compass size={15} />
            <span>إعداد المقررات (الرصد الذكي)</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto flex-1">
          {activeTab === 'profile' ? (
            <div className="grid grid-cols-1 gap-5">
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold text-indigo-600">
                  <div className="h-1 w-3.5 rounded-full bg-indigo-600" />
                  البيانات الشخصية
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                  <FormField label="الاسم الكامل" required>
                    <input
                      required
                      className="form-input text-xs py-2"
                      value={formData.fullName}
                      onChange={(e) =>
                        setFormData({ ...formData, fullName: e.target.value })
                      }
                    />
                  </FormField>
                  <FormField label="العمر">
                    <input
                      type="number"
                      className="form-input text-xs py-2"
                      value={formData.age || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          age: parseInt(e.target.value) || 0,
                        })
                      }
                    />
                  </FormField>
                  <FormField label="السنة الدراسية">
                    <select
                      className="form-input text-xs py-2"
                      value={formData.gradeLevel}
                      onChange={(e) =>
                        setFormData({ ...formData, gradeLevel: e.target.value })
                      }
                    >
                      <option value="">اختر السنة</option>
                      <option value="تمهيدي">تمهيدي</option>
                      <option value="الابتدائية">الابتدائية</option>
                      <option value="المتوسطة">المتوسطة</option>
                      <option value="الثانوية">الثانوية</option>
                      <option value="الجامعية">الجامعية</option>
                    </select>
                  </FormField>
                  <FormField label="الجنسية">
                    <input
                      className="form-input text-xs py-2"
                      value={formData.nationality}
                      onChange={(e) =>
                        setFormData({ ...formData, nationality: e.target.value })
                      }
                    />
                  </FormField>
                  <FormField label="رقم الهوية / الجواز" required>
                    <input
                      required
                      className="form-input text-xs py-2"
                      value={formData.idNumber}
                      onChange={(e) =>
                        setFormData({ ...formData, idNumber: e.target.value })
                      }
                    />
                  </FormField>
                  <FormField label="اللغة المفضلة">
                    <select
                      className="form-input text-xs py-2"
                      value={formData.language}
                      onChange={(e) =>
                        setFormData({ ...formData, language: e.target.value })
                      }
                    >
                      <option value="العربية">العربية</option>
                      <option value="الإنجليزية">الإنجليزية</option>
                    </select>
                  </FormField>
                </div>
              </div>

              {/* Contact Section */}
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold text-indigo-600 border-t border-slate-100 pt-4">
                  <div className="h-1 w-3.5 rounded-full bg-indigo-600" />
                  بيانات التواصل والطوارئ
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
                  <FormField label="رقم هاتف الطالب">
                    <input
                      className="form-input text-xs py-2 text-left"
                      dir="ltr"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                    />
                  </FormField>
                  <FormField label="اسم ولي الأمر" required>
                    <input
                      required
                      className="form-input text-xs py-2"
                      value={formData.guardianName}
                      onChange={(e) =>
                        setFormData({ ...formData, guardianName: e.target.value })
                      }
                    />
                  </FormField>
                  <FormField label="رقم ولي الأمر" required>
                    <input
                      required
                      className="form-input text-xs py-2 text-left"
                      dir="ltr"
                      value={formData.guardianPhone}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          guardianPhone: e.target.value,
                        })
                      }
                    />
                  </FormField>
                  <FormField label="صلة القرابة">
                    <input
                      className="form-input text-xs py-2"
                      value={formData.guardianRelation}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          guardianRelation: e.target.value,
                        })
                      }
                    />
                  </FormField>
                  <FormField label="رقم هاتف الطوارئ">
                    <input
                      className="form-input text-xs py-2 text-left"
                      dir="ltr"
                      value={formData.emergencyPhone}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          emergencyPhone: e.target.value,
                        })
                      }
                    />
                  </FormField>
                  <FormField label="صلة قرابة الطوارئ">
                    <input
                      className="form-input text-xs py-2"
                      value={formData.emergencyRelation}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          emergencyRelation: e.target.value,
                        })
                      }
                    />
                  </FormField>
                </div>
              </div>

              {/* Circle & Join Date Section */}
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold text-indigo-600 border-t border-slate-100 pt-4">
                  <div className="h-1 w-3.5 rounded-full bg-indigo-600" />
                  الحلقة وتاريخ الانضمام
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {circles.length > 0 && (
                    <FormField label="الحلقة المسجل بها">
                      <select
                        className="form-input text-xs py-2"
                        value={formData.circleId || ""}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            circleId: e.target.value || undefined,
                          })
                        }
                      >
                        <option value="">بدون حلقة</option>
                        {circles.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </FormField>
                  )}
                  <FormField label="تاريخ الانضمام للحلقة">
                    <input
                      type="date"
                      className="form-input text-xs py-2 font-mono tabular-nums"
                      value={formData.joinCircleDate || ""}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          joinCircleDate: e.target.value || undefined,
                        })
                      }
                    />
                  </FormField>
                </div>

                {Array.isArray(student?.circleHistory) && student.circleHistory.length > 0 && (
                  <div className="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3">
                    <div className="text-[11px] font-extrabold text-slate-700 mb-2">
                      سجل الانتقالات بين الحلقات
                    </div>
                    <div className="space-y-1.5">
                      {student.circleHistory.map((entry) => {
                        const cName =
                          entry.circleName ||
                          circles.find((c) => c.id === entry.circleId)?.name ||
                          entry.circleId;
                        return (
                          <div
                            key={entry.id}
                            className="flex items-center justify-between text-[11px] bg-white rounded-lg border border-slate-200/70 px-2.5 py-1.5"
                          >
                            <span className="font-bold text-slate-800">{cName}</span>
                            <span className="font-mono tabular-nums text-slate-500">
                              {entry.startDate} ← {entry.endDate || 'الحالية'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Message Settings */}
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-xs font-extrabold text-indigo-600 border-t border-slate-100 pt-4">
                  <div className="h-1 w-3.5 rounded-full bg-indigo-600" />
                  إعدادات الرسائل النصية
                </h3>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:gap-4">
                  <label className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 text-xs font-bold text-slate-700 cursor-pointer hover:bg-slate-100/80 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.receiveMessages}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          receiveMessages: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    استلام رسائل واتساب (الطالب)
                  </label>
                  <label className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 text-xs font-bold text-slate-700 cursor-pointer hover:bg-slate-100/80 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.guardianReceiveMessages}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          guardianReceiveMessages: e.target.checked,
                        })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    استلام رسائل واتساب (ولي الأمر)
                  </label>
                </div>
              </div>
            </div>
          ) : !isCreatingCurriculum ? (
            <UnconfiguredCurriculumCard
              studentName={formData.fullName?.trim() || 'الطالب الجديد'}
              onCreate={() => {
                setIsCreatingCurriculum(true);
                setFormData((prev) => ({
                  ...prev,
                  smartPlan: {
                    ...resolveStudentSmartPlan(null, circleSettings),
                    isConfigured: true,
                  },
                }));
              }}
            />
          ) : (
            <StudentSmartSetup
              key={student?.id || 'new-student'}
              studentId={student?.id || 'new-student'}
              plan={smartPlan}
              onChange={(updatedPlan) =>
                setFormData((prev) => ({
                  ...prev,
                  smartPlan: {
                    ...updatedPlan,
                    isConfigured: true,
                  },
                }))
              }
              circleId={formData.circleId}
              studentName={formData.fullName}
              hideSaveButton={true}
            />
          )}

          <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] text-slate-400 font-bold">
              {activeTab === 'profile' ? 'الخطوة 1 من 2: البيانات الشخصية' : 'الخطوة 2 من 2: إعداد المقررات القرآنية'}
            </span>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-1.5 font-extrabold text-xs text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                إلغاء
              </button>
              {activeTab === 'profile' ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('curriculum')}
                  className="px-5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black text-xs rounded-lg transition-colors cursor-pointer"
                >
                  التالي: إعداد المقررات ➔
                </button>
              ) : null}
              <button
                type="submit"
                className="px-5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs rounded-lg shadow-2xs transition-colors cursor-pointer"
              >
                حفظ بيانات الطالب
              </button>
            </div>
          </div>
        </form>
      </motion.div>
    </div>
  );
};
