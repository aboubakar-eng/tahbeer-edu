/**
 * @module scripts/codemap/analyzer
 * محرك التحليل الشجري للكود (TypeScript AST Analyzer) باستخدام ts-morph.
 * يستخرج الفهرس الدلالي للملفات والدوال والمكونات، وخريطة الاعتماديات، ومؤشرات الآثار الجانبية.
 */

import { Project, SourceFile, SyntaxKind } from 'ts-morph';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';

export interface SymbolEntry {
  name: string;
  kind: 'Function' | 'Component' | 'Hook' | 'Class' | 'Type/Interface' | 'Const';
  lineStart: number;
  lineEnd: number;
  inputs: string;
  output: string;
  description: string;
}

export interface FileMapEntry {
  relativePath: string;
  domain: string;
  lineCount: number;
  needsSizeReview: boolean;
  moduleSummary: string;
  symbols: SymbolEntry[];
  importsFrom: string[];
  usedBy: string[];
  localStorageKeys: string[];
  customEvents: string[];
  apiEndpoints: string[];
}

export interface BoundaryViolation {
  fromFile: string;
  toFile: string;
  reason: string;
}

export interface CodeMapAnalysisResult {
  files: FileMapEntry[];
  violations: BoundaryViolation[];
  fingerprint: string;
}

const SOFT_LINE_REVIEW_THRESHOLD = 300;

function classifyDomain(relPath: string): string {
  if (relPath.startsWith('packages/ui/showcase')) return 'DesignSystem/Showcase';
  if (relPath.startsWith('packages/ui/primitives')) return 'DesignSystem/Primitives';
  if (relPath.startsWith('packages/ui/tokens')) return 'DesignSystem/Tokens';
  if (relPath.startsWith('packages/ui')) return 'DesignSystem/Core';
  if (relPath === 'server.ts' || relPath.startsWith('src/server')) return 'Server/Backend';
  if (relPath.startsWith('src/hooks')) return 'Client/Hooks';
  if (relPath.startsWith('src/context')) return 'Client/Context';
  if (relPath.startsWith('src/services')) return 'Client/Services';
  if (relPath.startsWith('src/core/engines')) return 'Core/Engines';
  if (relPath.startsWith('src/utils')) return 'Core/Engines & Utils';
  if (relPath.startsWith('src/data')) return 'Core/QuranData';
  if (relPath.startsWith('src/app')) return 'Application/Shell';
  if (relPath.startsWith('src/features/reports')) return 'Features/Reports';
  if (relPath.startsWith('src/features/settings')) return 'Features/Settings';
  if (relPath.startsWith('src/features/students')) return 'Features/Students';
  if (relPath.startsWith('src/features/teachers')) return 'Features/Teachers';
  if (relPath.startsWith('src/features/circles')) return 'Features/Circles';
  if (relPath.startsWith('src/features/attendance')) return 'Features/Attendance';
  if (relPath.startsWith('src/features/tracking')) return 'Features/Tracking';
  if (relPath.startsWith('src/features/shared')) return 'Features/Shared';
  if (relPath.startsWith('src/components/master-portal')) return 'Features/MasterPortal';
  if (relPath.startsWith('src/components/sending-monitor')) return 'Features/WhatsAppMonitor';
  if (relPath.startsWith('src/components')) return 'Features/Components';
  if (relPath.startsWith('scripts/')) return 'Tooling & Verification';
  return 'Application/Root';
}

function cleanTypeText(text: string): string {
  return text
    .replace(/import\([^)]+\)\./g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 90);
}

function extractModuleSummary(sf: SourceFile): string {
  const fullText = sf.getFullText();
  const docMatch = fullText.match(/\/\*\*([\s\S]*?)\*\//);
  if (docMatch) {
    const lines = docMatch[1]
      .split('\n')
      .map((l) => l.replace(/^\s*\*\s?/, '').trim())
      .filter((l) => l && !l.startsWith('@license') && !l.startsWith('SPDX-') && !l.startsWith('@module'));
    if (lines.length > 0) {
      return lines[0].slice(0, 140);
    }
  }
  return 'وحدة برمجية ضمن منصة تحبير';
}

function extractRuntimeCoupling(text: string) {
  const lsSet = new Set<string>();
  const evSet = new Set<string>();
  const apiSet = new Set<string>();

  const lsRegex = /['"](sms_[a-zA-Z0-9_]+)['"]/g;
  let m: RegExpExecArray | null;
  while ((m = lsRegex.exec(text)) !== null) {
    lsSet.add(m[1]);
  }

  const evRegex = /['"](sms-[a-zA-Z0-9_-]+)['"]/g;
  while ((m = evRegex.exec(text)) !== null) {
    evSet.add(m[1]);
  }

  const apiRegex = /['"`](\/api\/[a-zA-Z0-9/_:-]+)['"`]/g;
  while ((m = apiRegex.exec(text)) !== null) {
    apiSet.add(m[1]);
  }

  return {
    localStorageKeys: Array.from(lsSet).sort(),
    customEvents: Array.from(evSet).sort(),
    apiEndpoints: Array.from(apiSet).sort(),
  };
}

function extractSymbols(sf: SourceFile): SymbolEntry[] {
  const symbols: SymbolEntry[] = [];

  // 1. Exported Functions
  for (const fn of sf.getFunctions()) {
    if (!fn.isExported()) continue;
    const name = fn.getName() || 'default';
    const params = fn
      .getParameters()
      .map((p) => `${p.getName()}: ${cleanTypeText(p.getTypeNode()?.getText() || 'any')}`)
      .join(', ');
    const ret = cleanTypeText(fn.getReturnTypeNode()?.getText() || 'auto');
    const jsDoc = fn.getJsDocs()[0]?.getCommentText()?.split('\n')[0]?.trim() || '';
    const isHook = name.startsWith('use') && name.length > 3;
    const isComponent = /^[A-Z]/.test(name);

    symbols.push({
      name,
      kind: isHook ? 'Hook' : isComponent ? 'Component' : 'Function',
      lineStart: fn.getStartLineNumber(),
      lineEnd: fn.getEndLineNumber(),
      inputs: `(${params})`,
      output: ret,
      description: jsDoc,
    });
  }

  // 2. Exported Variable Declarations (Arrow Functions / Components / Hooks / Constants)
  for (const stmt of sf.getVariableStatements()) {
    if (!stmt.isExported()) continue;
    const jsDoc = stmt.getJsDocs()[0]?.getCommentText()?.split('\n')[0]?.trim() || '';
    for (const decl of stmt.getDeclarations()) {
      const name = decl.getName();
      const init = decl.getInitializer();
      if (!init) continue;
      const kindName = init.getKindName();
      const isArrowOrFn =
        kindName === 'ArrowFunction' ||
        kindName === 'FunctionExpression' ||
        init.getText().startsWith('React.forwardRef') ||
        init.getText().startsWith('React.memo');
      const isHook = name.startsWith('use') && name.length > 3;
      const isComponent = /^[A-Z]/.test(name) && !/^[A-Z0-9_]+$/.test(name);

      if (isArrowOrFn || isComponent || isHook) {
        let inputs = '()';
        let output = isComponent ? 'JSX.Element' : 'auto';
        if (init.getKind() === SyntaxKind.ArrowFunction) {
          const af = init.asKindOrThrow(SyntaxKind.ArrowFunction);
          const params = af
            .getParameters()
            .map((p) => `${p.getName()}: ${cleanTypeText(p.getTypeNode()?.getText() || 'any')}`)
            .join(', ');
          inputs = `(${params})`;
          if (af.getReturnTypeNode()) {
            output = cleanTypeText(af.getReturnTypeNode()!.getText());
          }
        } else if (decl.getTypeNode()) {
          inputs = cleanTypeText(decl.getTypeNode()!.getText());
        }

        symbols.push({
          name,
          kind: isHook ? 'Hook' : isComponent ? 'Component' : 'Function',
          lineStart: decl.getStartLineNumber(),
          lineEnd: decl.getEndLineNumber(),
          inputs,
          output,
          description: jsDoc,
        });
      } else if (/^[A-Z0-9_]+$/.test(name)) {
        symbols.push({
          name,
          kind: 'Const',
          lineStart: decl.getStartLineNumber(),
          lineEnd: decl.getEndLineNumber(),
          inputs: '-',
          output: cleanTypeText(decl.getTypeNode()?.getText() || 'const'),
          description: jsDoc,
        });
      }
    }
  }

  // 3. Exported Interfaces & Type Aliases (top 15 per file to keep map scannable)
  const typesAndInterfaces = [
    ...sf.getInterfaces().filter((i) => i.isExported()),
    ...sf.getTypeAliases().filter((t) => t.isExported()),
  ].slice(0, 15);

  for (const t of typesAndInterfaces) {
    symbols.push({
      name: t.getName(),
      kind: 'Type/Interface',
      lineStart: t.getStartLineNumber(),
      lineEnd: t.getEndLineNumber(),
      inputs: '-',
      output: 'type',
      description: t.getJsDocs()[0]?.getCommentText()?.split('\n')[0]?.trim() || '',
    });
  }

  return symbols.sort((a, b) => a.lineStart - b.lineStart);
}

function resolveImportPath(fromRelPath: string, moduleSpecifier: string, knownPaths: Set<string>): string | null {
  let candidateBase = '';
  if (moduleSpecifier === '@tahbeer/ui') {
    candidateBase = 'packages/ui/index';
  } else if (moduleSpecifier.startsWith('@tahbeer/ui/')) {
    candidateBase = path.posix.join('packages/ui', moduleSpecifier.slice('@tahbeer/ui/'.length));
  } else if (moduleSpecifier.startsWith('@/')) {
    candidateBase = moduleSpecifier.slice(2);
  } else if (moduleSpecifier.startsWith('.')) {
    const dir = path.posix.dirname(fromRelPath);
    candidateBase = path.posix.join(dir, moduleSpecifier);
  } else {
    return null;
  }

  candidateBase = candidateBase.replace(/\.(js|jsx|ts|tsx)$/, '');
  const extensions = ['.ts', '.tsx', '/index.ts', '/index.tsx'];
  for (const ext of extensions) {
    const full = `${candidateBase}${ext}`;
    if (knownPaths.has(full)) return full;
  }
  if (knownPaths.has(candidateBase)) return candidateBase;
  return null;
}

/**
 * يحلل المشروع بالكامل ويعيد قائمة الملفات والاعتماديات والبصمة الهيكلية.
 */
export function analyzeWorkspace(rootDir: string = process.cwd()): CodeMapAnalysisResult {
  const project = new Project({
    skipAddingFilesFromTsConfig: true,
    compilerOptions: {
      allowJs: true,
      jsx: 4, // react-jsx
    },
  });

  const targetGlobs = [
    path.join(rootDir, 'server.ts'),
    path.join(rootDir, 'packages/ui/**/*.{ts,tsx}'),
    path.join(rootDir, 'src/**/*.{ts,tsx}'),
    path.join(rootDir, 'scripts/**/*.{ts,tsx}'),
  ];

  project.addSourceFilesAtPaths(targetGlobs);

  const sourceFiles = project
    .getSourceFiles()
    .filter((sf) => {
      const rel = path.relative(rootDir, sf.getFilePath()).replace(/\\/g, '/');
      return !rel.includes('node_modules') && !rel.startsWith('dist') && !rel.startsWith('parent-portal');
    })
    .sort((a, b) => {
      const ra = path.relative(rootDir, a.getFilePath()).replace(/\\/g, '/');
      const rb = path.relative(rootDir, b.getFilePath()).replace(/\\/g, '/');
      return ra.localeCompare(rb);
    });

  const knownPaths = new Set<string>(
    sourceFiles.map((sf) => path.relative(rootDir, sf.getFilePath()).replace(/\\/g, '/'))
  );

  const entriesMap = new Map<string, FileMapEntry>();

  for (const sf of sourceFiles) {
    const relPath = path.relative(rootDir, sf.getFilePath()).replace(/\\/g, '/');
    const fullText = fs.readFileSync(sf.getFilePath(), 'utf8');
    const lineCount = sf.getEndLineNumber();
    const coupling = extractRuntimeCoupling(fullText);

    const importsFrom = new Set<string>();
    for (const imp of sf.getImportDeclarations()) {
      const spec = imp.getModuleSpecifierValue();
      const resolved = resolveImportPath(relPath, spec, knownPaths);
      if (resolved && resolved !== relPath) {
        importsFrom.add(resolved);
      }
    }
    for (const exp of sf.getExportDeclarations()) {
      const spec = exp.getModuleSpecifierValue();
      if (!spec) continue;
      const resolved = resolveImportPath(relPath, spec, knownPaths);
      if (resolved && resolved !== relPath) {
        importsFrom.add(resolved);
      }
    }

    entriesMap.set(relPath, {
      relativePath: relPath,
      domain: classifyDomain(relPath),
      lineCount,
      needsSizeReview: lineCount > SOFT_LINE_REVIEW_THRESHOLD,
      moduleSummary: extractModuleSummary(sf),
      symbols: extractSymbols(sf),
      importsFrom: Array.from(importsFrom).sort(),
      usedBy: [],
      ...coupling,
    });
  }

  // Populate reverse dependencies (usedBy) and check layer boundaries
  const violations: BoundaryViolation[] = [];
  for (const entry of entriesMap.values()) {
    for (const target of entry.importsFrom) {
      const targetEntry = entriesMap.get(target);
      if (targetEntry) {
        targetEntry.usedBy.push(entry.relativePath);
      }

      // Layer Rule 1: packages/ui must NEVER import from src/ or server.ts
      if (entry.relativePath.startsWith('packages/ui/') && (target.startsWith('src/') || target === 'server.ts')) {
        violations.push({
          fromFile: entry.relativePath,
          toFile: target,
          reason: 'انتهاك عزل نظام التصميم: يمنع استيراد ملفات التطبيق داخل packages/ui',
        });
      }

      // Layer Rule 2: Core engines (src/core/engines/**, src/utils/scoringEngine, quranLinesEngine, date) must not import React UI components
      if (
        (entry.relativePath.startsWith('src/core/engines/') ||
          entry.relativePath === 'src/utils/scoringEngine.ts' ||
          entry.relativePath === 'src/utils/quranLinesEngine.ts' ||
          entry.relativePath === 'src/utils/date.ts') &&
        (target.startsWith('src/components/') || target.startsWith('packages/ui/'))
      ) {
        violations.push({
          fromFile: entry.relativePath,
          toFile: target,
          reason: 'انتهاك عزل محركات الحساب: يمنع استيراد مكونات الواجهة داخل محركات الحساب النقية',
        });
      }
    }
  }

  const files = Array.from(entriesMap.values());
  for (const f of files) {
    f.usedBy.sort();
  }

  // Deterministic structural fingerprint (based on file paths, symbol names/kinds/inputs/outputs, and import edges)
  const fingerprintPayload = files.map((f) => ({
    p: f.relativePath,
    d: f.domain,
    r: f.needsSizeReview,
    s: f.symbols.map((s) => `${s.kind}:${s.name}:${s.inputs}->${s.output}`),
    i: f.importsFrom,
    u: f.usedBy,
  }));

  const fingerprint = crypto
    .createHash('sha256')
    .update(JSON.stringify(fingerprintPayload))
    .digest('hex')
    .slice(0, 24);

  return { files, violations, fingerprint };
}
