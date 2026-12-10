import React from 'react';
import { motion } from 'motion/react';
import { BookOpen, MapPin, Users, Heart, ArrowLeft, Star, Target, GraduationCap, Building, Trophy, Award } from 'lucide-react';
import { useLandingSettings } from '../hooks/useLandingSettings';

interface LandingViewProps {
  onGoToLogin: () => void;
}

export const LandingView: React.FC<LandingViewProps> = ({ onGoToLogin }) => {
  const { settings } = useLandingSettings();
  
  const siteName = localStorage.getItem('sms_site_name') || "مجمع حلقات البراء القرآني";
  const siteLogo = localStorage.getItem('sms_site_logo') || "";

  return (
    <div className="min-h-screen islamic-pattern flex flex-col" dir="rtl">
      {/* Header */}
      <header className="px-4 sm:px-6 pb-3.5 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] border-b border-amber-200/60 bg-white/80 backdrop-blur-md sticky top-0 z-50 flex justify-between items-center">
        <div className="flex items-center gap-3">
          {siteLogo ? (
            <div className="w-11 h-11 bg-white rounded-xl flex items-center justify-center shadow-sm border border-slate-200/90 p-1 shrink-0 overflow-hidden">
              <img src={siteLogo} alt={siteName} className="w-full h-full object-contain" />
            </div>
          ) : (
            <div className="w-10 h-10 bg-indigo-900 rounded-xl flex items-center justify-center shadow-md shadow-indigo-900/15 border border-amber-300/40 relative overflow-hidden group shrink-0">
              <div className="absolute inset-0 bg-amber-400/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
              <BookOpen className="text-amber-400 relative z-10 w-5 h-5" strokeWidth={2} />
            </div>
          )}
          <div>
            <h1 className="text-sm sm:text-base font-bold text-slate-900 leading-tight">{siteName}</h1>
            <p className="text-[11px] text-slate-500 font-semibold leading-normal">لتحفيظ القرآن الكريم</p>
          </div>
        </div>
        <div>
          <button
            onClick={onGoToLogin}
            className="h-10 px-4 bg-indigo-900 text-white font-bold text-xs rounded-xl shadow-md hover:bg-indigo-800 transition-all active:scale-[0.98] flex items-center gap-2 border border-amber-500/30 group cursor-pointer"
          >
            <span>بوابة الدخول</span>
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 flex flex-col">
        <section className="relative py-12 sm:py-16 px-4 sm:px-6 overflow-hidden flex-1 flex items-center justify-center">
          <div className="absolute inset-0 bg-gradient-to-b from-indigo-900/5 to-transparent pointer-events-none"></div>
          
          <div className="max-w-3xl mx-auto text-center relative z-10">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-100/80 text-amber-800 rounded-full text-xs font-bold mb-5 border border-amber-200/80"
            >
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span>خيركم من تعلم القرآن وعلمه</span>
            </motion.div>
            
            <motion.h2
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 mb-4 leading-tight tracking-tight"
            >
              مجمع {siteName} <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-800 to-amber-600">
                لتحفيظ القرآن الكريم
              </span>
            </motion.h2>
            
            <motion.p
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              className="text-xs sm:text-sm md:text-base text-slate-600 mb-8 max-w-2xl mx-auto leading-relaxed font-medium"
            >
              نظام إلكتروني متكامل لإدارة ومتابعة طلاب حلقات تحفيظ القرآن الكريم، 
              نهدف إلى تيسير حفظ كتاب الله وإتقانه من خلال بيئة محفزة ومنظمة.
            </motion.p>
            
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-3"
            >
              <button
                onClick={onGoToLogin}
                className="w-full sm:w-auto h-12 px-7 bg-indigo-900 text-white font-bold text-sm rounded-xl shadow-lg shadow-indigo-900/15 hover:bg-indigo-800 transition-all active:scale-[0.98] flex items-center justify-center gap-2 border border-amber-500/30 group cursor-pointer"
              >
                <span>تسجيل الدخول للمنظومة</span>
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              </button>
            </motion.div>
          </div>
        </section>

        {/* Features / Info Section */}
        <section className="bg-white/90 backdrop-blur-xl border-t border-slate-200/80 py-12 sm:py-16 px-4 sm:px-6">
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="bg-slate-50/80 p-5 sm:p-6 rounded-2xl border border-slate-200/80 hover:border-amber-300 transition-all group shadow-sm"
              >
                <div className="w-11 h-11 bg-indigo-100 text-indigo-700 rounded-xl flex items-center justify-center mb-4 group-hover:bg-indigo-900 group-hover:text-amber-400 transition-colors shrink-0">
                  <Target size={22} />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2 leading-snug">{settings?.visionTitle || 'رؤيتنا'}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-wrap font-medium">
                  {settings?.visionText || 'أن نكون النموذج الرائد في تعليم كتاب الله عز وجل، تخريج جيل قرآني متخلق بأخلاق القرآن.'}
                </p>
              </motion.div>
              
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="bg-slate-50/80 p-5 sm:p-6 rounded-2xl border border-slate-200/80 hover:border-amber-300 transition-all group shadow-sm"
              >
                <div className="w-11 h-11 bg-indigo-100 text-indigo-700 rounded-xl flex items-center justify-center mb-4 group-hover:bg-indigo-900 group-hover:text-amber-400 transition-colors shrink-0">
                  <Users size={22} />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2 leading-snug">{settings?.aboutTitle || 'من نحن'}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-wrap font-medium">
                  {settings?.aboutText || 'مجمع قرآني يضم نخبة من المعلمين المتميزين، يوفر بيئة إيمانية تربوية لأبنائنا الطلاب لحفظ وتلاوة القرآن.'}
                </p>
              </motion.div>
              
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
                className="bg-slate-50/80 p-5 sm:p-6 rounded-2xl border border-slate-200/80 hover:border-amber-300 transition-all group shadow-sm"
              >
                <div className="w-11 h-11 bg-indigo-100 text-indigo-700 rounded-xl flex items-center justify-center mb-4 group-hover:bg-indigo-900 group-hover:text-amber-400 transition-colors shrink-0">
                  <MapPin size={22} />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2 leading-snug">{settings?.locationTitle || 'موقعنا'}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-wrap font-medium">
                  {settings?.locationText || 'جامع الراجحي - حي النسيم\nالرياض، المملكة العربية السعودية'}
                </p>
              </motion.div>
            </div>
            
            {/* Statistics Section */}
            <div className="mt-12 grid grid-cols-2 md:grid-cols-5 gap-3.5 sm:gap-4">
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="bg-indigo-900 p-4 sm:p-5 rounded-2xl border border-indigo-800 text-center text-white shadow-sm"
              >
                <div className="flex justify-center mb-2 text-amber-400"><Users size={24} /></div>
                <h4 className="text-2xl sm:text-3xl font-extrabold mb-1 tracking-tight">{settings?.stats?.students || '120+'}</h4>
                <p className="text-indigo-200/90 text-xs font-semibold">طالب مسجل</p>
              </motion.div>
              
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
                className="bg-indigo-900 p-4 sm:p-5 rounded-2xl border border-indigo-800 text-center text-white shadow-sm"
              >
                <div className="flex justify-center mb-2 text-amber-400"><Building size={24} /></div>
                <h4 className="text-2xl sm:text-3xl font-extrabold mb-1 tracking-tight">{settings?.stats?.circles || '12'}</h4>
                <p className="text-indigo-200/90 text-xs font-semibold">حلقة قرآنية</p>
              </motion.div>
              
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.2 }}
                className="bg-indigo-900 p-4 sm:p-5 rounded-2xl border border-indigo-800 text-center text-white shadow-sm"
              >
                <div className="flex justify-center mb-2 text-amber-400"><GraduationCap size={24} /></div>
                <h4 className="text-2xl sm:text-3xl font-extrabold mb-1 tracking-tight">{settings?.stats?.graduates || '45'}</h4>
                <p className="text-indigo-200/90 text-xs font-semibold">خاتماً للقرآن</p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3 }}
                className="bg-indigo-900 p-4 sm:p-5 rounded-2xl border border-indigo-800 text-center text-white shadow-sm"
              >
                <div className="flex justify-center mb-2 text-amber-400"><Award size={24} /></div>
                <h4 className="text-2xl sm:text-3xl font-extrabold mb-1 tracking-tight">{settings?.stats?.teachers || '15'}</h4>
                <p className="text-indigo-200/90 text-xs font-semibold">معلماً مجازاً</p>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.4 }}
                className="bg-indigo-900 p-4 sm:p-5 rounded-2xl border border-indigo-800 text-center text-white shadow-sm col-span-2 md:col-span-1"
              >
                <div className="flex justify-center mb-2 text-amber-400"><Trophy size={24} /></div>
                <h4 className="text-2xl sm:text-3xl font-extrabold mb-1 tracking-tight">{settings?.stats?.experience || '10'}</h4>
                <p className="text-indigo-200/90 text-xs font-semibold">سنوات خبرة</p>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-indigo-950 py-6 px-4 text-center border-t-2 border-amber-500/80">
          <div className="max-w-3xl mx-auto flex flex-col items-center justify-center">
            <div className="islamic-star-accent mb-3"></div>
            <p className="text-indigo-200/90 text-xs font-medium mb-1.5">
              جميع الحقوق محفوظة &copy; {new Date().getFullYear()} مجمع {siteName}
            </p>
            <p className="text-indigo-300 text-[11px] font-semibold flex items-center gap-1 justify-center">
              صُنع بحب لخدمة كتاب الله <Heart size={12} className="text-amber-500 fill-amber-500 shrink-0" />
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
};

