/**
 * @module packages/ui/showcase/DesignSystemShowcase
 * معرض نظام تصميم تحبير 2.0 (Tahbeer Emerald Showcase) — مخصص لبيئة التطوير فقط.
 */

import React, { useState } from 'react';
import { BookOpen, Search, Plus, Smartphone, Monitor, Check, Trash2, Edit3 } from 'lucide-react';
import {
  TAHBEER_COLOR_PALETTE,
  TahbeerThemeMode,
} from '../tokens/tokens';
import { Button } from '../primitives/Button';
import { Input } from '../primitives/Input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '../primitives/Card';
import { Badge } from '../primitives/Badge';
import { Alert } from '../primitives/Alert';
import { Dialog } from '../primitives/Dialog';
import { DropdownMenu } from '../primitives/DropdownMenu';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../primitives/Tabs';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../primitives/Table';
import { Skeleton } from '../primitives/Skeleton';
import { ToastProvider, useToast } from '../primitives/Toast';
import { FormField } from '../primitives/FormField';
import { EmptyState } from '../primitives/EmptyState';
import { ThemeToggle } from '../primitives/ThemeToggle';

const COLOR_SWATCHES = [
  { name: 'Primary Emerald', hex: TAHBEER_COLOR_PALETTE.primaryEmerald, token: '--tb-brand-emerald' },
  { name: 'Deep Navy', hex: TAHBEER_COLOR_PALETTE.deepNavy, token: '--tb-brand-navy' },
  { name: 'Warm Ivory', hex: TAHBEER_COLOR_PALETTE.warmIvory, token: '--tb-brand-ivory' },
  { name: 'White', hex: TAHBEER_COLOR_PALETTE.white, token: '--tb-brand-white' },
  { name: 'Muted Gold', hex: TAHBEER_COLOR_PALETTE.mutedGold, token: '--tb-brand-gold' },
  { name: 'Slate Gray', hex: TAHBEER_COLOR_PALETTE.slateGray, token: '--tb-brand-slate' },
];

const SAMPLE_CYCLES = [
  { id: 'CYC-01', name: 'دورة الإتقان الصيفية', targetLines: 30, days: 20, status: 'نشطة' },
  { id: 'CYC-02', name: 'مسار الحفظ المنهجي', targetLines: 15, days: 60, status: 'مكتملة' },
  { id: 'CYC-03', name: 'مسار التأسيس والضبط', targetLines: 8, days: 45, status: 'مجدولة' },
];

const ShowcaseInner: React.FC<{ onExit?: () => void }> = ({ onExit }) => {
  const [theme, setTheme] = useState<TahbeerThemeMode>('light');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [activeTab, setActiveTab] = useState('foundations');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [cycleTitle, setCycleTitle] = useState('');
  const [dailyLines, setDailyLines] = useState('15');
  const [fieldError, setFieldError] = useState('');
  const { pushToast } = useToast();

  if (!import.meta.env.DEV) {
    return null;
  }

  const handleValidateForm = () => {
    if (!cycleTitle.trim()) {
      setFieldError('يرجى إدخال اسم الدورة التعليمية قبل الحفظ.');
      pushToast({ title: 'تحقق من الحقول المطلوبة', description: 'اسم الدورة حقل إلزامي.', tone: 'danger' });
      return;
    }
    setFieldError('');
    pushToast({ title: 'تم حفظ النموذج التجريبي', description: `الدورة: ${cycleTitle}`, tone: 'success' });
  };

  return (
    <div className={theme === 'dark' ? 'dark' : ''} dir="rtl">
      <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 transition-colors">
        <header className="flex items-center justify-between gap-8 px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <span className="tb-font-heading text-lg font-bold text-[#064E3B] dark:text-emerald-400 whitespace-nowrap shrink-0">
            تحبير 2.0 — نظام التصميم (Tahbeer Emerald)
          </span>

          <div className="hidden md:flex items-center gap-2">
            <Button
              variant={viewport === 'desktop' ? 'secondary' : 'ghost'}
              size="sm"
              startIcon={<Monitor className="h-3.5 w-3.5" />}
              onClick={() => setViewport('desktop')}
            >
              معاينة سطح المكتب
            </Button>
            <Button
              variant={viewport === 'mobile' ? 'secondary' : 'ghost'}
              size="sm"
              startIcon={<Smartphone className="h-3.5 w-3.5" />}
              onClick={() => setViewport('mobile')}
            >
              معاينة الجوال
            </Button>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ThemeToggle theme={theme} onToggle={setTheme} />
            {onExit && (
              <Button variant="outline" size="sm" onClick={onExit}>
                العودة للتطبيق
              </Button>
            )}
          </div>
        </header>

        <main
          className={[
            'mx-auto py-8 px-6 transition-all',
            viewport === 'mobile' ? 'max-w-[412px] border-x border-slate-200 dark:border-slate-800 my-4 rounded-2xl bg-white/50 dark:bg-slate-900/40' : 'max-w-6xl',
          ].join(' ')}
        >
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-6 flex-wrap">
              <TabsTrigger value="foundations">الألوان والخطوط</TabsTrigger>
              <TabsTrigger value="controls">الأزرار والنماذج</TabsTrigger>
              <TabsTrigger value="data">البطاقات والجداول</TabsTrigger>
              <TabsTrigger value="feedback">التنبيهات والحالات</TabsTrigger>
            </TabsList>

            <TabsContent value="foundations">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>لوحة الألوان الدلالية (Tahbeer Emerald)</CardTitle>
                    <CardDescription>توزيع متوازن يحقق تباين WCAG AA في الوضعين النهاري والليلي</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {COLOR_SWATCHES.map((swatch) => (
                        <div key={swatch.hex} className="rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                          <div className="h-10 w-full rounded-md border border-black/10 mb-2" style={{ backgroundColor: swatch.hex }} />
                          <p className="text-xs font-semibold">{swatch.name}</p>
                          <p className="tb-font-mono text-xs text-slate-500 dark:text-slate-400">{swatch.hex}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>الهرمية الطباعية (Typography Hierarchy)</CardTitle>
                    <CardDescription>Readex Pro للعناوين · IBM Plex Sans Arabic للنصوص · IBM Plex Mono للأرقام</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h1 className="tb-font-heading text-2xl font-bold">عنوان رئيسي — Readex Pro Bold</h1>
                      <h2 className="tb-font-heading text-lg font-semibold mt-1">عنوان قسم فرعي — Readex Pro SemiBold</h2>
                    </div>
                    <p className="tb-font-body text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      نص المتن القياسي بخط IBM Plex Sans Arabic، مصمم لقراءة مريحة وواضحة في جلسات التسميع وإدارة الحلقات القرآنية.
                    </p>
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                      <span className="text-slate-500">بيانات رقمية جدولية (IBM Plex Mono):</span>
                      <span className="tb-font-mono font-semibold text-[#064E3B] dark:text-emerald-400">15 سطراً · 98.5% · 1448/09/01</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="controls">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>الأزرار وحالاتها (Buttons & States)</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <Button variant="primary" startIcon={<Plus className="h-4 w-4" />}>إجراء رئيسي</Button>
                      <Button variant="secondary">ثانوي داكن</Button>
                      <Button variant="gold">ذهبي مميز</Button>
                      <Button variant="outline">إطار خارجي</Button>
                      <Button variant="ghost">شفاف</Button>
                      <Button variant="destructive">حذف</Button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <Button size="sm">حجم صغير (36px)</Button>
                      <Button size="md">حجم قياسي (40px)</Button>
                      <Button size="lg">حجم كبير (44px)</Button>
                      <Button isLoading>جاري الحفظ</Button>
                      <Button disabled>معطّل</Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>حقول الإدخال والتحقق (Form Controls)</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      id="showcase-cycle-title"
                      label="اسم الدورة التعليمية"
                      required
                      error={fieldError}
                      hint="تُحفظ الدورة بمعزل عن حدود الشهر الهجري أو الميلادي."
                    >
                      <Input
                        id="showcase-cycle-title"
                        placeholder="مثال: دورة الإتقان المكثفة"
                        value={cycleTitle}
                        hasError={Boolean(fieldError)}
                        onChange={(e) => setCycleTitle(e.target.value)}
                        startAdornment={<Search className="h-4 w-4" />}
                      />
                    </FormField>

                    <FormField id="showcase-daily-lines" label="المقدار اليومي (بالأسطر)" hint="يُعرض بخط رقمي أحادي المسافة">
                      <Input
                        id="showcase-daily-lines"
                        type="number"
                        mono
                        value={dailyLines}
                        onChange={(e) => setDailyLines(e.target.value)}
                      />
                    </FormField>
                  </CardContent>
                  <CardFooter>
                    <Button variant="outline" onClick={() => { setCycleTitle(''); setFieldError(''); }}>إعادة ضبط</Button>
                    <Button variant="primary" onClick={handleValidateForm}>تحقق وحفظ</Button>
                  </CardFooter>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="data">
              <Card padding="none">
                <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h3 className="tb-font-heading text-sm font-semibold">جدول الدورات والمسارات المعياري</h3>
                  </div>
                  <DropdownMenu
                    triggerLabel="إجراءات الجدول"
                    items={[
                      { id: 'add', label: 'إضافة دورة جديدة', icon: <Plus className="h-3.5 w-3.5" />, onSelect: () => setDialogOpen(true) },
                      { id: 'edit', label: 'تعديل الإعدادات', icon: <Edit3 className="h-3.5 w-3.5" />, onSelect: () => pushToast({ title: 'وضع التعديل مفعل', tone: 'info' }) },
                      { id: 'del', label: 'إغلاق الدورة', icon: <Trash2 className="h-3.5 w-3.5" />, destructive: true, onSelect: () => pushToast({ title: 'تنبيه إغلاق الدورة', tone: 'danger' }) },
                    ]}
                  />
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>الرمز</TableHead>
                      <TableHead>اسم الدورة</TableHead>
                      <TableHead numeric>الأسطر اليومية</TableHead>
                      <TableHead numeric>أيام الدوام</TableHead>
                      <TableHead>الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {SAMPLE_CYCLES.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell numeric>{row.id}</TableCell>
                        <TableCell className="font-medium">{row.name}</TableCell>
                        <TableCell numeric>{row.targetLines}</TableCell>
                        <TableCell numeric>{row.days}</TableCell>
                        <TableCell>
                          <Badge variant={row.status === 'نشطة' ? 'emerald' : row.status === 'مكتملة' ? 'gold' : 'neutral'}>
                            {row.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>

            <TabsContent value="feedback">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <Alert variant="success" title="تم التحقق من عزل البيانات">
                    جميع الطلبات تخضع لفحص الهوية والصلاحيات على الخادم وفق معيار OWASP ASVS L2.
                  </Alert>
                  <Alert variant="warning" title="تنبيه مراجعة">
                    تأكد من اعتماد جلسة التسميع قبل إغلاق الدورة الحالية.
                  </Alert>
                  <Alert variant="danger" title="خطأ في التحقق من المدخلات">
                    تعذر حفظ السجل لعدم اكتمال الحقول الإلزامية.
                  </Alert>
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button variant="primary" size="sm" onClick={() => setDialogOpen(true)}>فتح النافذة الحوارية (Dialog)</Button>
                    <Button variant="outline" size="sm" onClick={() => pushToast({ title: 'إشعار فوري', description: 'تم تحديث حالة الحلقة بنجاح.', tone: 'success' })}>
                      تجربة الإشعار (Toast)
                    </Button>
                  </div>
                </div>

                <div className="space-y-4">
                  <EmptyState
                    icon={<BookOpen className="h-5 w-5" />}
                    title="لا توجد جلسات مسجلة في هذا اليوم"
                    description="ابدأ برصد التسميع اليومي للحلقة أو استيراد خطة الدورة."
                    action={<Button size="sm" startIcon={<Check className="h-3.5 w-3.5" />} onClick={() => setDialogOpen(true)}>بدء جلسة جديدة</Button>}
                  />
                  <Card padding="sm">
                    <p className="text-xs font-medium text-slate-500 mb-2">حالة التحميل الهيكلي (Skeleton):</p>
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-4 w-full" />
                    </div>
                  </Card>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </main>

        <Dialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          title="معاينة النافذة الحوارية المعيارية"
          description="تدعم الإغلاق بزر Escape، العزل البؤري، والتوافق مع اتجاه RTL."
          footer={
            <>
              <Button variant="outline" size="sm" onClick={() => setDialogOpen(false)}>إلغاء</Button>
              <Button variant="primary" size="sm" onClick={() => { setDialogOpen(false); pushToast({ title: 'تم التأكيد بنجاح', tone: 'success' }); }}>
                تأكيد الإجراء
              </Button>
            </>
          }
        >
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            تُستخدم هذه النافذة كأساس موحد لجميع نوافذ النظام في تحبير 2.0 بدلاً من تكديس النوافذ في ملف واحد.
          </p>
        </Dialog>
      </div>
    </div>
  );
};

/**
 * المكون الرئيسي لمعرض نظام التصميم (للتطوير فقط).
 */
export const DesignSystemShowcase: React.FC<{ onExit?: () => void }> = ({ onExit }) => (
  <ToastProvider>
    <ShowcaseInner onExit={onExit} />
  </ToastProvider>
);
