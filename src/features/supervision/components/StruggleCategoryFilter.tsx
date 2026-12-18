/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/supervision/components/StruggleCategoryFilter
 * غلاف متخصص لتصفية أسباب التعثر يعتمد على المكون الموحد SupervisionCategoryFilter.
 */

import React from 'react';
import type { StruggleCategory } from '../types';
import { SupervisionCategoryFilter } from './SupervisionCategoryFilter';

export const STRUGGLE_CATEGORY_LABELS: Record<StruggleCategory, string> = {
  all: 'الكل',
  mem_deficit: 'تعثر الحفظ',
  cum_deficit: 'تعثر التراكمي',
  rev_deficit: 'تعثر المراجعة',
  present_no_recitation: 'حاضر بلا تسميع',
  absent_issue: 'غياب',
  high_mistakes: 'كثرة أخطاء',
  unconfigured_plan: 'خطة غير مُعدّة',
};

const SPECIFIC_CATEGORIES: StruggleCategory[] = [
  'mem_deficit',
  'cum_deficit',
  'rev_deficit',
  'present_no_recitation',
  'absent_issue',
  'high_mistakes',
  'unconfigured_plan',
];

interface StruggleCategoryFilterProps {
  category: StruggleCategory;
  counts: Record<StruggleCategory, number>;
  isDesktop: boolean;
  onChange: (next: StruggleCategory) => void;
}

export const StruggleCategoryFilter: React.FC<StruggleCategoryFilterProps> = ({
  category,
  counts,
  isDesktop,
  onChange,
}) => (
  <SupervisionCategoryFilter
    value={category}
    allOption={{
      id: 'all',
      label: STRUGGLE_CATEGORY_LABELS.all,
      sheetLabel: 'جميع المتعثرين',
      count: counts.all,
    }}
    options={SPECIFIC_CATEGORIES.map((cat) => ({
      id: cat,
      label: STRUGGLE_CATEGORY_LABELS[cat],
      count: counts[cat],
    }))}
    isDesktop={isDesktop}
    tone="rose"
    triggerLabel="تصنيف التعثر"
    sheetTitle="تصنيف المتعثرين"
    sheetSubtitle="اختر سبباً لعرض الطلاب المتأثرين به"
    activeGroupLabel="الأسباب"
    onChange={onChange}
  />
);
