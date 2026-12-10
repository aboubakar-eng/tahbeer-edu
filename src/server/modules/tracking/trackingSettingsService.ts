/**
 * @module src/server/modules/tracking/trackingSettingsService
 * خدمات إعدادات الدورة الأكاديمية، أوزان الدرجات والخصومات، وإعدادات الرصد ومسارات الحلقات (Academic, Penalties & Circle Tracking Settings Service).
 */

import fs from 'fs';
import path from 'path';
import { Server as SocketIOServer } from 'socket.io';
import { getDbDir } from '../../storage/fileStore';

function resolveEffectiveComplexId(rawComplexId: string): string {
  const dbDir = getDbDir();
  let reqComplexId = (rawComplexId || '').toString().trim();
  if (reqComplexId === 'default') reqComplexId = '';

  if (!reqComplexId) {
    const complexFile = path.join(dbDir, 'complex_info.json');
    if (fs.existsSync(complexFile)) {
      try {
        const compData = JSON.parse(fs.readFileSync(complexFile, 'utf8'));
        reqComplexId = (compData.complexId || '').toString().trim();
      } catch (e) {}
    }
  }
  return reqComplexId.replace(/[^a-zA-Z0-9_-]/g, '');
}

/**
 * يجلب إعدادات بداية الشهر الأكاديمي والشهر الهجري النشط للمجمع.
 */
export function getAcademicSettings(rawComplexId: string) {
  const dbDir = getDbDir();
  let reqComplexId = (rawComplexId || '').toString().trim();
  if (reqComplexId === 'default') reqComplexId = '';

  const complexFile = path.join(dbDir, 'complex_info.json');
  let fileComplexId = '';
  let complexInfoSettings: any = null;
  if (fs.existsSync(complexFile)) {
    try {
      const compData = JSON.parse(fs.readFileSync(complexFile, 'utf8'));
      fileComplexId = (compData.complexId || '').toString().trim();
      if (compData.academicSettings) {
        complexInfoSettings = compData.academicSettings;
      }
    } catch (e) {}
  }

  const effectiveComplexId = (reqComplexId || fileComplexId).replace(/[^a-zA-Z0-9_-]/g, '');
  const specificFile = effectiveComplexId ? path.join(dbDir, `academic_settings_${effectiveComplexId}.json`) : null;
  const defaultFile = path.join(dbDir, 'academic_settings.json');

  let defaultSettings: any = null;
  if (fs.existsSync(defaultFile)) {
    try {
      defaultSettings = JSON.parse(fs.readFileSync(defaultFile, 'utf8'));
    } catch (e) {}
  }

  let specificSettings: any = null;
  if (specificFile && fs.existsSync(specificFile)) {
    try {
      specificSettings = JSON.parse(fs.readFileSync(specificFile, 'utf8'));
    } catch (e) {}
  }

  const candidates = [defaultSettings, specificSettings, complexInfoSettings].filter(Boolean);
  candidates.sort((a, b) => {
    const tA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
    const tB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
    return tB - tA;
  });

  const settings: any = candidates[0] ? { ...candidates[0] } : null;

  for (const cand of candidates) {
    if (settings && !settings.academicMonthStartDate && cand.academicMonthStartDate) {
      settings.academicMonthStartDate = cand.academicMonthStartDate;
    }
    if (
      settings &&
      (settings.activeTrackingMonth === null || settings.activeTrackingMonth === undefined) &&
      cand.activeTrackingMonth !== null &&
      cand.activeTrackingMonth !== undefined
    ) {
      settings.activeTrackingMonth = cand.activeTrackingMonth;
    }
    if (
      settings &&
      (settings.activeTrackingYear === null || settings.activeTrackingYear === undefined) &&
      cand.activeTrackingYear !== null &&
      cand.activeTrackingYear !== undefined
    ) {
      settings.activeTrackingYear = cand.activeTrackingYear;
    }
  }

  return {
    success: true,
    complexId: effectiveComplexId || null,
    settings: settings || {
      academicMonthStartDate: null,
      activeTrackingMonth: null,
      activeTrackingYear: null
    }
  };
}

/**
 * يحفظ إعدادات الشهر الأكاديمي بأمان دون مسح القيم السابقة غير المرسلة، مع البث الفوري عبر Socket.IO.
 */
export function saveAcademicSettings(body: any, headerComplexId: string, io: SocketIOServer) {
  const dbDir = getDbDir();
  const { complexId, academicMonthStartDate, activeTrackingMonth, activeTrackingYear, explicitClear } = body || {};
  let reqComplexId = (complexId || headerComplexId || '').toString().trim();
  if (reqComplexId === 'default') reqComplexId = '';

  const complexFile = path.join(dbDir, 'complex_info.json');
  let fileComplexId = '';
  if (fs.existsSync(complexFile)) {
    try {
      const compData = JSON.parse(fs.readFileSync(complexFile, 'utf8'));
      fileComplexId = (compData.complexId || '').toString().trim();
    } catch (e) {}
  }

  const cleanComplexId = (reqComplexId || fileComplexId).replace(/[^a-zA-Z0-9_-]/g, '');
  const specificFile = cleanComplexId ? path.join(dbDir, `academic_settings_${cleanComplexId}.json`) : null;
  const defaultFile = path.join(dbDir, 'academic_settings.json');

  let existingSettings: any = {};
  if (fs.existsSync(defaultFile)) {
    try {
      existingSettings = JSON.parse(fs.readFileSync(defaultFile, 'utf8')) || {};
    } catch (e) {}
  }
  if (specificFile && fs.existsSync(specificFile)) {
    try {
      const specData = JSON.parse(fs.readFileSync(specificFile, 'utf8')) || {};
      existingSettings = { ...specData, ...existingSettings };
    } catch (e) {}
  }

  let resolvedStartDate = existingSettings.academicMonthStartDate || null;
  if (typeof academicMonthStartDate === 'string') {
    const trimmed = academicMonthStartDate.trim();
    if (trimmed) {
      resolvedStartDate = trimmed;
    }
  } else if (academicMonthStartDate === null && explicitClear === true) {
    resolvedStartDate = null;
  }

  let resolvedMonth = existingSettings.activeTrackingMonth ?? null;
  if (typeof activeTrackingMonth === 'number' && !isNaN(activeTrackingMonth)) {
    resolvedMonth = activeTrackingMonth;
  } else if (activeTrackingMonth !== undefined && activeTrackingMonth !== null && activeTrackingMonth !== '') {
    const parsed = parseInt(activeTrackingMonth);
    if (!isNaN(parsed)) resolvedMonth = parsed;
  }

  let resolvedYear = existingSettings.activeTrackingYear ?? null;
  if (typeof activeTrackingYear === 'number' && !isNaN(activeTrackingYear)) {
    resolvedYear = activeTrackingYear;
  } else if (activeTrackingYear !== undefined && activeTrackingYear !== null && activeTrackingYear !== '') {
    const parsed = parseInt(activeTrackingYear);
    if (!isNaN(parsed)) resolvedYear = parsed;
  }

  const nowIso = new Date().toISOString();
  const payload = {
    complexId: cleanComplexId || 'default',
    academicMonthStartDate: resolvedStartDate,
    activeTrackingMonth: resolvedMonth,
    activeTrackingYear: resolvedYear,
    updatedAt: nowIso
  };

  fs.writeFileSync(defaultFile, JSON.stringify(payload, null, 2), 'utf8');
  if (specificFile) {
    fs.writeFileSync(specificFile, JSON.stringify(payload, null, 2), 'utf8');
  }

  if (fs.existsSync(dbDir)) {
    const files = fs.readdirSync(dbDir);
    for (const f of files) {
      if (f.startsWith('academic_settings_') && f.endsWith('.json')) {
        try {
          fs.writeFileSync(path.join(dbDir, f), JSON.stringify(payload, null, 2), 'utf8');
        } catch (e) {}
      }
    }
  }

  if (fs.existsSync(complexFile)) {
    try {
      const compData = JSON.parse(fs.readFileSync(complexFile, 'utf8'));
      compData.academicSettings = payload;
      compData.updatedAt = nowIso;
      fs.writeFileSync(complexFile, JSON.stringify(compData, null, 2), 'utf8');
    } catch (e) {}
  }

  io.emit('academic-settings-update', payload);
  return payload;
}

/**
 * يجلب إعدادات الخصومات وأوزان التقييم للمجمع.
 */
export function getPenaltiesSettings(rawComplexId: string) {
  const dbDir = getDbDir();
  const cleanComplexId = resolveEffectiveComplexId(rawComplexId);
  const specificFile = cleanComplexId ? path.join(dbDir, `penalties_settings_${cleanComplexId}.json`) : null;
  const defaultFile = path.join(dbDir, 'penalties_settings.json');

  let settings: any = null;
  if (specificFile && fs.existsSync(specificFile)) {
    try {
      settings = JSON.parse(fs.readFileSync(specificFile, 'utf8'));
    } catch (e) {}
  } else if (fs.existsSync(defaultFile)) {
    try {
      settings = JSON.parse(fs.readFileSync(defaultFile, 'utf8'));
    } catch (e) {}
  }

  return {
    penaltyMistake: settings?.penaltyMistake ?? '5',
    penaltyAbsence: settings?.penaltyAbsence ?? '5',
    penaltyLate: settings?.penaltyLate ?? '2.5',
    penaltyExcused: settings?.penaltyExcused ?? '0',
    weightAcademic: settings?.weightBehavior !== undefined ? settings.weightAcademic : '60',
    weightAttendance: settings?.weightBehavior !== undefined ? settings.weightAttendance : '25',
    weightBehavior: settings?.weightBehavior ?? '15',
    weightMemorization: settings?.weightMemorization ?? '40',
    weightCumulative: settings?.weightCumulative ?? '30',
    weightReview: settings?.weightReview ?? '30',
    updatedAt: settings?.updatedAt || new Date().toISOString()
  };
}

/**
 * يحفظ إعدادات الخصومات وأوزان التقييم للمجمع ويبثها عبر Socket.IO.
 */
export function savePenaltiesSettings(body: any, headerComplexId: string, io: SocketIOServer) {
  const dbDir = getDbDir();
  const {
    complexId,
    penaltyMistake,
    penaltyAbsence,
    penaltyLate,
    penaltyExcused,
    weightAcademic,
    weightAttendance,
    weightBehavior,
    weightMemorization,
    weightCumulative,
    weightReview
  } = body || {};

  const cleanComplexId = resolveEffectiveComplexId(complexId || headerComplexId || '');
  const targetFile = cleanComplexId
    ? path.join(dbDir, `penalties_settings_${cleanComplexId}.json`)
    : path.join(dbDir, 'penalties_settings.json');

  let prevData: any = {};
  if (fs.existsSync(targetFile)) {
    try {
      prevData = JSON.parse(fs.readFileSync(targetFile, 'utf8')) || {};
    } catch (e) {}
  }

  const payload = {
    penaltyMistake: penaltyMistake !== undefined ? String(penaltyMistake) : prevData.penaltyMistake || '5',
    penaltyAbsence: penaltyAbsence !== undefined ? String(penaltyAbsence) : prevData.penaltyAbsence || '5',
    penaltyLate: penaltyLate !== undefined ? String(penaltyLate) : prevData.penaltyLate || '2.5',
    penaltyExcused: penaltyExcused !== undefined ? String(penaltyExcused) : prevData.penaltyExcused || '0',
    weightAcademic: weightAcademic !== undefined ? String(weightAcademic) : prevData.weightAcademic || '60',
    weightAttendance: weightAttendance !== undefined ? String(weightAttendance) : prevData.weightAttendance || '25',
    weightBehavior: weightBehavior !== undefined ? String(weightBehavior) : prevData.weightBehavior || '15',
    weightMemorization:
      weightMemorization !== undefined ? String(weightMemorization) : prevData.weightMemorization || '40',
    weightCumulative: weightCumulative !== undefined ? String(weightCumulative) : prevData.weightCumulative || '30',
    weightReview: weightReview !== undefined ? String(weightReview) : prevData.weightReview || '30',
    updatedAt: new Date().toISOString()
  };

  fs.writeFileSync(targetFile, JSON.stringify(payload, null, 2), 'utf8');
  if (!cleanComplexId) {
    const fallbackFile = path.join(dbDir, 'penalties_settings.json');
    fs.writeFileSync(fallbackFile, JSON.stringify(payload, null, 2), 'utf8');
  }

  io.emit('penalties-settings-update', payload);
  return payload;
}

/**
 * يجلب إعدادات الرصد ومسارات الحلقات للمجمع.
 */
export function getCircleTrackingSettings(rawComplexId: string) {
  const dbDir = getDbDir();
  const cleanComplexId = resolveEffectiveComplexId(rawComplexId);
  const specificFile = cleanComplexId ? path.join(dbDir, `circle_tracking_settings_${cleanComplexId}.json`) : null;
  const defaultFile = path.join(dbDir, 'circle_tracking_settings.json');

  let settings: any = null;
  if (specificFile && fs.existsSync(specificFile)) {
    try {
      settings = JSON.parse(fs.readFileSync(specificFile, 'utf8'));
    } catch (e) {}
  } else if (fs.existsSync(defaultFile)) {
    try {
      settings = JSON.parse(fs.readFileSync(defaultFile, 'utf8'));
    } catch (e) {}
  }
  return settings || null;
}

/**
 * يحفظ إعدادات الرصد ومسارات الحلقات للمجمع مع دمج التعديلات وبثها عبر Socket.IO.
 */
export function saveCircleTrackingSettings(body: any, headerComplexId: string, io: SocketIOServer) {
  const dbDir = getDbDir();
  const { complexId, settings, circleGeneralSettings, circleTracks } = body || {};
  const cleanComplexId = resolveEffectiveComplexId(complexId || headerComplexId || '');

  const targetFile = cleanComplexId
    ? path.join(dbDir, `circle_tracking_settings_${cleanComplexId}.json`)
    : path.join(dbDir, 'circle_tracking_settings.json');

  let prevData: any = {};
  if (fs.existsSync(targetFile)) {
    try {
      prevData = JSON.parse(fs.readFileSync(targetFile, 'utf8')) || {};
    } catch (e) {}
  }

  const payload = {
    complexId: cleanComplexId || 'default',
    settings: settings !== undefined ? settings : prevData.settings || {},
    circleGeneralSettings:
      circleGeneralSettings !== undefined
        ? { ...(prevData.circleGeneralSettings || {}), ...circleGeneralSettings }
        : prevData.circleGeneralSettings || {},
    circleTracks:
      circleTracks !== undefined
        ? { ...(prevData.circleTracks || {}), ...circleTracks }
        : prevData.circleTracks || {},
    updatedAt: new Date().toISOString()
  };

  if (cleanComplexId) {
    fs.writeFileSync(path.join(dbDir, `circle_tracking_settings_${cleanComplexId}.json`), JSON.stringify(payload, null, 2), 'utf8');
  }
  fs.writeFileSync(path.join(dbDir, 'circle_tracking_settings.json'), JSON.stringify(payload, null, 2), 'utf8');

  io.emit('circle-tracking-settings-update', payload);
  return payload;
}
