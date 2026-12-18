/**
 * @module src/features/communication/portableSender
 * مولد ملفات وروابط الإرسال المحمولة (Self-Contained HTML & Web Dispatch Generator) بهوية Tahbeer Emerald.
 */

export interface PortableSenderItem {
  id?: string;
  recipientName: string;
  phone: string;
  message: string;
  type?: 'attendance' | 'report' | 'schedule' | 'notification' | string;
  attendanceStatus?: 'absent' | 'excused' | string;
  circleName?: string;
}

export interface PortableSenderPayload {
  batchId: string;
  title: string;
  siteName?: string;
  createdAt?: string;
  webBaseUrl?: string;
  items: PortableSenderItem[];
}

export function normalizeWhatsAppPhone(phone: string | undefined | null): string {
  if (!phone) return '';
  let cleaned = phone.replace(/[^0-9]/g, '');
  if (cleaned.startsWith('05') && cleaned.length === 10) {
    cleaned = '966' + cleaned.substring(1);
  } else if (cleaned.startsWith('00')) {
    cleaned = cleaned.substring(2);
  } else if (cleaned.startsWith('5') && cleaned.length === 9) {
    cleaned = '966' + cleaned.substring(9 - 9);
  }
  return cleaned;
}

/**
 * الرابط الرسمي المعتمد من واتساب وسفاري وكروم (Universal Link) لفتح المحادثة مع النص الجاهز.
 */
export function formatOfficialWhatsAppSendUri(phone: string | undefined | null, message?: string): string {
  const cleaned = normalizeWhatsAppPhone(phone);
  if (!cleaned) return '';
  const base = `https://api.whatsapp.com/send?phone=${encodeURIComponent(cleaned)}`;
  if (message) {
    return `${base}&text=${encodeURIComponent(message)}`;
  }
  return base;
}

/**
 * رابط البروتوكول المباشر لتطبيق واتساب.
 */
export function formatDirectWhatsAppAppUri(phone: string | undefined | null, message?: string): string {
  const cleaned = normalizeWhatsAppPhone(phone);
  if (!cleaned) return '';
  const base = `whatsapp://send?phone=${encodeURIComponent(cleaned)}`;
  if (message) {
    return `${base}&text=${encodeURIComponent(message)}`;
  }
  return base;
}

/**
 * رابط واتساب العالمي القصير (wa.me).
 */
export function formatUniversalWhatsAppWebUri(phone: string | undefined | null, message?: string): string {
  return formatOfficialWhatsAppSendUri(phone, message);
}

/**
 * يشفر بيانات الدفعة بصيغة Base64 آمنة لـ UTF-8 لتضمينها في رابط سفاري المباشر (#data=...) دون الاعتماد على الخادم.
 */
export function encodeDispatchPayloadToBase64(payload: PortableSenderPayload): string {
  try {
    const compact = {
      b: payload.batchId || 'tahbeer-batch',
      t: payload.title || 'دفعة إرسال رسائل تحبير',
      s: payload.siteName || 'نظام تحبير لإدارة الحلقات',
      c: payload.createdAt || new Date().toISOString(),
      i: (payload.items || []).map((item, idx) => ({
        id: item.id || `msg-${idx + 1}`,
        n: item.recipientName || `مستلم ${idx + 1}`,
        p: normalizeWhatsAppPhone(item.phone),
        m: item.message || '',
        ty: item.type || 'attendance',
        st: item.attendanceStatus || '',
        ci: item.circleName || '',
      })),
    };
    const jsonStr = JSON.stringify(compact);
    if (typeof window !== 'undefined' && typeof window.btoa === 'function') {
      const utf8Bytes = new TextEncoder().encode(jsonStr);
      let binary = '';
      for (let i = 0; i < utf8Bytes.length; i++) {
        binary += String.fromCharCode(utf8Bytes[i]);
      }
      return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    return Buffer.from(jsonStr, 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  } catch {
    return '';
  }
}

/**
 * يفك تشفير بيانات الدفعة من رابط سفاري المباشر (#data=...).
 */
export function decodeDispatchPayloadFromBase64(encoded: string): PortableSenderPayload | null {
  try {
    if (!encoded) return null;
    const base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '==='.slice((base64.length + 3) % 4);
    let jsonStr = '';
    if (typeof window !== 'undefined' && typeof window.atob === 'function') {
      const binary = window.atob(padded);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      jsonStr = new TextDecoder().decode(bytes);
    } else {
      jsonStr = Buffer.from(padded, 'base64').toString('utf8');
    }
    const parsed = JSON.parse(jsonStr);
    if (!parsed || !Array.isArray(parsed.i)) return null;
    return {
      batchId: parsed.b || 'tahbeer-batch',
      title: parsed.t || 'دفعة إرسال رسائل تحبير',
      siteName: parsed.s || 'نظام تحبير لإدارة الحلقات',
      createdAt: parsed.c || new Date().toISOString(),
      items: parsed.i.map((item: any, idx: number) => ({
        id: item.id || `msg-${idx + 1}`,
        recipientName: item.n || `مستلم ${idx + 1}`,
        phone: item.p || '',
        message: item.m || '',
        type: item.ty || 'attendance',
        attendanceStatus: item.st || '',
        circleName: item.ci || '',
      })),
    };
  } catch {
    return null;
  }
}

/**
 * يبني رابط ويب كامل يفتح مباشرة في سفاري أو كروم ويحتوي على البيانات مشفرة ذاتياً في الـ Hash (#data=...).
 */
export function buildStandaloneDispatchWebUrl(payload: PortableSenderPayload, baseOriginUrl?: string): string {
  const origin =
    baseOriginUrl ||
    payload.webBaseUrl ||
    (typeof window !== 'undefined' ? window.location.origin + window.location.pathname : '');
  if (!origin) return '';
  const encoded = encodeDispatchPayloadToBase64(payload);
  const tokenParam = encodeURIComponent(payload.batchId || 'local');
  return `${origin}?dispatch=${tokenParam}${encoded ? `#data=${encoded}` : ''}`;
}

function escapeHtmlForJsonScript(jsonString: string): string {
  return jsonString
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/**
 * يبني ملف HTML تفاعلي مستقل بذاته (Self-Contained HTML).
 * لا يعلّم على الطالب أنه "تم الإرسال" بمجرد فتح الرابط، بل يفتح المحادثة أولاً ويوفر زر تأكيد حقيقي أو يكتشف مغادرة الصفحة الفعلية لواتساب.
 */
export function buildStandaloneDispatchHtml(payload: PortableSenderPayload): string {
  const normalizedItems = (payload.items || []).map((item, idx) => ({
    id: item.id || `msg-${idx + 1}`,
    recipientName: item.recipientName || `مستلم ${idx + 1}`,
    phone: normalizeWhatsAppPhone(item.phone),
    rawPhone: item.phone || '',
    message: item.message || '',
    type: item.type || 'attendance',
    attendanceStatus: item.attendanceStatus || '',
    circleName: item.circleName || '',
  }));

  const safariWebUrl = buildStandaloneDispatchWebUrl(payload);

  const safeDataJson = escapeHtmlForJsonScript(
    JSON.stringify({
      batchId: payload.batchId || 'tahbeer-batch',
      title: payload.title || 'دفعة إرسال رسائل تحبير',
      siteName: payload.siteName || 'نظام تحبير لإدارة الحلقات',
      createdAt: payload.createdAt || new Date().toISOString(),
      safariWebUrl,
      items: normalizedItems,
    })
  );

  const pageTitle = (payload.title || 'إرسال رسائل تحبير').replace(/[<>"'&]/g, '');

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>${pageTitle}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Readex+Pro:wght@600;700;800&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg-ivory: #FAF9F6;
      --surface: #FFFFFF;
      --surface-muted: #F1F5F9;
      --emerald-primary: #064E3B;
      --emerald-hover: #047857;
      --emerald-soft: #ECFDF5;
      --navy-deep: #0F172A;
      --slate-muted: #64748B;
      --gold-muted: #C5A46D;
      --gold-soft: #FEF3C7;
      --rose-text: #9F1239;
      --rose-soft: #FFE4E6;
      --border: #E2E8F0;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; -webkit-tap-highlight-color: transparent; }
    body {
      background-color: var(--bg-ivory);
      color: var(--navy-deep);
      font-family: 'IBM Plex Sans Arabic', -apple-system, BlinkMacSystemFont, sans-serif;
      line-height: 1.6;
      padding-bottom: 48px;
    }
    h1, h2, h3, h4 {
      font-family: 'Readex Pro', 'IBM Plex Sans Arabic', sans-serif;
    }
    .mono {
      font-family: 'IBM Plex Sans Arabic', 'Cairo', 'IBM Plex Mono', sans-serif;
      font-variant-numeric: tabular-nums;
    }
    .header-bar {
      background: linear-gradient(135deg, var(--emerald-primary) 0%, var(--navy-deep) 100%);
      color: #FFFFFF;
      padding: 20px 16px 22px;
      border-bottom: 3px solid var(--gold-muted);
    }
    .container {
      max-width: 680px;
      margin: 0 auto;
      padding: 0 14px;
    }
    .header-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 14px;
    }
    .brand-kicker {
      font-size: 11px;
      color: var(--gold-muted);
      font-weight: 700;
    }
    .batch-title {
      font-size: 18px;
      font-weight: 800;
      margin-top: 2px;
    }
    .reset-btn {
      background: rgba(255, 255, 255, 0.12);
      color: #FFFFFF;
      border: 1px solid rgba(255, 255, 255, 0.24);
      border-radius: 10px;
      padding: 7px 12px;
      font-size: 11px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
    }
    .progress-card {
      background: rgba(255, 255, 255, 0.1);
      border: 1px solid rgba(255, 255, 255, 0.18);
      border-radius: 14px;
      padding: 12px 14px;
    }
    .progress-stats {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 12px;
      font-weight: 700;
      margin-bottom: 8px;
    }
    .progress-track {
      width: 100%;
      height: 8px;
      background: rgba(255, 255, 255, 0.18);
      border-radius: 99px;
      overflow: hidden;
    }
    .progress-fill {
      height: 100%;
      background: #10B981;
      transition: width 0.25s ease;
    }
    .safari-launch-box {
      background: #FFFBEB;
      border: 2px solid #F59E0B;
      border-radius: 14px;
      padding: 12px 14px;
      margin-top: 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .safari-launch-text {
      font-size: 12px;
      font-weight: 700;
      color: #92400E;
    }
    .safari-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .btn-safari-copy {
      flex: 1;
      background: var(--navy-deep);
      color: #FFFFFF;
      border: none;
      padding: 10px 12px;
      border-radius: 10px;
      font-size: 12px;
      font-weight: 800;
      font-family: inherit;
      cursor: pointer;
    }
    .blocked-warning {
      background: var(--rose-soft);
      border: 1px solid #FB7185;
      color: var(--rose-text);
      border-radius: 12px;
      padding: 11px 13px;
      margin-top: 12px;
      font-size: 12px;
      font-weight: 700;
      display: none;
    }
    .quick-card {
      background: var(--surface);
      border: 2px solid var(--emerald-primary);
      border-radius: 16px;
      padding: 16px;
      margin-top: 16px;
      box-shadow: 0 8px 20px -6px rgba(6, 78, 59, 0.12);
    }
    .quick-label {
      font-size: 11px;
      font-weight: 700;
      color: var(--emerald-primary);
      margin-bottom: 6px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .quick-name {
      font-size: 16px;
      font-weight: 800;
      color: var(--navy-deep);
    }
    .quick-meta {
      font-size: 12px;
      color: var(--slate-muted);
      margin-top: 2px;
      margin-bottom: 10px;
    }
    .quick-msg {
      background: var(--bg-ivory);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 10px 12px;
      font-size: 13px;
      white-space: pre-wrap;
      max-height: 140px;
      overflow-y: auto;
      margin-bottom: 12px;
    }
    .btn-primary-wa {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      background: var(--emerald-primary);
      color: #FFFFFF;
      border: none;
      border-radius: 12px;
      padding: 13px 16px;
      font-size: 14px;
      font-weight: 800;
      font-family: inherit;
      text-decoration: none;
      cursor: pointer;
    }
    .quick-confirm-row {
      display: flex;
      gap: 8px;
      margin-top: 10px;
    }
    .btn-confirm-next {
      flex: 1;
      background: var(--navy-deep);
      color: #FFFFFF;
      border: none;
      border-radius: 11px;
      padding: 11px 14px;
      font-size: 13px;
      font-weight: 800;
      font-family: inherit;
      cursor: pointer;
    }
    .controls-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 16px;
      align-items: center;
      justify-content: space-between;
    }
    .tabs {
      display: flex;
      background: var(--surface-muted);
      padding: 4px;
      border-radius: 12px;
      gap: 4px;
      flex: 1;
    }
    .tab-btn {
      flex: 1;
      border: none;
      background: transparent;
      color: var(--slate-muted);
      font-family: inherit;
      font-size: 12px;
      font-weight: 700;
      padding: 8px 10px;
      border-radius: 9px;
      cursor: pointer;
    }
    .tab-btn.active {
      background: var(--surface);
      color: var(--navy-deep);
      box-shadow: 0 1px 3px rgba(15, 23, 42, 0.08);
    }
    .search-input {
      width: 100%;
      margin-top: 10px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 10px 14px;
      font-family: inherit;
      font-size: 13px;
      font-weight: 600;
      outline: none;
    }
    .list-wrap {
      margin-top: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .item-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 14px;
    }
    .item-card.sent {
      border-color: #A7F3D0;
      background: #F0FDF4;
    }
    .item-card.opened {
      border-color: var(--gold-muted);
    }
    .item-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
    }
    .item-name {
      font-size: 14px;
      font-weight: 800;
      color: var(--navy-deep);
    }
    .item-sub {
      font-size: 12px;
      color: var(--slate-muted);
      margin-top: 2px;
    }
    .item-msg {
      margin-top: 10px;
      padding: 10px 12px;
      background: var(--bg-ivory);
      border: 1px solid var(--border);
      border-radius: 10px;
      font-size: 12.5px;
      white-space: pre-wrap;
      color: #1E293B;
    }
    .item-actions {
      display: flex;
      gap: 8px;
      margin-top: 10px;
      flex-wrap: wrap;
    }
    .btn-send-item {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--emerald-primary);
      color: #FFFFFF;
      border: none;
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 12.5px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
      text-align: center;
      text-decoration: none;
    }
    .btn-secondary {
      background: var(--surface-muted);
      color: var(--navy-deep);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 12px;
      font-size: 12px;
      font-weight: 700;
      font-family: inherit;
      cursor: pointer;
    }
    .empty-box {
      text-align: center;
      padding: 32px 16px;
      background: var(--surface);
      border: 1px dashed var(--border);
      border-radius: 14px;
      color: var(--slate-muted);
      font-size: 13px;
      font-weight: 700;
    }
  </style>
</head>
<body>
  <header class="header-bar">
    <div class="container">
      <div class="header-top">
        <div>
          <div class="brand-kicker" id="site-name"></div>
          <h1 class="batch-title" id="batch-title"></h1>
        </div>
        <button type="button" class="reset-btn" id="reset-btn">تصفير الإرسال</button>
      </div>
      <div class="progress-card">
        <div class="progress-stats">
          <span id="progress-text">0 من 0 تم الإرسال</span>
          <span class="mono" id="progress-pct">0%</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" id="progress-fill" style="width: 0%"></div>
        </div>
      </div>
    </div>
  </header>

  <main class="container">
    <div class="safari-launch-box" id="safari-launch-box" style="display: none;">
      <div class="safari-launch-text">
        تنبيه لمستخدمي الآيفون: تطبيق «الملفات» يمنع فتح واتساب من داخل الملفات المحلية. انسخ رابط الإرسال التالي والصقه في متصفح Safari ليفتح الواتساب معك فوراً:
      </div>
      <div class="safari-actions">
        <button type="button" class="btn-safari-copy" id="copy-safari-url-btn">نسخ رابط الإرسال لفتحه في Safari</button>
        <a id="safari-launch-link" href="#" target="_blank" rel="noopener noreferrer" class="btn-secondary" style="text-decoration:none;">فتح في المتصفح ↗</a>
      </div>
    </div>

    <div class="blocked-warning" id="blocked-warning">
      لم يفتح تطبيق الواتساب لأنك تتصفح الملف داخل «معاينة الملفات» المقيدة في الجهاز. اضغط على زر «نسخ رابط الإرسال لفتحه في Safari» أعلاه والصقه في متصفح سفاري.
    </div>

    <section id="quick-next-container"></section>

    <div class="controls-row">
      <div class="tabs" role="tablist">
        <button type="button" class="tab-btn active" data-filter="all" id="tab-all">الكل</button>
        <button type="button" class="tab-btn" data-filter="pending" id="tab-pending">المتبقية</button>
        <button type="button" class="tab-btn" data-filter="sent" id="tab-sent">تم الإرسال</button>
      </div>
    </div>

    <input type="search" id="search-input" class="search-input" placeholder="ابحث باسم الطالب أو رقم الجوال..." />

    <section class="list-wrap" id="items-list"></section>
  </main>

  <script id="tahbeer-dispatch-data" type="application/json">${safeDataJson}</script>
  <script>
    (function() {
      var raw = document.getElementById('tahbeer-dispatch-data').textContent;
      var payload = JSON.parse(raw);
      var storageKey = 'tahbeer_dispatch_sent_' + (payload.batchId || 'default');
      var sentMap = {};
      var openedMap = {};
      var currentFilter = 'all';
      var searchQuery = '';
      var lastClickedId = null;
      var didLeavePageForWa = false;

      try {
        var saved = localStorage.getItem(storageKey);
        if (saved) sentMap = JSON.parse(saved) || {};
      } catch (e) {}

      function saveState() {
        try {
          localStorage.setItem(storageKey, JSON.stringify(sentMap));
        } catch (e) {}
      }

      if (payload.safariWebUrl) {
        var launchBox = document.getElementById('safari-launch-box');
        var launchLink = document.getElementById('safari-launch-link');
        var copySafariBtn = document.getElementById('copy-safari-url-btn');
        launchLink.href = payload.safariWebUrl;
        launchBox.style.display = 'flex';
        copySafariBtn.addEventListener('click', function() {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(payload.safariWebUrl).then(function() {
              copySafariBtn.textContent = 'تم نسخ الرابط! افتح Safari والصقه الآن ✓';
            });
          }
        });
      }

      // Detect if the browser actually handed off to WhatsApp
      document.addEventListener('visibilitychange', function() {
        if (document.visibilityState === 'hidden' && lastClickedId) {
          didLeavePageForWa = true;
          document.getElementById('blocked-warning').style.display = 'none';
        }
      });
      window.addEventListener('blur', function() {
        if (lastClickedId) {
          didLeavePageForWa = true;
          document.getElementById('blocked-warning').style.display = 'none';
        }
      });

      document.getElementById('site-name').textContent = payload.siteName || 'نظام تحبير لإدارة الحلقات';
      document.getElementById('batch-title').textContent = payload.title || 'دفعة إرسال الرسائل';

      function buildWaUrl(phone, message) {
        return 'https://api.whatsapp.com/send?phone=' + encodeURIComponent(phone) + '&text=' + encodeURIComponent(message);
      }

      function getStatusLabel(item) {
        if (item.attendanceStatus === 'excused') return 'غياب بعذر';
        if (item.attendanceStatus === 'absent') return 'غياب بدون عذر';
        if (item.attendanceStatus === 'missed_recitation' || item.type === 'missed_recitation') return 'عدم إنجاز المقرر';
        if (item.type === 'report') return 'تقرير إنجاز';
        if (item.type === 'schedule') return 'جدول أسبوعي';
        return 'رسالة';
      }

      // Clicking "فتح الواتساب" opens WhatsApp but does NOT falsely mark as "تم الإرسال" until confirmed!
      window.onOpenWhatsAppClick = function(itemId) {
        lastClickedId = itemId;
        didLeavePageForWa = false;
        openedMap[itemId] = true;
        setTimeout(function() {
          renderAll();
        }, 300);
        setTimeout(function() {
          if (lastClickedId === itemId && !didLeavePageForWa && (window.location.protocol === 'file:' || window.location.protocol === 'content:' || window.location.protocol === 'applewebdata:')) {
            document.getElementById('blocked-warning').style.display = 'block';
          }
        }, 1200);
        return true;
      };

      window.confirmItemSent = function(itemId) {
        sentMap[itemId] = true;
        saveState();
        renderAll();
      };

      window.toggleSentState = function(itemId) {
        if (sentMap[itemId]) {
          delete sentMap[itemId];
        } else {
          sentMap[itemId] = true;
        }
        saveState();
        renderAll();
      };

      window.copyMessageText = function(itemId, btnEl) {
        var item = payload.items.find(function(i) { return i.id === itemId; });
        if (!item) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(item.message).then(function() {
            var old = btnEl.textContent;
            btnEl.textContent = 'تم النسخ ✓';
            setTimeout(function() { btnEl.textContent = old; }, 1500);
          });
        }
      };

      document.getElementById('reset-btn').addEventListener('click', function() {
        sentMap = {};
        openedMap = {};
        saveState();
        renderAll();
      });

      var tabButtons = document.querySelectorAll('.tab-btn');
      tabButtons.forEach(function(btn) {
        btn.addEventListener('click', function() {
          currentFilter = btn.getAttribute('data-filter') || 'all';
          tabButtons.forEach(function(b) { b.classList.remove('active'); });
          btn.classList.add('active');
          renderAll();
        });
      });

      document.getElementById('search-input').addEventListener('input', function(e) {
        searchQuery = (e.target.value || '').trim().toLowerCase();
        renderAll();
      });

      function escapeText(str) {
        var div = document.createElement('div');
        div.textContent = str || '';
        return div.innerHTML;
      }

      function escapeAttr(str) {
        return String(str || '')
          .replace(/&/g, '&amp;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      }

      function renderAll() {
        var total = payload.items.length;
        var sentCount = payload.items.filter(function(i) { return !!sentMap[i.id]; }).length;
        var pendingCount = total - sentCount;
        var pct = total > 0 ? Math.round((sentCount / total) * 100) : 0;

        document.getElementById('progress-text').textContent = 'تم تأكيد إرسال ' + sentCount + ' من ' + total + ' (المتبقي: ' + pendingCount + ')';
        document.getElementById('progress-pct').textContent = pct + '%';
        document.getElementById('progress-fill').style.width = pct + '%';

        document.getElementById('tab-all').textContent = 'الكل (' + total + ')';
        document.getElementById('tab-pending').textContent = 'المتبقية (' + pendingCount + ')';
        document.getElementById('tab-sent').textContent = 'تم الإرسال (' + sentCount + ')';

        // Next pending item card
        var nextItem = payload.items.find(function(i) { return !sentMap[i.id]; });
        var quickContainer = document.getElementById('quick-next-container');
        if (nextItem) {
          var nextIdx = payload.items.indexOf(nextItem) + 1;
          var metaParts = [getStatusLabel(nextItem)];
          if (nextItem.circleName) metaParts.push(nextItem.circleName);
          metaParts.push('+' + nextItem.phone);
          var nextWaHref = buildWaUrl(nextItem.phone, nextItem.message);
          var wasOpened = !!openedMap[nextItem.id];

          quickContainer.innerHTML =
            '<div class="quick-card">' +
              '<div class="quick-label">' +
                '<span>الرسالة الحالية في الدور (' + nextIdx + ' من ' + total + ')</span>' +
                '<span>' + (wasOpened ? 'تم فتح المحادثة — أكّد بعد الإرسال' : 'جاهزة للإرسال') + '</span>' +
              '</div>' +
              '<div class="quick-name">' + escapeText(nextItem.recipientName) + '</div>' +
              '<div class="quick-meta">' + escapeText(metaParts.join(' · ')) + '</div>' +
              '<div class="quick-msg">' + escapeText(nextItem.message) + '</div>' +
              '<a class="btn-primary-wa" href="' + escapeAttr(nextWaHref) + '" target="_blank" rel="noopener noreferrer" onclick="return onOpenWhatsAppClick(\\'' + nextItem.id + '\\')">' +
                '<span>1. فتح محادثة الواتساب وتجهيز الرسالة</span>' +
              '</a>' +
              '<div class="quick-confirm-row">' +
                '<button type="button" class="btn-confirm-next" onclick="confirmItemSent(\\'' + nextItem.id + '\\')">' +
                  '2. تم الإرسال في واتساب — الانتقال للتالي ✓' +
                '</button>' +
              '</div>' +
            '</div>';
        } else if (total > 0) {
          quickContainer.innerHTML =
            '<div class="quick-card" style="text-align:center;">' +
              '<div class="quick-name" style="color:var(--emerald-primary);">اكتمل إرسال جميع الرسائل في هذه الدفعة بنجاح ✓</div>' +
              '<div class="quick-meta">تم إرسال ' + total + ' رسالة بالكامل</div>' +
            '</div>';
        } else {
          quickContainer.innerHTML = '';
        }

        // Filtered list
        var filtered = payload.items.filter(function(item) {
          var isSent = !!sentMap[item.id];
          if (currentFilter === 'pending' && isSent) return false;
          if (currentFilter === 'sent' && !isSent) return false;
          if (searchQuery) {
            var matchName = (item.recipientName || '').toLowerCase().indexOf(searchQuery) !== -1;
            var matchPhone = (item.phone || '').indexOf(searchQuery) !== -1;
            if (!matchName && !matchPhone) return false;
          }
          return true;
        });

        var listEl = document.getElementById('items-list');
        if (filtered.length === 0) {
          listEl.innerHTML = '<div class="empty-box">لا توجد رسائل مطابقة للفلتر الحالي</div>';
          return;
        }

        listEl.innerHTML = filtered.map(function(item) {
          var isSent = !!sentMap[item.id];
          var wasOpened = !!openedMap[item.id];
          var metaParts = [getStatusLabel(item)];
          if (item.circleName) metaParts.push(item.circleName);
          metaParts.push('+' + item.phone);
          metaParts.push(isSent ? 'تم الإرسال ✓' : (wasOpened ? 'فُتحت المحادثة (بانتظار التأكيد)' : 'بانتظار الإرسال'));
          var itemWaHref = buildWaUrl(item.phone, item.message);

          return (
            '<div class="item-card ' + (isSent ? 'sent' : (wasOpened ? 'opened' : '')) + '">' +
              '<div class="item-top">' +
                '<div>' +
                  '<div class="item-name">' + escapeText(item.recipientName) + '</div>' +
                  '<div class="item-sub">' + escapeText(metaParts.join(' · ')) + '</div>' +
                '</div>' +
                '<button type="button" class="btn-secondary" onclick="toggleSentState(\\'' + item.id + '\\')">' +
                  (isSent ? 'تراجع عن التأكيد' : 'تأكيد الإرسال ✓') +
                '</button>' +
              '</div>' +
              '<div class="item-msg">' + escapeText(item.message) + '</div>' +
              '<div class="item-actions">' +
                '<a class="btn-send-item" href="' + escapeAttr(itemWaHref) + '" target="_blank" rel="noopener noreferrer" onclick="return onOpenWhatsAppClick(\\'' + item.id + '\\')">' +
                  (isSent ? 'إعادة فتح واتساب' : 'فتح محادثة واتساب') +
                '</a>' +
                '<button type="button" class="btn-secondary" onclick="copyMessageText(\\'' + item.id + '\\', this)">نسخ النص</button>' +
              '</div>' +
            '</div>'
          );
        }).join('');
      }

      renderAll();
    })();
  </script>
</body>
</html>`;
}

/**
 * يحمّل ملف الإرسال التفاعلي بصيغة .html على جهاز المستخدم (جوال أو كمبيوتر).
 */
export function downloadStandaloneDispatchHtml(payload: PortableSenderPayload): void {
  const html = buildStandaloneDispatchHtml(payload);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const datePart = new Date().toISOString().split('T')[0];
  const a = document.createElement('a');
  a.href = url;
  a.download = `tahbeer-dispatch-${datePart}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * يشارك ملف الإرسال التفاعلي عبر واجهة المشاركة الأصلية للجوال (Web Share API) إن كانت مدعومة.
 */
export async function shareStandaloneDispatchHtml(payload: PortableSenderPayload): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !navigator.share) return false;
    const html = buildStandaloneDispatchHtml(payload);
    const datePart = new Date().toISOString().split('T')[0];
    const fileName = `tahbeer-dispatch-${datePart}.html`;
    const file = new File([html], fileName, { type: 'text/html' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: payload.title || 'ملف إرسال رسائل تحبير',
        text: `${payload.title} (${payload.items.length} رسالة)`,
        files: [file],
      });
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
