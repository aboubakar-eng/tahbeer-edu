/**
 * @module scripts/codemap/generator
 * مولّد الخريطة الهندسية الحية (CODE_MAP.md و DEPENDENCY_MAP.md).
 * يُشغَّل عبر `npm run codemap` لتحديث ملفات التوثيق الآلي.
 */

import fs from 'node:fs';
import path from 'node:path';
import { analyzeWorkspace, FileMapEntry } from './analyzer';

function buildCodeMapMarkdown(files: FileMapEntry[], fingerprint: string): string {
  const lines: string[] = [];
  const reviewFiles = files.filter((f) => f.needsSizeReview);
  const totalSymbols = files.reduce((acc, f) => acc + f.symbols.length, 0);

  lines.push(`<!-- CODEMAP_FINGERPRINT: ${fingerprint} -->`);
  lines.push(`# الخريطة الهندسية الذكية لمنصة تحبير 2.0 (CODE_MAP.md)`);
  lines.push('');
  lines.push(`> **مستند مولّد آلياً عبر \`ts-morph\` (` + '`npm run codemap`' + `).**`);
  lines.push(`> يُستخدم كفهرس مركزي سريع للبحث عن الملفات والدوال والمكونات ومدخلاتها ومخرجاتها قبل إضافة أو تعديل أي كود.`);
  lines.push('');
  lines.push(`## ملخص المؤشرات الهندسية`);
  lines.push(`- **إجمالي الملفات المفهرسة:** \`${files.length}\``);
  lines.push(`- **إجمالي الدوال والمكونات والأنواع المصدّرة:** \`${totalSymbols}\``);
  lines.push(`- **ملفات تتجاوز مؤشر المراجعة (> 300 سطر):** \`${reviewFiles.length}\` *(تنبيه لمراجعة وحدة المسؤولية SRP وليس تفكيكاً إجبارياً)*`);
  lines.push(`- **البصمة الهيكلية (AST Fingerprint):** \`${fingerprint}\``);
  lines.push('');

  // Group files by domain
  const byDomain = new Map<string, FileMapEntry[]>();
  for (const f of files) {
    const list = byDomain.get(f.domain) || [];
    list.push(f);
    byDomain.set(f.domain, list);
  }

  lines.push(`## فهرس النطاقات السريع`);
  for (const [domain, list] of byDomain.entries()) {
    lines.push(`- **${domain}:** ${list.length} ملف`);
  }
  lines.push('');
  lines.push('---');
  lines.push('');

  for (const [domain, domainFiles] of byDomain.entries()) {
    lines.push(`## النطاق: \`${domain}\``);
    lines.push('');

    for (const file of domainFiles) {
      const sizeBadge = file.needsSizeReview
        ? ` — \`[⚠️ REVIEW_SIZE: ${file.lineCount} lines > 300]\``
        : ` — \`(${file.lineCount} lines)\``;
      lines.push(`### \`${file.relativePath}\`${sizeBadge}`);
      lines.push(`- **المسؤولية:** ${file.moduleSummary}`);

      if (file.symbols.length === 0) {
        lines.push(`- **الصادرات (Exports):** *(ملف تنفيذي داخلي بدون صادرات مباشرة)*`);
      } else {
        lines.push(`- **الصادرات والدوال (${file.symbols.length}):**`);
        for (const sym of file.symbols) {
          const descPart = sym.description ? ` — ${sym.description}` : '';
          if (sym.kind === 'Type/Interface' || sym.kind === 'Const') {
            lines.push(
              `  - \`${sym.name}\` **[${sym.kind} | L${sym.lineStart}-L${sym.lineEnd}]**${descPart}`
            );
          } else {
            lines.push(
              `  - \`${sym.name}\` **[${sym.kind} | L${sym.lineStart}-L${sym.lineEnd}]** · Inputs: \`${sym.inputs}\` $\\rightarrow$ Output: \`${sym.output}\`${descPart}`
            );
          }
        }
      }
      lines.push('');
    }
  }

  return lines.join('\n');
}

function buildDependencyMapMarkdown(
  files: FileMapEntry[],
  violationsCount: number,
  fingerprint: string
): string {
  const lines: string[] = [];

  lines.push(`<!-- CODEMAP_FINGERPRINT: ${fingerprint} -->`);
  lines.push(`# خريطة الاعتماديات ونطاق التأثير (DEPENDENCY_MAP.md)`);
  lines.push('');
  lines.push(`> **مستند مولّد آلياً عبر \`ts-morph\` (` + '`npm run codemap`' + `).**`);
  lines.push(`> يوضح العلاقات بين الوحدات، والملفات التي تتأثر عند تعديل أي ملف (\`Used By / Blast Radius\`)، والقنوات المشتركة.`);
  lines.push('');
  lines.push(`## ⚠️ حدود تحليل الاعتماديات الثابت (Limitations of Static Analysis)`);
  lines.push(`1. **التحليل الثابت ليس ضماناً شاملاً لكشف جميع الآثار الجانبية:** يعتمد هذا الفهرس على تحليل شجرة \`import/export\` الثابتة ومسح الأنماط النصية.`);
  lines.push(`2. **الاقتران الديناميكي في وقت التشغيل (Runtime Coupling):** الأحداث المرسلة عبر \`window.dispatchEvent(new CustomEvent(...))\`، ومفاتيح \`localStorage\`، وأحداث \`Socket.IO\`، ومستمعات \`Firestore onSnapshot\` قد تنشئ ترابطاً بين ملفين لا يستورد أحدهما الآخر مباشرة.`);
  lines.push(`3. **واجب المطور / الـ AI Agent:** راجع دائماً قسم **"قنوات الاقتران الديناميكي"** أدناه وشغّل الاختبارات المرجعية والوظيفية بعد كل تعديل.`);
  lines.push('');
  lines.push(`- **حالة حدود الطبقات المعمارية:** \`${violationsCount === 0 ? 'سليمة (0 مخالفات)' : `${violationsCount} مخالفة`}\``);
  lines.push(`- **البصمة الهيكلية (AST Fingerprint):** \`${fingerprint}\``);
  lines.push('');
  lines.push('---');
  lines.push('');

  // High-impact hubs sorted by number of dependents
  const highImpact = [...files]
    .filter((f) => f.usedBy.length >= 2)
    .sort((a, b) => b.usedBy.length - a.usedBy.length);

  lines.push(`## 1. الوحدات ذات نطاق التأثير الأعلى (High Blast-Radius Modules)`);
  lines.push('');
  lines.push(`| الملف | النطاق | عدد الملفات المعتمدة عليه | مستوى الحساسية |`);
  lines.push(`| :--- | :--- | :---: | :--- |`);
  for (const f of highImpact) {
    const risk =
      f.usedBy.length >= 8
        ? '🔴 HIGH_IMPACT'
        : f.usedBy.length >= 4
        ? '🟡 MEDIUM_IMPACT'
        : '🟢 LOW_IMPACT';
    lines.push(`| \`${f.relativePath}\` | ${f.domain} | **${f.usedBy.length}** | \`${risk}\` |`);
  }
  lines.push('');
  lines.push('---');
  lines.push('');

  lines.push(`## 2. تفاصيل الاعتماديات وقنوات الاقتران لكل ملف`);
  lines.push('');

  for (const f of files) {
    const riskTag =
      f.usedBy.length >= 8
        ? '🔴 HIGH_IMPACT'
        : f.usedBy.length >= 3
        ? '🟡 MEDIUM_IMPACT'
        : '🟢 LOW_IMPACT';

    lines.push(`### \`${f.relativePath}\` — \`[${riskTag}]\``);
    lines.push(
      `- **يعتمد على (\`Depends On\` — ${f.importsFrom.length}):** ${
        f.importsFrom.length > 0 ? f.importsFrom.map((i) => `\`${i}\``).join(', ') : '*(لا يستورد وحدات داخلية)*'
      }`
    );
    lines.push(
      `- **يتأثر بتعديله (\`Used By\` — ${f.usedBy.length}):** ${
        f.usedBy.length > 0 ? f.usedBy.map((u) => `\`${u}\``).join(', ') : '*(نقطة طرفية / غير مستورد داخلياً)*'
      }`
    );

    if (f.localStorageKeys.length > 0) {
      lines.push(
        `- **مفاتيح \`localStorage\` المرتبطة:** ${f.localStorageKeys.map((k) => `\`${k}\``).join(', ')}`
      );
    }
    if (f.customEvents.length > 0) {
      lines.push(
        `- **أحداث \`CustomEvent\` المشتركة:** ${f.customEvents.map((e) => `\`${e}\``).join(', ')}`
      );
    }
    if (f.apiEndpoints.length > 0) {
      lines.push(
        `- **مسارات \`REST API\` المرتبطة:** ${f.apiEndpoints.slice(0, 12).map((a) => `\`${a}\``).join(', ')}${
          f.apiEndpoints.length > 12 ? ` (+${f.apiEndpoints.length - 12} مسار)` : ''
        }`
      );
    }
    lines.push('');
  }

  return lines.join('\n');
}

function main() {
  const rootDir = process.cwd();
  const docsDir = path.join(rootDir, 'docs');
  if (!fs.existsSync(docsDir)) {
    fs.mkdirSync(docsDir, { recursive: true });
  }

  const analysis = analyzeWorkspace(rootDir);

  if (analysis.violations.length > 0) {
    console.error('❌ تم رصد مخالفات لحدود الطبقات المعمارية:');
    for (const v of analysis.violations) {
      console.error(`  - ${v.fromFile} -> ${v.toFile}: ${v.reason}`);
    }
    process.exit(1);
  }

  const codeMapMd = buildCodeMapMarkdown(analysis.files, analysis.fingerprint);
  const depMapMd = buildDependencyMapMarkdown(
    analysis.files,
    analysis.violations.length,
    analysis.fingerprint
  );

  fs.writeFileSync(path.join(docsDir, 'CODE_MAP.md'), codeMapMd, 'utf8');
  fs.writeFileSync(path.join(docsDir, 'DEPENDENCY_MAP.md'), depMapMd, 'utf8');

  console.log(
    `✅ تم توليد الخريطة الهندسية الحية بنجاح (${analysis.files.length} ملف، البصمة: ${analysis.fingerprint}).`
  );
}

main();
