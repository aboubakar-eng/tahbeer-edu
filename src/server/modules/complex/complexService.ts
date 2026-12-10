/**
 * @module src/server/modules/complex/complexService
 * خدمات التراخيص وعزل المجمعات والتقويم الهجري المحلي ومعلومات الشبكة المحلية (Complex Licensing, Hijri Time & LAN Network Service).
 */

import fs from 'fs';
import path from 'path';
import os from 'os';
import { Server as SocketIOServer } from 'socket.io';
import { getDbDir } from '../../storage/fileStore';

let cachedHijriData: any = null;
let lastHijriDayKey = '';

/**
 * مزود التقويم الهجري المحلي (أم القرى) بدون إنترنت 100% مع تخزين مؤقت يومي (0ms).
 */
export function fetchHijriDate() {
  const today = new Date();
  const dayKey = today.toISOString().slice(0, 10);

  if (cachedHijriData && lastHijriDayKey === dayKey) {
    return cachedHijriData;
  }

  try {
    const options: Intl.DateTimeFormatOptions = {
      timeZone: 'Asia/Riyadh',
      calendar: 'islamic-umalqura',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric'
    };
    const formatter = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', options);
    const parts = formatter.formatToParts(today);

    const day = parseInt(parts.find((p) => p.type === 'day')?.value || '1', 10);
    const month = parseInt(parts.find((p) => p.type === 'month')?.value || '1', 10);
    let yearVal = parts.find((p) => p.type === 'year')?.value || '1447';
    yearVal = yearVal.replace(/[^0-9]/g, '');
    const year = parseInt(yearVal, 10);

    const monthNames = [
      'محرم',
      'صفر',
      'ربيع الأول',
      'ربيع الآخر',
      'جمادى الأولى',
      'جمادى الآخرة',
      'رجب',
      'شعبان',
      'رمضان',
      'شوال',
      'ذو القعدة',
      'ذو الحجة'
    ];

    const weekdayFormatter = new Intl.DateTimeFormat('ar-SA', { weekday: 'long', timeZone: 'Asia/Riyadh' });
    const weekday = weekdayFormatter.format(today);

    const localData = {
      date: `${day.toString().padStart(2, '0')}-${month.toString().padStart(2, '0')}-${year}`,
      day,
      month,
      monthName: monthNames[month - 1] || 'غير محدد',
      year,
      weekday,
      isFallback: false
    };

    cachedHijriData = localData;
    lastHijriDayKey = dayKey;
    return localData;
  } catch (e) {
    console.error('[Time Provider] Local calculation fallback error:', e);
    return {
      date: '01-01-1447',
      day: 1,
      month: 1,
      monthName: 'محرم',
      year: 1447,
      weekday: 'الأحد',
      isFallback: false
    };
  }
}

/**
 * يجلب بيانات المجمع والترخيص الحالي مع إرفاق إعدادات الدورة الأكاديمية المرتبطة به.
 */
export function getComplexInfo() {
  const dbDir = getDbDir();
  const file = path.join(dbDir, 'complex_info.json');
  if (fs.existsSync(file)) {
    try {
      const info = JSON.parse(fs.readFileSync(file, 'utf8'));
      const cleanComplexId = (info.complexId || '').replace(/[^a-zA-Z0-9_-]/g, '');
      const specificFile = cleanComplexId ? path.join(dbDir, `academic_settings_${cleanComplexId}.json`) : null;
      if (specificFile && fs.existsSync(specificFile)) {
        try {
          info.academicSettings = JSON.parse(fs.readFileSync(specificFile, 'utf8'));
        } catch (e) {}
      } else {
        const defaultFile = path.join(dbDir, 'academic_settings.json');
        if (fs.existsSync(defaultFile)) {
          try {
            info.academicSettings = JSON.parse(fs.readFileSync(defaultFile, 'utf8'));
          } catch (e) {}
        }
      }
      return info;
    } catch (e) {
      return null;
    }
  }
  return null;
}

/**
 * يحفظ أو يحدّث بيانات ترخيص المجمع أو يفك ارتباطه عند إرسال حالة غير نشطة.
 */
export function saveComplexInfo(body: any, io?: SocketIOServer) {
  const dbDir = getDbDir();
  const { complexId, name, status, activatedAt, suspensionReason, plan, features, subscriptionExpiresAt } = body || {};
  const file = path.join(dbDir, 'complex_info.json');

  if (!complexId || typeof complexId !== 'string' || status === 'inactive') {
    if (fs.existsSync(file)) {
      try {
        fs.unlinkSync(file);
      } catch (e) {}
    }
    return { status: 200, body: { success: true, complexInfo: null, status: 'inactive' } };
  }

  const cleanComplexId = complexId.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  let existingInfo: any = {};
  if (fs.existsSync(file)) {
    try {
      existingInfo = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (e) {}
  }

  const validStatus =
    status === 'active' || status === 'suspended' || status === 'pending_approval' || status === 'inactive'
      ? status
      : status === 'active'
      ? 'active'
      : 'inactive';

  const payload = {
    ...existingInfo,
    complexId: cleanComplexId,
    name: name ? String(name).slice(0, 150) : existingInfo.name || 'مجمع حلقات',
    status: validStatus,
    activatedAt: activatedAt || existingInfo.activatedAt || new Date().toISOString(),
    plan: plan || existingInfo.plan || 'enterprise',
    features: features || existingInfo.features || null,
    subscriptionExpiresAt: subscriptionExpiresAt || existingInfo.subscriptionExpiresAt || null,
    suspensionReason: suspensionReason !== undefined ? suspensionReason : existingInfo.suspensionReason || '',
    updatedAt: new Date().toISOString()
  };

  fs.writeFileSync(file, JSON.stringify(payload, null, 2), 'utf8');
  if (io) {
    io.emit('complex-info-update', payload);
  }
  return { status: 200, body: { success: true, complexInfo: payload } };
}

/**
 * يفك ارتباط المجمع المحلي ويمسح ملفات JSON المحلية للمجمع.
 */
export function unlinkComplexAndWipeLocalData() {
  const dbDir = getDbDir();
  const file = path.join(dbDir, 'complex_info.json');
  if (fs.existsSync(file)) {
    try {
      fs.unlinkSync(file);
    } catch (e) {}
  }
  if (fs.existsSync(dbDir)) {
    const files = fs.readdirSync(dbDir);
    for (const f of files) {
      if (f.endsWith('.json')) {
        try {
          fs.unlinkSync(path.join(dbDir, f));
        } catch (err) {}
      }
    }
  }
}

/**
 * يعيد عناوين الشبكة المحلية (LAN IPv4) لتمكين اتصال الهواتف والأجهزة اللوحية على نفس شبكة المسجد.
 */
export function getLocalNetworkInfo() {
  const interfaces = os.networkInterfaces();
  const networkIps: string[] = [];
  for (const name of Object.keys(interfaces)) {
    const ifaceList = interfaces[name] || [];
    for (const net of ifaceList) {
      if ((net.family === 'IPv4' || (net.family as any) === 4) && !net.internal) {
        networkIps.push(net.address);
      }
    }
  }
  const primaryIp = networkIps[0] || 'localhost';
  const httpsPort = 3443;
  return {
    success: true,
    localUrl: 'http://localhost:3000',
    localHttpsUrl: `https://localhost:${httpsPort}`,
    lanUrl: primaryIp ? `http://${primaryIp}:3000` : 'http://localhost:3000',
    lanHttpsUrl: primaryIp ? `https://${primaryIp}:${httpsPort}` : `https://localhost:${httpsPort}`,
    domainUrl: 'http://tahbeer.local:3000',
    domainHttpsUrl: `https://tahbeer.local:${httpsPort}`,
    networkIps,
    httpsPort,
    httpPort: 3000,
    hostname: os.hostname()
  };
}
