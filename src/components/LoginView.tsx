import { apiFetch } from "../utils/api";
import { attemptLocalLogin, getStoredServerUrl, setStoredServerUrl } from "../utils/localAuth";
import { isProtectedGeneralSupervisor } from "../utils/adminPermissionsGuard";
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Lock, Loader2, Server, Globe, Check } from 'lucide-react';
import { BaraaLogo } from "./BrandComponents";
import ForgotPasswordModal from "./ForgotPasswordModal";
import {
  extractUserFirstName,
  markFreshLoginForWelcomeCelebration,
} from "./WelcomeReturnCelebrationModal";

const DecorativeStar = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 200 200" className={className} xmlns="http://www.w3.org/2000/svg">
    <g stroke="currentColor" strokeWidth="1.5" fill="none">
      {/* Outer circles */}
      <circle cx="100" cy="100" r="95" opacity="0.3" />
      <circle cx="100" cy="100" r="85" opacity="0.4" strokeDasharray="4 6" />
      <circle cx="100" cy="100" r="75" opacity="0.6" />
      
      {/* 8-point star (base) */}
      <g transform="translate(100 100)">
        <g opacity="0.8">
          <rect x="-45" y="-45" width="90" height="90" />
          <rect x="-45" y="-45" width="90" height="90" transform="rotate(45)" />
        </g>
        {/* 8-point star (offset for 16-point effect) */}
        <g transform="rotate(22.5)" opacity="0.3">
          <rect x="-45" y="-45" width="90" height="90" />
          <rect x="-45" y="-45" width="90" height="90" transform="rotate(45)" />
        </g>
        {/* Inner star */}
        <g transform="rotate(11.25) scale(0.6)" opacity="0.6">
          <rect x="-45" y="-45" width="90" height="90" />
          <rect x="-45" y="-45" width="90" height="90" transform="rotate(45)" />
        </g>
      </g>
      
      {/* Inner circles and core */}
      <circle cx="100" cy="100" r="30" strokeDasharray="3 3" opacity="0.7" />
      <circle cx="100" cy="100" r="15" fill="currentColor" opacity="0.9" />
      <circle cx="100" cy="100" r="5" fill="#fff" />
    </g>
  </svg>
);

const FloatingParticles = () => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
    {[...Array(12)].map((_, i) => (
      <motion.div
        key={i}
        className="absolute w-1.5 h-1.5 bg-[#D9952C] rounded-full blur-[1px]"
        initial={{
          x: Math.random() * window.innerWidth,
          y: Math.random() * window.innerHeight,
          opacity: Math.random() * 0.5 + 0.2,
          scale: Math.random() * 1.5 + 0.5,
        }}
        animate={{
          y: [null, Math.random() * -100 - 50],
          x: [null, (Math.random() - 0.5) * 100],
          opacity: [null, Math.random() * 0.8 + 0.4, 0],
        }}
        transition={{
          duration: Math.random() * 10 + 10,
          repeat: Infinity,
          ease: "linear",
        }}
      />
    ))}
  </div>
);

const TypewriterEffect = ({ words }: { words: string[] }) => {
  const [index, setIndex] = useState(0);
  const [subIndex, setSubIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (!isDeleting && subIndex === words[index].length) {
        setTimeout(() => setIsDeleting(true), 2000);
        return;
      }
      
      if (isDeleting && subIndex === 0) {
        setIsDeleting(false);
        setIndex((prev) => (prev + 1) % words.length);
        return;
      }

      setSubIndex((prev) => prev + (isDeleting ? -1 : 1));
    }, isDeleting ? 40 : 100);

    return () => clearTimeout(timeout);
  }, [subIndex, index, isDeleting, words]);

  return (
    <h2 className="text-4xl lg:text-5xl font-black text-[#304B68] flex justify-center items-center min-h-[1.5em]" dir="ltr">
      <span className="text-[#D9952C] font-light opacity-80 animate-pulse font-sans ml-2">|</span>
      <span dir="rtl">{words[index].substring(0, subIndex)}</span>
    </h2>
  );
};

export function LoginView({
  onLogin,
  onSuccessLogin,
}: {
  onLogin: (u: string, p: string) => void;
  onSuccessLogin?: (user: any) => void;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [isOtpStep, setIsOtpStep] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [tempCode, setTempCode] = useState<string | undefined>(undefined);
  const [error, setError] = useState(() => {
    if (typeof window !== "undefined") {
      const savedReason = localStorage.getItem("sms_logout_save_error_reason");
      if (savedReason) {
        localStorage.removeItem("sms_logout_save_error_reason");
        return savedReason;
      }
    }
    return "";
  });
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);
  const [welcomeFirstName, setWelcomeFirstName] = useState("");
  const [showServerModal, setShowServerModal] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState(() => getStoredServerUrl());
  const [serverSavedMsg, setServerSavedMsg] = useState("");

  const siteName = localStorage.getItem("sms_site_name") || "تحبير";
  const siteLogo = localStorage.getItem("sms_site_logo") || "/logo.png";

  const resolveDisplayFullName = (userObj: any): string => {
    const rawName = (userObj?.fullName || "").trim();
    const rawUser = (userObj?.username || "").trim();
    try {
      const savedTeachers = JSON.parse(localStorage.getItem("sms_teachers") || "[]");
      if (Array.isArray(savedTeachers)) {
        const matched = savedTeachers.find(
          (t: any) =>
            t &&
            (t.id === userObj?.id ||
              t.id === userObj?.teacherId ||
              (rawUser && t.username === rawUser)),
        );
        if (matched?.fullName) {
          return String(matched.fullName).trim();
        }
      }
    } catch {
      // Ignore parse error
    }
    return rawName || rawUser;
  };

  const handleSaveServerUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setStoredServerUrl(serverUrlInput);
    setServerSavedMsg("تم حفظ رابط الخادم بنجاح!");
    setTimeout(() => {
      setServerSavedMsg("");
      setShowServerModal(false);
    }, 1500);
  };

  const executeSuccessfulLogin = (userObj: any, tokenVal: string) => {
    localStorage.setItem("sms_auth_token", tokenVal);
    localStorage.removeItem("sms_logout_save_error_reason");
    window.dispatchEvent(new Event('sms-login-success'));

    const isAdminOrSupervisor = userObj.role === "admin" || userObj.role === "supervisor";
    const isPrimaryAdmin = isProtectedGeneralSupervisor(userObj);
    const resolvedFullName = resolveDisplayFullName(userObj);
    const mappedUser = {
      id: userObj.id || userObj.teacherId,
      fullName: resolvedFullName,
      username: userObj.username,
      role: isAdminOrSupervisor ? "supervisor" : "teacher",
      email: userObj.email || "",
      ...(isPrimaryAdmin ? { isSuperAdmin: true } : {}),
    };

    localStorage.setItem("sms_logged_in_user", JSON.stringify(mappedUser));
    localStorage.setItem("sms_user_role", isAdminOrSupervisor ? "admin" : "teacher");
    setWelcomeFirstName(extractUserFirstName(resolvedFullName));
    markFreshLoginForWelcomeCelebration();
    if (onSuccessLogin) {
      setShowSuccessOverlay(true);
      setTimeout(() => onSuccessLogin(mappedUser), 1500);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");
    setLoading(true);

    try {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          password: password,
          rememberMe: rememberMe,
        }),
      });

      const data = await res.json();
      
      if (res.ok && data.success) {
        if (data.requiresOtp) {
          setIsOtpStep(true);
          setSuccessMessage(data.message || "الرجاء إدخال رمز التحقق المرسل.");
          return;
        }

        executeSuccessfulLogin(data.user, data.token);
        return;
      }

      // If backend explicitly rejected credentials or returned an error message
      if ((res.status === 401 || res.status === 403 || res.status === 429 || res.status === 400) && data.error && !data.error.includes('رمز 404')) {
        throw new Error(data.error);
      }

      // Fallback check only for serverless static hosts (e.g. tahbeer.web.app where /api returns 404)
      if (res.status === 404) {
        const localUser = attemptLocalLogin(username, password);
        if (localUser) {
          executeSuccessfulLogin(localUser, 'local_session_' + Date.now());
          return;
        }
      }

      throw new Error(data.error || "اسم المستخدم أو كلمة المرور غير صحيحة.");
    } catch (err: any) {
      setError(err.message || "حدث خطأ أثناء تسجيل الدخول.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMessage("");

    if (!otpCode.trim() || otpCode.length !== 6) {
      setError("الرجاء إدخال رمز تحقق صالح مكون من 6 أرقام.");
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          otpCode: otpCode.trim(),
          rememberMe: rememberMe,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        localStorage.setItem("sms_auth_token", data.token);
        localStorage.removeItem("sms_logout_save_error_reason");
        window.dispatchEvent(new Event('sms-login-success'));

        const isAdminOrSupervisor = data.user.role === "admin" || data.user.role === "supervisor";
        const isPrimaryAdmin = isProtectedGeneralSupervisor(data.user);
        const resolvedFullName = resolveDisplayFullName(data.user);
        const mappedUser = {
          id: data.user.id,
          fullName: resolvedFullName,
          username: data.user.username,
          role: isAdminOrSupervisor ? "supervisor" : "teacher",
          email: data.user.email,
          ...(isPrimaryAdmin ? { isSuperAdmin: true } : {}),
        };

        localStorage.setItem("sms_logged_in_user", JSON.stringify(mappedUser));
        localStorage.setItem("sms_user_role", isAdminOrSupervisor ? "admin" : "teacher");
        setWelcomeFirstName(extractUserFirstName(resolvedFullName));
        markFreshLoginForWelcomeCelebration();
        if (onSuccessLogin) {
          setShowSuccessOverlay(true);
          setTimeout(() => onSuccessLogin(mappedUser), 2000);
        }
      } else {
        setError(data.error || "رمز التحقق غير صحيح، يرجى المحاولة مجدداً.");
      }
    } catch (err: any) {
      setError(err.message || "حدث خطأ أثناء الاتصال بالخادم والتحقق من الـ OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 relative w-full overflow-hidden" dir="rtl">
      
      {/* Animated Islamic Pattern Background */}
      <motion.div 
        className="absolute inset-0 islamic-pattern z-0"
        animate={{ opacity: [0.6, 1, 0.6] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />

      
      {/* Decorative Ornaments & Particles */}
      <FloatingParticles />
      
      {/* Top Left Ornament */}
      <motion.div 
        className="absolute -top-40 -left-40 w-[36rem] h-[36rem] text-[#D9952C] opacity-[0.06] pointer-events-none z-0"
        animate={{ rotate: 360 }}
        transition={{ duration: 150, repeat: Infinity, ease: "linear" }}
      >
        <DecorativeStar className="w-full h-full" />
      </motion.div>

      {/* Bottom Right Ornament */}
      <motion.div 
        className="absolute -bottom-40 -right-40 w-[36rem] h-[36rem] text-[#D9952C] opacity-[0.06] pointer-events-none z-0"
        animate={{ rotate: -360 }}
        transition={{ duration: 180, repeat: Infinity, ease: "linear" }}
      >
        <DecorativeStar className="w-full h-full" />
      </motion.div>

      {/* Centered Content Wrapper */}
      <div className="flex flex-col lg:flex-row items-center justify-center w-full max-w-5xl mx-auto relative z-10 gap-8 lg:gap-12 xl:gap-16 px-6">
        
        {/* Right Side - Branding/Hero */}
        <div className="hidden lg:flex flex-col items-center justify-center relative z-10 w-full lg:w-1/2 max-w-md">
          <motion.div 
            animate={{ y: [0, -15, 0] }} 
            transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
            className="w-56 h-56 lg:w-72 lg:h-72 mb-10 relative flex items-center justify-center"
          >
            {/* Golden Glow Effect */}
            <div className="absolute inset-0 bg-[#D9952C] rounded-full blur-[100px] opacity-[0.3] animate-pulse" style={{ transform: 'scale(0.8)' }} />
            
            <img 
              src={siteLogo} 
              alt="شعار المنصة" 
              className="w-full h-full object-contain drop-shadow-2xl relative z-10" 
              onError={(e) => {
                // Fallback to text if /logo.png doesn't exist
                e.currentTarget.style.display = 'none';
                e.currentTarget.parentElement?.classList.add('bg-slate-200/50', 'rounded-full', 'border-4', 'border-white', 'shadow-xl', 'backdrop-blur-sm');
                e.currentTarget.parentElement!.innerHTML = '<span class="text-slate-400 font-bold text-xl z-10 relative">ارفع الشعار بالملفات</span><svg class="w-56 h-56 opacity-20 absolute" .../>';
              }}
            />
          </motion.div>
          
          <div className="text-center">
            <div className="w-10 h-1 bg-[#D9952C] mx-auto mb-5 rounded-full" />
            <h1 className="text-3xl lg:text-4xl font-extrabold text-[#304B68] leading-[1.4] mb-2 tracking-tight">
              إدارة متكاملة لـ
            </h1>
            <TypewriterEffect words={["متابعة الطلاب", "إصدار التقارير", "المجمعات القرآنية"]} />
          </div>
          <p className="text-slate-500 font-semibold text-sm mt-8 max-w-sm text-center leading-relaxed">
            منصة تحبير توفر لك كل ما تحتاجه لإدارة المجمعات القرآنية بواجهة عصرية واحترافية.
          </p>
        </div>

        {/* Divider */}
        <div className="hidden lg:block w-px h-[50vh] bg-gradient-to-b from-transparent via-slate-200 to-transparent mx-4"></div>

        {/* Left Side - Login Card */}
        <div className="flex items-center justify-center w-full lg:w-1/2 max-w-[380px] relative z-10">
          <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="w-full bg-white rounded-[1.5rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] overflow-hidden border border-slate-100 p-7 sm:p-8"
          >
            {/* Form Header */}
          <div className="flex flex-col items-center mb-8">
            <h2 className="text-[28px] font-extrabold text-[#304B68] mb-1.5">منصة تحبير</h2>
            <p className="text-[12px] font-semibold text-[#D9952C]">نظام الإدارة الشامل وبوابة المتابعة الذكية</p>
            
            <div className="flex items-center justify-center gap-2 mt-4 relative w-full">
              <div className="absolute inset-x-0 top-1/2 h-[1px] bg-slate-200/60 z-0"></div>
              <div className="flex gap-2.5 bg-white px-4 z-10">
                <div className="w-2.5 h-2.5 border-2 border-[#5C9485] rotate-45"></div>
                <div className="w-2.5 h-2.5 border-2 border-[#D9952C] rotate-45"></div>
                <div className="w-2.5 h-2.5 border-2 border-[#304B68] rotate-45"></div>
              </div>
            </div>
          </div>

          {!isOtpStep ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="bg-[#F5F2EB] rounded-xl p-2.5 text-center mb-6">
                <span className="text-[#304B68] text-[11.5px] font-bold">بوابة تسجيل الدخول الآمن للأعضاء</span>
              </div>

              {error && (
                <div className="p-3 bg-red-50 text-red-700 text-xs font-bold rounded-xl border border-red-200 text-center">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="username_input" className="text-[12px] font-semibold text-[#304B68] block">
                  اسم المستخدم أو البريد الإلكتروني
                </label>
                <div className="relative">
                  <input
                    id="username_input"
                    type="text"
                    required
                    className="w-full bg-white border border-slate-200 focus:border-[#304B68] h-11 pr-10 pl-3 rounded-xl text-sm font-medium outline-none transition-all text-right text-slate-800 placeholder:text-slate-400 shadow-sm"
                    placeholder="أدخل اسم المستخدم أو الإيميل"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={loading}
                  />
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password_input" className="text-[12px] font-semibold text-[#304B68] block">
                  كلمة المرور
                </label>
                <div className="relative">
                  <input
                    id="password_input"
                    type="password"
                    required
                    className="w-full bg-white border border-slate-200 focus:border-[#304B68] h-11 pr-10 pl-3 rounded-xl text-sm font-medium outline-none transition-all text-right text-slate-800 placeholder:text-slate-400 shadow-sm"
                    placeholder="أدخل كلمة المرور"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                  />
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <Lock className="w-4 h-4" />
                  </div>
                </div>
              </div>

              <button
                id="login_submit_btn"
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-[#2C465D] hover:bg-[#1B293A] text-white font-bold rounded-xl shadow-lg shadow-slate-200/50 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 text-[13px] mt-4 relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-white/20 -skew-x-12 translate-x-[-150%] group-hover:translate-x-[150%] transition-transform duration-700 ease-out"></div>
                {loading ? <Loader2 className="w-4 h-4 animate-spin relative z-10" /> : <span className="relative z-10">تسجيل الدخول للنظام</span>}
              </button>

              <div className="flex items-center justify-between pt-3 text-[12px]">
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(true)}
                  className="font-semibold text-slate-400 hover:text-[#304B68] transition-colors"
                >
                  نسيت كلمة المرور؟
                </button>

                <button
                  type="button"
                  onClick={() => setShowServerModal(true)}
                  className="font-semibold text-[#D9952C] hover:text-[#b87c20] transition-colors flex items-center gap-1"
                >
                  <Server className="w-3.5 h-3.5" />
                  <span>ربط السيرفر</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div className="text-center space-y-1 mb-6">
                <span className="inline-block text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-full border border-indigo-100">
                  🔒 التحقق الأمني الثنائي (MFA)
                </span>
                <p className="text-xs text-slate-500 font-medium leading-relaxed mt-3">
                  {successMessage || "تم إرسال رمز الأمان OTP السري المكون من 6 خانات إلى بريدك الإلكتروني المعتمد."}
                </p>
              </div>

              {error && (
                <div className="p-3 bg-red-50 text-red-700 text-xs font-bold rounded-xl border border-red-200 text-center">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold text-[#304B68] text-center block">
                  أدخل رمز الـ OTP
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  className="w-full bg-slate-50 border border-slate-200 focus:border-[#304B68] h-12 rounded-xl text-center text-xl font-bold font-mono tracking-[0.4em] outline-none transition-all text-slate-900 shadow-inner"
                  dir="ltr"
                  placeholder="000000"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                  disabled={loading}
                />
              </div>

              <div className="flex items-center gap-2 justify-center py-2">
                <input
                  id="remember_me_checkbox"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 text-[#2C465D] border-slate-300 rounded focus:ring-[#2C465D] cursor-pointer"
                />
                <label htmlFor="remember_me_checkbox" className="text-[12px] font-medium text-slate-600 cursor-pointer select-none">
                  تذكرني على هذا الجهاز (الموثوق)
                </label>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 bg-[#2C465D] hover:bg-[#1B293A] text-white font-bold rounded-xl shadow-lg shadow-slate-200/50 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 text-[13px] relative overflow-hidden group"
                >
                  <div className="absolute inset-0 bg-white/20 -skew-x-12 translate-x-[-150%] group-hover:translate-x-[150%] transition-transform duration-700 ease-out"></div>
                  {loading ? <Loader2 className="w-4 h-4 animate-spin relative z-10" /> : <span className="relative z-10">تأكيد الدخول والمزامنة</span>}
                </button>
                <button
                  type="button"
                  onClick={() => { setIsOtpStep(false); setOtpCode(""); }}
                  className="w-full h-11 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-[12px] transition-all cursor-pointer flex items-center justify-center"
                >
                  الرجوع للخلف
                </button>
              </div>
            </form>
          )}
          
          {showForgotPassword && (
            <ForgotPasswordModal onClose={() => setShowForgotPassword(false)} />
          )}

          {showServerModal && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs" dir="rtl">
              <div className="w-full max-w-sm bg-white rounded-3xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95">
                <div className="flex items-center gap-2 mb-4 text-[#304B68]">
                  <Server size={20} className="text-[#D9952C]" />
                  <h3 className="font-extrabold text-base">ربط خادم النظام (Server URL)</h3>
                </div>
                
                <p className="text-xs text-slate-500 leading-relaxed mb-4">
                  إذا كنت تدخل من تطبيق الويب الخارجي أو من الجوال، يمكنك إدخال رابط خادم Express الخاص بمجمعك هنا. (اتركه فارغاً للاعتماد على الوضع التلقائي).
                </p>

                {serverSavedMsg && (
                  <div className="mb-3 p-2.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-200 text-center flex items-center justify-center gap-1.5">
                    <Check size={14} />
                    <span>{serverSavedMsg}</span>
                  </div>
                )}

                <form onSubmit={handleSaveServerUrl} className="space-y-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700 block mb-1">
                      عنوان الخادم (مثال: http://192.168.1.100:3000)
                    </label>
                    <input
                      type="text"
                      placeholder="اتركه فارغاً للوضع التلقائي"
                      value={serverUrlInput}
                      onChange={(e) => setServerUrlInput(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 focus:border-[#304B68] h-10 px-3 rounded-xl text-xs font-mono outline-none text-left"
                      dir="ltr"
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="submit"
                      className="flex-1 h-10 bg-[#304B68] hover:bg-[#1B293A] text-white font-bold rounded-xl text-xs transition-colors"
                    >
                      حفظ وتطبيق
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowServerModal(false)}
                      className="h-10 px-4 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold rounded-xl text-xs transition-colors"
                    >
                      إلغاء
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </motion.div>
      </div>
      </div>

      {/* Success Loading Overlay */}
      <AnimatePresence>
        {showSuccessOverlay && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-50/95 backdrop-blur-md"
            dir="rtl"
          >
            <div className="flex flex-col items-center">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="w-16 h-16 border-4 border-slate-200 border-t-[#D9952C] border-r-[#304B68] rounded-full shadow-lg mb-6"
              />
              <motion.h3 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-2xl font-black text-[#304B68] mb-2"
              >
                {welcomeFirstName ? `مرحباً بك ${welcomeFirstName}` : "مرحباً بك"}
              </motion.h3>
              <motion.p 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-[#D9952C] font-bold"
              >
                جاري التحقق وتجهيز مساحة العمل...
              </motion.p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


