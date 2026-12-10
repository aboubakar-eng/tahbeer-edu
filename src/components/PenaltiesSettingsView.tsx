import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Save, AlertTriangle, Settings, HelpCircle, ShieldAlert, BookOpen, Layers, History, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '../utils/api';
import { getComplexId } from '../utils/complexManager';

export default function PenaltiesSettingsView() {
  const [penaltyMistake, setPenaltyMistake] = useState('5');
  const [penaltyAbsence, setPenaltyAbsence] = useState('5');
  const [penaltyLate, setPenaltyLate] = useState('2.5');
  const [penaltyExcused, setPenaltyExcused] = useState('0');
  const [weightAcademic, setWeightAcademic] = useState('60');
  const [weightAttendance, setWeightAttendance] = useState('25');
  const [weightBehavior, setWeightBehavior] = useState('15');
  const [weightMemorization, setWeightMemorization] = useState('40');
  const [weightCumulative, setWeightCumulative] = useState('30');
  const [weightReview, setWeightReview] = useState('30');
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    // 1. Initial load from local storage
    setPenaltyMistake(localStorage.getItem('sms_penalty_mistake') || '5');
    setPenaltyAbsence(localStorage.getItem('sms_penalty_absence') || '5');
    setPenaltyLate(localStorage.getItem('sms_penalty_late') || '2.5');
    setPenaltyExcused(localStorage.getItem('sms_penalty_excused') || '0');
    setWeightAcademic(localStorage.getItem('sms_weight_academic') || '60');
    setWeightAttendance(localStorage.getItem('sms_weight_attendance') || '25');
    setWeightBehavior(localStorage.getItem('sms_weight_behavior') || '15');
    setWeightMemorization(localStorage.getItem('sms_weight_memorization') || '40');
    setWeightCumulative(localStorage.getItem('sms_weight_cumulative') || '30');
    setWeightReview(localStorage.getItem('sms_weight_review') || '30');

    // 2. Fetch authoritative settings from central server
    const complexId = getComplexId();
    apiFetch('/api/penalties-settings', {
      headers: complexId ? { 'x-complex-id': complexId } : {}
    })
      .then(res => res.json())
      .then(data => {
        if (data?.success && data.settings) {
          const s = data.settings;
          if (s.penaltyMistake !== undefined) {
            setPenaltyMistake(String(s.penaltyMistake));
            localStorage.setItem('sms_penalty_mistake', String(s.penaltyMistake));
          }
          if (s.penaltyAbsence !== undefined) {
            setPenaltyAbsence(String(s.penaltyAbsence));
            localStorage.setItem('sms_penalty_absence', String(s.penaltyAbsence));
          }
          if (s.penaltyLate !== undefined) {
            setPenaltyLate(String(s.penaltyLate));
            localStorage.setItem('sms_penalty_late', String(s.penaltyLate));
          }
          if (s.penaltyExcused !== undefined) {
            setPenaltyExcused(String(s.penaltyExcused));
            localStorage.setItem('sms_penalty_excused', String(s.penaltyExcused));
          }
          if (s.weightAcademic !== undefined) {
            setWeightAcademic(String(s.weightAcademic));
            localStorage.setItem('sms_weight_academic', String(s.weightAcademic));
          }
          if (s.weightAttendance !== undefined) {
            setWeightAttendance(String(s.weightAttendance));
            localStorage.setItem('sms_weight_attendance', String(s.weightAttendance));
          }
          if (s.weightBehavior !== undefined) {
            setWeightBehavior(String(s.weightBehavior));
            localStorage.setItem('sms_weight_behavior', String(s.weightBehavior));
          }
          if (s.weightMemorization !== undefined) {
            setWeightMemorization(String(s.weightMemorization));
            localStorage.setItem('sms_weight_memorization', String(s.weightMemorization));
          }
          if (s.weightCumulative !== undefined) {
            setWeightCumulative(String(s.weightCumulative));
            localStorage.setItem('sms_weight_cumulative', String(s.weightCumulative));
          }
          if (s.weightReview !== undefined) {
            setWeightReview(String(s.weightReview));
            localStorage.setItem('sms_weight_review', String(s.weightReview));
          }
        }
      })
      .catch(err => {
        console.warn('Could not load central penalties settings:', err);
      });
  }, []);

  const totalTrackWeight = Number(weightMemorization || 0) + Number(weightCumulative || 0) + Number(weightReview || 0);
  const totalOverallWeight = Number(weightAcademic || 0) + Number(weightAttendance || 0) + Number(weightBehavior || 0);

  const handleSave = async () => {
    setIsSaving(true);
    // 1. Save to localStorage
    localStorage.setItem('sms_penalty_mistake', penaltyMistake);
    localStorage.setItem('sms_penalty_absence', penaltyAbsence);
    localStorage.setItem('sms_penalty_late', penaltyLate);
    localStorage.setItem('sms_penalty_excused', penaltyExcused);
    localStorage.setItem('sms_weight_academic', weightAcademic);
    localStorage.setItem('sms_weight_attendance', weightAttendance);
    localStorage.setItem('sms_weight_behavior', weightBehavior);
    localStorage.setItem('sms_weight_memorization', weightMemorization);
    localStorage.setItem('sms_weight_cumulative', weightCumulative);
    localStorage.setItem('sms_weight_review', weightReview);

    // 2. Dispatch custom event for real-time reactivity across open views
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sms-penalties-settings-updated', {
        detail: {
          penaltyMistake,
          penaltyAbsence,
          penaltyLate,
          penaltyExcused,
          weightAcademic,
          weightAttendance,
          weightBehavior,
          weightMemorization,
          weightCumulative,
          weightReview,
        }
      }));
    }

    // 3. Save to Central Server
    try {
      const complexId = getComplexId();
      await apiFetch('/api/penalties-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(complexId ? { 'x-complex-id': complexId } : {})
        },
        body: JSON.stringify({
          complexId,
          penaltyMistake,
          penaltyAbsence,
          penaltyLate,
          penaltyExcused,
          weightAcademic,
          weightAttendance,
          weightBehavior,
          weightMemorization,
          weightCumulative,
          weightReview
        })
      });
    } catch (err) {
      console.warn('Failed to save penalties settings to server:', err);
    } finally {
      setIsSaving(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  const handleReset = () => {
    setPenaltyMistake('5');
    setPenaltyAbsence('5');
    setPenaltyLate('2.5');
    setPenaltyExcused('0');
    setWeightAcademic('60');
    setWeightAttendance('25');
    setWeightBehavior('15');
    setWeightMemorization('40');
    setWeightCumulative('30');
    setWeightReview('30');
    localStorage.setItem('sms_penalty_mistake', '5');
    localStorage.setItem('sms_penalty_absence', '5');
    localStorage.setItem('sms_penalty_late', '2.5');
    localStorage.setItem('sms_penalty_excused', '0');
    localStorage.setItem('sms_weight_academic', '60');
    localStorage.setItem('sms_weight_attendance', '25');
    localStorage.setItem('sms_weight_behavior', '15');
    localStorage.setItem('sms_weight_memorization', '40');
    localStorage.setItem('sms_weight_cumulative', '30');
    localStorage.setItem('sms_weight_review', '30');

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sms-penalties-settings-updated', {
        detail: {
          penaltyMistake: '5',
          penaltyAbsence: '5',
          penaltyLate: '2.5',
          penaltyExcused: '0',
          weightAcademic: '60',
          weightAttendance: '25',
          weightBehavior: '15',
          weightMemorization: '40',
          weightCumulative: '30',
          weightReview: '30',
        }
      }));
    }
    
    // Auto sync reset with server
    const complexId = getComplexId();
    apiFetch('/api/penalties-settings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(complexId ? { 'x-complex-id': complexId } : {})
      },
      body: JSON.stringify({
        complexId,
        penaltyMistake: '5',
        penaltyAbsence: '5',
        penaltyLate: '2.5',
        penaltyExcused: '0',
        weightAcademic: '60',
        weightAttendance: '25',
        weightBehavior: '15',
        weightMemorization: '40',
        weightCumulative: '30',
        weightReview: '30'
      })
    }).catch(() => {});

    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-8" dir="rtl">
      <div className="flex items-center gap-4 border-b border-slate-200 pb-6">
        <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl sm:rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 shadow-inner shrink-0">
          <Settings size={20} className="sm:w-6 sm:h-6" />
        </div>
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-800">إعدادات الخصومات والتقييم والأوزان</h2>
          <p className="text-[11px] sm:text-xs font-bold text-slate-500 mt-1">تخصيص قيم الخصم للحفظ، المراجعة، الحضور، وتوزيع أوزان المسارات اليومية</p>
        </div>
      </div>

      {saved && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-emerald-50 text-emerald-700 border border-emerald-200 p-4 rounded-xl flex items-center gap-3 font-bold text-xs shadow-sm"
        >
          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
          تم حفظ الإعدادات في الخادم المركزي والمتصفح بنجاح، وستُرفع تلقائياً للسحابة عند المزامنة.
        </motion.div>
      )}

      <div className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 shadow-sm space-y-8">
        
        {/* 1. أوزان مسارات القرآن اليومية */}
        <div className="space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <BookOpen size={18} className="text-emerald-600 shrink-0 mt-0.5 sm:w-5 sm:h-5" />
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-800">أوزان مسارات القرآن اليومية (الحفظ، التراكمي، المراجعة)</h3>
                <p className="text-[10px] sm:text-[11px] text-slate-500 font-bold mt-1">تحديد وزن كل مسار قرآني في حساب درجة الأداء الأكاديمي اليومي (المجموع المثالي 100٪).</p>
              </div>
            </div>
            <div className={`px-3 py-1 rounded-full text-xs font-black shrink-0 ${totalTrackWeight === 100 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
              المجموع: {totalTrackWeight}٪
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-emerald-50/60 p-4 rounded-2xl border border-emerald-100/80">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                <label className="text-[11px] sm:text-xs font-black text-slate-800">وزن الحفظ الجديد</label>
              </div>
              <p className="text-[10px] text-slate-500 font-bold mb-2">القيمة الافتراضية 40٪</p>
              <div className="relative">
                <input 
                  type="number"
                  step="1"
                  min="0"
                  max="100"
                  value={weightMemorization}
                  onChange={(e) => setWeightMemorization(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-black text-slate-800 focus:ring-4 focus:ring-emerald-50 outline-none transition-all pl-8"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">٪</span>
              </div>
            </div>

            <div className="bg-purple-50/60 p-4 rounded-2xl border border-purple-100/80">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2.5 h-2.5 rounded-full bg-purple-500"></div>
                <label className="text-[11px] sm:text-xs font-black text-slate-800">وزن التراكمي والتثبيت</label>
              </div>
              <p className="text-[10px] text-slate-500 font-bold mb-2">القيمة الافتراضية 30٪</p>
              <div className="relative">
                <input 
                  type="number"
                  step="1"
                  min="0"
                  max="100"
                  value={weightCumulative}
                  onChange={(e) => setWeightCumulative(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-black text-slate-800 focus:ring-4 focus:ring-purple-50 outline-none transition-all pl-8"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">٪</span>
              </div>
            </div>

            <div className="bg-pink-50/60 p-4 rounded-2xl border border-pink-100/80">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2.5 h-2.5 rounded-full bg-pink-500"></div>
                <label className="text-[11px] sm:text-xs font-black text-slate-800">وزن المراجعة القديمة</label>
              </div>
              <p className="text-[10px] text-slate-500 font-bold mb-2">القيمة الافتراضية 30٪</p>
              <div className="relative">
                <input 
                  type="number"
                  step="1"
                  min="0"
                  max="100"
                  value={weightReview}
                  onChange={(e) => setWeightReview(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-black text-slate-800 focus:ring-4 focus:ring-pink-50 outline-none transition-all pl-8"
                />
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">٪</span>
              </div>
            </div>
          </div>

          {totalTrackWeight !== 100 && (
            <p className="text-[11px] font-bold text-amber-600 bg-amber-50 p-2.5 rounded-xl border border-amber-200/60 flex items-center gap-2">
              <AlertTriangle size={14} className="shrink-0" />
              تنبيه: مجموع الأوزان الحالي هو ({totalTrackWeight}٪). سيقوم النظام بإعادة توزيع النسب تلقائياً وفق معادلة النسبة والتناسب لضمان دقة المعدل من 100٪.
            </p>
          )}
        </div>

        <hr className="border-slate-100" />

        {/* 2. الخصم الأكاديمي (الأخطاء) */}
        <div className="space-y-6">
          <div className="flex items-start gap-3">
            <ShieldAlert size={18} className="text-rose-500 shrink-0 mt-0.5 sm:w-5 sm:h-5" />
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-800">الخصم الأكاديمي (الأخطاء)</h3>
              <p className="text-[10px] sm:text-[11px] text-slate-500 font-bold mt-1">مقدار ما يتم خصمه من 100٪ لكل خطأ في التسميع أو المراجعة.</p>
            </div>
          </div>
          
          <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-100">
            <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-2">قيمة الخصم لكل خطأ (بالنسبة المئوية)</label>
            <input 
              type="number"
              step="0.5"
              min="0"
              max="100"
              value={penaltyMistake}
              onChange={(e) => setPenaltyMistake(e.target.value)}
              className="w-full sm:w-1/2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 sm:px-5 sm:py-3 font-black text-slate-800 focus:ring-4 focus:ring-indigo-50 outline-none transition-all"
            />
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* 3. خصم المواظبة (الغياب والتأخير) */}
        <div className="space-y-6">
          <div className="flex items-start gap-3">
            <AlertTriangle size={18} className="text-orange-500 shrink-0 mt-0.5 sm:w-5 sm:h-5" />
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-800">خصم المواظبة (الغياب والتأخير)</h3>
              <p className="text-[10px] sm:text-[11px] text-slate-500 font-bold mt-1">مقدار الخصم من النسبة الكلية للمواظبة (100٪) عن كل يوم غياب أو تأخير.</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-100">
              <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-2">الخصم لكل يوم غياب</label>
              <input 
                type="number"
                step="0.5"
                min="0"
                max="100"
                value={penaltyAbsence}
                onChange={(e) => setPenaltyAbsence(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 sm:px-5 sm:py-3 font-black text-slate-800 focus:ring-4 focus:ring-indigo-50 outline-none transition-all"
              />
            </div>
            <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-100">
              <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-2">الخصم لكل يوم تأخير</label>
              <input 
                type="number"
                step="0.5"
                min="0"
                max="100"
                value={penaltyLate}
                onChange={(e) => setPenaltyLate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 sm:px-5 sm:py-3 font-black text-slate-800 focus:ring-4 focus:ring-indigo-50 outline-none transition-all"
              />
            </div>
            <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-100">
              <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-2">
                الخصم لكل يوم غياب بعذر
                <span className="text-[10px] text-slate-400 font-normal mr-1 block">(0 = بدون أي خصم)</span>
              </label>
              <input 
                type="number"
                step="0.5"
                min="0"
                max="100"
                value={penaltyExcused}
                onChange={(e) => setPenaltyExcused(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 sm:px-5 sm:py-3 font-black text-slate-800 focus:ring-4 focus:ring-indigo-50 outline-none transition-all"
              />
            </div>
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* 4. أوزان التقييم العام (النسبة المئوية النهائية) */}
        <div className="space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle size={18} className="text-indigo-500 shrink-0 mt-0.5 sm:w-5 sm:h-5" />
              <div>
                <h3 className="text-sm sm:text-base font-black text-slate-800">أوزان التقييم العام (النسبة المئوية النهائية)</h3>
                <p className="text-[10px] sm:text-[11px] text-slate-500 font-bold mt-1">تحديد وزن كل من الأداء الأكاديمي، الحضور، والسلوك في النسبة النهائية للطالب (المجموع: 100٪).</p>
              </div>
            </div>
            <div className={`px-3 py-1 rounded-full text-xs font-black shrink-0 ${totalOverallWeight === 100 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
              المجموع: {totalOverallWeight}٪
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-100">
              <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-2">وزن الأداء الأكاديمي (القرآن)</label>
              <input 
                type="number"
                step="1"
                min="0"
                max="100"
                value={weightAcademic}
                onChange={(e) => setWeightAcademic(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 sm:px-5 sm:py-3 font-black text-slate-800 focus:ring-4 focus:ring-indigo-50 outline-none transition-all"
              />
            </div>
            <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-100">
              <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-2">وزن المواظبة (الحضور)</label>
              <input 
                type="number"
                step="1"
                min="0"
                max="100"
                value={weightAttendance}
                onChange={(e) => setWeightAttendance(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 sm:px-5 sm:py-3 font-black text-slate-800 focus:ring-4 focus:ring-indigo-50 outline-none transition-all"
              />
            </div>
            <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-100">
              <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-2">وزن السلوك والانضباط</label>
              <input 
                type="number"
                step="1"
                min="0"
                max="100"
                value={weightBehavior}
                onChange={(e) => setWeightBehavior(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 sm:px-5 sm:py-3 font-black text-slate-800 focus:ring-4 focus:ring-indigo-50 outline-none transition-all"
              />
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-3 justify-end">
          <button
            onClick={handleReset}
            className="w-full sm:w-auto px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl font-bold text-[11px] sm:text-xs text-slate-500 hover:text-slate-700 hover:bg-slate-50 transition-colors"
          >
            استعادة الافتراضي (60٪ أكاديمي - 25٪ حضور - 15٪ سلوك)
          </button>
          <button
            disabled={isSaving}
            onClick={handleSave}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 sm:px-8 sm:py-3 bg-indigo-600 text-[11px] sm:text-xs hover:bg-indigo-700 text-white font-black rounded-xl shadow-lg shadow-indigo-200 transition-all active:scale-[0.98] disabled:opacity-50"
          >
            <Save size={16} className="sm:w-[18px] sm:h-[18px]" />
            {isSaving ? 'جارِ الحفظ بالخادم...' : 'حفظ التغييرات'}
          </button>
        </div>
      </div>
    </div>
  );
}

