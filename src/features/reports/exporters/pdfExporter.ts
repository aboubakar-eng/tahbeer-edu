/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Lazy PDF & Image Export Service (`src/features/reports/exporters/pdfExporter.ts`)
 * Loads `html2pdf.js`, `jspdf`, `jspdf-autotable`, and `html2canvas` on demand via dynamic `import()`
 * so they are excluded from the main startup bundle while preserving 100% identical PDF output.
 */

export interface ElementPdfExportOptions {
  filename: string;
  margin?: number;
  width?: number;
  scale?: number;
  orientation?: 'portrait' | 'landscape';
}

const UNSUPPORTED_COLOR_FN_TEST = /\b(?:oklch|oklab|color-mix|color|lch|lab|hwb)\s*\(/i;
const UNSUPPORTED_COLOR_FN_START = /\b(oklch|oklab|color-mix|color|lch|lab|hwb)\s*\(/gi;
const OKL_COLOR_SPACE_REGEX = /\bin\s+okl(?:ab|ch)\b/gi;

const INLINE_COLOR_PROPERTIES = [
  'color',
  'background-color',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'outline-color',
  'text-decoration-color',
  'column-rule-color',
  '-webkit-text-stroke-color',
  'fill',
  'stroke',
  'stop-color',
  'box-shadow',
  'text-shadow',
  'background-image',
] as const;

let colorCanvasCtx: CanvasRenderingContext2D | null | undefined;
const resolvedColorCache = new Map<string, string>();

function getColorCanvasContext(): CanvasRenderingContext2D | null {
  if (colorCanvasCtx !== undefined) {
    return colorCanvasCtx;
  }
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    colorCanvasCtx = null;
    return null;
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    colorCanvasCtx = canvas.getContext('2d', { willReadFrequently: true });
  } catch {
    colorCanvasCtx = null;
  }
  return colorCanvasCtx;
}

function resolveColorExpressionToRgb(expr: string, allowCanvas: boolean): string {
  const trimmed = expr.trim();
  if (!allowCanvas) {
    return '#000000';
  }
  const cached = resolvedColorCache.get(trimmed);
  if (cached) {
    return cached;
  }
  const ctx = getColorCanvasContext();
  if (!ctx) {
    return '#000000';
  }
  try {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = 'rgba(0, 0, 0, 0)';
    ctx.fillStyle = trimmed;
    ctx.fillRect(0, 0, 1, 1);
    const data = ctx.getImageData(0, 0, 1, 1).data;
    const r = data[0];
    const g = data[1];
    const b = data[2];
    const a = data[3];
    let resolved: string;
    if (a === 0) {
      resolved = 'rgba(0, 0, 0, 0)';
    } else if (a === 255) {
      const toHex = (n: number) => n.toString(16).padStart(2, '0');
      resolved = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
    } else {
      const alpha = Number((a / 255).toFixed(3));
      resolved = `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    resolvedColorCache.set(trimmed, resolved);
    return resolved;
  } catch {
    return '#000000';
  }
}

/**
 * Replaces unsupported CSS color functions (`oklch`, `oklab`, `color-mix`, `color`, `lch`, `lab`, `hwb`)
 * using balanced parentheses scanning so `html2canvas` never throws on modern CSS colors.
 */
export function sanitizeCssColorString(input: string, allowCanvas = true): string {
  if (!input || (!UNSUPPORTED_COLOR_FN_TEST.test(input) && !OKL_COLOR_SPACE_REGEX.test(input))) {
    return input;
  }

  const normalizedSpace = input.replace(OKL_COLOR_SPACE_REGEX, 'in srgb');
  if (!UNSUPPORTED_COLOR_FN_TEST.test(normalizedSpace)) {
    return normalizedSpace;
  }

  let result = '';
  let cursor = 0;
  const regex = new RegExp(UNSUPPORTED_COLOR_FN_START.source, 'gi');
  let match: RegExpExecArray | null;

  while ((match = regex.exec(normalizedSpace)) !== null) {
    const startIdx = match.index;
    if (startIdx < cursor) {
      continue;
    }
    result += normalizedSpace.slice(cursor, startIdx);

    const fnName = (match[1] || '').toLowerCase();
    const openParenIdx = startIdx + match[0].length - 1;
    let depth = 1;
    let i = openParenIdx + 1;

    while (i < normalizedSpace.length && depth > 0) {
      const ch = normalizedSpace[i];
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      i++;
    }

    const fullExpr = normalizedSpace.slice(startIdx, i);
    if (fullExpr.includes('var(')) {
      const innerRaw = normalizedSpace.slice(openParenIdx + 1, Math.max(openParenIdx + 1, i - 1));
      const innerSanitized = sanitizeCssColorString(innerRaw, allowCanvas);
      if (fnName === 'color-mix') {
        result += `color-mix(${innerSanitized})`;
      } else {
        result += '#000000';
      }
    } else {
      result += resolveColorExpressionToRgb(fullExpr, allowCanvas);
    }

    cursor = i;
    regex.lastIndex = i;
  }

  result += normalizedSpace.slice(cursor);
  return result;
}

function createSanitizedComputedStyleProxy(
  decl: CSSStyleDeclaration,
  allowCanvas: boolean
): CSSStyleDeclaration {
  return new Proxy(decl, {
    get(target, prop) {
      if (prop === 'getPropertyValue') {
        return (property: string) => {
          const val = target.getPropertyValue(property);
          return typeof val === 'string' ? sanitizeCssColorString(val, allowCanvas) : val;
        };
      }
      const value = target[prop as keyof CSSStyleDeclaration];
      if (typeof value === 'function') {
        return (value as (...args: unknown[]) => unknown).bind(target);
      }
      if (typeof value === 'string') {
        return sanitizeCssColorString(value, allowCanvas);
      }
      return value;
    },
  });
}

function installGetComputedStyleInterceptor(win: Window, allowCanvas: boolean): () => void {
  const rawGetComputedStyle = win.getComputedStyle.bind(win);
  const patched = (elt: Element, pseudoElt?: string | null): CSSStyleDeclaration => {
    const decl = rawGetComputedStyle(elt, pseudoElt);
    return decl ? createSanitizedComputedStyleProxy(decl, allowCanvas) : decl;
  };
  try {
    win.getComputedStyle = patched;
  } catch {
    return () => {};
  }
  return () => {
    try {
      win.getComputedStyle = rawGetComputedStyle;
    } catch {
      // Ignore restore errors on detached iframe windows
    }
  };
}

/**
 * Sanitizes Tailwind v4 `oklch(...)` / `oklab(...)` / `color-mix(...)` rules in a cloned document
 * (including `<style>` tags, computed element styles, and `<svg>` trees) so `html2canvas` does not crash.
 */
export function sanitizeOklchInClonedDoc(clonedDoc: Document): void {
  const win = (clonedDoc as Document & { defaultView?: Window | null }).defaultView ?? null;
  const allowCanvas = Boolean(win);

  const styleTags = Array.from(clonedDoc.getElementsByTagName('style'));
  styleTags.forEach((tag) => {
    if (
      tag.innerHTML &&
      (UNSUPPORTED_COLOR_FN_TEST.test(tag.innerHTML) || OKL_COLOR_SPACE_REGEX.test(tag.innerHTML))
    ) {
      tag.innerHTML = sanitizeCssColorString(tag.innerHTML, allowCanvas);
    }
  });

  if (!win || typeof clonedDoc.querySelectorAll !== 'function') {
    return;
  }

  const rawGetComputedStyle = win.getComputedStyle.bind(win);
  const elements = Array.from(clonedDoc.querySelectorAll('*'));
  if (clonedDoc.documentElement) elements.unshift(clonedDoc.documentElement);

  elements.forEach((el) => {
    const styledEl = el as HTMLElement | SVGElement;
    if (!styledEl.style || typeof styledEl.style.setProperty !== 'function') {
      return;
    }
    let computed: CSSStyleDeclaration;
    try {
      computed = rawGetComputedStyle(el);
    } catch {
      return;
    }

    for (const prop of INLINE_COLOR_PROPERTIES) {
      const rawVal = computed.getPropertyValue(prop);
      if (rawVal && UNSUPPORTED_COLOR_FN_TEST.test(rawVal)) {
        styledEl.style.setProperty(prop, sanitizeCssColorString(rawVal, true), 'important');
      }
    }

    if (el.tagName.toLowerCase() === 'svg') {
      const svgColor = computed.getPropertyValue('color');
      if (svgColor) {
        styledEl.style.setProperty('color', sanitizeCssColorString(svgColor, true), 'important');
      }
    }
  });

  installGetComputedStyleInterceptor(win, true);
}

/**
 * Builds the exact html2pdf configuration object used across student discipline & detail reports.
 */
export function buildElementPdfConfig(options: ElementPdfExportOptions) {
  return {
    margin: options.margin ?? 15,
    filename: options.filename,
    image: { type: 'jpeg' as const, quality: 0.98 },
    html2canvas: {
      scale: options.scale ?? 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      width: options.width ?? 795,
      onclone: sanitizeOklchInClonedDoc,
    },
    jsPDF: {
      unit: 'mm' as const,
      format: 'a4' as const,
      orientation: (options.orientation ?? 'portrait') as 'portrait' | 'landscape',
    },
    pagebreak: { mode: ['avoid-all'] as const },
  };
}

/**
 * Dynamically imports `html2pdf.js` only when the user clicks "Export PDF" and saves the DOM element.
 */
export async function exportDomElementToPdf(
  element: HTMLElement,
  options: ElementPdfExportOptions
): Promise<void> {
  // @ts-ignore - html2pdf.js has no bundled TypeScript types
  const html2pdfModule = await import('html2pdf.js');
  const html2pdf: any = (html2pdfModule as any).default || html2pdfModule;
  const opt = buildElementPdfConfig(options);
  const restoreWindowComputedStyle =
    typeof window !== 'undefined' ? installGetComputedStyleInterceptor(window, true) : () => {};

  try {
    await html2pdf().from(element).set(opt).save();
  } finally {
    restoreWindowComputedStyle();
  }
}

/**
 * Dynamically loads `html2canvas` on demand for image/snapshot generation.
 */
export async function loadHtml2CanvasLazy() {
  const mod = await import('html2canvas');
  return mod.default || mod;
}

/**
 * Dynamically loads `jsPDF` and `jspdf-autotable` on demand.
 */
export async function loadJsPdfLazy() {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  return { jsPDF, autoTable };
}
