import { apiFetch } from "../../../utils/api";
import React, { useState, useEffect, useRef } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  Calendar, 
  Award, 
  BookOpen, 
  Clock, 
  AlertCircle, 
  Activity,
  User,
  TrendingUp,
  FileText,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Loader2,
  Phone,
  LayoutDashboard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from 'recharts';
import { ParentLink, ParentReportSnapshot } from '../../../types';
import { getParentReportByToken, subscribeParentReportByToken, recordReportOpenInFirestore } from '../../../firebase';

interface ParentReportViewProps {
  token: string;
}

const MOCK_DEMO_REPORT: ParentLink = {
  id: 'demo-link',
  token: 'demo',
  parentName: 'ولي أمر الطالب احمد سيكو ديكوري',
  durationDays: 30,
  expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  createdAt: new Date().toISOString(),
  reports: [
    {
      studentId: 'demo-student-1',
      studentName: 'أحمد سيكو ديكوري',
      circleName: 'حلقة معاذ بن جبل',
      monthName: 'صفر',
      reportType: 'monthly',
      weekNumber: null,
      stats: {
        attendanceRate: 100,
        memTotal: 1,
        memTargetTotal: 1,
        cumTotal: 0,
        cumTargetTotal: 0,
        revTotal: 0,
        revTargetTotal: 0,
        absencesCount: 0,
        positiveNotes: 0,
        negativeNotes: 0,
        completionPercentage: 100,
        purePresentCount: 12,
        lateCount: 0,
        excusedCount: 1,
        presentCount: 12,
        circleRank: 1,
        totalCircleStudents: 5,
        globalRank: 1,
        totalGlobalStudents: 25,
      },
      teacherMessage: `📊 تقرير الأداء الشهري
👤 الطالب: احمد سيكو ديكوري | 🗓️ الشهر: صفر

🎯 الإنجاز الحالي ضد المستهدف:
📘 أوجه الحفظ: 1 من أصل 1.
📚 أوجه التراكمي: 0 من أصل 0.
🔄 أوجه المراجعة: 0 من أصل 0.

📉 الانضباط والسلوك:
🚪 أيام الغياب: 0 أيام.
✅ الملاحظات الإيجابية: 0 ملاحظات.
❌ الملاحظات السلبية: 0 ملاحظات.

🏆 التقييم والترتيب:
📊 نسبة الإنجاز: 100%
👥 الترتيب في الحلقة: 1 من أصل 5 طالب.
🌐 الترتيب العام: 1 من أصل 25 طالب.

💬 رسالة الشهر:
ما شاء الله تبارك الله! هنيئاً لكم هذا الإنجاز الاستثنائي. احمد سيكو ديكوري أثبت هذا الشهر أنه شعلة من العطاء والتميز. وانضباطه يعكس حرصه وشغفه بالقرآن.
إلى طالبنا البطل: فخورون جداً بإنتاجيتك العالية. استمر في هذا الطريق فالقمة تليق بك.
إلى الأهل الكرام: شكراً لبيئتكم المحفزة ومتابعتكم المستمرة التي أثمرت هذا التفوق.`,
      reportText: `📊 تقرير الأداء الشهري
👤 الطالب: احمد سيكو ديكوري | 🗓️ الشهر: صفر

🎯 الإنجاز الحالي ضد المستهدف:
📘 أوجه الحفظ: 1 من أصل 1.
📚 أوجه التراكمي: 0 من أصل 0.
🔄 أوجه المراجعة: 0 من أصل 0.

📉 الانضباط والسلوك:
🚪 أيام الغياب: 0 أيام.
✅ الملاحظات الإيجابية: 0 ملاحظات.
❌ الملاحظات السلبية: 0 ملاحظات.

🏆 التقييم والترتيب:
📊 نسبة الإنجاز: 100%
👥 الترتيب في الحلقة: 1 من أصل 5 طالب.
🌐 الترتيب العام: 1 من أصل 25 طالب.

💬 رسالة الشهر:
ما شاء الله تبارك الله! هنيئاً لكم هذا الإنجاز الاستثنائي. احمد سيكو ديكوري أثبت هذا الشهر أنه شعلة من العطاء والتميز. وانضباطه يعكس حرصه وشغفه بالقرآن.
إلى طالبنا البطل: فخورون جداً بإنتاجيتك العالية. استمر في هذا الطريق فالقمة تليق بك.
إلى الأهل الكرام: شكراً لبيئتكم المحفزة ومتابعتكم المستمرة التي أثمرت هذا التفوق.`,
      generatedAt: new Date().toISOString(),
      trendData: {
        academic: [
          { name: '07-19', score: 25, memAmount: 0.25, memExpected: 0.25, cumAmount: 0, cumExpected: 0, revAmount: 0, revExpected: 0, mistakes: 0 },
          { name: '07-20', score: 50, memAmount: 0.5, memExpected: 0.5, cumAmount: 0, cumExpected: 0, revAmount: 0, revExpected: 0, mistakes: 0 },
          { name: '07-21', score: 75, memAmount: 0.75, memExpected: 0.75, cumAmount: 0, cumExpected: 0, revAmount: 0, revExpected: 0, mistakes: 0 },
          { name: '07-22', score: 100, memAmount: 1, memExpected: 1, cumAmount: 0, cumExpected: 0, revAmount: 0, revExpected: 0, mistakes: 0 },
        ],
        attendance: [
          { name: '07-19', score: 0.75, presence: 0.75 },
          { name: '07-20', score: 1.8, presence: 1.8 },
          { name: '07-21', score: 3.0, presence: 3.0 },
          { name: '07-22', score: 3.0, presence: 3.0 },
        ]
      }
    }
  ]
};

export default function ParentReportView({ token }: ParentReportViewProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [linkData, setLinkData] = useState<ParentLink | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>('current');
  const [chartTab, setChartTab] = useState<'achievement' | 'attendance'>('attendance');

  const CustomDot = (props: any) => {
    const { cx, cy, payload } = props;
    if (cx === undefined || cy === undefined) return null;
    return (
      <circle cx={cx} cy={cy} r={5} fill={payload.pointColor || "#059669"} stroke="white" strokeWidth={2} />
    );
  };

  const AcademicTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const formatNum = (num: any) => num == null ? 0 : (Number.isInteger(num) ? num : Number(num).toFixed(1));
      return (
        <div className="bg-white p-3 rounded-xl shadow-lg border border-slate-100" dir="rtl">
          <p className="font-bold text-slate-800 mb-2">{data.name}</p>
          <p className="text-indigo-600 font-bold mb-2">الإنجاز العام: {data.score != null ? data.score + "%" : "بدون إنجاز"}</p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs font-bold text-slate-500">
            <p>حفظ: <span className="text-indigo-500">{formatNum(data.memAmount)} من {formatNum(data.memExpected)} وجه</span></p>
            <p>تراكمي: <span className="text-purple-500">{formatNum(data.cumAmount)} من {formatNum(data.cumExpected)} وجه</span></p>
            <p>مراجعة: <span className="text-pink-500">{formatNum(data.revAmount)} من {formatNum(data.revExpected)} وجه</span></p>
            <p>أخطاء: <span className="text-rose-500">{data.mistakes}</span></p>
          </div>
        </div>
      );
    }
    return null;
  };

  const hasTrackedRef = useRef<boolean>(false);

  useEffect(() => {
    hasTrackedRef.current = false;
    if (token === 'demo' || token === 'preview' || !token) {
      setLinkData(MOCK_DEMO_REPORT);
      setSelectedStudentId('demo-student-1');
      setSelectedMonth('current');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    // Track open event once per view session
    const triggerTrackOpen = () => {
      if (hasTrackedRef.current) return;
      hasTrackedRef.current = true;

      // 1) Record in Firestore directly (for Vercel / Cloud hosted clients)
      recordReportOpenInFirestore(token);

      // 2) Record in local server backend API (if available)
      apiFetch('/api/public/parent-report/track-open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      }).catch(() => {});
    };

    // Subscribe to real-time updates directly from Firestore
    const unsubscribe = subscribeParentReportByToken(
      token,
      (fsData) => {
        if (fsData) {
          if (fsData.status === 'inactive') {
            setError('عذراً، هذا الرابط معطل حالياً من قِبل إدارة المجمع. لا يمكن استعراض البيانات.');
            setLinkData(null);
            setLoading(false);
            return;
          }
          if (fsData.expiryDate && new Date(fsData.expiryDate) < new Date()) {
            setError('عذراً، انتهت صلاحية هذا الرابط. يرجى مراجعة إدارة المجمع للتجديد.');
            setLinkData(null);
            setLoading(false);
            return;
          }

          if (fsData.reports && fsData.reports.length > 0) {
            const linkObj = fsData as ParentLink;
            setLinkData(linkObj);
            setSelectedStudentId(prev => {
              if (prev && linkObj.reports.some(r => r.studentId === prev)) return prev;
              return linkObj.reports[0].studentId;
            });
            setLoading(false);

            triggerTrackOpen();
            return;
          }
        }

        // Fallback to local server API if not found in Firestore
        apiFetch(`/api/public/parent-report?token=${token}`)
            .then(async (res) => {
              const data = await res.json();
              if (!res.ok) {
                throw new Error(data.error || 'عذراً، لم يتم العثور على التقرير المطلوب.');
              }
              return data;
            })
            .then((data: ParentLink) => {
              setLinkData(data);
              if (data.reports && data.reports.length > 0) {
                setSelectedStudentId(prev => {
                  if (prev && data.reports.some(r => r.studentId === prev)) return prev;
                  return data.reports[0].studentId;
                });
              }
              setLoading(false);
              triggerTrackOpen();
            })
            .catch((err) => {
              setError(err.message || 'عذراً، لم يتم العثور على التقرير المطلوب.');
              setLinkData(null);
              setLoading(false);
            });
      },
      (err) => {
        console.warn('Real-time listener error, trying fallback:', err);
        setLoading(false);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [token]);

  // Unique list of students in this parent link
  const uniqueStudents = React.useMemo(() => {
    if (!linkData || !linkData.reports) return [];
    const map = new Map<string, string>();
    linkData.reports.forEach(r => {
      if (!map.has(r.studentId)) {
        map.set(r.studentId, r.studentName);
      }
    });
    return Array.from(map.entries()).map(([studentId, studentName]) => ({ studentId, studentName }));
  }, [linkData]);

  // Reports for currently selected student
  const studentReports = React.useMemo(() => {
    if (!linkData || !linkData.reports) return [];
    return linkData.reports.filter(r => r.studentId === selectedStudentId);
  }, [linkData, selectedStudentId]);

  // Selected report based on month selection or default to current/first
  const selectedReport = React.useMemo(() => {
    if (studentReports.length === 0) return linkData?.reports.find(r => r.studentId === selectedStudentId);
    return studentReports.find(r => r.month === selectedMonth || r.monthName === selectedMonth) || studentReports[0];
  }, [studentReports, selectedMonth, linkData, selectedStudentId]);

  const processedAcademicData = React.useMemo(() => {
    if (!selectedReport || !selectedReport.trendData || !selectedReport.trendData.academic) return [];
    
    return selectedReport.trendData.academic.map((d: any) => {
      // For legacy reports where score was calculated as 0 due to the old aggregate penalty bug,
      // we recalculate a simple proportional score without the massive penalty,
      // to ensure the chart shows a realistic curve instead of a flat 0 line.
      if (d.score === 0 && (d.memAmount > 0 || d.cumAmount > 0 || d.revAmount > 0)) {
          const expected = (d.memExpected || 0) + (d.cumExpected || 0) + (d.revExpected || 0);
          const actual = (d.memAmount || 0) + (d.cumAmount || 0) + (d.revAmount || 0);
          let newScore = 0;
          if (expected > 0) {
              newScore = Math.max(0, Math.min(100, Math.round((actual / expected) * 100) - ((d.mistakes || 0) * 1)));
          } else if (actual > 0) {
              newScore = Math.max(0, 100 - ((d.mistakes || 0) * 1));
          }
          return { ...d, score: newScore };
      }
      return d;
    });
  }, [selectedReport]);

  // Chart data generation
  const academicPieData = selectedReport ? [
    { name: "حفظ", value: selectedReport.stats?.memTotal || 0, fill: "#6366f1" },
    { name: "تراكمي", value: selectedReport.stats?.cumTotal || 0, fill: "#8b5cf6" },
    { name: "مراجعة", value: selectedReport.stats?.revTotal || 0, fill: "#ec4899" },
    { name: "أخطاء", value: selectedReport.stats?.negativeNotes || 0, fill: "#f43f5e" }
  ].filter(d => d.value > 0) : [];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 islamic-pattern flex flex-col items-center justify-center p-6 text-right" dir="rtl">
        <div className="bg-white/80 backdrop-blur-md p-8 rounded-3xl border border-slate-200 shadow-xl flex flex-col items-center max-w-sm w-full">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
            className="mb-4 text-brand-gold"
          >
            <Loader2 size={48} className="animate-spin" />
          </motion.div>
          <h3 className="text-lg font-black text-slate-800 mb-2">جاري تحميل تقرير البراء الرقمي...</h3>
          <p className="text-xs text-slate-500 font-medium text-center">فضلاً انتظر لحظات لتهيئة الرسوم البيانية وبيانات الأداء.</p>
        </div>
      </div>
    );
  }

  if (error || !linkData) {
    return (
      <div className="min-h-screen bg-slate-50 islamic-pattern flex flex-col items-center justify-center p-6 text-right" dir="rtl">
        <div className="bg-white/90 backdrop-blur-md p-8 rounded-[2.5rem] border-2 border-rose-100 shadow-2xl max-w-md w-full text-center">
          <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-rose-100">
            <ShieldAlert size={36} />
          </div>
          <h2 className="text-2xl font-black text-slate-800 mb-4">تعذر عرض التقرير الرقمي</h2>
          <div className="p-4 bg-rose-50/50 rounded-2xl border border-rose-100 mb-6">
            <p className="text-sm text-rose-700 font-bold leading-relaxed">{error || 'الرابط غير صالح أو مفقود.'}</p>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed font-semibold">
            إذا كنت تعتقد أن هذا خطأ، يرجى التواصل مباشرة مع معلم الحلقة أو إدارة مجمع حلقات البراء القرآني للحصول على رابط صالح ومجدد.
          </p>
        </div>
      </div>
    );
  }

  if (linkData.status === 'inactive' || (linkData.expiryDate && new Date(linkData.expiryDate).getTime() < Date.now())) {
    const isInactive = linkData.status === 'inactive';
    return (
      <div className="min-h-screen bg-slate-50 islamic-pattern flex flex-col items-center justify-center p-6 text-right" dir="rtl">
        <div className="bg-white/90 backdrop-blur-md p-8 rounded-[2.5rem] border-2 border-rose-100 shadow-2xl max-w-md w-full text-center">
          <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-3xl flex items-center justify-center mx-auto mb-6 border border-rose-100">
            <ShieldAlert size={36} />
          </div>
          <h2 className="text-2xl font-black text-slate-800 mb-4">
            {isInactive ? 'تم تعطيل هذا الرابط' : 'انتهت صلاحية التقرير'}
          </h2>
          <div className="p-4 bg-rose-50/50 rounded-2xl border border-rose-100 mb-6">
            <p className="text-sm text-rose-700 font-bold leading-relaxed">
              {isInactive 
                ? 'عذراً، تم تعطيل هذا الرابط الرقمي مؤقتاً من قبل إدارة مجمع الحلقات.' 
                : 'عذراً، انتهت الفترة المحددة لصلاحية هذا التقرير الرقمي.'}
            </p>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed font-semibold">
            يرجى التواصل مع إدارة المجمع أو معلم الحلقة لطلب تفعيل الرابط أو تمديد صلاحيته.
          </p>
        </div>
      </div>
    );
  }



  return (
    <div className="min-h-screen bg-[#f8fafc] font-['Cairo','Tajawal',sans-serif] pb-12 text-right" dir="rtl">
      {/* Dynamic Header */}
      <header className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white pt-8 pb-16 px-4 relative overflow-hidden shadow-2xl">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 bg-amber-500/10 rounded-2xl flex items-center justify-center border border-amber-500/30 backdrop-blur-sm p-1.5 shrink-0 overflow-hidden">
              {typeof window !== 'undefined' && localStorage.getItem("sms_site_logo") ? (
                <img
                  src={localStorage.getItem("sms_site_logo")!}
                  alt="شعار المجمع"
                  className="w-full h-full object-contain"
                />
              ) : (
                <Award className="text-amber-400" size={32} />
              )}
            </div>
            <div>
              <span className="text-[10px] bg-amber-500/20 text-amber-300 px-3 py-1 rounded-full font-black border border-amber-500/30">بوابة أولياء الأمور الرقمية</span>
              <h1 className="text-2xl font-black mt-1 text-white font-['Cairo',sans-serif]">
                {typeof window !== 'undefined' && localStorage.getItem("sms_site_name") ? localStorage.getItem("sms_site_name") : "مجمع حلقات البراء القرآني"}
              </h1>
              <p className="text-xs text-slate-300 font-medium">نظام المتابعة التفاعلي لولي الأمر</p>
            </div>
          </div>
          <div className="text-left md:text-right">
            <div className="text-xs text-slate-300 font-bold">أهلاً بك ولي الأمر الكريم:</div>
            <div className="text-lg font-black text-amber-400">{linkData.parentName}</div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-4xl mx-auto px-4 -mt-10 relative z-20">
        {/* Child Selector Card if multiple children */}
        {uniqueStudents.length > 1 && (
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-5 mb-6">
            <h3 className="text-xs font-black text-slate-400 mb-3 uppercase tracking-wider">اختر الابن لعرض تقريره:</h3>
            <div className="flex flex-wrap gap-2">
              {uniqueStudents.map(student => (
                <button
                  key={student.studentId}
                  onClick={() => {
                    setSelectedStudentId(student.studentId);
                    setSelectedMonth('current');
                  }}
                  className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 ${
                    selectedStudentId === student.studentId
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <User size={14} />
                  <span>{student.studentName}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Month Selector Bar for student reports/months */}
        {studentReports.length >= 1 && (
          <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-slate-200/80 shadow-md p-3 mb-6 flex items-center gap-2 overflow-x-auto hide-scrollbar">
            <span className="text-xs font-bold text-slate-500 shrink-0 ml-2">الفترة / الشهر:</span>
            {studentReports.map((rep, idx) => {
              const monthKey = rep.month || rep.monthName || `month-${idx}`;
              const isCurrent = rep.month === 'current' || rep.monthName?.includes('الحالي') || idx === 0;
              const isSelected = selectedReport === rep;
              return (
                <button
                  key={monthKey + idx}
                  onClick={() => setSelectedMonth(monthKey)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-2 ${
                    isSelected
                      ? 'bg-amber-500 text-white shadow-md shadow-amber-200 scale-102'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {isCurrent && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />}
                  <span>{rep.monthName || (isCurrent ? 'الشهر الحالي (مباشر)' : monthKey)}</span>
                </button>
              );
            })}
          </div>
        )}

        {selectedReport ? (
          <div className="space-y-6">
            {/* Student Hero Info */}
            <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl p-6 md:p-8 relative overflow-hidden">
              <div className="absolute top-0 left-0 flex items-center gap-1.5 bg-brand-gold text-white px-5 py-2 rounded-tr-none rounded-bl-3xl text-[10px] font-black uppercase tracking-wider shadow-sm">
                {(selectedReport.month === 'current' || selectedReport.monthName?.includes('الحالي')) && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                )}
                <span>
                  {selectedReport.reportType === 'weekly' ? `تقرير أسبوعي` : `تقرير شهري`}
                  {(selectedReport.month === 'current' || selectedReport.monthName?.includes('الحالي')) && ` • بث حي`}
                </span>
              </div>
              
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-100 pb-6 mb-6">
                <div>
                  <h2 className="text-2xl font-black text-slate-800 mb-1">{selectedReport.studentName}</h2>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-bold">
                    <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full">{selectedReport.circleName}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <span>الشهر: {selectedReport.monthName}</span>
                      {(selectedReport.month === 'current' || selectedReport.monthName?.includes('الحالي')) && (
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md font-bold">مُتزامن تلقائياً</span>
                      )}
                    </span>
                    {selectedReport.reportType === 'weekly' && selectedReport.weekNumber && (
                      <>
                        <span>•</span>
                        <span>الأسبوع: {selectedReport.weekNumber}</span>
                      </>
                    )}
                  </div>
                </div>
                
                {/* Completion Ribbon */}
                <div className="flex items-center gap-3 bg-emerald-50 px-5 py-3 rounded-2xl border border-emerald-100">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-100">
                    <TrendingUp size={24} />
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">نسبة الإنجاز الإجمالية</div>
                    <div className="text-2xl font-black text-emerald-600">{selectedReport.stats?.completionPercentage}%</div>
                  </div>
                </div>
              </div>

              {/* Grid Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-8">
                {/* Hafz */}
                <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100 flex flex-col justify-between">
                  <div className="flex items-center gap-2 text-slate-400 font-bold text-[11px] mb-2">
                    <BookOpen size={16} className="text-indigo-600" />
                    <span>أوجه الحفظ الجديد</span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-slate-800">{selectedReport.stats?.memTotal}</span>
                    <span className="text-[10px] text-slate-400 font-semibold">من أصل {selectedReport.stats?.memTargetTotal}</span>
                  </div>
                </div>

                {/* Rev */}
                <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100 flex flex-col justify-between">
                  <div className="flex items-center gap-2 text-slate-400 font-bold text-[11px] mb-2">
                    <Activity size={16} className="text-emerald-600" />
                    <span>أوجه المراجعة</span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-slate-800">{selectedReport.stats?.revTotal}</span>
                    <span className="text-[10px] text-slate-400 font-semibold">من أصل {selectedReport.stats?.revTargetTotal}</span>
                  </div>
                </div>

                {/* Cumulative */}
                <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100 flex flex-col justify-between col-span-2 sm:col-span-1">
                  <div className="flex items-center gap-2 text-slate-400 font-bold text-[11px] mb-2">
                    <Clock size={16} className="text-brand-gold" />
                    <span>أوجه التراكمي</span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-slate-800">{selectedReport.stats?.cumTotal}</span>
                    <span className="text-[10px] text-slate-400 font-semibold">من أصل {selectedReport.stats?.cumTargetTotal}</span>
                  </div>
                </div>
              </div>

              {/* Behaviour & Discipline */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center border border-rose-100">
                      <XCircle size={20} />
                    </div>
                    <div>
                      <div className="font-bold text-slate-800 text-sm">أيام الغياب خلال الفترة</div>
                      <div className="text-[10px] text-slate-400 font-medium">الانضباط والمواظبة</div>
                    </div>
                  </div>
                  <div className="text-xl font-black text-rose-500">{selectedReport.stats?.absencesCount} أيام</div>
                </div>

                <div className="bg-slate-50 p-4 rounded-3xl border border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-50 flex items-center justify-center border border-emerald-100">
                      <CheckCircle size={20} />
                    </div>
                    <div>
                      <div className="font-bold text-slate-800 text-sm">الملاحظات الإيجابية</div>
                      <div className="text-[10px] text-slate-400 font-medium">السلوك والتحفيز</div>
                    </div>
                  </div>
                  <div className="text-xl font-black text-emerald-600">+{selectedReport.stats?.positiveNotes}</div>
                </div>
              </div>
            </div>

            {/* Graphical Chart */}
            <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl p-6 md:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-lg font-black text-slate-800">الرسوم البيانية للمتابعة</h3>
                  <p className="text-xs text-slate-400 font-medium mt-1">تابع إنجاز الطالب القرآني وحضوره بيانياً بدقة.</p>
                </div>
                {/* Chart Switcher tabs */}
                <div className="flex bg-slate-100 p-1 rounded-2xl w-fit self-start sm:self-auto">
                  <button
                    onClick={() => setChartTab('achievement')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      chartTab === 'achievement'
                        ? 'bg-white text-indigo-600 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    مخطط الإنجاز
                  </button>
                  <button
                    onClick={() => setChartTab('attendance')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      chartTab === 'attendance'
                        ? 'bg-white text-indigo-600 shadow-sm'
                        : 'text-slate-500 hover:text-slate-700'
                    }`}
                  >
                    سجل الحضور والغياب
                  </button>
                </div>
              </div>
              
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 w-full">
                {chartTab === 'achievement' ? (
                  <>
                    <div className="h-64 lg:col-span-1 bg-slate-50 rounded-3xl p-4 border border-slate-100 flex flex-col justify-center">
                      <h4 className="text-center font-bold text-slate-600 text-xs mb-2">توزيع الإنجاز</h4>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={academicPieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={70}
                            paddingAngle={5}
                            dataKey="value"
                            nameKey="name"
                          >
                            {academicPieData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.fill} />
                            ))}
                          </Pie>
                          <RechartsTooltip 
                            contentStyle={{ backgroundColor: '#FFF', borderRadius: '12px', border: '1px solid #E2E8F0', textAlign: 'right' }}
                            itemStyle={{ fontWeight: 'bold', fontSize: '12px' }}
                          />
                          <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', paddingTop: '10px' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="h-64 lg:col-span-2 bg-slate-50 rounded-3xl p-4 border border-slate-100 flex flex-col justify-center">
                      <h4 className="text-center font-bold text-indigo-600 text-xs mb-4">مؤشر الإنجاز العام (%)</h4>
                      {(!processedAcademicData || processedAcademicData.length === 0) ? (
                        <div className="h-full flex items-center justify-center">
                          <p className="text-slate-400 font-bold text-xs">لا توجد بيانات إنجاز كافية لرسم المؤشر</p>
                        </div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={processedAcademicData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                            <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} />
                            <YAxis domain={[0, 100]} stroke="#94A3B8" fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} />
                            <RechartsTooltip content={<AcademicTooltip />} />
                            <Line connectNulls name="نسبة الإنجاز %" type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6}} />
                          </LineChart>
                        </ResponsiveContainer>
                      )}
                    </div>
                  </>
                ) : (
                  (() => {
                    const presentCount = selectedReport.stats?.purePresentCount !== undefined ? selectedReport.stats?.purePresentCount : (selectedReport.stats?.presentCount || 0);
                    const lateCount = selectedReport.stats?.lateCount || 0;
                    const absencesCount = selectedReport.stats?.absencesCount || 0;
                    const excusedCount = selectedReport.stats?.excusedCount || 0;
                    const attendanceChartData = [
                      { name: 'حضور', value: presentCount, color: '#10B981' },
                      { name: 'تأخير', value: lateCount, color: '#F59E0B' },
                      { name: 'غياب', value: absencesCount, color: '#EF4444' },
                      { name: 'بعذر', value: excusedCount, color: '#3b82f6' }
                    ].filter(d => d.value > 0);

                    return (
                      <>
                        <div className="h-64 lg:col-span-1 bg-slate-50 rounded-3xl p-4 border border-slate-100 flex flex-col justify-center">
                          <h4 className="text-center font-bold text-slate-600 text-xs mb-2">توزيع الحضور</h4>
                          {attendanceChartData.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center">
                              <CheckCircle className="text-emerald-500 mb-2" size={24} />
                              <p className="text-xs text-slate-500 font-bold">حضور مثالي ومكتمل تماماً!</p>
                            </div>
                          ) : (
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={attendanceChartData}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={50}
                                  outerRadius={70}
                                  paddingAngle={5}
                                  dataKey="value"
                                  nameKey="name"
                                >
                                  {attendanceChartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                  ))}
                                </Pie>
                                <RechartsTooltip 
                                  contentStyle={{ backgroundColor: '#FFF', borderRadius: '12px', border: '1px solid #E2E8F0', textAlign: 'right' }}
                                  itemStyle={{ fontWeight: 'bold', fontSize: '12px' }}
                                />
                                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', paddingTop: '10px' }} />
                              </PieChart>
                            </ResponsiveContainer>
                          )}
                        </div>
                        <div className="h-64 lg:col-span-2 bg-slate-50 rounded-3xl p-4 border border-slate-100 flex flex-col justify-center">
                          <h4 className="text-center font-bold text-emerald-600 text-xs mb-4">مؤشر الحضور الزمني</h4>
                          {(!selectedReport.trendData?.attendance || selectedReport.trendData.attendance.length === 0) ? (
                            <div className="h-full flex items-center justify-center">
                              <p className="text-slate-400 font-bold text-xs">لا توجد بيانات حضور كافية لرسم المؤشر</p>
                            </div>
                          ) : (
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={selectedReport.trendData.attendance} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} />
                                <YAxis domain={[0, 'auto']} stroke="#94A3B8" fontSize={10} fontWeight="bold" tickLine={false} axisLine={false} />
                                <RechartsTooltip 
                                  contentStyle={{ backgroundColor: '#FFF', borderRadius: '12px', border: '1px solid #E2E8F0', textAlign: 'right' }}
                                  itemStyle={{ fontWeight: 'bold', fontSize: '12px', color: '#10B981' }}
                                  labelStyle={{ color: '#64748b', fontSize: '11px', marginBottom: '4px' }}
                                />
                                <Line name="مؤشر الحضور" type="stepAfter" dataKey="score" stroke="#10B981" strokeWidth={3} dot={CustomDot} activeDot={{r: 8}} />
                              </LineChart>
                            </ResponsiveContainer>
                          )}
                        </div>
                      </>
                    );
                  })()
                )}
              </div>
            </div>

            {/* Custom Report Text Box */}
            <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl p-6 md:p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-brand-gold/5 rounded-full -mr-10 -mt-10" />
              <h3 className="text-lg font-black text-slate-800 mb-4 flex items-center gap-2">
                <FileText className="text-brand-gold" size={20} />
                <span>رسالة المعلم والتقرير المكتوب</span>
              </h3>
              
              <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 relative z-10">
                <p className="text-sm text-slate-700 font-bold whitespace-pre-wrap leading-relaxed">
                  {selectedReport.reportText}
                </p>
              </div>
            </div>

            {/* Weekly Schedule */}
            {selectedReport.weeklySchedule && (
              <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl p-6 md:p-8">
                <h3 className="text-lg font-black text-slate-800 mb-2">جدول الحفظ والمراجعة المستهدف</h3>
                <p className="text-xs text-slate-400 font-medium mb-6">الخطة الأسبوعية المعتمدة للطالب للمتابعة المنزلية.</p>
                
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                  {[
                    { key: 'sunday', name: 'الأحد' },
                    { key: 'monday', name: 'الاثنين' },
                    { key: 'tuesday', name: 'الثلاثاء' },
                    { key: 'wednesday', name: 'الأربعاء' },
                    { key: 'thursday', name: 'الخميس' }
                  ].map(day => {
                    const sched = selectedReport.weeklySchedule?.[day.key as keyof typeof selectedReport.weeklySchedule];
                    return (
                      <div key={day.key} className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100 flex flex-col justify-between hover:bg-white hover:border-brand-gold/30 transition-all">
                        <div className="font-black text-indigo-600 text-xs mb-3 text-center bg-indigo-50/50 py-1 rounded-lg">{day.name}</div>
                        <div className="space-y-1 text-[11px] font-semibold text-slate-500">
                          <div className="flex justify-between">
                            <span>حفظ:</span>
                            <span className="text-slate-800 font-bold">{sched?.memorization || '-'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>تراكمي:</span>
                            <span className="text-slate-800 font-bold">{sched?.cumulative || '-'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>مراجعة:</span>
                            <span className="text-slate-800 font-bold">{sched?.revision || '-'}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-xl p-8 text-center">
            <p className="text-sm text-slate-500 font-bold">لا توجد تفاصيل متاحة لهذا الابن.</p>
          </div>
        )}
      </main>

      {/* Footer Branding */}
      <footer className="max-w-4xl mx-auto px-4 mt-12 text-center text-xs text-slate-400 font-bold space-y-2">
        <p>© 2026 مجمع حلقات البراء القرآني. جميع الحقوق محفوظة.</p>
        <p className="text-[10px] text-slate-400">تطوير وتصميم احترافي لنظام المتابعة القرآني الهجين</p>
      </footer>
    </div>
  );
}
