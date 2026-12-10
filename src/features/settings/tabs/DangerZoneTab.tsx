import React from "react";
import { Trophy, RotateCcw, Trash2 } from "lucide-react";

export interface DangerZoneTabProps {
  backup: any;
}

export function DangerZoneTab({ backup }: DangerZoneTabProps) {
  const {
    setPointsResetScope,
    setSelectedCircleIdsForReset,
    setSelectedStudentIdsForReset,
    setStudentResetCircleFilter,
    setStudentResetSearchQuery,
    setPointsResetConfirmText,
    setShowResetPointsModal,
    setWipeScope,
    setSelectedWipePeriods,
    setSaveAutoBackupBeforeWipe,
    setWipeConfirmText,
    setShowWipeSiteModal,
  } = backup;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 🏆 Reset Student Points & Recitation Tracking Card */}
      <div className="bg-amber-50/70 border border-amber-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4 mb-4 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-100 text-amber-800 rounded-xl border border-amber-200 shadow-2xs">
              <Trophy size={22} className="text-amber-700" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-black text-slate-800">
                  تصفير سجلات الحفظ والتسميع للشهر الحالي
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-200">
                  طالب محدد أو حلقات أو الكل
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-600 font-bold mt-0.5">
                تصفير سجلات الحفظ والمراجعة والتراكمي للشهر الأكاديمي الحالي لطالب معين أو حلقة محددة أو كافة الطلاب دون التأثير على الأرشيف أو الحضور
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setPointsResetScope('all');
              setSelectedCircleIdsForReset([]);
              if (setSelectedStudentIdsForReset) setSelectedStudentIdsForReset([]);
              if (setStudentResetCircleFilter) setStudentResetCircleFilter('all');
              if (setStudentResetSearchQuery) setStudentResetSearchQuery('');
              setPointsResetConfirmText('');
              setShowResetPointsModal(true);
            }}
            className="w-full sm:w-auto px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-black rounded-xl transition-all shadow-sm text-xs flex items-center justify-center gap-2 cursor-pointer active:scale-95"
          >
            <RotateCcw size={15} />
            <span>خيارات تصفير سجلات التسميع 🎯</span>
          </button>
        </div>
      </div>

      {/* 🚨 Comprehensive Site Data Wipe Card (Danger Zone) */}
      <div className="bg-rose-50/85 border-2 border-rose-200 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4 mb-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-24 h-24 border-b border-r border-rose-200/50 rounded-br-3xl pointer-events-none" />
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-rose-100 text-rose-700 rounded-xl border border-rose-200 shadow-2xs">
              <Trash2 size={22} className="text-rose-600" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-black text-rose-950">مسح شامل لجميع بيانات الموقع</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-800 border border-rose-200">
                  منطقة خطر ⚠️
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-rose-800 font-bold mt-0.5 leading-relaxed">
                حذف كافة الطلاب، الحلقات، المعلمين وحساباتهم، الحضور والغياب، الأرشيف، والتقارير بالكامل (أو مسح بيانات فترة محددة فقط) مع حفظ نسخة احتياطية تلقائية قبل المسح
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setWipeScope('all');
              setSelectedWipePeriods([]);
              setSaveAutoBackupBeforeWipe(true);
              setWipeConfirmText('');
              setShowWipeSiteModal(true);
            }}
            className="w-full sm:w-auto px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-xl transition-all shadow-md shadow-rose-200 text-xs flex items-center justify-center gap-2 cursor-pointer active:scale-95 shrink-0"
          >
            <Trash2 size={15} />
            <span>مسح شامل لجميع البيانات 🗑️</span>
          </button>
        </div>
      </div>
    </div>
  );
}
