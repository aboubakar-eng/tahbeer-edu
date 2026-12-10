/**
 * @module scripts/tests/ui-design-system.test
 * اختبارات التحقق الفعلي من مكونات ورموز نظام التصميم (PHASE UI-01: Tahbeer Emerald).
 */

import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  TAHBEER_COLOR_PALETTE,
  TAHBEER_TYPOGRAPHY,
  Button,
  Input,
  Label,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Alert,
  Dialog,
  DropdownMenu,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  Skeleton,
  ToastProvider,
  FormField,
  EmptyState,
  ThemeToggle,
} from '../../packages/ui';

interface TestCase {
  name: string;
  fn: () => void;
}

const tests: TestCase[] = [];
function test(name: string, fn: () => void) {
  tests.push({ name, fn });
}

test('Tahbeer Emerald Tokens: التحقق من مطابقة لوحة الألوان والخطوط المعتمدة', () => {
  assert.equal(TAHBEER_COLOR_PALETTE.primaryEmerald, '#064E3B');
  assert.equal(TAHBEER_COLOR_PALETTE.deepNavy, '#0F172A');
  assert.equal(TAHBEER_COLOR_PALETTE.warmIvory, '#FAF9F6');
  assert.equal(TAHBEER_COLOR_PALETTE.white, '#FFFFFF');
  assert.equal(TAHBEER_COLOR_PALETTE.mutedGold, '#C5A46D');
  assert.equal(TAHBEER_COLOR_PALETTE.slateGray, '#64748B');

  assert.equal(TAHBEER_TYPOGRAPHY.heading.includes('Readex Pro'), true);
  assert.equal(TAHBEER_TYPOGRAPHY.body.includes('IBM Plex Sans Arabic'), true);
  assert.equal(TAHBEER_TYPOGRAPHY.mono.includes('IBM Plex Mono'), true);
});

test('Button & ThemeToggle: التحقق من حالات الزر والوصول (aria-busy / aria-pressed)', () => {
  const btnHtml = renderToStaticMarkup(
    React.createElement(Button, { variant: 'primary', isLoading: true }, 'حفظ البيانات')
  );
  assert.equal(btnHtml.includes('aria-busy="true"'), true);
  assert.equal(btnHtml.includes('disabled=""'), true);

  const toggleHtml = renderToStaticMarkup(
    React.createElement(ThemeToggle, { theme: 'dark', onToggle: () => {} })
  );
  assert.equal(toggleHtml.includes('aria-pressed="true"'), true);
  assert.equal(toggleHtml.includes('الوضع النهاري'), true);
});

test('FormField, Label & Input: التحقق من ربط الحقول الإلزامية ورسائل الخطأ (role="alert")', () => {
  const formHtml = renderToStaticMarkup(
    React.createElement(
      FormField,
      {
        id: 'student-name',
        label: 'اسم الطالب',
        required: true,
        error: 'هذا الحقل إلزامي',
      },
      React.createElement(Input, { id: 'student-name', hasError: true, mono: true })
    )
  );
  assert.equal(formHtml.includes('for="student-name"'), true);
  assert.equal(formHtml.includes('aria-invalid="true"'), true);
  assert.equal(formHtml.includes('role="alert"'), true);
  assert.equal(formHtml.includes('هذا الحقل إلزامي'), true);
  assert.equal(formHtml.includes('tb-font-mono'), true);
});

test('Card, Badge, Alert, EmptyState & Skeleton: التحقق من المكونات الهيكلية والتنبيهات', () => {
  const html = renderToStaticMarkup(
    React.createElement(
      Card,
      null,
      React.createElement(CardHeader, null, React.createElement(CardTitle, null, 'حلقة الإتقان')),
      React.createElement(
        CardContent,
        null,
        React.createElement(Badge, { variant: 'emerald' }, 'منتظم'),
        React.createElement(Alert, { variant: 'warning', title: 'تنبيه' }, 'يرجى اعتماد الرصد'),
        React.createElement(EmptyState, { title: 'لا توجد سجلات' }),
        React.createElement(Skeleton, { className: 'h-4 w-24' })
      )
    )
  );
  assert.equal(html.includes('حلقة الإتقان'), true);
  assert.equal(html.includes('منتظم'), true);
  assert.equal(html.includes('role="alert"'), true);
  assert.equal(html.includes('لا توجد سجلات'), true);
});

test('Table, Tabs, Dialog, DropdownMenu & ToastProvider: التحقق من الجداول الرقمية والنوافذ', () => {
  const tableHtml = renderToStaticMarkup(
    React.createElement(
      Table,
      null,
      React.createElement(
        TableHeader,
        null,
        React.createElement(TableRow, null, React.createElement(TableHead, { numeric: true }, 'الدرجة'))
      ),
      React.createElement(
        TableBody,
        null,
        React.createElement(TableRow, null, React.createElement(TableCell, { numeric: true }, '98.5'))
      )
    )
  );
  assert.equal(tableHtml.includes('tabular-nums'), true);
  assert.equal(tableHtml.includes('98.5'), true);

  const tabsHtml = renderToStaticMarkup(
    React.createElement(
      Tabs,
      { value: 't1', onValueChange: () => {} },
      React.createElement(TabsList, null, React.createElement(TabsTrigger, { value: 't1' }, 'التبويب الأول')),
      React.createElement(TabsContent, { value: 't1' }, 'محتوى التبويب')
    )
  );
  assert.equal(tabsHtml.includes('role="tablist"'), true);
  assert.equal(tabsHtml.includes('role="tab"'), true);
  assert.equal(tabsHtml.includes('role="tabpanel"'), true);

  const dialogHtml = renderToStaticMarkup(
    React.createElement(
      ToastProvider,
      null,
      React.createElement(
        Dialog,
        { open: true, onOpenChange: () => {}, title: 'تأكيد الاعتماد' },
        'محتوى النافذة'
      ),
      React.createElement(DropdownMenu, {
        triggerLabel: 'خيارات',
        items: [{ id: '1', label: 'تعديل', onSelect: () => {} }],
      })
    )
  );
  assert.equal(dialogHtml.includes('role="dialog"'), true);
  assert.equal(dialogHtml.includes('aria-modal="true"'), true);
  assert.equal(dialogHtml.includes('aria-haspopup="menu"'), true);
});

let passed = 0;
for (const t of tests) {
  try {
    t.fn();
    passed++;
    console.log(`✅ [PASS] ${t.name}`);
  } catch (err) {
    console.error(`❌ [FAIL] ${t.name}`);
    console.error(err);
    process.exit(1);
  }
}

console.log(`\n🎨 اكتملت اختبارات نظام التصميم Tahbeer Emerald بنجاح (${passed}/${tests.length}).`);
