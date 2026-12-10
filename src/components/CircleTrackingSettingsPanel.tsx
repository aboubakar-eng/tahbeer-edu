import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Sliders,
  Calendar,
  Layers,
  Award,
  BookOpen,
  Info,
  CheckCircle2,
  RefreshCw,
  Zap,
  Target,
  FileSpreadsheet,
  ChevronLeft,
  ShieldCheck,
  Flame,
  HeartHandshake
} from 'lucide-react';
import { useCircleSettings, DEFAULT_TRACKING_SETTINGS } from '../context/CircleSettingsContext';
import { CircleTracksConfig, TrackDefinition, ReviewTrackType } from '../types';

export const CircleTrackingSettingsPanel: React.FC = () => {
  const {
    settings,
    updateSettings,
    updateTrackConfig,
    toggleTrackingMode,
    setWorkingDays,
    resetToDefaults,
    isSmartMode,
  } = useCircleSettings();

  const [activeTab, setActiveTab] = useState<'general' | 'tracks' | 'preview'>('general');
  const [saveToast, setSaveToast] = useState(false);

  const showSaveSuccess = () => {
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  const handleTrackChange = (
    trackKey: keyof CircleTracksConfig,
    field: keyof TrackDefinition,
    value: any
  ) => {
    updateTrackConfig(trackKey, { [field]: value });
    showSaveSuccess();
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-6 shadow-2xs relative overflow-hidden" dir="rtl">
      {/* Toast Notification */}
      <AnimatePresence>
        {saveToast && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="absolute top-4 left-4 z-20 flex items-center gap-2 bg-emerald-600 text-white text-xs font-black px-3 py-1.5 rounded-xl shadow-md"
          >
            <CheckCircle2 size={16} />
            <span>تم حفظ التغييرات بنجاح</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className={`p-3 rounded-2xl border shadow-2xs transition-colors ${
            isSmartMode
              ? 'bg-gradient-to-br from-indigo-500 to-indigo-600 text-white border-indigo-400'
              : 'bg-slate-100 text-slate-600 border-slate-200'
          }`}>
            <Sparkles size={24} className={isSmartMode ? 'animate-pulse text-amber-300' : ''} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-slate-800">
                إعدادات الرصد القرآني ومسارات الأهداف
              </h3>
              <span className={`inline-flex items-center gap-1.5 text-[11px] font-black px-2.5 py-0.5 rounded-full border ${
                isSmartMode
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}>
                <span className={`w-2 h-2 rounded-full ${isSmartMode ? 'bg-emerald-500 animate-ping' : 'bg-amber-500'}`} />
                {isSmartMode ? 'نظام الرصد الذكي (المتطور)' : 'نظام الرصد الكلاسيكي (اليدوي)'}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-bold mt-0.5">
              غرفة التحكم بآلية الرصد، الحدود الدنيا للحلقة، مسارات الطلاب الثلاثة، والمتوقع الأسبوعي
            </p>
          </div>
        </div>

        {/* Global Toggle Switch Button */}
        <div className="flex items-center gap-3 bg-slate-50 p-1.5 rounded-2xl border border-slate-200">
          <button
            type="button"
            onClick={() => toggleTrackingMode('classic')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
              !isSmartMode
                ? 'bg-white text-slate-800 shadow-sm border border-slate-200/80'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Sliders size={14} />
            <span>كلاسيكي (يدوي)</span>
          </button>
          <button
            type="button"
            onClick={() => toggleTrackingMode('smart')}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition-all flex items-center gap-1.5 cursor-pointer ${
              isSmartMode
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Sparkles size={14} className={isSmartMode ? 'text-amber-300' : ''} />
            <span>ذكي (بالأسطر والمقاطع)</span>
          </button>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className="flex items-center gap-2 pt-4 border-b border-slate-100 mb-5">
        <button
          onClick={() => setActiveTab('general')}
          className={`pb-2.5 px-3 text-xs font-black border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'general'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Sliders size={15} />
          <span>الضبط العام وأيام التسميع</span>
        </button>

        <button
          onClick={() => setActiveTab('tracks')}
          className={`pb-2.5 px-3 text-xs font-black border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'tracks'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Layers size={15} />
          <span>مسارات الحلقة الثلاثة (الحدود الدنيا)</span>
        </button>

        <button
          onClick={() => setActiveTab('preview')}
          className={`pb-2.5 px-3 text-xs font-black border-b-2 transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === 'preview'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Info size={15} />
          <span>دليل الحساب والمعادلات</span>
        </button>
      </div>

      {/* Tab 1: General Settings */}
      {activeTab === 'general' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Working Days per week */}
            <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-800 flex items-center gap-2">
                  <Calendar size={16} className="text-indigo-600" />
                  <span>أيام دوام وتسميع الحلقة بالأسبوع:</span>
                </label>
                <span className="text-xs font-mono font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">
                  {settings.workingDaysPerWeek || 5} أيام
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-bold leading-relaxed">
                يُستخدم هذا الرقم كمعامل ضرب أساسي لحساب «المتوقع الأسبوعي» للطالب ومقارنة إنجازه الفعلي بنسبة مئوية عادلة.
              </p>
              <div className="flex items-center gap-2 pt-2">
                {[3, 4, 5, 6].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => {
                      setWorkingDays(days);
                      showSaveSuccess();
                    }}
                    className={`flex-1 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                      settings.workingDaysPerWeek === days
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {days} أيام
                  </button>
                ))}
              </div>
            </div>

            {/* Cumulative Cap Pages */}
            <div className="bg-slate-50/80 p-4 rounded-xl border border-slate-200/80 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black text-slate-800 flex items-center gap-2">
                  <Target size={16} className="text-indigo-600" />
                  <span>سقف مسار التراكمي قبل الترحيل للمراجعة:</span>
                </label>
                <span className="text-xs font-mono font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">
                  {settings.cumulativeCapPages || 10} أوجه
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-bold leading-relaxed">
                الحد الأقصى لأوجه التراكمي (تثبيت الحفظ الحديث)؛ عند بلوغ هذا السقف يتم إغلاق الدورة وترحيل الأوجه لكتل المراجعة الدورية.
              </p>
              <div className="flex items-center gap-2 pt-2">
                {[5, 10, 15, 20].map((pages) => (
                  <button
                    key={pages}
                    type="button"
                    onClick={() => {
                      updateSettings({ cumulativeCapPages: pages });
                      showSaveSuccess();
                    }}
                    className={`flex-1 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                      (settings.cumulativeCapPages || 10) === pages
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {pages} أوجه
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mode explanation card */}
          <div className="p-4 rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50/70 to-slate-50/70 flex items-start gap-3">
            <Info size={20} className="text-indigo-600 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed text-slate-700 space-y-1 font-bold">
              <span className="font-black text-indigo-900 block text-sm">
                الفرق بين نمطي الرصد:
              </span>
              <p>
                • <strong>الرصد الذكي (Smart):</strong> يحسب المحرك الأسطر والمقاطع تلقائياً، ويعوض البسملة (+2 أسطر)، ويكمل السورة تلقائياً، ويحول كل الإنجاز إلى وحدة أوجه قياسية لنسبة الإنجاز.
              </p>
              <p>
                • <strong>الرصد الكلاسيكي (Classic):</strong> يتيح للمعلم إدخال الأوجه يدوياً دون فرض المحرك الذكي.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: The Three Circle Tracks (Minimum Targets) */}
      {activeTab === 'tracks' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-600 font-bold">
              تحديد الحدود الدنيا الثلاثة للحلقة. يتم توريث هذه القيم تلقائياً لأي طالب يُسند لهذا المسار:
            </p>
            <button
              type="button"
              onClick={() => {
                resetToDefaults();
                showSaveSuccess();
              }}
              className="text-[11px] font-black text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw size={13} />
              <span>استعادة الإعدادات النموذجية</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* 1. Advanced Track */}
            <div className="bg-gradient-to-b from-amber-50/40 to-white border-2 border-amber-200/80 rounded-2xl p-4 shadow-2xs space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between pb-2 border-b border-amber-100">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-amber-500 text-white rounded-xl shadow-2xs">
                    <Flame size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-800">المسار المتقدم</h4>
                    <span className="text-[10px] text-amber-700 font-bold">للطلاب المتفوقين</span>
                  </div>
                </div>
                <span className="text-[10px] font-black bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                  المتميزين
                </span>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-700 block">
                  هدف الحفظ اليومي (بالأسطر):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={settings.circleTracks.advanced.linesPerDay}
                    onChange={(e) =>
                      handleTrackChange('advanced', 'linesPerDay', parseInt(e.target.value) || 30)
                    }
                    className="w-full text-xs font-black px-3 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 outline-none shadow-inner"
                  />
                  <span className="text-xs font-bold text-slate-500 whitespace-nowrap">
                    سطراً ({((settings.circleTracks.advanced.linesPerDay || 30) / 15).toFixed(1)} وجه)
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-700 block">
                  هدف المراجعة اليومي (بالأوجه):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={settings.circleTracks.advanced.reviewPagesPerDay}
                    onChange={(e) =>
                      handleTrackChange('advanced', 'reviewPagesPerDay', parseInt(e.target.value) || 20)
                    }
                    className="w-full text-xs font-black px-3 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 outline-none shadow-inner"
                  />
                  <span className="text-xs font-bold text-slate-500 whitespace-nowrap">
                    وجهاً ({((settings.circleTracks.advanced.reviewPagesPerDay || 20) / 20).toFixed(1)} جزء)
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600 flex justify-between">
                <span>المتوقع الأسبوعي للحفظ:</span>
                <span className="font-black text-indigo-700">
                  {(((settings.circleTracks.advanced.linesPerDay || 30) / 15) * (settings.workingDaysPerWeek || 5)).toFixed(1)} وجه
                </span>
              </div>
            </div>

            {/* 2. General Track */}
            <div className="bg-gradient-to-b from-indigo-50/40 to-white border-2 border-indigo-200/80 rounded-2xl p-4 shadow-2xs space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between pb-2 border-b border-indigo-100">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-2xs">
                    <BookOpen size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-800">المسار العام (الافتراضي)</h4>
                    <span className="text-[10px] text-indigo-700 font-bold">المستوى المتوسط لغالب الطلاب</span>
                  </div>
                </div>
                <span className="text-[10px] font-black bg-indigo-100 text-indigo-800 px-2 py-0.5 rounded-full">
                  الافتراضي
                </span>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-700 block">
                  هدف الحفظ اليومي (بالأسطر):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={settings.circleTracks.general.linesPerDay}
                    onChange={(e) =>
                      handleTrackChange('general', 'linesPerDay', parseInt(e.target.value) || 15)
                    }
                    className="w-full text-xs font-black px-3 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 outline-none shadow-inner"
                  />
                  <span className="text-xs font-bold text-slate-500 whitespace-nowrap">
                    سطراً ({((settings.circleTracks.general.linesPerDay || 15) / 15).toFixed(1)} وجه)
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-700 block">
                  هدف المراجعة اليومي (بالأوجه):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={settings.circleTracks.general.reviewPagesPerDay}
                    onChange={(e) =>
                      handleTrackChange('general', 'reviewPagesPerDay', parseInt(e.target.value) || 10)
                    }
                    className="w-full text-xs font-black px-3 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 outline-none shadow-inner"
                  />
                  <span className="text-xs font-bold text-slate-500 whitespace-nowrap">
                    وجهاً ({((settings.circleTracks.general.reviewPagesPerDay || 10) / 20).toFixed(1)} جزء)
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600 flex justify-between">
                <span>المتوقع الأسبوعي للحفظ:</span>
                <span className="font-black text-indigo-700">
                  {(((settings.circleTracks.general.linesPerDay || 15) / 15) * (settings.workingDaysPerWeek || 5)).toFixed(1)} وجه
                </span>
              </div>
            </div>

            {/* 3. Support Track */}
            <div className="bg-gradient-to-b from-emerald-50/40 to-white border-2 border-emerald-200/80 rounded-2xl p-4 shadow-2xs space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between pb-2 border-b border-emerald-100">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-2xs">
                    <HeartHandshake size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-800">مسار الدعم والتدرج</h4>
                    <span className="text-[10px] text-emerald-700 font-bold">للطلاب الصغار أو المتعثرين</span>
                  </div>
                </div>
                <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                  الرعاية والتمكين
                </span>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-700 block">
                  هدف الحفظ اليومي (بالأسطر):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={settings.circleTracks.support.linesPerDay}
                    onChange={(e) =>
                      handleTrackChange('support', 'linesPerDay', parseInt(e.target.value) || 7)
                    }
                    className="w-full text-xs font-black px-3 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 outline-none shadow-inner"
                  />
                  <span className="text-xs font-bold text-slate-500 whitespace-nowrap">
                    سطراً ({((settings.circleTracks.support.linesPerDay || 7) / 15).toFixed(1)} وجه)
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-700 block">
                  هدف المراجعة اليومي (بالأوجه):
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={settings.circleTracks.support.reviewPagesPerDay}
                    onChange={(e) =>
                      handleTrackChange('support', 'reviewPagesPerDay', parseInt(e.target.value) || 5)
                    }
                    className="w-full text-xs font-black px-3 py-2 bg-white border border-slate-200 rounded-xl focus:border-indigo-500 outline-none shadow-inner"
                  />
                  <span className="text-xs font-bold text-slate-500 whitespace-nowrap">
                    وجهاً ({((settings.circleTracks.support.reviewPagesPerDay || 5) / 20).toFixed(1)} جزء)
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600 flex justify-between">
                <span>المتوقع الأسبوعي للحفظ:</span>
                <span className="font-black text-indigo-700">
                  {(((settings.circleTracks.support.linesPerDay || 7) / 15) * (settings.workingDaysPerWeek || 5)).toFixed(1)} وجه
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Formula & Calculations Guide */}
      {activeTab === 'preview' && (
        <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80 text-xs text-slate-700 font-bold leading-relaxed">
          <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <FileSpreadsheet size={16} className="text-indigo-600" />
            <span>معادلة احتساب المتوقع الأسبوعي ونسبة الإنجاز العادلة</span>
          </h4>
          <p>
            1. <strong>المتوقع الأسبوعي للحفظ (أوجه) =</strong> (أسطر الحفظ اليومية ÷ 15) × عدد أيام التسميع في الأسبوع ({settings.workingDaysPerWeek} أيام).
          </p>
          <p>
            2. <strong>المتوقع الأسبوعي للمراجعة (أوجه) =</strong> أوجه المراجعة اليومية × عدد أيام التسميع في الأسبوع ({settings.workingDaysPerWeek} أيام).
          </p>
          <p>
            3. <strong>الاستقلالية والعدالة:</strong> عند اختيار «مسار مخصص» لطالب معين، يتم استخدام أرقامه الفردية، فلا يُظلم الطالب الضعيف وتظهر نسبته الحقيقية بحسب مقداره، ولا يُقصر الطالب المتميز عن بلوغ قمته.
          </p>
        </div>
      )}
    </div>
  );
};
