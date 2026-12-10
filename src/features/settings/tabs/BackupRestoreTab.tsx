import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Database,
  Users,
  UserCheck,
  BookmarkCheck,
  Calendar,
  Download,
  FileText,
  Upload,
  Plus,
  Copy,
  FileJson,
  Edit,
  Check,
  X,
  Trash2,
  History,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  Layers,
} from "lucide-react";
import { getStoredPeriods } from "../../../components/PeriodSelect";

export interface BackupRestoreTabProps {
  backup: any;
}

export function BackupRestoreTab({ backup }: BackupRestoreTabProps) {
  const {
    activeStats,
    snapshots,
    isDragging,
    importedData,
    setImportedData,
    importedFilename,
    pastedJson,
    setPastedJson,
    isPasting,
    setIsPasting,
    customBackupName,
    setCustomBackupName,
    isCreatingManual,
    setIsCreatingManual,
    editingSnapshotId,
    setEditingSnapshotId,
    editingName,
    setEditingName,
    snapshotPeriodFilter,
    setSnapshotPeriodFilter,
    setShowExportPeriodModal,
    selectedRestorePeriods,
    setSelectedRestorePeriods,
    restoreArchivesOnly,
    setRestoreArchivesOnly,
    fileInputRef,
    filterPayloadByPeriods,
    handleExportHTML,
    handleExportStudentsCSV,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleFileChange,
    handlePasteSubmit,
    confirmRestoreImported,
    confirmRestoreSnapshot,
    confirmDeleteSnapshot,
    handleCreateManualSnapshot,
    handleSaveRenameSnapshot,
    handleDownloadSnapshot,
  } = backup;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Grid: 1- Column Active Stats & Fast Export | 2- File Importer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-stretch">
        
        {/* Active Database Summary */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#1B365D]/5 via-white to-[#D9952C]/2 border border-[#D9952C]/15 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between relative overflow-hidden">
          
          {/* Accent Rosette */}
          <div className="absolute top-0 left-0 w-24 h-24 border-t border-l border-[#D9952C]/10 rounded-tl-2xl pointer-events-none" />
          
          <div className="space-y-3 z-10">
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 bg-indigo-50 text-[#304B68] rounded-xl border border-indigo-100 shadow-2xs">
                <Database size={20} className="text-[#304B68]" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-800">حالة قاعدة البيانات الحالية</h3>
                <p className="text-[11px] sm:text-xs text-slate-500 font-extrabold">البيانات النشطة حالياً عبر النظام</p>
              </div>
            </div>

            <hr className="border-slate-100" />

            {/* Micro Stats Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-white/80 border border-slate-100 rounded-xl p-2.5 flex items-center gap-2 shadow-2xs">
                <Users className="text-indigo-600" size={16} />
                <div>
                  <div className="text-[9px] sm:text-[10px] text-slate-400 font-extrabold">عدد الطلاب</div>
                  <div className="text-sm sm:text-base font-black text-[#1B365D]">{activeStats.students} طالب</div>
                </div>
              </div>

              <div className="bg-white/80 border border-slate-100 rounded-xl p-2.5 flex items-center gap-2 shadow-2xs">
                <UserCheck className="text-[#D9952C]" size={16} />
                <div>
                  <div className="text-[9px] sm:text-[10px] text-slate-400 font-extrabold">عدد المعلمين</div>
                  <div className="text-sm sm:text-base font-black text-[#1B365D]">{activeStats.teachers} معلّم</div>
                </div>
              </div>

              <div className="bg-white/80 border border-slate-100 rounded-xl p-2.5 flex items-center gap-2 shadow-2xs">
                <BookmarkCheck className="text-emerald-600" size={16} />
                <div>
                  <div className="text-[9px] sm:text-[10px] text-slate-400 font-extrabold">عدد الحلقات</div>
                  <div className="text-sm sm:text-base font-black text-[#1B365D]">{activeStats.circles} حلقة</div>
                </div>
              </div>

              <div className="bg-white/80 border border-slate-100 rounded-xl p-2.5 flex items-center gap-2 shadow-2xs">
                <History className="text-pink-600" size={16} />
                <div>
                  <div className="text-[9px] sm:text-[10px] text-slate-400 font-extrabold">الأرشيف الشهري</div>
                  <div className="text-sm sm:text-base font-black text-[#1B365D]">{activeStats.archives} سجل</div>
                </div>
              </div>
            </div>

            <div className="bg-[#FAF6F0] rounded-xl p-3 border border-[#D9952C]/10 text-[11px] sm:text-xs text-[#1B365D] leading-relaxed font-bold shadow-inner">
              📢 يتم تصدير وحفظ كل الطلاب، المعلمين، الحلقات، وسجلات الغياب والتحضير السلوكي في ملف واحد متكامل.
            </div>
          </div>

          <div className="mt-4 sm:mt-5 space-y-2 sm:space-y-2.5 z-10 pt-2 border-t border-slate-100/60">
            <button
              onClick={handleExportHTML}
              className="w-full flex items-center justify-center gap-2 px-5 py-3 sm:py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-xl shadow-lg shadow-emerald-100 transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99] text-xs sm:text-sm"
            >
              <Download size={16} className="animate-pulse" />
              <span>حفظ وتصدير الملف بالبيانات</span>
            </button>

            <button
              onClick={() => setShowExportPeriodModal(true)}
              className="w-full flex items-center justify-center gap-2 px-5 py-2.5 sm:py-3 bg-[#304B68] hover:bg-[#23374A] text-white font-bold rounded-xl shadow-sm transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99] text-xs sm:text-sm"
            >
              <Download size={16} />
              <span>تحميل البيانات كملف (.json)</span>
            </button>

            <button
              onClick={handleExportStudentsCSV}
              className="w-full flex items-center justify-center gap-2 px-5 py-2.5 sm:py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-sm transition-all cursor-pointer hover:scale-[1.01] active:scale-[0.99] text-xs sm:text-sm"
            >
              <FileText size={16} />
              <span>تحميل بيانات الطلاب كملف (.csv)</span>
            </button>

            <button
              onClick={() => setIsCreatingManual(true)}
              className="w-full flex items-center justify-center gap-2 px-5 py-2 sm:py-2.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-600 font-bold rounded-xl transition-all cursor-pointer text-[11px] sm:text-xs shadow-2xs"
            >
              <Plus size={14} />
              <span>أخذ نسخة احتياطية محلية باسم مخصص</span>
            </button>
          </div>
        </div>

        {/* File and Copy/Paste Importer */}
        <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-amber-50 text-[#D9952C] rounded-xl border border-amber-100 shadow-2xs">
                  <Upload size={20} className="text-[#D9952C]" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-800">مستكشف واستعادة البيانات</h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 font-extrabold">تنزيل أو لصق مخزن البيانات الشامل</p>
                </div>
              </div>
              
              <button
                onClick={() => {
                  setIsPasting(!isPasting);
                  setImportedData(null);
                }}
                className="text-[11px] sm:text-xs text-indigo-600 font-bold hover:underline cursor-pointer flex items-center gap-1"
              >
                {isPasting ? (
                  <>
                    <Upload size={14} />
                    <span>تحميل ملف بدلاً من ذلك</span>
                  </>
                ) : (
                  <>
                    <FileText size={14} />
                    <span>لصق كود البيانات مباشرة</span>
                  </>
                )}
              </button>
            </div>

            <hr className="border-slate-100" />

            {!isPasting ? (
              /* Drag and Drop Zone */
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all ${
                  isDragging 
                    ? 'border-[#D9952C] bg-[#FAF6F0]' 
                    : 'border-slate-200 hover:border-[#304B68] hover:bg-slate-50/50'
                }`}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  accept=".json" 
                  className="hidden" 
                />
                
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-slate-50 hover:scale-110 active:scale-95 transition-transform flex items-center justify-center border border-slate-100 text-slate-400 mb-2 shadow-inner">
                  <FileJson size={24} className="text-slate-500 sm:w-[28px] sm:h-[28px]" />
                </div>
                
                <h4 className="text-xs sm:text-sm font-extrabold text-[#1B365D]">اسحب ملف النسخة الاحتياطية (.json) هنا</h4>
                <p className="text-[11px] sm:text-xs text-slate-400 font-bold mt-1">أو اضغط للتصفح من جهازك المكتبي أو المحمول</p>
                
                <span className="inline-block mt-3 sm:mt-4 bg-[#FAF6F0] border border-[#D9952C]/20 text-[9px] sm:text-[10px] rounded-lg px-2 sm:px-3 py-1 text-[#1B365D] font-extrabold">
                  صيغة الملف المدعومة: JSON فقط
                </span>
              </div>
            ) : (
              /* Clipboard Paste Zone */
              <div className="space-y-2 sm:space-y-3">
                <label className="text-[11px] sm:text-xs text-slate-500 font-extrabold block">قم بلصق محتوى ملف النسخ الاحتياطي (برمجة JSON):</label>
                <textarea
                  value={pastedJson}
                  onChange={(e) => setPastedJson(e.target.value)}
                  dir="ltr"
                  placeholder='{ "version": "1.0", "data": { "students": [...], "teachers": [...] } }'
                  className="w-full h-32 sm:h-40 rounded-xl border border-slate-200/90 p-3 sm:p-4 font-mono text-[10px] sm:text-xs focus:ring-4 focus:ring-indigo-100 focus:border-[#304B68] outline-none shadow-inner custom-scrollbar"
                />
                <button
                  type="button"
                  onClick={handlePasteSubmit}
                  className="w-full justify-center flex items-center gap-1.5 sm:gap-2 bg-[#D9952C] hover:bg-[#C28525] text-white font-bold py-2 sm:py-2.5 rounded-xl transition-all cursor-pointer text-[11px] sm:text-xs shadow-sm"
                >
                  <Check size={14} className="sm:w-4 sm:h-4" />
                  <span>تأكيد البيانات الملصقة والتحليل</span>
                </button>
              </div>
            )}
          </div>

          {/* Verification Box - Displays details of imported content BEFORE executing */}
          <AnimatePresence>
            {importedData && (() => {
              const availablePeriods = importedData.availablePeriods || [];
              const isAllRestore = selectedRestorePeriods.includes('all') || selectedRestorePeriods.length === 0;
              const previewData = isAllRestore
                ? importedData
                : filterPayloadByPeriods(importedData, selectedRestorePeriods);
              const previewStudentsCount = (previewData.students || []).length;
              const previewCirclesCount = (previewData.circles || []).length;
              const previewTeachersCount = (previewData.teachers || []).length;
              const previewArchivesCount = (previewData.archives || []).length;

              return (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="mt-4 sm:mt-5 border border-indigo-200/80 bg-indigo-50/65 rounded-2xl p-3 sm:p-4 space-y-3 relative overflow-hidden shadow-inner"
                >
                  <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#D9952C] to-transparent" />

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <CheckCircle className="text-emerald-600 shrink-0" size={16} />
                      <span className="text-[11px] sm:text-xs font-black text-slate-800">
                        تم العثور على ملف صالح: <strong className="text-indigo-600 truncate max-w-[140px] sm:max-w-none inline-block align-bottom">{importedFilename}</strong>
                      </span>
                    </div>
                    <button
                      onClick={() => setImportedData(null)}
                      className="p-1 rounded-md text-slate-400 hover:text-slate-600 cursor-pointer bg-white/50 hover:bg-white transition-colors"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  {/* Option to Restore Archives Only without touching any other active data */}
                  <div
                    onClick={() => setRestoreArchivesOnly(!restoreArchivesOnly)}
                    className={`p-3 rounded-xl border-2 cursor-pointer transition-all flex items-center justify-between gap-2 ${
                      restoreArchivesOnly
                        ? 'border-indigo-600 bg-indigo-50/90 shadow-2xs'
                        : 'border-slate-200 bg-white/95 hover:border-indigo-300'
                    }`}
                  >
                    <div className="text-right">
                      <span className="text-[11px] sm:text-xs font-black text-slate-800 block">
                        استعادة الأرشيف فقط (دون المساس بأي بيانات أخرى)
                      </span>
                      <span className="text-[10px] text-slate-500 font-bold block mt-0.5">
                        يستعيد ويدمج سجلات الأرشيف الشهري ({previewArchivesCount} أرشيف) فقط دون تغيير الطلاب أو الحلقات أو الحضور الحالي
                      </span>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                        restoreArchivesOnly
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {restoreArchivesOnly && <Check size={13} />}
                    </div>
                  </div>

                  {/* Period Scope Selector for Restore */}
                  {availablePeriods.length > 0 && !restoreArchivesOnly && (
                    <div className="bg-white/95 border border-indigo-100 rounded-xl p-2.5 space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-1">
                        <span className="text-[10px] sm:text-[11px] font-black text-slate-700">
                          نطاق الاستعادة (حدد الفترات المراد تحديثها فقط دون المساس بغيرها):
                        </span>
                        {!isAllRestore ? (
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-black">
                            تحديث جزئي آمن ({selectedRestorePeriods.join('، ')})
                          </span>
                        ) : (
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-black">
                            استبدال شامل لكافة الفترات
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedRestorePeriods(['all'])}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition-all cursor-pointer border flex items-center gap-1 ${
                            isAllRestore
                              ? 'bg-[#1B365D] text-white border-[#1B365D] shadow-2xs'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {isAllRestore && <Check size={12} />}
                          <span>كافة الفترات بالملف</span>
                        </button>

                        {availablePeriods.map(p => {
                          const isSelected = !isAllRestore && selectedRestorePeriods.includes(p);
                          return (
                            <button
                              key={p}
                              type="button"
                              onClick={() => {
                                if (isAllRestore) {
                                  setSelectedRestorePeriods([p]);
                                } else if (selectedRestorePeriods.includes(p)) {
                                  const next = selectedRestorePeriods.filter(item => item !== p);
                                  setSelectedRestorePeriods(next.length > 0 ? next : ['all']);
                                } else {
                                  setSelectedRestorePeriods([...selectedRestorePeriods, p]);
                                }
                              }}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-black transition-all cursor-pointer border flex items-center gap-1 ${
                                isSelected
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50 hover:border-emerald-200'
                              }`}
                            >
                              {isSelected && <Check size={12} />}
                              <span>فترة {p} فقط</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="bg-white/90 border border-slate-100 rounded-xl p-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center sm:text-right font-sans shadow-2xs">
                    <div>
                      <span className="text-[9px] sm:text-[10px] text-slate-500 font-extrabold block mb-0.5">طلاب سيتم استيرادهم</span>
                      <strong className="text-xs sm:text-sm font-black text-[#1B365D]">{restoreArchivesOnly ? 0 : previewStudentsCount} طالب</strong>
                    </div>
                    <div>
                      <span className="text-[9px] sm:text-[10px] text-slate-500 font-extrabold block mb-0.5">حلقات مستوردة</span>
                      <strong className="text-xs sm:text-sm font-black text-[#1B365D]">{restoreArchivesOnly ? 0 : previewCirclesCount} حلقة</strong>
                    </div>
                    <div>
                      <span className="text-[9px] sm:text-[10px] text-slate-500 font-extrabold block mb-0.5">معلمين وحساباتهم</span>
                      <strong className="text-xs sm:text-sm font-black text-[#1B365D]">{restoreArchivesOnly ? 0 : previewTeachersCount} معلّم</strong>
                    </div>
                    <div>
                      <span className="text-[9px] sm:text-[10px] text-slate-500 font-extrabold block mb-0.5">سجلات الأرشيف</span>
                      <strong className="text-xs sm:text-sm font-black text-indigo-700">{previewArchivesCount} أرشيف</strong>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 pt-1 sm:pt-1.5">
                    <button
                      onClick={confirmRestoreImported}
                      className="flex-1 overflow-hidden relative shadow bg-gradient-to-r from-[#D9952C] to-amber-500 hover:from-[#C28525] hover:to-amber-600 text-white font-bold py-2 sm:py-2.5 px-3 rounded-xl text-[11px] sm:text-xs cursor-pointer hover:scale-[1.01] active:scale-[0.99] transition-all flex items-center justify-center gap-1.5"
                    >
                      <RefreshCw size={14} className="animate-spin-slow sm:w-4 sm:h-4" />
                      <span>
                        {restoreArchivesOnly
                          ? `استعادة سجل الأرشيف فقط (${previewArchivesCount} أرشيف) الآن`
                          : isAllRestore
                            ? 'تنشيط وتفعيل كافة بيانات الملف الآن'
                            : `تحديث بيانات فترة (${selectedRestorePeriods.join('، ')}) فقط الآن`}
                      </span>
                    </button>
                  </div>

                  <p className="text-[9px] sm:text-[10px] text-emerald-800 font-extrabold text-center block">
                    {restoreArchivesOnly
                      ? '🛡️ سيتم استعادة ودمج سجلات الأرشيف الشهري فقط ولن يتم المساس بأي بيانات حالية في الموقع نهائياً.'
                      : isAllRestore
                        ? '🛡️ سيتم حفظ النسخة الحالية تلقائياً في سجل النسخ الاحتياطية على الخادم قبل الاستبدال.'
                        : `🛡️ سيتم تعديل بيانات (${selectedRestorePeriods.join('، ')}) فقط ولن تتأثر بيانات أي فترة أخرى في الموقع نهائياً.`}
                  </p>
                </motion.div>
              );
            })()}
          </AnimatePresence>
        </div>
      </div>

      {/* Manual Backup Naming Dialog */}
      <AnimatePresence>
        {isCreatingManual && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="p-4 sm:p-5 bg-gradient-to-l from-[#1B365D]/5 to-[#D9952C]/5 border border-[#D9952C]/20 rounded-2xl shadow-2xs"
          >
            <div className="flex items-center justify-between gap-3 mb-2 sm:mb-3">
              <span className="text-xs sm:text-sm font-black text-slate-800">حفظ نسخة احتياطية محلية</span>
              <button 
                onClick={() => setIsCreatingManual(false)} 
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer bg-white/50 hover:bg-white transition-colors"
              >
                <X size={14} className="sm:w-4 sm:h-4" />
              </button>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
              <input 
                type="text"
                value={customBackupName}
                onChange={(e) => setCustomBackupName(e.target.value)}
                placeholder="أدخل اسماً اختيارياً للنسخة (مثال: بداية الفصل الدراسي الأول...)"
                className="flex-1 rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-800 outline-none focus:border-[#D9952C] focus:ring-4 focus:ring-amber-50 shadow-inner"
              />
              <button
                onClick={handleCreateManualSnapshot}
                className="px-5 py-2 sm:py-2.5 bg-[#304B68] text-white font-bold rounded-xl cursor-pointer hover:bg-[#23374A] text-[11px] sm:text-xs shrink-0 shadow-sm"
              >
                حفظ بسجل النسخ
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Snapshot Database History List Section */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-fuchsia-50 text-fuchsia-600 rounded-xl border border-fuchsia-100 shadow-2xs">
              <History size={20} className="text-fuchsia-600" />
            </div>
            <div>
              <div className="flex justify-between items-center w-full"><h3 className="text-sm sm:text-base font-black text-slate-800">سجل وقائمة النسخ الاحتياطية</h3><select value={snapshotPeriodFilter} onChange={e => setSnapshotPeriodFilter(e.target.value)} className="bg-white border border-slate-200 text-xs font-bold rounded-lg px-2 py-1"><option value="all">كافة الفترات</option>{getStoredPeriods().map(p => <option key={p} value={p}>فترة {p}</option>)}</select></div>
              <p className="text-[11px] sm:text-xs text-slate-500 font-extrabold">النسخ المحفوظة على الذاكرة المحلية (من ملفات مستوردة أو لقطات تلقائية)</p>
            </div>
          </div>

          <div className="text-[11px] sm:text-xs bg-slate-50 border border-slate-100 rounded-xl px-3 py-1.5 text-slate-500 font-bold shadow-inner">
            إجمالي النسخ: {snapshots.length} نسخة
          </div>
        </div>

        <hr className="border-slate-100" />

        {snapshots.length === 0 ? (
          <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-2xl">
            <Database className="mx-auto text-slate-300 mb-2 scale-110" size={36} />
            <h4 className="text-sm font-extrabold text-slate-600">لا توجد نسخ احتياطية مسجلة حالياً</h4>
            <p className="text-xs text-slate-400 font-bold mt-1">سيتم ملء السجل تلقائياً بمجرد استيراد ملف جديد أو تفعيل نسخة احتياطية يدوية.</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[500px] overflow-y-auto scrollbar-thin pr-1 lg:pr-2">
            {snapshots.map((snap) => {
              const dateObj = new Date(snap.timestamp);
              const formattedDate = dateObj.toLocaleDateString('ar-SA');
              const formattedTime = dateObj.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });

              const sCount = snap.counts?.students ?? (snap.data?.students || []).length;
              const tCount = snap.counts?.teachers ?? (snap.data?.teachers || []).length;
              const cCount = snap.counts?.circles ?? (snap.data?.circles || []).length;
              const aCount = snap.counts?.archives ?? (snap.data?.archives || []).length;

              return (
                <div 
                  key={snap.id} 
                  className="group bg-slate-50/50 hover:bg-[#FAF6F0]/40 border border-slate-100 hover:border-[#D9952C]/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all hover:shadow-sm"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {editingSnapshotId === snap.id ? (
                        <div className="flex items-center gap-1.5 mt-1">
                          <input 
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="text-sm font-bold text-slate-850 px-2 py-1 border border-[#D9952C] rounded-lg bg-white outline-none w-52 sm:w-80"
                            autoFocus
                          />
                          <button 
                            onClick={() => handleSaveRenameSnapshot(snap.id)}
                            className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                          >
                            <Check size={16} />
                          </button>
                          <button 
                            onClick={() => setEditingSnapshotId(null)}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-sm font-black text-slate-800 break-words line-clamp-2">{snap.name}</h4>
                          <button
                            onClick={() => {
                              setEditingSnapshotId(snap.id);
                              setEditingName(snap.name);
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1 text-slate-450 hover:text-indigo-600 transition-opacity cursor-pointer hidden sm:inline-block"
                            title="تعديل المسمى"
                          >
                            <Edit size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-3 text-[11px] text-slate-450 font-extrabold flex-wrap divide-x divide-slate-200 divide-reverse">
                      <span className="flex items-center gap-1">
                        <Calendar size={12} />
                        <span>{formattedDate} - {formattedTime}</span>
                      </span>
                      <span className="pr-3 flex items-center gap-1 text-slate-500">
                        <strong>{sCount}</strong> طالباً
                      </span>
                      <span className="pr-3 flex items-center gap-1 text-slate-500">
                        <strong>{tCount}</strong> معلماً
                      </span>
                      <span className="pr-3 flex items-center gap-1 text-slate-500">
                        <strong>{cCount}</strong> حلقات
                      </span>
                      <span className="pr-3 flex items-center gap-1 text-indigo-600">
                        <strong>{aCount}</strong> أرشيف
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                    <button
                      onClick={() => confirmRestoreSnapshot(snap)}
                      className="inline-flex items-center gap-1 justify-center rounded-xl bg-indigo-50 hover:bg-[#304B68] text-[#304B68] hover:text-white px-3.5 py-2 text-xs font-bold transition-all cursor-pointer shadow-sm hover:scale-[1.02]"
                      title="استعادة كافة البيانات المحفوظة في هذه النسخة"
                    >
                      <RefreshCw size={14} className="transition-transform group-hover:rotate-180 duration-500" />
                      <span>تنشيط وتفعيل</span>
                    </button>

                    <button
                      onClick={() => handleDownloadSnapshot(snap)}
                      className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all cursor-pointer border border-transparent hover:border-slate-200"
                      title="تحميل كملف مستقل JSON"
                    >
                      <Download size={14} />
                    </button>

                    <button
                      onClick={() => confirmDeleteSnapshot(snap)}
                      className="p-2 text-rose-450 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all cursor-pointer"
                      title="حذف هذه النسخة نهائياً من القائمة"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
