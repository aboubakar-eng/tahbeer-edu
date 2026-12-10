import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Edit,
  Upload,
  Trash2,
  Calendar,
  CalendarDays,
  RefreshCw,
  Check,
  CheckCircle,
  AlertTriangle,
  Sparkles,
  Users,
  UserCheck,
  BookmarkCheck,
  Clock,
  ShieldCheck,
  Cloud,
  Plus,
} from "lucide-react";
import {
  AcademicCycle,
  CycleDurationMethod,
  CycleDurationPreset,
  CycleWeek,
  HolidayEntry,
} from "../../../types";
import {
  ACADEMIC_MONTHS,
  getActiveCycleWeekNumber,
  getCycleActualYear,
  getCycleWeeksCount,
} from "../../../core/engines/calendar";
import { validateAndProcessImageFile } from "../../../utils/imageSecurity";
import { CycleSetupModal } from "../../cycles/CycleSetupModal";
import {
  isWelcomeReturnCelebrationEnabled,
  setWelcomeReturnCelebrationEnabled,
  resetWelcomeReturnCelebrationForAllUsers,
} from "../../../components/WelcomeReturnCelebrationModal";

export interface GeneralIdentityTabProps {
  siteName: string;
  setSiteName: (name: string) => void;
  siteLogo: string;
  setSiteLogo: (logo: string) => void;
  identity: {
    localLandingSettings: any;
    setLocalLandingSettings: React.Dispatch<React.SetStateAction<any>>;
    isLandingSettingsOpen: boolean;
    setIsLandingSettingsOpen: React.Dispatch<React.SetStateAction<boolean>>;
    handleSaveLandingSettings: () => Promise<void>;
    localAcademicStartDate: string;
    setLocalAcademicStartDate: React.Dispatch<React.SetStateAction<string>>;
    localTrackingMonth: number;
    setLocalTrackingMonth: React.Dispatch<React.SetStateAction<number>>;
    localTrackingYear: number;
    setLocalTrackingYear: React.Dispatch<React.SetStateAction<number>>;
    isSavingAcademic: boolean;
    handleSaveAcademicSettings: () => Promise<void>;
    previewWeeks: any[];
    currentActiveWeekPreview: number;
    logoFileInputRef: React.RefObject<HTMLInputElement | null>;
    isUploadingLogo: boolean;
    handleLogoFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
    handleDropLogoFile: (file: File) => Promise<void>;
    handleRemoveLogo: () => void;
  };
  showSuccess: (msg: string) => void;
  showError: (msg: string) => void;
  activeCycle?: AcademicCycle | null;
  activeCycleWeeks?: CycleWeek[];
  holidays?: HolidayEntry[];
  onCreateCycle?: (input: {
    name: string;
    startDate: string;
    durationMethod?: CycleDurationMethod;
    weeksCount?: number;
    durationPreset?: CycleDurationPreset;
    endDate?: string;
    replaceActive?: boolean;
  }) => Promise<{ ok: boolean; error?: string; cycle?: AcademicCycle }>;
  onUpdateCycle?: (
    cycleId: string,
    input: {
      name?: string;
      startDate?: string;
      durationMethod?: CycleDurationMethod;
      weeksCount?: number;
      durationPreset?: CycleDurationPreset;
      endDate?: string;
    },
  ) => Promise<{ ok: boolean; error?: string; cycle?: AcademicCycle }>;
  onOpenCyclesManagement?: () => void;
}

export function GeneralIdentityTab({
  siteName,
  setSiteName,
  siteLogo,
  setSiteLogo,
  identity,
  showSuccess,
  showError,
  activeCycle,
  activeCycleWeeks = [],
  holidays = [],
  onCreateCycle,
  onUpdateCycle,
  onOpenCyclesManagement,
}: GeneralIdentityTabProps) {
  const {
    localLandingSettings,
    setLocalLandingSettings,
    isLandingSettingsOpen,
    setIsLandingSettingsOpen,
    handleSaveLandingSettings,
    localAcademicStartDate,
    setLocalAcademicStartDate,
    localTrackingMonth,
    setLocalTrackingMonth,
    localTrackingYear,
    setLocalTrackingYear,
    isSavingAcademic,
    handleSaveAcademicSettings,
    previewWeeks,
    currentActiveWeekPreview,
    logoFileInputRef,
    isUploadingLogo,
    handleLogoFileUpload,
    handleDropLogoFile,
    handleRemoveLogo,
  } = identity;

  const [cycleModalMode, setCycleModalMode] = useState<"create" | "edit" | null>(null);
  const [cycleFeedback, setCycleFeedback] = useState<string | null>(null);
  const [welcomeCelebrationEnabled, setWelcomeCelebrationEnabledState] = useState<boolean>(() =>
    isWelcomeReturnCelebrationEnabled(),
  );

  const todayIso = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const currentCycleWeekNum = useMemo(() => {
    if (!activeCycle) return 1;
    return getActiveCycleWeekNumber(todayIso, activeCycle, holidays);
  }, [activeCycle, todayIso, holidays]);

  const totalCycleWeeks = activeCycle
    ? activeCycleWeeks.length || getCycleWeeksCount(activeCycle)
    : 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* System Settings & Visual Identity */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row gap-5 lg:gap-8">
          <div className="flex-1 space-y-4">
             <div className="flex items-center gap-2.5">
               <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100 shadow-2xs">
                 <Edit size={20} />
               </div>
               <div>
                 <h3 className="text-base sm:text-lg font-black text-slate-800">إعدادات الهوية والعرض</h3>
                 <p className="text-[11px] sm:text-xs text-slate-500 font-extrabold">تغيير اسم المجمع وشعاره</p>
               </div>
             </div>

             <div className="space-y-3 pt-2">
               <div className="space-y-1.5">
                 <label className="text-xs font-bold text-slate-700">الاسم المخصص للمجمع / الحلقات</label>
                 <input 
                   type="text"
                   value={siteName}
                   onChange={(e) => {
                     setSiteName(e.target.value);
                     localStorage.setItem('sms_site_name', e.target.value);
                   }}
                   className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all shadow-inner"
                   placeholder="مثال: البراء بن مالك القرآني"
                 />
               </div>
               <div className="space-y-2.5 pt-2.5 border-t border-slate-100">
                  <label className="text-xs font-bold text-slate-700 block">شعار المجمع</label>

                  <input 
                    type="file" 
                    ref={logoFileInputRef}
                    accept="image/png, image/jpeg, image/jpg, image/webp, image/svg+xml, image/gif"
                    className="hidden"
                    onChange={handleLogoFileUpload}
                  />

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => logoFileInputRef.current?.click()}
                      disabled={isUploadingLogo}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs font-black transition-all shadow-2xs cursor-pointer border border-indigo-700 active:scale-95 disabled:opacity-50"
                    >
                      <Upload size={15} />
                      <span>{isUploadingLogo ? 'جاري الفحص والرفع...' : 'رفع صورة الشعار من الجهاز'}</span>
                    </button>

                    {siteLogo && (
                      <button
                        type="button"
                        onClick={handleRemoveLogo}
                        className="flex items-center justify-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 px-3 py-2.5 rounded-xl text-xs font-bold transition-all border border-rose-200 cursor-pointer"
                      >
                        <Trash2 size={14} />
                        <span>حذف الشعار</span>
                      </button>
                    )}
                  </div>

                  <div className="space-y-1 pt-1">
                    <span className="text-[10px] text-slate-400 font-bold block">أو أدخل رابط الشعار مباشرة (URL):</span>
                    <input 
                      type="text"
                      value={siteLogo}
                      onChange={(e) => {
                        setSiteLogo(e.target.value);
                        localStorage.setItem('sms_site_logo', e.target.value);
                      }}
                      dir="ltr"
                      className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 font-mono text-[10px] text-slate-800 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all shadow-inner"
                      placeholder="https://example.com/logo.png"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-800 bg-emerald-50/80 p-2.5 rounded-xl border border-emerald-100">
                    <ShieldCheck size={15} className="text-emerald-600 shrink-0" />
                    <span>حماية أمنية: يُسمح برفع الصور فقط (PNG, JPG, WEBP, SVG) ويتم فحصها وتطهيرها تلقائياً بالمتصفح، ويُمنع أي ملف غير صور أو تالف.</span>
                  </div>
                </div>

                {/* Welcome Return Celebration Feature Toggle */}
                <div
                  data-testid="welcome-celebration-settings-section"
                  className="space-y-3 pt-4 border-t border-slate-100"
                >
                  <div className="p-3.5 sm:p-4 rounded-2xl border border-[#C5A46D]/35 bg-[#FAF9F6] flex flex-col gap-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <div className="p-2 rounded-xl bg-[#0F172A] text-[#C5A46D] border border-[#C5A46D]/30 shrink-0 mt-0.5">
                          <Sparkles size={16} />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="text-xs sm:text-sm font-black text-[#0F172A]">
                              شاشة الترحيب الاحتفالية (عوداً حميداً في تحبير)
                            </h4>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${
                                welcomeCelebrationEnabled
                                  ? "bg-emerald-50 text-[#064E3B] border-emerald-200"
                                  : "bg-slate-100 text-slate-500 border-slate-200"
                              }`}
                            >
                              {welcomeCelebrationEnabled ? "مفعّلة" : "متوقفة"}
                            </span>
                          </div>
                          <p className="text-[11px] font-bold text-[#64748B]">
                            إظهار نافذة ترحيب احتفالية متحركة مع اسم المعلم عند أول تسجيل دخول بعد التحديث الجديد.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={welcomeCelebrationEnabled}
                        data-testid="toggle-welcome-celebration-btn"
                        onClick={() => {
                          const next = !welcomeCelebrationEnabled;
                          setWelcomeCelebrationEnabledState(next);
                          setWelcomeReturnCelebrationEnabled(next);
                          showSuccess(
                            next
                              ? "تم تفعيل شاشة الترحيب الاحتفالية (عوداً حميداً في تحبير)."
                              : "تم إيقاف شاشة الترحيب الاحتفالية.",
                          );
                        }}
                        className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer shrink-0 border ${
                          welcomeCelebrationEnabled
                            ? "bg-[#064E3B] hover:bg-emerald-950 text-white border-[#064E3B]"
                            : "bg-white hover:bg-slate-50 text-slate-700 border-slate-300"
                        }`}
                      >
                        <span>{welcomeCelebrationEnabled ? "إيقاف الميزة" : "تشغيل الميزة"}</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
                      <button
                        type="button"
                        data-testid="preview-welcome-celebration-btn"
                        onClick={() => {
                          window.dispatchEvent(new CustomEvent("sms-preview-welcome-celebration"));
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-200 text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <Sparkles size={13} className="text-[#C5A46D]" />
                        <span>معاينة الاحتفالية الآن</span>
                      </button>

                      <button
                        type="button"
                        data-testid="reset-welcome-celebration-btn"
                        onClick={() => {
                          resetWelcomeReturnCelebrationForAllUsers();
                          setWelcomeCelebrationEnabledState(true);
                          setWelcomeReturnCelebrationEnabled(true);
                          showSuccess(
                            "تمت إعادة ضبط شاشة الترحيب لتظهر مجدداً عند تسجيل الدخول القادم.",
                          );
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-[#64748B] hover:text-[#0F172A] border border-slate-200 text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <RefreshCw size={13} />
                        <span>إعادة الإظهار عند الدخول القادم</span>
                      </button>
                    </div>
                  </div>
                </div>
               
               {onCreateCycle ? (
                 <div
                   data-testid="settings-cycles-section"
                   className="space-y-3 pt-4 border-t border-slate-100"
                 >
                   <div className="flex flex-wrap items-center justify-between gap-2">
                     <div className="flex items-center gap-2">
                       <CalendarDays size={17} className="text-[#064E3B] shrink-0" />
                       <h4 className="text-xs sm:text-sm font-black text-[#0F172A]">
                         الدورة الأكاديمية الحالية
                       </h4>
                     </div>
                     {onOpenCyclesManagement && (
                       <button
                         type="button"
                         onClick={onOpenCyclesManagement}
                         className="text-[11px] font-bold text-[#064E3B] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                       >
                         إدارة الدورات والإجازات
                       </button>
                     )}
                   </div>

                   {cycleFeedback && (
                     <div
                       data-testid="cycle-feedback-banner"
                       className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-black text-[#064E3B] flex items-center gap-2"
                     >
                       <CheckCircle size={15} className="shrink-0" />
                       <span>{cycleFeedback}</span>
                     </div>
                   )}

                   {!activeCycle ? (
                     <div
                       data-testid="no-active-cycle-card"
                       className="p-4 sm:p-5 rounded-2xl border border-dashed border-[#C5A46D]/60 bg-[#FAF9F6] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                     >
                       <div className="space-y-1">
                         <p className="text-sm font-black text-[#0F172A]">
                           لا توجد دورة نشطة حالياً
                         </p>
                         <p className="text-xs font-bold text-[#64748B]">
                           أنشئ دورة جديدة وحدد تاريخ بدايتها وعدد أسابيعها لبدء الرصد والإحصاءات.
                         </p>
                       </div>
                       <button
                         type="button"
                         data-testid="settings-create-cycle-btn"
                         onClick={() => setCycleModalMode("create")}
                         className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#064E3B] hover:bg-emerald-950 text-white text-xs font-black transition-colors cursor-pointer whitespace-nowrap shrink-0"
                       >
                         <Plus size={15} />
                         <span>انقر لإنشاء دورة</span>
                       </button>
                     </div>
                   ) : (
                     <div
                       data-testid="active-cycle-settings-card"
                       className="p-4 sm:p-5 rounded-2xl border border-[#064E3B]/25 bg-[#FAF9F6] space-y-4"
                     >
                       <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                         <div className="space-y-1 min-w-0">
                           <div className="flex flex-wrap items-center gap-2">
                             <span className="text-xs font-bold text-[#064E3B]">
                               دورة نشطة حالياً
                             </span>
                             <span className="text-slate-300">•</span>
                             <span className="text-xs font-mono tabular-nums font-bold text-[#64748B]">
                               عام {getCycleActualYear(activeCycle)}
                             </span>
                           </div>
                           <h5 className="text-base font-black text-[#0F172A] truncate">
                             {activeCycle.name}
                           </h5>
                           <p
                             className="text-xs font-mono tabular-nums text-[#64748B] flex flex-wrap items-center gap-2"
                             dir="ltr"
                           >
                             <span>
                               {activeCycle.startDate} — {activeCycle.endDate}
                             </span>
                           </p>
                         </div>

                         <button
                           type="button"
                           data-testid="settings-edit-cycle-btn"
                           onClick={() => setCycleModalMode("edit")}
                           className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-200 text-xs font-black transition-colors cursor-pointer whitespace-nowrap shrink-0"
                         >
                           <Edit size={14} />
                           <span>تعديل الدورة</span>
                         </button>
                       </div>

                       <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200/80">
                         <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                           <span className="block text-[11px] font-bold text-[#64748B]">
                             الأسبوع الحالي الآن
                           </span>
                           <span className="text-sm font-black font-mono tabular-nums text-[#064E3B]">
                             الأسبوع {currentCycleWeekNum} من {totalCycleWeeks}
                           </span>
                         </div>
                         <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                           <span className="block text-[11px] font-bold text-[#64748B]">
                             المدة الإجمالية
                           </span>
                           <span className="text-sm font-black font-mono tabular-nums text-[#0F172A]">
                             {totalCycleWeeks} أسابيع
                           </span>
                         </div>
                         <div className="p-2.5 rounded-xl bg-white border border-slate-200/80">
                           <span className="block text-[11px] font-bold text-[#64748B]">
                             بداية الدورة
                           </span>
                           <span
                             className="text-sm font-black font-mono tabular-nums text-[#0F172A]"
                             dir="ltr"
                           >
                             {activeCycle.startDate}
                           </span>
                         </div>
                       </div>

                       {activeCycleWeeks.length > 0 && (
                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                           {activeCycleWeeks.map((w) => {
                             const isCurrent = w.weekNumber === currentCycleWeekNum;
                             return (
                               <div
                                 key={w.weekNumber}
                                 className={`p-2.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${
                                   isCurrent
                                     ? "bg-emerald-50 border-[#064E3B] font-bold text-[#064E3B]"
                                     : "bg-white border-slate-200 text-[#64748B]"
                                 }`}
                               >
                                 <span className="font-black">
                                   الأسبوع {w.weekNumber} {isCurrent ? "(الحالي)" : ""}
                                 </span>
                                 <span className="font-mono tabular-nums text-[10px]" dir="ltr">
                                   {w.startDate} — {w.endDate}
                                 </span>
                               </div>
                             );
                           })}
                         </div>
                       )}
                     </div>
                   )}

                   <CycleSetupModal
                     isOpen={cycleModalMode !== null}
                     mode={cycleModalMode === "edit" ? "edit" : "create"}
                     initialCycle={activeCycle}
                     holidays={holidays}
                     onClose={() => setCycleModalMode(null)}
                     onCreateCycle={onCreateCycle}
                     onUpdateCycle={onUpdateCycle}
                     onSuccess={(msg) => {
                       setCycleFeedback(msg);
                       showSuccess(msg);
                     }}
                   />
                 </div>
               ) : (
                 <>
                   <div className="space-y-1.5 pt-3 border-t border-slate-100">
                     <label className="text-xs font-bold text-slate-700 block">
                       تاريخ بداية الدورة الفعلية للشهر الحالي
                     </label>
                     <input
                       type="date"
                       value={localAcademicStartDate || ""}
                       onChange={(e) => setLocalAcademicStartDate(e.target.value)}
                       className="w-full sm:w-1/2 rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all shadow-inner"
                     />
                     {previewWeeks.length > 0 && (
                       <div className="mt-3 p-3 bg-slate-50 border border-slate-200/80 rounded-xl space-y-2">
                         <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                           <span className="flex items-center gap-1.5">
                             <Calendar size={14} className="text-indigo-600" />
                             <span>تقسيم الأسابيع المعتمدة للدورة:</span>
                           </span>
                           <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 font-extrabold">
                             الأسبوع الحالي الفعلي: الأسبوع {currentActiveWeekPreview}
                           </span>
                         </div>
                       </div>
                     )}
                   </div>

                   <div className="space-y-1.5 pt-3 border-t border-slate-100">
                     <label className="text-xs font-bold text-slate-700 block">
                       الشهر الأكاديمي الحالي للإحصاءات
                     </label>
                     <div className="flex gap-2 w-full sm:w-1/2">
                       <select
                         value={localTrackingMonth ?? ""}
                         onChange={(e) => setLocalTrackingMonth(parseInt(e.target.value))}
                         className="flex-1 rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all shadow-inner"
                       >
                         {ACADEMIC_MONTHS.map((m, i) => (
                           <option key={i} value={i}>
                             {m}
                           </option>
                         ))}
                       </select>
                       <input
                         type="number"
                         value={localTrackingYear ?? ""}
                         onChange={(e) => setLocalTrackingYear(parseInt(e.target.value))}
                         className="w-20 sm:w-24 rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs text-center font-semibold text-slate-800 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all shadow-inner"
                         placeholder="السنة"
                       />
                     </div>
                   </div>

                   <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mt-3">
                     <div className="flex items-center gap-2 text-[10px] sm:text-[11px] font-bold text-slate-500">
                       <Cloud size={16} className="text-indigo-600 shrink-0" />
                       <span>يتم الحفظ في السيرفر والسحابة فور الضغط على زر الحفظ.</span>
                     </div>
                     <button
                       type="button"
                       onClick={handleSaveAcademicSettings}
                       disabled={isSavingAcademic}
                       className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-black rounded-xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 shrink-0"
                     >
                       <Check size={14} />
                       <span>حفظ تاريخ بداية الدورة والشهر الأكاديمي</span>
                     </button>
                   </div>
                 </>
               )}
               </div>
             </div>
          
          <div 
              onClick={() => logoFileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={async (e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) {
                  await handleDropLogoFile(file);
                }
              }}
              className="w-full sm:w-56 bg-slate-50/80 hover:bg-indigo-50/40 rounded-2xl p-4 border border-dashed border-slate-300 hover:border-indigo-400 flex flex-col items-center justify-center text-center gap-2.5 shadow-inner transition-all cursor-pointer group"
              title="انقر أو اسحب صورة الشعار هنا لرفعها من جهازك"
           >
              <h4 className="text-[10px] text-slate-500 group-hover:text-indigo-600 font-bold uppercase tracking-widest transition-colors">معاينة الشعار</h4>
              <div className="w-20 h-20 bg-white rounded-full shadow-sm flex items-center justify-center border border-slate-200 group-hover:border-indigo-300 overflow-hidden shrink-0 relative transition-all">
                {siteLogo ? (
                  <img src={siteLogo} alt="Preview" className="w-16 h-16 object-contain" />
                ) : (
                  <span className="text-[10px] text-slate-400 font-bold flex flex-col items-center gap-1">
                    <Upload size={18} className="text-slate-400 group-hover:text-indigo-600 transition-colors" />
                    لا يوجد شعار
                  </span>
                )}
              </div>
              <p className="font-extrabold text-[11px] sm:text-xs text-[#1B365D] mt-1 block w-full truncate">{siteName || 'اسم المجمع هنا'}</p>
              <span className="text-[9px] font-bold text-indigo-600 opacity-80 group-hover:opacity-100 transition-opacity">اضغط أو اسحب صورة هنا من الجهاز</span>
           </div>
        </div>
      </div>

      {/* Landing Page Settings */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
        <button 
          onClick={() => setIsLandingSettingsOpen(!isLandingSettingsOpen)}
          className="w-full flex items-center justify-between p-4 sm:p-5 bg-slate-50/50 hover:bg-slate-50 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl border border-amber-100 shadow-2xs">
              <Calendar size={20} />
            </div>
            <div className="text-right">
              <h3 className="text-sm sm:text-base font-black text-slate-800">إعدادات الواجهة الرئيسية (الزوار)</h3>
              <p className="text-[11px] sm:text-xs text-slate-500 font-extrabold">تعديل النصوص والإحصائيات في الصفحة الرئيسية</p>
            </div>
          </div>
          <div className={`p-1.5 rounded-lg transition-transform duration-300 border ${isLandingSettingsOpen ? 'rotate-180 bg-slate-200 border-transparent' : 'bg-white shadow-sm border-slate-200'}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-600"><path d="m6 9 6 6 6-6"/></svg>
          </div>
        </button>

        <AnimatePresence>
          {isLandingSettingsOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="border-t border-slate-200"
            >
              <div className="p-4 sm:p-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
                  {/* Texts */}
                  <div className="space-y-3.5">
                    <h4 className="font-bold text-sm text-slate-700">النصوص التعريفية</h4>
                    
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">عنوان الرؤية</label>
                      <input
                        type="text"
                        value={localLandingSettings.visionTitle || ''}
                        onChange={(e) => setLocalLandingSettings(prev => ({ ...prev, visionTitle: e.target.value }))}
                        className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-50 transition-all shadow-inner"
                        placeholder="رؤيتنا"
                      />
                      <textarea
                        value={localLandingSettings.visionText || ''}
                        onChange={(e) => setLocalLandingSettings(prev => ({ ...prev, visionText: e.target.value }))}
                        className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-medium text-slate-600 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-50 transition-all h-20 resize-none shadow-inner"
                        placeholder="تفاصيل الرؤية..."
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">عنوان من نحن</label>
                      <input
                        type="text"
                        value={localLandingSettings.aboutTitle || ''}
                        onChange={(e) => setLocalLandingSettings(prev => ({ ...prev, aboutTitle: e.target.value }))}
                        className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-50 transition-all shadow-inner"
                        placeholder="من نحن"
                      />
                      <textarea
                        value={localLandingSettings.aboutText || ''}
                        onChange={(e) => setLocalLandingSettings(prev => ({ ...prev, aboutText: e.target.value }))}
                        className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-medium text-slate-600 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-50 transition-all h-20 resize-none shadow-inner"
                        placeholder="تفاصيل من نحن..."
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700">عنوان الموقع</label>
                      <input
                        type="text"
                        value={localLandingSettings.locationTitle || ''}
                        onChange={(e) => setLocalLandingSettings(prev => ({ ...prev, locationTitle: e.target.value }))}
                        className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-50 transition-all shadow-inner"
                        placeholder="موقعنا"
                      />
                      <textarea
                        value={localLandingSettings.locationText || ''}
                        onChange={(e) => setLocalLandingSettings(prev => ({ ...prev, locationText: e.target.value }))}
                        className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-medium text-slate-600 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-50 transition-all h-20 resize-none shadow-inner"
                        placeholder="تفاصيل الموقع..."
                      />
                    </div>
                  </div>

                  {/* Statistics */}
                  <div className="space-y-3.5">
                    <h4 className="font-bold text-sm text-slate-700">إحصائيات المجمع</h4>
                    
                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">عدد الطلاب</label>
                        <input
                          type="text"
                          value={localLandingSettings.stats?.students || ''}
                          onChange={(e) => setLocalLandingSettings(prev => ({ ...prev, stats: { ...prev.stats, students: e.target.value } }))}
                          className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-50 transition-all text-center shadow-inner"
                          placeholder="مثال: 120+"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">عدد الحلقات</label>
                        <input
                          type="text"
                          value={localLandingSettings.stats?.circles || ''}
                          onChange={(e) => setLocalLandingSettings(prev => ({ ...prev, stats: { ...prev.stats, circles: e.target.value } }))}
                          className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-50 transition-all text-center shadow-inner"
                          placeholder="مثال: 12"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">الخاتمين</label>
                        <input
                          type="text"
                          value={localLandingSettings.stats?.graduates || ''}
                          onChange={(e) => setLocalLandingSettings(prev => ({ ...prev, stats: { ...prev.stats, graduates: e.target.value } }))}
                          className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-50 transition-all text-center shadow-inner"
                          placeholder="مثال: 45"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-700">المعلمين</label>
                        <input
                          type="text"
                          value={localLandingSettings.stats?.teachers || ''}
                          onChange={(e) => setLocalLandingSettings(prev => ({ ...prev, stats: { ...prev.stats, teachers: e.target.value } }))}
                          className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-50 transition-all text-center shadow-inner"
                          placeholder="مثال: 15"
                        />
                      </div>
                      <div className="space-y-1 col-span-2">
                        <label className="text-[11px] font-bold text-slate-700">سنوات الخبرة</label>
                        <input
                          type="text"
                          value={localLandingSettings.stats?.experience || ''}
                          onChange={(e) => setLocalLandingSettings(prev => ({ ...prev, stats: { ...prev.stats, experience: e.target.value } }))}
                          className="w-full rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-[11px] sm:text-xs font-semibold text-slate-800 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-50 transition-all text-center shadow-inner"
                          placeholder="مثال: 10"
                        />
                      </div>
                    </div>
                    
                    <div className="pt-4 mt-auto">
                      <button
                        onClick={handleSaveLandingSettings}
                        className="w-full px-4 py-2.5 bg-amber-500 text-white text-xs font-bold rounded-xl shadow-sm hover:bg-amber-600 active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Check size={16} />
                        حفظ إعدادات صفحة البداية
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
