import React from "react";
import {
  Building2,
  Lock,
  Check,
  Copy,
  ShieldCheck,
  Crown,
  Calendar,
  LogOut,
  Sparkles,
  Clock,
  Key,
} from "lucide-react";
import {
  getComplexId,
  getComplexPlan,
  getSubscriptionExpiresAt,
  isSubscriptionActive,
} from "../../../utils/complexManager";
import { SettingsPrivacySection } from "../../../components/SettingsPrivacySection";

export interface ComplexSecurityTabProps {
  complexId: string;
  isActivated: boolean;
  complexCopied: boolean;
  handleCopyComplexCode: () => void;
  setShowPermissions: (v: boolean) => void;
  setShowUnlinkModal: (v: boolean) => void;
  setShowAccessCodesModal: (v: boolean) => void;
}

export function ComplexSecurityTab({
  complexId,
  isActivated,
  complexCopied,
  handleCopyComplexCode,
  setShowPermissions,
  setShowUnlinkModal,
  setShowAccessCodesModal,
}: ComplexSecurityTabProps) {
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 🏢 Complex Tenant Isolation & Site Activation Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border shadow-2xs ${
              isActivated 
                ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                : 'bg-amber-50 text-amber-600 border-amber-100'
            }`}>
              <Building2 size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-slate-800">
                  عزل وتفعيل المجمع السحابي (Tenant Isolation)
                </h3>
                <span className={`inline-flex items-center gap-1 text-[10px] sm:text-xs font-black px-2.5 py-0.5 rounded-full border ${
                  isActivated 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  <span className={`w-2 h-2 rounded-full ${isActivated ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
                  {isActivated ? 'الحالة: نشط (Active)' : 'الحالة: بانتظار التفعيل'}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 font-extrabold mt-0.5">
                تخصيص مسار وقاعدة بيانات سحابية مستقلة ومعزولة تماماً في فايربيس خاصة بمجمعك
              </p>
            </div>
          </div>
        </div>

        <div className="pt-4 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-700 flex items-center justify-between">
              <span>رمز المجمع الفريد (Complex ID):</span>
              {isActivated && (
                <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1">
                  <Lock size={12} />
                  مقفل وغير قابل للتغيير للأمان
                </span>
              )}
            </label>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <div className="relative flex-1 min-w-[240px]">
                <input
                  type="text"
                  value={complexId}
                  readOnly
                  disabled
                  placeholder="رمز المجمع غير محدد"
                  dir="ltr"
                  className="w-full px-4 py-2.5 rounded-xl font-mono text-xs font-bold transition-all outline-none border bg-slate-100 text-slate-600 border-slate-200 cursor-not-allowed select-all shadow-inner"
                />
                <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-slate-400">
                  <Lock size={14} />
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyComplexCode}
                className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border border-slate-200 cursor-pointer shrink-0"
                title="نسخ رمز المجمع"
              >
                {complexCopied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                <span>{complexCopied ? 'تم النسخ' : 'نسخ الرمز'}</span>
              </button>
            </div>

            {isActivated ? (
              <div className="space-y-3 mt-3">
                <div className="flex items-start gap-2 p-3 bg-emerald-50/70 border border-emerald-200/80 rounded-xl text-[11px] text-emerald-900 font-bold leading-relaxed">
                  <ShieldCheck size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    تم قفل الرمز بنجاح وتفعيل الموقع (Active). جميع المعلمين والطلاب والحلقات وسجلات الحضور والغياب والأرشيف المرتبطة بهذا الموقع تُعزل سحابياً وتُحفظ حصراً داخل مسار:
                    <code className="mx-1 px-1.5 py-0.5 bg-white border border-emerald-300 rounded font-mono text-emerald-800 text-[10px]" dir="ltr">
                      complexes/{complexId}
                    </code>
                    ولا يمكن لأي مجمع آخر الوصول إليها أو التداخل معها.
                  </div>
                </div>

                {/* Subscription Details Box (Works 100% Offline) */}
                <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 text-xs font-bold text-slate-700 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Crown size={14} className="text-amber-500" />
                      <span>خطة وباقة المجمع:</span>
                    </span>
                    <span className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-indigo-700 font-black">
                      {getComplexPlan() === 'basic' ? 'الباقة الأساسية' : getComplexPlan() === 'pro' ? 'الباقة المتقدمة ⭐' : 'الباقة الشاملة VIP'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 flex items-center gap-1.5">
                      <Calendar size={14} className="text-indigo-600" />
                      <span>تاريخ انتهاء الاشتراك:</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-slate-900 bg-white px-2 py-0.5 border border-slate-200 rounded">
                        {getSubscriptionExpiresAt() || 'غير محدد (مفتوح)'}
                      </span>
                      <span className="text-[10px] text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full font-black">
                        {isSubscriptionActive().daysRemaining !== undefined
                          ? `متبقي ${isSubscriptionActive().daysRemaining} يوم`
                          : 'نشط'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-400">
                      🔒 التحقق من الترخيص وتاريخ الانتهاء محفوظ محلياً (Offline Ready)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowUnlinkModal(true)}
                        className="px-3.5 py-1.5 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer border border-rose-200 text-xs font-black flex items-center gap-1.5"
                      >
                        <LogOut size={13} />
                        <span>فك ارتباط المجمع</span>
                      </button>
                    </div>
                  </div>

                  {/* Clarification Callout for Unlinking */}
                  <div className="mt-3 bg-amber-50/80 border border-amber-200/90 rounded-xl p-3 text-right space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-black text-amber-800">
                      <Sparkles size={14} className="text-amber-600" />
                      <span>ماذا يفعل زر "فك ارتباط المجمع"؟</span>
                    </div>
                    <p className="text-[11px] text-amber-900/90 leading-relaxed font-bold">
                      يقوم هذا الزر بفصل جهاز الكمبيوتر أو المتصفح الحالي فقط عن هذا المجمع، ليتيح لك ربط هذا الجهاز بمجمع آخر أو إنشاء مجمع جديد.
                      <br />
                      <span className="text-emerald-800 font-black">✔️ أمان تام: فك الارتباط <strong>لا يحذف بيانات مجمعكم إطلاقاً</strong>، بل تظل كافة بيانات الطلاب والحلقات والمعلمين محفوظة في السحابة بأمان.</span>
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3 mt-3">
                <div className="flex items-start gap-2 p-3 bg-amber-50/80 border border-amber-200 rounded-xl text-[11px] text-amber-900 font-bold leading-relaxed">
                  <Clock size={16} className="text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    حساب المجمع بانتظار الاعتماد والتفعيل من إدارة تحبير السحابية ⏳.
                    <br />
                    <span className="text-slate-600 font-normal">
                      لأسباب أمنية وتراخيص النظام، يتم تفعيل المجمعات حصراً من خلال إدارة منصة تحبير المركزية بعد مراجعة الطلب ولا يمكن التفعيل الذاتي.
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      
      
      {/* 🛡️ Permissions Settings */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row gap-5 lg:gap-8 items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl border border-indigo-100 shadow-2xs">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"></path><path d="m9 12 2 2 4-4"></path></svg>
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-800">إدارة الصلاحيات والوصول</h3>
              <p className="text-[11px] sm:text-xs text-slate-500 font-bold mt-1 leading-relaxed">
                تخصيص القوائم والنوافذ المتاحة للمعلمين والمشرفين، أو إعطاء صلاحيات مخصصة لمستخدم محدد.
              </p>
            </div>
          </div>
          <button 
            onClick={() => setShowPermissions(true)}
            className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl transition-all shadow-sm text-xs flex items-center justify-center gap-2 shrink-0"
          >
            تعديل الصلاحيات
          </button>
        </div>
      </div>

      {/* 🔐 Privacy Settings */}
      <SettingsPrivacySection />
      {/* Complex ID & License Management Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4 mb-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-100 shadow-2xs">
              <Building2 size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-slate-800">إدارة ربط المجمع والاشتراك</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800">
                  {getComplexPlan() === 'basic' ? 'الباقة الأساسية' : getComplexPlan() === 'pro' ? 'الباقة المتقدمة ⭐' : 'الباقة الشاملة VIP'}
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 font-bold mt-0.5">
                رمز المجمع: <span className="font-mono text-indigo-600 font-black">{getComplexId() || 'غير مربوط'}</span>
                {getSubscriptionExpiresAt() && ` • ينتهي الاشتراك: ${getSubscriptionExpiresAt()}`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setShowAccessCodesModal(true)}
              className="w-full sm:w-auto px-4 py-2 sm:py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-black rounded-xl transition-all shadow-sm text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Key size={15} />
              <span>أكواد ربط المعلمين 🔑</span>
            </button>
            <button
              type="button"
              onClick={() => setShowUnlinkModal(true)}
              className="w-full sm:w-auto px-4 py-2 sm:py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-black rounded-xl transition-all shadow-2xs text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
            >
              <LogOut size={15} />
              <span>تبديل / فك ارتباط المجمع</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
