/**
 * @module scripts/codemap/verifier
 * فاحص الخريطة الهندسية للقراءة فقط (Read-Only Verifier — `npm run codemap:check`).
 * لا يعدّل أي ملفات، بل يتحقق من أن CODE_MAP.md و DEPENDENCY_MAP.md محدّثان ومطابقان للكود الفعلي،
 * ويتحقق من عدم وجود أي اختراق لحدود الطبقات المعمارية.
 */

import fs from 'node:fs';
import path from 'node:path';
import { analyzeWorkspace } from './analyzer';

function extractStoredFingerprint(filePath: string): string | null {
  if (!fs.existsSync(filePath)) return null;
  const content = fs.readFileSync(filePath, 'utf8');
  const match = content.match(/<!--\s*CODEMAP_FINGERPRINT:\s*([a-f0-9]+)\s*-->/);
  return match ? match[1] : null;
}

function main() {
  const rootDir = process.cwd();
  const codeMapPath = path.join(rootDir, 'docs', 'CODE_MAP.md');
  const depMapPath = path.join(rootDir, 'docs', 'DEPENDENCY_MAP.md');

  const analysis = analyzeWorkspace(rootDir);

  if (analysis.violations.length > 0) {
    console.error('❌ [codemap:check] فشل الفحص بسبب مخالفات حدود الطبقات المعمارية:');
    for (const v of analysis.violations) {
      console.error(`  - ${v.fromFile} -> ${v.toFile}: ${v.reason}`);
    }
    process.exit(1);
  }

  const codeMapFp = extractStoredFingerprint(codeMapPath);
  const depMapFp = extractStoredFingerprint(depMapPath);

  if (!codeMapFp || !depMapFp) {
    console.error(
      '❌ [codemap:check] ملفات الخريطة الهندسية غير موجودة أو تفتقر إلى البصمة الهيكلية. شغّل `npm run codemap` لتوليدها.'
    );
    process.exit(1);
  }

  if (codeMapFp !== analysis.fingerprint || depMapFp !== analysis.fingerprint) {
    console.error(
      `❌ [codemap:check] الخريطة الهندسية متقادمة! البصمة الحالية للكود (${analysis.fingerprint}) لا تطابق البصمة المخزنة (${codeMapFp}).`
    );
    console.error('💡 شغّل `npm run codemap` لتحديث الخريطة قبل الاعتماد.');
    process.exit(1);
  }

  const reviewCount = analysis.files.filter((f) => f.needsSizeReview).length;
  console.log(
    `✅ [codemap:check] الخريطة الهندسية محدّثة ومطابقة للكود (للقراءة فقط · ${analysis.files.length} ملف · ${reviewCount} ملف يحمل مؤشر مراجعة >300 سطر · البصمة: ${analysis.fingerprint}).`
  );
}

main();
