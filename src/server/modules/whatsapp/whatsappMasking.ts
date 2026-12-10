/**
 * @module src/server/modules/whatsapp/whatsappMasking
 * دوال إخفاء البيانات الشخصية وأرقام الهواتف وأسماء المستلمين لحماية الخصوصية (Data Privacy & Masking Utilities).
 */

/**
 * يخفي الأرقام الوسطى من رقم الهاتف مع الإبقاء على أول 3 أرقام وآخر 3 أرقام (مثل `966*****123`).
 */
export function maskPhoneNumber(phone: unknown): string {
  if (typeof phone !== 'string') return '';
  const trimmed = phone.trim();
  const index = trimmed.indexOf('@');
  const mainPart = index !== -1 ? trimmed.slice(0, index) : trimmed;
  const suffix = index !== -1 ? trimmed.slice(index) : '';

  if (mainPart.length <= 6) {
    return '***' + suffix;
  }
  const prefix = mainPart.slice(0, 3);
  const end = mainPart.slice(-3);
  const starsCount = Math.max(3, mainPart.length - 6);
  return `${prefix}${'*'.repeat(starsCount)}${end}${suffix}`;
}

/**
 * يخفي الأسماء التالية للاسم الأول لحماية هوية المستلم (مثل `أحمد م***`).
 */
export function maskRecipientName(name: unknown): string {
  if (typeof name !== 'string') return '';
  const trimmed = name.trim();
  if (!trimmed) return '';

  const parts = trimmed.split(/\s+/);
  if (parts.length <= 1) {
    return trimmed;
  }

  const firstName = parts[0];
  const remaining = parts
    .slice(1)
    .map((p) => {
      if (p.length === 0) return '';
      return p.charAt(0) + '*'.repeat(Math.max(2, p.length - 1));
    })
    .join(' ');
  return `${firstName} ${remaining}`;
}

/**
 * يخفي بيانات حساب واتساب المرتبط قبل بثها عبر Socket.IO أو API.
 */
export function maskAccount(account: any): any {
  if (!account) return null;
  return {
    pushname: maskRecipientName(account.pushname),
    number: maskPhoneNumber(account.number)
  };
}

/**
 * يخفي رقم الهاتف واسم المستلم في عنصر طابور الرسائل.
 */
export function maskQueueItem(item: any): any {
  if (!item) return item;
  return {
    ...item,
    phone: maskPhoneNumber(item.phone),
    recipientName: maskRecipientName(item.recipientName)
  };
}

/**
 * يخفي مصفوفة عناصر طابور الرسائل بالكامل.
 */
export function maskQueueArray(queue: any[] | undefined): any[] {
  if (!queue) return [];
  return queue.map(maskQueueItem);
}

/**
 * يخفي مصفوفة سجل الإرسال التاريخي بالكامل.
 */
export function maskHistoryArray(history: any[] | undefined): any[] {
  if (!history) return [];
  return history.map(maskQueueItem);
}
