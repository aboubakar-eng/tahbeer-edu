/**
 * @module src/features/communication/PortableDispatchPortal
 * واجهة إرسال الرسائل المحمولة عبر المتصفح (?dispatch=<token>) بهوية Tahbeer Emerald.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  Send,
  Copy,
  Check,
  Download,
  RefreshCw,
  Search,
  AlertCircle,
  MessageSquare,
  CheckCircle2,
} from 'lucide-react';
import { apiFetch } from '../../utils/api';
import {
  PortableSenderItem,
  PortableSenderPayload,
  downloadStandaloneDispatchHtml,
  normalizeWhatsAppPhone,
  formatOfficialWhatsAppSendUri,
  decodeDispatchPayloadFromBase64,
} from './portableSender';

export interface PortableDispatchPortalProps {
  token: string;
}

export function PortableDispatchPortal({ token }: PortableDispatchPortalProps) {
  const [batch, setBatch] = useState<PortableSenderPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sentMap, setSentMap] = useState<Record<string, boolean>>({});
  const [openedMap, setOpenedMap] = useState<Record<string, boolean>>({});
  const [filter, setFilter] = useState<'all' | 'pending' | 'sent'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const effectiveBatchId = batch?.batchId || token;
  const storageKey = `tahbeer_dispatch_sent_${effectiveBatchId}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) setSentMap(JSON.parse(saved) || {});
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  const persistSentMap = (next: Record<string, boolean>) => {
    setSentMap(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    // 1. Check if self-contained payload is embedded in URL hash (#data=...)
    if (typeof window !== 'undefined' && window.location.hash) {
      const hashStr = window.location.hash.replace(/^#/, '');
      const hashParams = new URLSearchParams(hashStr);
      const encodedData = hashParams.get('data');
      if (encodedData) {
        const decoded = decodeDispatchPayloadFromBase64(encodedData);
        if (decoded && decoded.items.length > 0) {
          setBatch(decoded);
          setLoading(false);
          return () => {
            active = false;
          };
        }
      }
    }

    // 2. Otherwise fetch from server by token
    apiFetch(`/api/whatsapp/dispatch-batch/${encodeURIComponent(token)}`)
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data?.error || 'رابط الإرسال غير موجود أو منتهي الصلاحية');
        }
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setBatch({
          batchId: data.token || token,
          title: data.title || 'دفعة إرسال رسائل تحبير',
          siteName: data.siteName || 'نظام تحبير لإدارة الحلقات',
          createdAt: data.createdAt,
          items: Array.isArray(data.items) ? data.items : [],
        });
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'تعذر تحميل دفعة الإرسال');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const itemsWithIds = useMemo(() => {
    if (!batch) return [];
    return batch.items.map((item, idx) => ({
      ...item,
      id: item.id || `msg-${idx + 1}`,
      cleanPhone: normalizeWhatsAppPhone(item.phone),
    }));
  }, [batch]);

  const totalCount = itemsWithIds.length;
  const sentCount = useMemo(
    () => itemsWithIds.filter((i) => Boolean(sentMap[i.id])).length,
    [itemsWithIds, sentMap]
  );
  const pendingCount = totalCount - sentCount;
  const progressPct = totalCount > 0 ? Math.round((sentCount / totalCount) * 100) : 0;

  const nextPendingItem = useMemo(
    () => itemsWithIds.find((i) => !sentMap[i.id]) || null,
    [itemsWithIds, sentMap]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return itemsWithIds.filter((item) => {
      const isSent = Boolean(sentMap[item.id]);
      if (filter === 'pending' && isSent) return false;
      if (filter === 'sent' && !isSent) return false;
      if (q) {
        const matchName = (item.recipientName || '').toLowerCase().includes(q);
        const matchPhone = (item.cleanPhone || '').includes(q);
        if (!matchName && !matchPhone) return false;
      }
      return true;
    });
  }, [itemsWithIds, sentMap, filter, searchQuery]);

  const getStatusLabel = (item: PortableSenderItem) => {
    if (item.attendanceStatus === 'excused') return 'غياب بعذر';
    if (item.attendanceStatus === 'absent') return 'غياب بدون عذر';
    if (item.attendanceStatus === 'missed_recitation' || item.type === 'missed_recitation') {
      return 'عدم إنجاز المقرر';
    }
    if (item.type === 'report') return 'تقرير إنجاز';
    if (item.type === 'schedule') return 'جدول أسبوعي';
    return 'رسالة';
  };

  // Mark conversation as opened without falsely marking as "sent"
  const handleWaLinkOpen = (itemId: string) => {
    setTimeout(() => {
      setOpenedMap((prev) => ({ ...prev, [itemId]: true }));
    }, 250);
  };

  const handleConfirmSent = (itemId: string) => {
    persistSentMap({ ...sentMap, [itemId]: true });
  };

  const handleToggleSent = (itemId: string) => {
    const next = { ...sentMap };
    if (next[itemId]) {
      delete next[itemId];
    } else {
      next[itemId] = true;
    }
    persistSentMap(next);
  };

  const handleResetAll = () => {
    setOpenedMap({});
    persistSentMap({});
  };

  const handleCopyMessage = (item: { id: string; message: string }) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(item.message).then(() => {
        setCopiedId(item.id);
        setTimeout(() => setCopiedId(null), 1500);
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center p-6 text-center" dir="rtl">
        <div className="w-10 h-10 border-3 border-[#064E3B] border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm font-bold text-[#0F172A]">جاري تحميل قائمة الإرسال...</p>
      </div>
    );
  }

  if (error || !batch) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center p-6 text-center" dir="rtl">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full shadow-xs space-y-3">
          <AlertCircle size={36} className="mx-auto text-rose-600" />
          <h2 className="text-base font-extrabold text-[#0F172A]">تعذر فتح رابط الإرسال</h2>
          <p className="text-xs text-slate-600 font-medium leading-relaxed">
            {error || 'رابط الإرسال غير صالح أو انتهت صلاحيته. يمكنك نسخ الرابط المشفر مباشرة من مركز الاتصالات.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#0F172A] pb-14 font-sans" dir="rtl">
      {/* Header */}
      <header className="bg-gradient-to-br from-[#064E3B] to-[#0F172A] text-white px-4 pt-5 pb-6 border-b-2 border-[#C5A46D]">
        <div className="max-w-2xl mx-auto space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold text-[#C5A46D]">{batch.siteName}</div>
              <h1 className="text-lg font-extrabold mt-0.5">{batch.title}</h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => downloadStandaloneDispatchHtml(batch)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20 transition-colors cursor-pointer"
                title="تحميل كملف للكمبيوتر"
              >
                <Download size={14} />
                <span>حفظ كملف</span>
              </button>
              <button
                type="button"
                onClick={handleResetAll}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-colors cursor-pointer"
                title="تصفير حالة الإرسال"
              >
                <RefreshCw size={13} />
                <span>تصفير</span>
              </button>
            </div>
          </div>

          <div className="bg-white/10 border border-white/20 rounded-xl p-3.5">
            <div className="flex items-center justify-between text-xs font-bold mb-2">
              <span>
                تم تأكيد إرسال {sentCount} من {totalCount} (المتبقي: {pendingCount})
              </span>
              <span className="font-mono tabular-nums">{progressPct}%</span>
            </div>
            <div className="w-full h-2 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* Quick Sequential Card */}
        {nextPendingItem ? (
          <div className="bg-white border-2 border-[#064E3B] rounded-2xl p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-[#064E3B]">
              <span>
                الرسالة الحالية في الدور ({itemsWithIds.indexOf(nextPendingItem) + 1} من {totalCount})
              </span>
              <span className={openedMap[nextPendingItem.id] ? 'text-amber-700' : 'text-[#064E3B]'}>
                {openedMap[nextPendingItem.id] ? 'تم فتح المحادثة — أكّد بعد الإرسال' : 'جاهزة للإرسال'}
              </span>
            </div>
            <div>
              <div className="text-base font-extrabold text-[#0F172A]">{nextPendingItem.recipientName}</div>
              <div className="text-xs text-[#64748B] mt-0.5 flex flex-wrap items-center gap-1.5">
                <span>{getStatusLabel(nextPendingItem)}</span>
                {nextPendingItem.circleName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{nextPendingItem.circleName}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums" dir="ltr">
                  +{nextPendingItem.cleanPhone}
                </span>
              </div>
            </div>
            <div className="bg-[#FAF9F6] border border-slate-200 rounded-xl p-3 text-xs text-slate-800 whitespace-pre-wrap max-h-36 overflow-y-auto leading-relaxed">
              {nextPendingItem.message}
            </div>
            <div className="space-y-2">
              <a
                href={formatOfficialWhatsAppSendUri(nextPendingItem.phone, nextPendingItem.message)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleWaLinkOpen(nextPendingItem.id)}
                className="w-full py-3 px-4 bg-[#064E3B] hover:bg-emerald-800 text-white rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition-colors shadow-xs"
              >
                <Send size={16} />
                <span>1. فتح محادثة الواتساب وتجهيز الرسالة</span>
              </a>
              <button
                type="button"
                onClick={() => handleConfirmSent(nextPendingItem.id)}
                className="w-full py-3 px-4 bg-[#0F172A] hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <CheckCircle2 size={16} className="text-emerald-400" />
                <span>2. تم الإرسال في واتساب — الانتقال للطالب التالي ➔</span>
              </button>
            </div>
          </div>
        ) : (
          totalCount > 0 && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-center space-y-1">
              <div className="text-sm font-extrabold text-[#064E3B]">
                اكتمل إرسال جميع الرسائل في هذه الدفعة بنجاح ✓
              </div>
              <div className="text-xs text-emerald-700">تم إرسال {totalCount} رسالة بالكامل</div>
            </div>
          )
        )}

        {/* Filter Tabs & Search */}
        <div className="space-y-2.5">
          <div className="flex bg-slate-200/70 p-1 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                filter === 'all' ? 'bg-white text-[#0F172A] shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              الكل ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('pending')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                filter === 'pending' ? 'bg-white text-[#0F172A] shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              المتبقية ({pendingCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('sent')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                filter === 'sent' ? 'bg-white text-[#0F172A] shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              تم الإرسال ({sentCount})
            </button>
          </div>

          <div className="relative">
            <Search size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث باسم الطالب أو رقم الجوال..."
              className="w-full bg-white border border-slate-200 rounded-xl pr-10 pl-4 py-2.5 text-xs font-bold text-[#0F172A] outline-none focus:border-[#064E3B]"
            />
          </div>
        </div>

        {/* Recipient Cards */}
        <div className="space-y-2.5">
          {filteredItems.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-8 text-center text-slate-500 text-xs font-bold">
              <MessageSquare size={28} className="mx-auto mb-2 opacity-40" />
              لا توجد رسائل مطابقة للفلتر الحالي
            </div>
          ) : (
            filteredItems.map((item) => {
              const isSent = Boolean(sentMap[item.id]);
              const wasOpened = Boolean(openedMap[item.id]);
              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-3.5 transition-colors space-y-2.5 ${
                    isSent
                      ? 'bg-emerald-50/50 border-emerald-200'
                      : wasOpened
                      ? 'bg-amber-50/30 border-amber-300'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold text-[#0F172A]">{item.recipientName}</div>
                      <div className="text-xs text-[#64748B] mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span>{getStatusLabel(item)}</span>
                        {item.circleName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.circleName}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums" dir="ltr">
                          +{item.cleanPhone}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            isSent
                              ? 'text-emerald-700 font-bold'
                              : wasOpened
                              ? 'text-amber-700 font-bold'
                              : 'text-slate-500'
                          }
                        >
                          {isSent
                            ? 'تم الإرسال ✓'
                            : wasOpened
                            ? 'فُتحت المحادثة (بانتظار التأكيد)'
                            : 'بانتظار الإرسال'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleSent(item.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                        isSent
                          ? 'bg-slate-200/70 hover:bg-slate-200 text-slate-700'
                          : 'bg-[#0F172A] hover:bg-slate-800 text-white'
                      }`}
                    >
                      {isSent ? 'تراجع' : 'تأكيد الإرسال ✓'}
                    </button>
                  </div>

                  <div className="bg-[#FAF9F6] border border-slate-200/80 rounded-xl p-2.5 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                    {item.message}
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={formatOfficialWhatsAppSendUri(item.phone, item.message)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => handleWaLinkOpen(item.id)}
                      className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors ${
                        isSent ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-[#064E3B] hover:bg-emerald-800'
                      }`}
                    >
                      <Send size={14} />
                      <span>{isSent ? 'إعادة فتح واتساب' : 'فتح محادثة واتساب'}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyMessage(item)}
                      className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      {copiedId === item.id ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                      <span>{copiedId === item.id ? 'تم النسخ' : 'نسخ النص'}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
