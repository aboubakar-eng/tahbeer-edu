/**
 * @module src/features/communication/PortableSenderModal
 * نافذة رابط الإرسال المباشر لمتصفح الجوال (Safari / Chrome) مع باركود QR وتحميل ملف HTML.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Download,
  Share2,
  Link2,
  Copy,
  Check,
  XCircle,
  ExternalLink,
  Smartphone,
  FileCode2,
  Loader2,
  Send,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import QRCode from 'qrcode';
import { apiFetch } from '../../utils/api';
import {
  PortableSenderItem,
  PortableSenderPayload,
  downloadStandaloneDispatchHtml,
  shareStandaloneDispatchHtml,
  buildStandaloneDispatchWebUrl,
} from './portableSender';

export interface PortableSenderModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: PortableSenderItem[];
  batchTitle?: string;
  siteName?: string;
}

export function PortableSenderModal({
  isOpen,
  onClose,
  items,
  batchTitle,
  siteName,
}: PortableSenderModalProps) {
  const [dispatchToken, setDispatchToken] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [isCreatingLink, setIsCreatingLink] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloadedSuccess, setDownloadedSuccess] = useState(false);

  const localPayload: PortableSenderPayload = useMemo(() => {
    const dateStr = new Date().toISOString().split('T')[0];
    const baseOrigin = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '';
    return {
      batchId: dispatchToken || `local-${dateStr}-${items.length}`,
      title: batchTitle || `إرسال رسائل تحبير - ${dateStr}`,
      siteName: siteName || 'نظام تحبير لإدارة الحلقات',
      createdAt: new Date().toISOString(),
      webBaseUrl: baseOrigin,
      items: items.map((item, idx) => ({
        ...item,
        id: item.id || `msg-${idx + 1}`,
      })),
    };
  }, [items, batchTitle, siteName, dispatchToken]);

  const dispatchUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    if (dispatchToken) {
      return `${window.location.origin}${window.location.pathname}?dispatch=${encodeURIComponent(dispatchToken)}`;
    }
    return buildStandaloneDispatchWebUrl(localPayload);
  }, [dispatchToken, localPayload]);

  const selfContainedDispatchUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return buildStandaloneDispatchWebUrl(localPayload);
  }, [localPayload]);

  useEffect(() => {
    if (!isOpen || items.length === 0) {
      setDispatchToken(null);
      setQrDataUrl(null);
      setLinkError(null);
      setCopiedLink(false);
      setDownloadedSuccess(false);
      return;
    }

    let active = true;
    setIsCreatingLink(true);
    setLinkError(null);

    const authToken = localStorage.getItem('sms_auth_token');
    apiFetch('/api/whatsapp/dispatch-batch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: JSON.stringify({
        title: localPayload.title,
        siteName: localPayload.siteName,
        items: localPayload.items,
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.error || 'تعذر إنشاء رابط الإرسال المباشر');
        }
        return res.json();
      })
      .then(async (data) => {
        if (!active) return;
        const token = data.token;
        setDispatchToken(token);
        if (token && typeof window !== 'undefined') {
          const url = `${window.location.origin}${window.location.pathname}?dispatch=${encodeURIComponent(token)}`;
          const qr = await QRCode.toDataURL(url, {
            width: 210,
            margin: 1,
            color: { dark: '#0F172A', light: '#FFFFFF' },
          });
          if (active) setQrDataUrl(qr);
        }
        setIsCreatingLink(false);
      })
      .catch((err) => {
        if (!active) return;
        setLinkError(err?.message || 'تم توليد الرابط المشفر الذاتي بدلاً من الرابط القصير');
        setIsCreatingLink(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, items]);

  const handleDownloadFile = () => {
    downloadStandaloneDispatchHtml(localPayload);
    setDownloadedSuccess(true);
    setTimeout(() => setDownloadedSuccess(false), 2500);
  };

  const handleShareFile = async () => {
    const shared = await shareStandaloneDispatchHtml(localPayload);
    if (!shared) {
      handleDownloadFile();
    }
  };

  const handleCopyUrl = () => {
    const urlToCopy = selfContainedDispatchUrl || dispatchUrl;
    if (!urlToCopy || !navigator.clipboard?.writeText) return;
    navigator.clipboard.writeText(urlToCopy).then(() => {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    });
  };

  const handleShareLinkNative = async () => {
    const urlToShare = dispatchUrl || selfContainedDispatchUrl;
    if (!urlToShare) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: localPayload.title,
          text: `${localPayload.title} (${items.length} رسالة)`,
          url: urlToShare,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    handleCopyUrl();
  };

  const shareLinkToWhatsAppHref = useMemo(() => {
    const urlToSend = dispatchUrl || selfContainedDispatchUrl;
    if (!urlToSend) return '#';
    const text = `رابط إرسال رسائل تحبير (${items.length} رسالة) — اضغط على الرابط ليفتح مباشرة في متصفح Safari أو Chrome:\n${urlToSend}`;
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
  }, [dispatchUrl, selfContainedDispatchUrl, items.length]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center px-4 py-6 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            className="relative w-full max-w-lg bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200 flex flex-col z-10"
            dir="rtl"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-[#FAF9F6]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#064E3B] text-white flex items-center justify-center shrink-0">
                  <Smartphone size={20} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-[#0F172A]">
                    رابط وملف الإرسال المحمول
                  </h3>
                  <p className="text-xs font-bold text-[#64748B] mt-0.5">
                    تم تجهيز {items.length} رسالة للفتح والإرسال من جوالك أو الكمبيوتر
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-slate-200/60 text-slate-600 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <XCircle size={20} />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[78vh] overflow-y-auto">
              {/* Section 1 (Primary): Direct Safari / Chrome Link & QR Code */}
              <div className="bg-[#FAF9F6] border-2 border-[#064E3B] rounded-2xl p-4 space-y-3.5">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#064E3B] flex items-center justify-center shrink-0 mt-0.5">
                    <Link2 size={18} />
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-[#0F172A]">
                      1. رابط الفتح المباشر في متصفح الجوال (Safari / Chrome)
                    </h4>
                    <p className="text-xs text-[#64748B] font-medium leading-relaxed mt-0.5">
                      موصى به للآيفون والأندرويد: امسح الباركود بكاميرا الجوال أو افتح الرابط في Safari لتنتقل للواتساب مباشرة مع كل طالب.
                    </p>
                  </div>
                </div>

                {isCreatingLink ? (
                  <div className="py-6 flex flex-col items-center justify-center gap-2 text-slate-500">
                    <Loader2 size={24} className="animate-spin text-[#064E3B]" />
                    <span className="text-xs font-bold">جاري تجهيز رابط سفاري وباركود الجوال...</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {qrDataUrl && (
                      <div className="flex flex-col items-center justify-center bg-white border border-slate-200/90 rounded-xl p-3">
                        <img
                          src={qrDataUrl}
                          alt="باركود فتح صفحة الإرسال في سفاري"
                          className="w-40 h-40 rounded-lg border border-slate-100 bg-white p-1"
                        />
                        <span className="text-[11px] font-bold text-[#064E3B] mt-2">
                          وجّه كاميرا الآيفون أو الأندرويد نحو الباركود ليفتح في Safari فوراً
                        </span>
                      </div>
                    )}

                    {linkError && (
                      <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11px] font-bold text-amber-800">
                        {linkError}
                      </div>
                    )}

                    <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-xl p-2">
                      <input
                        type="text"
                        readOnly
                        dir="ltr"
                        value={dispatchUrl || selfContainedDispatchUrl}
                        className="flex-1 bg-transparent text-xs font-mono text-slate-700 outline-none px-2 truncate"
                      />
                      <button
                        type="button"
                        onClick={handleCopyUrl}
                        className="px-3 py-1.5 bg-[#064E3B] hover:bg-emerald-800 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                      >
                        {copiedLink ? <Check size={14} className="text-emerald-300" /> : <Copy size={14} />}
                        <span>{copiedLink ? 'تم نسخ الرابط ✓' : 'نسخ الرابط'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <a
                        href={selfContainedDispatchUrl || dispatchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-3 bg-[#0F172A] hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <ExternalLink size={14} />
                        <span>فتح صفحة الإرسال الآن</span>
                      </a>

                      <a
                        href={shareLinkToWhatsAppHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-[#064E3B] border border-emerald-200 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Send size={14} />
                        <span>إرسال الرابط لواتساب جوالي</span>
                      </a>
                    </div>

                    {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                      <button
                        type="button"
                        onClick={handleShareLinkNative}
                        className="w-full py-2.5 px-3 bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Share2 size={14} />
                        <span>مشاركة الرابط عبر الجوال (AirDrop / الملاحظات / سفاري)</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Section 2: Download Self-Contained Interactive HTML File */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <FileCode2 size={18} />
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-[#0F172A]">
                      2. تحميل كملف مستقل للكمبيوتر أو أندرويد (.html)
                    </h4>
                    <p className="text-xs text-[#64748B] font-medium leading-relaxed mt-0.5">
                      يعمل مباشرة على متصفحات الكمبيوتر وأندرويد بدون إنترنت. (لمستخدمي الآيفون: استخدم الرابط أو الباركود رقم 1 أعلاه ليفتح في Safari مباشرة لأن تطبيق «الملفات» في الآيفون يقيد روابط واتساب).
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadFile}
                    className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-[#0F172A] rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    {downloadedSuccess ? <Check size={16} className="text-emerald-600" /> : <Download size={16} />}
                    <span>{downloadedSuccess ? 'تم تحميل الملف بنجاح ✓' : 'تحميل ملف الإرسال (.html)'}</span>
                  </button>

                  {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                    <button
                      type="button"
                      onClick={handleShareFile}
                      className="py-2.5 px-3.5 bg-white hover:bg-slate-50 text-[#0F172A] border border-slate-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Share2 size={15} />
                      <span>مشاركة الملف</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
