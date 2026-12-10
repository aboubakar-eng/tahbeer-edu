import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { KeyRound, Plus, Copy, Check, ShieldCheck, X, Loader2 } from 'lucide-react';
import { generateAccessCode, getAccessCodes, AccessCodeItem } from '../services/accessCodesService';
import { getComplexId } from '../utils/complexManager';

interface AccessCodesModalProps {
  isOpen: boolean;
  onClose: () => void;
  siteName?: string;
}

export function AccessCodesModal({ isOpen, onClose, siteName }: AccessCodesModalProps) {
  const [codes, setCodes] = useState<AccessCodeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  const complexId = getComplexId() || 'DEFAULT';

  useEffect(() => {
    if (isOpen) {
      loadCodes();
    }
  }, [isOpen]);

  const loadCodes = async () => {
    setLoading(true);
    try {
      const list = await getAccessCodes(complexId);
      setCodes(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const newCode = await generateAccessCode(complexId, 'device');
      setCodes(prev => [newCode, ...prev]);
    } catch (err) {
      console.error(err);
    } finally {
      setGenerating(false);
    }
  };

  const copyToClipboard = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeId(id);
    setTimeout(() => setCopiedCodeId(null), 2000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 text-right border border-slate-100 flex flex-col max-h-[85vh]"
        dir="rtl"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-50 text-[#D9952C] rounded-xl border border-amber-100">
              <KeyRound size={22} />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-800">أكواد الانضمام للمجمع</h3>
              <p className="text-xs text-slate-500 font-bold">{siteName || 'أكواد ربط الأجهزة للمعلمين والمشرفين'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-xl transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex items-center justify-between mb-4">
          <p className="text-xs text-slate-600 font-extrabold">
            ولّد كوداً مكوناً من 6 أرقام لتزويده للمعلم أو الجهاز للربط بالمجمع.
          </p>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="px-3.5 py-2 bg-[#304B68] hover:bg-[#24384e] text-white rounded-xl text-xs font-black transition-all flex items-center gap-1.5 shrink-0 shadow-sm disabled:opacity-50"
          >
            {generating ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
            <span>توليد كود جديد</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 pl-1">
          {loading ? (
            <div className="py-12 text-center text-slate-400 flex flex-col items-center gap-2">
              <Loader2 size={24} className="animate-spin text-[#D9952C]" />
              <span className="text-xs font-bold">جاري تحميل الأكواد...</span>
            </div>
          ) : codes.length === 0 ? (
            <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-2xl">
              <ShieldCheck className="mx-auto text-slate-300 mb-2" size={36} />
              <p className="text-xs font-bold text-slate-500">لا توجد أكواد انضمام حالياً.</p>
              <p className="text-[11px] text-slate-400 font-bold mt-1">انقر فوق "توليد كود جديد" لإنشاء أول كود.</p>
            </div>
          ) : (
            codes.map(c => (
              <div
                key={c.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                  c.used ? 'bg-slate-50 border-slate-200 opacity-60' : 'bg-amber-50/40 border-amber-200/80 hover:border-amber-300'
                }`}
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-black text-slate-800 tracking-wider" dir="ltr">
                      {c.code}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                        c.used ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {c.used ? 'مُستخدم' : 'صالح للربط'}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-bold">
                    تاريخ الإنشاء: {new Date(c.createdAt).toLocaleDateString('ar-SA')}
                  </p>
                </div>

                <button
                  onClick={() => copyToClipboard(c.code, c.id)}
                  className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700 text-xs font-bold transition-all flex items-center gap-1 shrink-0"
                >
                  {copiedCodeId === c.id ? (
                    <>
                      <Check size={14} className="text-emerald-600" />
                      <span className="text-emerald-600 font-black">تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} />
                      <span>نسخ الكود</span>
                    </>
                  )}
                </button>
              </div>
            ))
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 mt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors"
          >
            إغلاق
          </button>
        </div>
      </motion.div>
    </div>
  );
}
