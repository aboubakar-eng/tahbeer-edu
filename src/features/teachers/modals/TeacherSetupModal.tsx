import React, { useState } from "react";
import {
  CheckCircle, XCircle
} from "lucide-react";
import { motion } from "motion/react";
import {
  Teacher
} from "../../../types";
import { apiFetch } from "../../../utils/api";
import { pushToCloud } from "../../../services/cloudSync";
import { FormField } from "../../../components/FormField";

export function TeacherSetupModal({
  teacher,
  onClose,
  onAccountSaved,
}: {
  teacher: Teacher;
  onClose: () => void;
  onAccountSaved: (t: Teacher) => void;
}) {
  const [step, setStep] = useState<1 | 2>(1);
  const [formData, setFormData] = useState({
    teacherId: teacher.id,
    username: "",
    email: "",
    password: "",
  });
  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleCreateAndActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (!formData.username) {
      setError("الرجاء إدخال اسم المستخدم");
      setLoading(false);
      return;
    }
    if (!formData.email) {
      setError("الرجاء إدخال البريد الإلكتروني");
      setLoading(false);
      return;
    }
    if (!formData.password) {
      setError("الرجاء إدخال كلمة المرور");
      setLoading(false);
      return;
    }

    try {
      const token = localStorage.getItem("sms_auth_token");
      const response = await apiFetch("/api/admin/users/setup-account", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...formData,
          role: teacher.role === "supervisor" ? "admin" : "teacher",
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.message || data.error || "فشلت عملية تهيئة الحساب",
        );
      }

      setStep(2);
    } catch (err: any) {
      setError(err.message || "حدث خطأ في الشبكة أو السيرفر");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode) {
      setError("الرجاء إدخال رمز التحقق المتكون من 6 أرقام");
      return;
    }

    setError("");
    setLoading(true);

    try {
      const token = localStorage.getItem("sms_auth_token");
      const response = await apiFetch("/api/admin/users/confirm-setup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          teacherId: teacher.id,
          otpCode: otpCode,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.message || data.error || "رمز التحقق غير صحيح أو انتهت صلاحيته",
        );
      }

      setSuccess(
        "تم تفعيل حساب المعلم بنجاح وبث بيانات الدخول والتحقق الآمن لمجلسه!",
      );

      onAccountSaved({
        ...teacher,
        hasAccount: true,
        username: formData.username,
        email: formData.email,
      });

      pushToCloud().catch(err => console.warn('Background sync failed:', err));

      setTimeout(() => {
        onClose();
      }, 2500);
    } catch (err: any) {
      setError(err.message || "حدث خطأ أثناء تأكيد رمز التحقق");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative z-10 w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center shrink-0">
          <h3 className="text-lg font-bold text-slate-800">
            {step === 1
              ? "🔑 إعداد وتفعيل حساب الولوج الآمن"
              : "📬 تأكيد الرمز المستلم"}
          </h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-200 rounded-lg text-slate-400"
          >
            <XCircle size={20} />
          </button>
        </div>

        {success ? (
          <div className="p-8 text-center space-y-4">
            <div className="mx-auto w-16 h-16 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center">
              <CheckCircle size={36} className="animate-bounce" />
            </div>
            <h4 className="text-xl font-black text-slate-800">
              تم التفعيل والربط
            </h4>
            <p className="text-xs text-slate-500 font-bold leading-relaxed">
              {success}
            </p>
          </div>
        ) : (
          <div className="p-6 space-y-4 text-right">
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-100 text-rose-600 rounded-2xl text-xs font-bold leading-relaxed">
                ⚠️ {error}
              </div>
            )}

            {step === 1 ? (
              <form onSubmit={handleCreateAndActivate} className="space-y-4">
                <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 text-amber-800 text-xs font-bold leading-relaxed">
                  أنتم تقومون بتعريف حساب الدخول للزميل:{" "}
                  <span className="underline">{teacher.fullName}</span>. سيتم
                  توليد رمز تحقق OTP حقيقي وبثه لمرسلات بريد الجيميل فور النقر
                  على "إنشاء وتفعيل الحساب".
                </div>

                <FormField label="الرقم الوظيفي للمعلم (مغلق)">
                  <input
                    type="text"
                    disabled
                    className="form-input w-full p-2.5 border rounded-xl bg-slate-100 text-slate-400 font-mono text-center"
                    value={formData.teacherId}
                  />
                </FormField>

                <FormField label="اسم المستخدم المخصص">
                  <input
                    type="text"
                    required
                    dir="ltr"
                    className="form-input w-full p-2.5 border rounded-xl font-mono text-xs text-left"
                    value={formData.username}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        username: e.target.value
                          .replace(/\s+/g, "")
                          .toLowerCase(),
                      })
                    }
                    placeholder="e.g. mohammed_99"
                  />
                </FormField>

                <FormField label="البريد الإلكتروني الحقيقي (لاستقبال الـ OTP)">
                  <input
                    type="email"
                    required
                    dir="ltr"
                    className="form-input w-full p-2.5 border rounded-xl font-mono text-xs text-left"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        email: e.target.value.replace(/\s+/g, ""),
                      })
                    }
                    placeholder="username@gmail.com"
                  />
                </FormField>

                <FormField label="كلمة المرور الابتدائية">
                  <input
                    type="text"
                    required
                    dir="ltr"
                    className="form-input w-full p-2.5 border rounded-xl font-mono text-xs text-left"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    placeholder="********"
                  />
                </FormField>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 py-3 text-sm font-semibold text-slate-500 hover:bg-slate-100 rounded-xl animate-none"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 text-sm font-black bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-lg shadow-indigo-100 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading
                      ? "جاري البث والتهيئة..."
                      : "إنشاء وتفعيل الحساب 🚀"}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100 text-indigo-800 text-xs font-bold leading-relaxed">
                  تم إرسال الرمز المكون من 6 أرقام إلى البريد الإلكتروني{" "}
                  <span className="font-mono text-xs underline">
                    {formData.email}
                  </span>
                  . يرجى كتابة الرمز هنا لتأكيد تفعيل الحساب فورياً.
                </div>

                <FormField label="رمز التحقق OTP المرسل">
                  <input
                    type="text"
                    required
                    maxLength={6}
                    dir="ltr"
                    className="form-input w-full p-3 border rounded-xl font-mono text-xl text-center font-bold tracking-[0.5em] focus:ring-2 focus:ring-indigo-500"
                    placeholder="******"
                    value={otpCode}
                    onChange={(e) =>
                      setOtpCode(e.target.value.replace(/\D/g, ""))
                    }
                  />
                </FormField>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex-1 py-3 text-sm font-semibold text-slate-500 hover:bg-slate-100 rounded-xl"
                  >
                    رجوع للبيانات
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 text-sm font-black bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-lg shadow-emerald-100 flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {loading
                      ? "تأكيد الرمز المرفق..."
                      : "تأكيد وتفعيل الحساب بقوة ✅"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
