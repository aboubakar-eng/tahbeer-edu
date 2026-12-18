import React from 'react';
import {
  Archive,
  Calendar,
  Cloud,
  CloudDownload,
  CloudOff,
  CloudUpload,
  FileSpreadsheet,
  Loader2,
  Menu,
  Plus,
  Zap,
  ZapOff,
} from 'lucide-react';
import { AcademicCycle, Circle, CycleWeek, Teacher } from '../../types';
import { CLOUD_SYNC_ENABLED } from '../../config';
import { getActiveCycleWeekNumber } from '../../core/engines/calendar';
import { NetworkStatusWidget } from '../../components/NetworkStatusWidget';
import { BellNotificationsSystem } from '../../components/BellNotificationsSystem';
import { PeriodSelect } from '../../components/PeriodSelect';
import { VIEWS_INFO } from '../../config/navigation';
import { ActiveUser, AppViewId } from '../types';

export interface AppHeaderProps {
  hideOnMobile: boolean;
  currentView: AppViewId;
  selectedCircle: Circle | null;
  activeUser: ActiveUser | null;
  teachers: Teacher[];
  systemHijriDate: any;
  academicMonthStartDate?: string;
  activeTrackingYear: number;
  activeTrackingMonth: number;
  globalPeriodFilter: string;
  setGlobalPeriodFilter: (val: string) => void;
  liteMode: boolean;
  toggleLiteMode: () => void;
  syncSuccessMsg: string | null;
  syncError: string | null;
  isPushing: boolean;
  isPulling: boolean;
  onPushToCloud: () => void;
  onPullFromCloud: () => void;
  onOpenMobileMenu: () => void;
  onOpenAddTeacher: () => void;
  onOpenCloseMonth: () => void;
  onOpenAddCircle: () => void;
  onOpenCsvImport: () => void;
  onOpenAddStudent: () => void;
  activeCycle?: AcademicCycle | null;
  activeCycleWeeks?: CycleWeek[];
  isArchiveMode?: boolean;
  onExitArchiveMode?: () => void;
}

export function AppHeader({
  hideOnMobile,
  currentView,
  selectedCircle,
  activeUser,
  teachers,
  systemHijriDate,
  academicMonthStartDate,
  activeTrackingYear,
  activeTrackingMonth,
  globalPeriodFilter,
  setGlobalPeriodFilter,
  liteMode,
  toggleLiteMode,
  syncSuccessMsg,
  syncError,
  isPushing,
  isPulling,
  onPushToCloud,
  onPullFromCloud,
  onOpenMobileMenu,
  onOpenAddTeacher,
  onOpenCloseMonth,
  onOpenAddCircle,
  onOpenCsvImport,
  onOpenAddStudent,
  activeCycle,
  activeCycleWeeks = [],
  isArchiveMode = false,
}: AppHeaderProps) {
  return (
    <header
      className={`${
        hideOnMobile ? 'hidden lg:block' : ''
      } sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 px-3 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] sm:px-5 sm:pb-3.5 sm:pt-[calc(0.875rem+env(safe-area-inset-top,0px))] backdrop-blur-md relative`}
    >
      <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-transparent via-[#D9952C] to-transparent" />

      <div className="flex flex-col gap-3 relative z-10 max-w-7xl mx-auto">
        {/* Row 1: Menu, Title | Network, Bell */}
        <div className="flex items-center justify-between min-w-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={onOpenMobileMenu}
              className="lg:hidden p-1.5 -mr-1 rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors shrink-0"
            >
              <Menu size={24} />
            </button>
            <h1 className="text-lg sm:text-xl font-black text-slate-800 tracking-tight flex items-center gap-2 truncate">
              {selectedCircle && currentView === 'dashboard' ? (
                <div className="flex items-center gap-2 min-w-0 truncate">
                  <span className="text-indigo-600 opacity-60">حلقة:</span>
                  <span className="truncate">{selectedCircle.name}</span>
                  {selectedCircle.period && (
                    <span className="px-2 py-0.5 bg-[#D9952C]/10 text-[#D9952C] border border-[#D9952C]/20 text-[10px] sm:text-xs font-bold rounded-md whitespace-nowrap shrink-0">
                      {selectedCircle.period}
                    </span>
                  )}
                </div>
              ) : currentView === 'dashboard' ? (
                'لوحة التحكم'
              ) : currentView === 'supervisorFollowup' ? (
                'متابعة المشرف'
              ) : currentView === 'communications' ? (
                'مركز الاتصالات'
              ) : currentView === 'attendance' ? (
                'سجل حضور الطلاب'
              ) : currentView === 'absences' ? (
                'الغياب العام'
              ) : currentView === 'studentTracking' || currentView === 'studentTrackingDetail' ? (
                'متابعة الطلبة'
              ) : currentView === 'studentMushaf' ? (
                'مصحف الطالب'
              ) : currentView === 'studentSheets' ? (
                'كشوف الطلاب'
              ) : currentView === 'curriculumSetup' ? (
                'إعداد المقررات'
              ) : currentView === 'circleTracks' ? (
                'مسارات الأهداف'
              ) : currentView === 'manualTracking' ? (
                'المتابعة المتقدمة'
              ) : currentView === 'teacherAttendance' ? (
                'سجل حضور المعلمين'
              ) : currentView === 'teachers' ? (
                'قائمة المعلمين'
              ) : currentView === 'archives' ? (
                'أرشيف الدورات'
              ) : currentView === 'cycles' ? (
                'إدارة الدورات والإجازات'
              ) : currentView === 'statistics' ? (
                'قائمة الإحصاءات'
              ) : currentView === 'settings' ? (
                'إعدادات النظام والنسخ الاحتياطي'
              ) : currentView === 'profile' ? (
                'إعدادات الحساب الشخصي'
              ) : currentView === 'programs' ? (
                'البرامج والنقاط'
              ) : currentView === 'challenges' ? (
                'تحديات المجموعات'
              ) : currentView === 'fees' ? (
                'الرسوم الشهرية'
              ) : currentView === 'expenses' ? (
                'المصروفات'
              ) : currentView === 'dataCorrection' ? (
                'التصحيح اليدوي'
              ) : currentView === 'penalties' ? (
                'إعدادات الخصومات'
              ) : currentView === 'recycleBin' ? (
                'سلة المحذوفات'
              ) : (
                VIEWS_INFO[currentView]?.label || 'قائمة الطلاب'
              )}
            </h1>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {syncSuccessMsg && (
              <div className="hidden md:flex text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg items-center gap-1 shadow-sm border border-emerald-100">
                <Cloud size={14} />
                <span>{syncSuccessMsg}</span>
              </div>
            )}
            {syncError && (
              <div className="hidden md:flex text-xs font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded-lg items-center gap-1 shadow-sm border border-rose-100">
                <span className="text-sm">⚠️</span>
                <span>{syncError}</span>
              </div>
            )}
            {activeUser?.role !== 'teacher' &&
              (CLOUD_SYNC_ENABLED ? (
                <>
                  <button
                    onClick={onPushToCloud}
                    disabled={isArchiveMode || isPushing || isPulling}
                    className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl transition-all shadow-sm border text-xs font-bold ${
                      isArchiveMode || isPushing || isPulling
                        ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-white border-indigo-200 text-indigo-700 hover:bg-indigo-50 hover:shadow'
                    }`}
                    title={isArchiveMode ? 'معطل في وضع استعراض الأرشيف' : 'رفع التعديلات'}
                  >
                    {isPushing ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <CloudUpload size={16} />
                    )}
                    <span className="hidden sm:inline">
                      {isPushing ? 'جارٍ الرفع...' : 'رفع التعديلات ☁️'}
                    </span>
                  </button>

                  <button
                    onClick={onPullFromCloud}
                    disabled={isArchiveMode || isPushing || isPulling}
                    className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-xl transition-all shadow-sm border text-xs font-bold ${
                      isArchiveMode || isPushing || isPulling
                        ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-50 hover:shadow'
                    }`}
                    title={isArchiveMode ? 'معطل في وضع استعراض الأرشيف' : 'مزامنة التحديثات'}
                  >
                    {isPulling ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <CloudDownload size={16} />
                    )}
                    <span className="hidden sm:inline">
                      {isPulling ? 'جارٍ المزامنة...' : 'مزامنة التحديثات 🔄'}
                    </span>
                  </button>
                </>
              ) : (
                <div
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/90 text-slate-400 text-xs font-bold select-none shadow-2xs"
                  title="المزامنة السحابية متوقفة حالياً. الخادم المحلي هو المصدر الوحيد للبيانات."
                >
                  <CloudOff size={15} className="text-slate-400" />
                  <span className="hidden sm:inline text-[11px]">المزامنة السحابية متوقفة</span>
                </div>
              ))}
            <div className="hidden sm:block">
              <NetworkStatusWidget />
            </div>

            <div className="flex items-center justify-center gap-1 sm:gap-2 ml-0 sm:ml-1 shrink-0">
              <button
                onClick={toggleLiteMode}
                className={`p-1.5 sm:p-2 rounded-xl transition-all border ${
                  liteMode
                    ? 'bg-amber-100 text-amber-600 border-amber-200 shadow-sm'
                    : 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100'
                }`}
                title={liteMode ? 'إيقاف الوضع الخفيف' : 'تفعيل الوضع الخفيف'}
              >
                {liteMode ? <ZapOff size={18} /> : <Zap size={18} />}
              </button>
              <BellNotificationsSystem activeUser={activeUser as any} teachers={teachers} />
            </div>
          </div>
        </div>

        {/* Row 2: Date/Week, Period Filter, Actions */}
        <div
          className={`flex items-center justify-between gap-2 min-w-0 flex-wrap sm:flex-nowrap ${
            selectedCircle ? 'sm:mt-0' : ''
          }`}
        >
          {/* Date/Week Badge */}
          <div className="flex-1 min-w-0 flex items-center">
            {(systemHijriDate || activeCycle) && (
              <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 text-slate-700 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold shadow-2xs whitespace-nowrap overflow-hidden max-w-full">
                <Calendar size={14} className="text-amber-600 shrink-0" />
                {systemHijriDate && (
                  <>
                    <span className="truncate">
                      {systemHijriDate.day} {systemHijriDate.monthName}
                    </span>
                    <span className="text-slate-300">•</span>
                  </>
                )}
                {(() => {
                  if (activeCycle) {
                    const now = new Date();
                    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
                    const totalWeeks = activeCycleWeeks.length || 1;
                    const displayWeek = getActiveCycleWeekNumber(todayIso, activeCycle);
                    return (
                      <span className="text-emerald-800 truncate">
                        {activeCycle.name} • أسبوع <span className="font-mono">{displayWeek}</span> من{' '}
                        <span className="font-mono">{totalWeeks}</span>
                      </span>
                    );
                  }
                  return <span className="text-amber-700">لا توجد دورة نشطة</span>;
                })()}
              </div>
            )}
          </div>

          {/* Add Buttons & Period Filter */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 justify-end w-full sm:w-auto mt-2 sm:mt-0">
            <div
              className={`relative shrink-0 w-full sm:w-auto flex-1 sm:flex-none min-w-[130px] ${
                selectedCircle ? 'hidden sm:block' : ''
              }`}
            >
              <PeriodSelect
                value={globalPeriodFilter}
                onChange={(val) => setGlobalPeriodFilter(val)}
                allowAll
                allLabel="كل الفترات"
                showDelete={true}
                className="w-full sm:w-auto bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold rounded-full px-3 py-1.5 outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer shadow-2xs transition-all text-right"
              />
            </div>

            {!isArchiveMode && (currentView !== 'dashboard' || !selectedCircle) && activeUser?.role !== 'teacher' && (
              <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
                {currentView === 'teachers' ? (
                  <button
                    onClick={onOpenAddTeacher}
                    className="bg-indigo-900 hover:bg-indigo-800 text-white shadow-md shadow-indigo-900/20 px-3 py-1.5 text-xs font-bold rounded-full flex items-center justify-center gap-1.5 transition-all w-full sm:w-auto"
                  >
                    <Plus size={14} strokeWidth={3} />
                    <span>إضافة معلم</span>
                  </button>
                ) : currentView === 'dashboard' ? (
                  <>
                    <button
                      onClick={onOpenCloseMonth}
                      className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-2xs px-3 py-1.5 text-xs font-bold rounded-full flex items-center justify-center gap-1.5 transition-all flex-1 sm:flex-none whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Archive size={14} />
                      <span>{activeCycle ? 'إغلاق وأرشفة الدورة' : 'إدارة / إغلاق الدورة'}</span>
                    </button>
                    <button
                      onClick={onOpenAddCircle}
                      className="bg-indigo-900 hover:bg-indigo-800 text-white shadow-md shadow-indigo-900/20 px-3 py-1.5 text-xs font-bold rounded-full flex items-center justify-center gap-1.5 transition-all flex-1 sm:flex-none"
                    >
                      <Plus size={14} strokeWidth={3} />
                      <span>إضافة حلقة</span>
                    </button>
                  </>
                ) : currentView === 'students' || currentView === 'attendance' ? (
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    {currentView === 'students' && (
                      <button
                        onClick={onOpenCsvImport}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 px-3 py-1.5 text-xs font-bold rounded-full flex items-center justify-center gap-1.5 transition-all w-full sm:w-auto cursor-pointer active:scale-95"
                        title="استيراد الطلاب من ملف CSV (اسم الطالب، رقم ولي الأمر)"
                      >
                        <FileSpreadsheet size={14} />
                        <span>استيراد CSV</span>
                      </button>
                    )}
                    <button
                      onClick={onOpenAddStudent}
                      className="bg-indigo-900 hover:bg-indigo-800 text-white shadow-md shadow-indigo-900/20 px-3 py-1.5 text-xs font-bold rounded-full flex items-center justify-center gap-1.5 transition-all w-full sm:w-auto cursor-pointer active:scale-95"
                    >
                      <Plus size={14} strokeWidth={3} />
                      <span>إضافة طالب</span>
                    </button>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
