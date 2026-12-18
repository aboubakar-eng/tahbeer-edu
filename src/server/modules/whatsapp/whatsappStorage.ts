/**
 * @module src/server/modules/whatsapp/whatsappStorage
 * طبقة تخزين واسترجاع إعدادات قوالب واتساب، الطوابير المستمرة، والحسابات المسجلة (WhatsApp Persistence Layer).
 */

import fs from 'fs';
import path from 'path';
import { getStorageDirectory } from '../../auth';
import { isValidTeacherId, sanitizeString, validatePhone } from '../../security';

export interface WhatsAppSettings {
  minDelay: number;
  maxDelay: number;
  adminPhone: string;
  templates: {
    attendance: string;
    excusedAttendance: string;
    missedRecitation: string;
    schedule: string;
    digitalReportLink: string;
    report: string;
    monthlyReport: string;
    monthlyMessageExcellent: string;
    monthlyMessageGood: string;
    monthlyMessageWeak: string;
  };
}

export function getDefaultWhatsAppSettings(): WhatsAppSettings {
  return {
    minDelay: 10000,
    maxDelay: 20000,
    adminPhone: process.env.WHATSAPP_ADMIN_PHONE || '',
    templates: {
      attendance:
        'السلام عليكم ورحمة الله وبركاته\nنفيدكم بأن الطالب/ة {name} كان غائباً اليوم {date}. نرجو الاهتمام.',
      excusedAttendance:
        'السلام عليكم ورحمة الله وبركاته\nنفيدكم بتسجيل غياب الطالب/ة {name} بعذر اليوم {day} الموافق {date}. نسأل الله له التوفيق والسداد.',
      missedRecitation:
        'السلام عليكم ورحمة الله وبركاته\nنفيدكم بأن الطالب/ة {name} لم يُنجز اليوم {day} الموافق {date} المقرر التالي:\n{missed_details}\n\nنرجو المتابعة والحرص على إتمام المقرر، نسأل الله له التوفيق والسداد.',
      schedule: 'السلام عليكم\nإليك جدول الطالب/ة {name} للأسبوع الحالي:\n{schedule}',
      digitalReportLink:
        'السلام عليكم ورحمة الله وبركاته\n\nنرفق لكم رابط بوابة التقرير الرقمي الشامل لـ {name} لشهر {month_name}.\n\nالرابط: {link}\n\nنسأل الله له التوفيق والسداد.',
      report: `📊 تقرير الأداء الأسبوعي
👤 الطالب: {name} | 📅 الأسبوع: {period}
🎯 الإنجاز الأسبوعي ضد المستهدف:
📥 أوجه الحفظ: {actual_memorization} من أصل {target_memorization}.
📚 أوجه التراكمي: {actual_cumulative} من أصل {target_cumulative}.
🔄 أوجه المراجعة: {actual_revision} من أصل {target_revision}.
📉 الانضباط والسلوك:
🚪 أيام الغياب: {absences_count} أيام.
✅ أيام الحضور: {present_count} أيام.
🕒 أيام التأخير: {late_count} أيام.
✨ الملاحظات الإيجابية: {positive_notes} ملاحظات.
❌ الملاحظات السلبية: {negative_notes} ملاحظات.
🏆 التقييم:
📊 نسبة الإنجاز: {completion_percentage}%`,
      monthlyReport:
        '📊 تقرير الأداء الشهري\n👤 الطالب: {name} | 📅 الشهر: {month_name}\n🎯 الإنجاز الحالي ضد المستهدف:\n📥 أوجه الحفظ: {actual_memorization} من أصل {target_memorization}.\n📚 أوجه التراكمي: {actual_cumulative} من أصل {target_cumulative}.\n🔄 أوجه المراجعة: {actual_revision} من أصل {target_revision}.\n📉 الانضباط والسلوك:\n🚪 أيام الغياب: {absences_count} أيام.\n✅ أيام الحضور: {present_count} أيام.\n🕒 أيام التأخير: {late_count} أيام.\n✨ الملاحظات الإيجابية: {positive_notes} ملاحظات.\n❌ الملاحظات السلبية: {negative_notes} ملاحظات.\n🏆 التقييم والترتيب:\n📊 نسبة الإنجاز: {completion_percentage}%\n👥 الترتيب في الحلقة: {circle_rank} من أصل {total_circle_students} طالب.\n🌍 الترتيب العام: {global_rank} من أصل {total_global_students} طالب.\n💬 رسالة الشهر:\n{monthly_message}',
      monthlyMessageExcellent:
        'ما شاء الله تبارك الله! هنيئاً لكم هذا الإنجاز الاستثنائي. {name} أثبت هذا الشهر أنه شعلة من العطاء والتميز، وانضباطه يعكس حرصه وشغفه بالقرآن.\nإلى طالبنا البطل: فخورون جداً بإنتاجيتك العالية، استمر في هذا الطريق فالقمة تليق بك.\nإلى الأهل الكرام: شكراً لبيئتكم المحفزة ومتابعتكم المستمرة التي أثمرت هذا التفوق.',
      monthlyMessageGood:
        'جهد طيب ومبارك، ونطمح للمزيد! {name} لديه قدرات ممتازة وطاقة برزت في بعض الأيام، ولكنه يحتاج إلى مزيد من التركيز وتجاوز بعض الغيابات/الملاحظات ليطلق كامل طاقته.\nإلى طالبنا البطل: نعلم أن الطريق يحتاج صبراً، والخطأ والتقصير جزء من التعلم. نريد منك همّة أعلى الشهر القادم لتصل إلى النسبة الكاملة، أنت قادر على ذلك!\nإلى الأهل الكرام: ابنكم يملك الكثير، ونأمل منكم تكثيف المتابعة المنزلية معه هذا الشهر لنرتقي معاً بأدائه.',
      monthlyMessageWeak:
        'تنبيه ومساندة.. يمر {name} بفترة تراجع في الإنجاز والانضباط هذا الشهر. نحن نؤمن تماماً أن التعثر ليس نهاية المطاف، بل هو فرصة لإعادة ترتيب الخطط وتصحيح المسار.\nإلى طالبنا الذكي: القرآن يفتح لك آفاقاً واسعة، وندرك أنك قد تواجه بعض الصعوبات. تحدَّ نفسك الشهر القادم واجعل الإخفاق خطوة أولى للنجاح. نحن معك خطوة بخطوة.\nإلى الأهل الكرام: نأمل منكم التواصل معنا في أقرب وقت للوقوف على أسباب هذا التراجع ووضع خطة مشتركة (بين الحلقة والمنزل) لمساعدة الابن على العودة إلى مساره الصحيح.'
    }
  };
}

export function loadRegisteredAccountsFromDisk(
  registeredAccounts: Map<string, { pushname: string; number: string }>
): void {
  const accountsFile = path.join(getStorageDirectory(), 'registered-accounts.json');
  if (fs.existsSync(accountsFile)) {
    try {
      const data = JSON.parse(fs.readFileSync(accountsFile, 'utf8'));
      Object.entries(data).forEach(([tid, info]: [string, any]) => {
        if (isValidTeacherId(tid) && info && typeof info === 'object') {
          registeredAccounts.set(tid, {
            pushname: sanitizeString(info.pushname, 100),
            number: sanitizeString(info.number, 30)
          });
        }
      });
    } catch (e) {
      console.error('Failed to load registered accounts securely:', e);
    }
  }
}

export function saveRegisteredAccountsToDisk(
  registeredAccounts: Map<string, { pushname: string; number: string }>
): void {
  try {
    const accountsFile = path.join(getStorageDirectory(), 'registered-accounts.json');
    const dir = path.dirname(accountsFile);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const obj = Object.fromEntries(registeredAccounts);
    fs.writeFileSync(accountsFile, JSON.stringify(obj, null, 2));
  } catch (e) {
    console.error('Failed to save registered accounts securely:', e);
  }
}

export function saveQueuesToDisk(queues: Map<string, any[]>): void {
  try {
    const queuesFile = path.join(getStorageDirectory(), 'whatsapp_queues.json');
    const dir = path.dirname(queuesFile);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const obj = Object.fromEntries(queues);
    fs.writeFileSync(queuesFile, JSON.stringify(obj, null, 2));
  } catch (e) {
    console.error('Failed to persist queues to storage securely:', e);
  }
}

export function loadQueuesFromDisk(queues: Map<string, any[]>): void {
  const queuesFile = path.join(getStorageDirectory(), 'whatsapp_queues.json');
  if (fs.existsSync(queuesFile)) {
    try {
      const data = JSON.parse(fs.readFileSync(queuesFile, 'utf8'));
      Object.entries(data).forEach(([tid, rawItems]: [string, any]) => {
        if (isValidTeacherId(tid) && Array.isArray(rawItems)) {
          const sanitizedItems = rawItems
            .map((item) => {
              if (item && typeof item === 'object') {
                return {
                  ...item,
                  phone: validatePhone(item.phone) || '',
                  message: sanitizeString(item.message, 4000),
                  recipientName: sanitizeString(item.recipientName, 100),
                  id: sanitizeString(item.id, 50) || Math.random().toString(36).substr(2, 9),
                  status: item.status === 'sending' ? 'pending' : sanitizeString(item.status, 20)
                };
              }
              return null;
            })
            .filter(Boolean);

          queues.set(tid, sanitizedItems);
        }
      });
      console.log('[System Recovery] Loaded and rehydrated pending queues from disk.');
    } catch (e) {
      console.error('Failed to restore active messages queue securely:', e);
    }
  }
}

export function loadWhatsAppSettingsFromDisk(): WhatsAppSettings {
  let settings = getDefaultWhatsAppSettings();
  const settingsFile = path.join(getStorageDirectory(), 'whatsapp_settings.json');
  if (fs.existsSync(settingsFile)) {
    try {
      const savedSettings = JSON.parse(fs.readFileSync(settingsFile, 'utf8'));
      settings = {
        ...settings,
        ...savedSettings,
        templates: {
          ...settings.templates,
          ...(savedSettings.templates || {})
        }
      };
    } catch (e) {
      console.error('Failed to load settings:', e);
    }
  }
  return settings;
}

export function saveWhatsAppSettingsToDisk(settings: WhatsAppSettings): void {
  try {
    const settingsFile = path.join(getStorageDirectory(), 'whatsapp_settings.json');
    if (!fs.existsSync(path.dirname(settingsFile))) {
      fs.mkdirSync(path.dirname(settingsFile), { recursive: true });
    }
    fs.writeFileSync(settingsFile, JSON.stringify(settings, null, 2));
  } catch (e) {
    console.error('Failed to save settings:', e);
  }
}

export interface PortableDispatchItem {
  id: string;
  recipientName: string;
  phone: string;
  message: string;
  type?: string;
  attendanceStatus?: string;
  circleName?: string;
}

export interface PortableDispatchBatch {
  token: string;
  title: string;
  createdAt: string;
  siteName?: string;
  items: PortableDispatchItem[];
}

export function savePortableDispatchBatch(batch: PortableDispatchBatch): void {
  try {
    const file = path.join(getStorageDirectory(), 'portable_dispatch_batches.json');
    const dir = path.dirname(file);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    let batches: Record<string, PortableDispatchBatch> = {};
    if (fs.existsSync(file)) {
      try {
        batches = JSON.parse(fs.readFileSync(file, 'utf8')) || {};
      } catch {
        batches = {};
      }
    }
    // Keep most recent 50 batches to prevent unbounded growth
    const entries = Object.entries(batches);
    if (entries.length >= 50) {
      entries
        .sort((a, b) => (a[1].createdAt || '').localeCompare(b[1].createdAt || ''))
        .slice(0, entries.length - 49)
        .forEach(([k]) => delete batches[k]);
    }
    batches[batch.token] = batch;
    fs.writeFileSync(file, JSON.stringify(batches, null, 2));
  } catch (e) {
    console.error('Failed to save portable dispatch batch:', e);
  }
}

export function getPortableDispatchBatch(token: string): PortableDispatchBatch | null {
  if (!/^[a-f0-9]{16,64}$/i.test(token)) return null;
  try {
    const file = path.join(getStorageDirectory(), 'portable_dispatch_batches.json');
    if (!fs.existsSync(file)) return null;
    const batches = JSON.parse(fs.readFileSync(file, 'utf8')) || {};
    return batches[token] || null;
  } catch {
    return null;
  }
}

