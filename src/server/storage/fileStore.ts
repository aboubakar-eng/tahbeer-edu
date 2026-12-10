/**
 * @module src/server/storage/fileStore
 * طبقة التخزين الذري والوصول الآمن لملفات JSON على القرص (Atomic File Storage Layer).
 * تفصل مسارات API ومنطق الأعمال عن عمليات قراءة وكتابة الملفات المباشرة، وتضمن عزل مجلد التخزين.
 */

import fs from 'fs';
import path from 'path';
import { getStorageDirectory } from '../auth';

export const CORE_SYSTEM_COLLECTIONS = [
  'students',
  'teachers',
  'circles',
  'attendance',
  'teacher_attendance',
  'archives',
  'expenses',
  'challenges',
  'programs',
  'program_participants',
  'program_records',
  'program_criteria',
  'permissions',
  'academic_settings',
  'penalties_settings',
  'landing_settings',
  'complex_info',
  'circle_tracking_settings',
  'parent_reports',
  'access_codes',
  'notifications',
  'cycles',
  'holidays'
];

/**
 * يعيد مسار مجلد قاعدة البيانات المحلية (app_data) مع إنشائه تلقائياً إن لم يكن موجوداً.
 */
export function getDbDir(): string {
  const dbDir = path.join(getStorageDirectory(), 'app_data');
  if (!fs.existsSync(dbDir)) {
    try {
      fs.mkdirSync(dbDir, { recursive: true });
    } catch (e) {}
  }
  return dbDir;
}

/**
 * يعيد مسار مجلد النسخ الاحتياطية (app_data/backups) مع إنشائه تلقائياً.
 */
export function getBackupsDir(): string {
  const backupsDir = path.join(getDbDir(), 'backups');
  if (!fs.existsSync(backupsDir)) {
    try {
      fs.mkdirSync(backupsDir, { recursive: true });
    } catch (e) {}
  }
  return backupsDir;
}

/**
 * يعيد مسار ملف النسخة الاحتياطية الوقائية للأرشيف (archives_safety_backup.json).
 */
export function getArchivesSafetyBackupFile(): string {
  return path.join(getDbDir(), 'archives_safety_backup.json');
}

/**
 * قراءة ملف JSON بأمان مع إرجاع قيمة افتراضية عند عدم وجود الملف أو تلفه.
 */
export function readJsonFileSafe<T = any>(filePath: string, fallback: T = [] as unknown as T): T {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw || !raw.trim()) return fallback;
    return JSON.parse(raw) as T;
  } catch (e) {
    return fallback;
  }
}

/**
 * كتابة ذرية لملف JSON باستخدام ملف مؤقت (.tmp) ثم استبدال ذري (fs.renameSync).
 */
export function writeJsonFileAtomic(filePath: string, data: any): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tempFile = `${filePath}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempFile, filePath);
}

/**
 * كتابة ذرية لملفات البيانات المتزامنة مع لاحقة عشوائية لمنع التعارض عند تعدد الطلبات المتزامنة.
 */
export function writeJsonAtomicForData(filePath: string, data: any): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${filePath}.${Date.now()}.${Math.random().toString(36).substring(2, 7)}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

/**
 * حذف مجلد مع إعادة المحاولة لتجاوز أقفال الملفات المؤقتة (مثل ملفات Chromium).
 */
export async function robustDeleteFolder(folderPath: string, retries = 5, delay = 1000): Promise<void> {
  for (let i = 0; i < retries; i++) {
    if (!fs.existsSync(folderPath)) return;
    try {
      fs.rmSync(folderPath, { recursive: true, force: true });
      console.log(`[Robust Delete] Successfully deleted folder: ${folderPath}`);
      return;
    } catch (err: any) {
      console.warn(
        `[Robust Delete] Attempt ${i + 1} failed to delete ${folderPath}. Error: ${err.message}. Retrying in ${delay}ms...`
      );
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  try {
    if (fs.existsSync(folderPath)) {
      fs.rmSync(folderPath, { recursive: true, force: true });
    }
  } catch (err: any) {
    console.error(`[Robust Delete] Failed permanently to delete ${folderPath}: ${err.message}`);
  }
}
