import React, { useState, useEffect } from 'react';
import ParentReportView from './components/ParentReportView';
import { Award, BookOpen, ShieldCheck } from 'lucide-react';

export default function App() {
  const [token, setToken] = useState<string | null>(null);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const reportToken = urlParams.get('report') || urlParams.get('token');
    
    if (reportToken) {
      setToken(reportToken);
    } else {
      // Check path e.g. /report/rep_xyz
      const pathParts = window.location.pathname.split('/').filter(Boolean);
      if (pathParts.length >= 2 && pathParts[0] === 'report') {
        setToken(pathParts[1]);
      }
    }
  }, []);

  if (token) {
    return <ParentReportView token={token} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 islamic-pattern flex flex-col items-center justify-center p-4 text-right" dir="rtl">
      <div className="bg-white/90 backdrop-blur-md rounded-[2.5rem] border border-slate-200 shadow-2xl p-8 max-w-md w-full text-center relative overflow-hidden">
        <div className="w-16 h-16 bg-amber-50/50 text-brand-gold rounded-3xl flex items-center justify-center mx-auto mb-6 border border-brand-gold/20">
          <Award size={36} />
        </div>
        <h1 className="text-2xl font-black text-slate-800 mb-2">بوابة ولي الأمر الرقمية</h1>
        <p className="text-xs font-bold text-brand-gold mb-6 bg-brand-gold/10 py-1.5 px-4 rounded-full inline-block border border-brand-gold/20">
          مجمع حلقات القرآن الكريم
        </p>

        <div className="bg-slate-50 p-5 rounded-2xl border border-slate-100 mb-6 text-slate-600 text-xs font-semibold leading-relaxed space-y-3 text-right">
          <div className="flex items-start gap-2.5">
            <ShieldCheck size={18} className="text-emerald-500 shrink-0 mt-0.5" />
            <span>يتم الوصول لتقارير الطلاب عبر الرابط المشفر الخاص بكل ولي أمر والمُرسل عبر الواتساب.</span>
          </div>
          <div className="flex items-start gap-2.5">
            <BookOpen size={18} className="text-indigo-500 shrink-0 mt-0.5" />
            <span>يمكنك الاستفسار من معلم الحلقة للحصول على رابط التقرير التفاعلي المباشر لابنك.</span>
          </div>
        </div>

        <p className="text-[11px] text-slate-400 font-bold">
          © 2026 جميع الحقوق محفوظة - مجمع حلقات القرآن الكريم
        </p>
      </div>
    </div>
  );
}
