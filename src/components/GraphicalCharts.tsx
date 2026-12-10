/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/components/GraphicalCharts
 * واجهة المتابعة والرسوم البيانية الموحدة في تحبير 2.0 (Tahbeer Emerald).
 * تستمد جميع القيم مباشرة من محرك التقييم الموحد وتدعم نطاقات: يوم، أسبوع، دورة، سنة.
 */

import React, { useEffect, useMemo, useState } from 'react';
import type {
  AcademicCycle,
  AttendanceRecord,
  Circle,
  CycleWeek,
  HolidayEntry,
  MonthArchive,
  Student,
} from '../types';
import { formatLocalDate, generateCycleWeeks, getCycleActualYear } from '../core/engines/calendar';
import { useCircleSettings } from '../context/CircleSettingsContext';
import {
  computeStatisticsDataset,
  getPenaltiesRevisionKey,
  MonitoringSection,
  type CohortCalculationMode,
  type CycleDirectoryEntry,
  type StatisticsComputedDataset,
  type StatisticsTimeScope,
} from '../features/statistics';

interface GraphicalChartsProps {
  students: Student[];
  circles: Circle[];
  attendanceRecords: AttendanceRecord[];
  archives: MonthArchive[];
  period: 'week' | 'month' | 'year';
  selectedYear: number;
  selectedMonth: number;
  selectedWeek: number;
  manualTrackingEnabled?: boolean;
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  selectedCycle?: AcademicCycle | null;
  selectedCycleWeeks?: CycleWeek[];
  selectedCycleArchive?: MonthArchive | null;
  cyclesInYear?: Array<{ cycle: AcademicCycle; archive?: MonthArchive; weeks: CycleWeek[] }>;
  holidays?: HolidayEntry[];
  scope?: StatisticsTimeScope;
  selectedDate?: string;
  precomputedDataset?: StatisticsComputedDataset;
  penaltiesRevisionKey?: string;
}

export const GraphicalCharts = React.memo(function GraphicalCharts({
  students,
  circles,
  attendanceRecords,
  archives,
  period,
  selectedYear,
  selectedMonth,
  selectedWeek,
  manualTrackingEnabled,
  activeTrackingYear,
  activeTrackingMonth,
  selectedCycle,
  selectedCycleWeeks,
  selectedCycleArchive,
  cyclesInYear,
  holidays = [],
  scope,
  selectedDate,
  precomputedDataset,
  penaltiesRevisionKey,
}: GraphicalChartsProps) {
  const {
    settings: globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
  } = useCircleSettings();

  const [calcMode, setCalcMode] = useState<CohortCalculationMode>('all_students');
  const [localPenaltiesKey, setLocalPenaltiesKey] = useState<string>(() =>
    getPenaltiesRevisionKey(),
  );

  useEffect(() => {
    const handleUpdate = () => {
      setLocalPenaltiesKey(getPenaltiesRevisionKey());
    };
    window.addEventListener('sms-penalties-settings-updated', handleUpdate);
    return () => window.removeEventListener('sms-penalties-settings-updated', handleUpdate);
  }, []);

  const effectivePenaltiesKey = penaltiesRevisionKey || localPenaltiesKey;
  const effectiveScope: StatisticsTimeScope =
    scope || (period === 'month' ? 'cycle' : period);
  const effectiveDate = selectedDate || formatLocalDate(new Date());
  const isCycleMode = Boolean(selectedCycle || (cyclesInYear && cyclesInYear.length > 0));

  const cycleDirectoryInYear = useMemo<CycleDirectoryEntry[]>(() => {
    if (!cyclesInYear || cyclesInYear.length === 0) return [];
    return cyclesInYear.map((entry) => ({
      cycle: entry.cycle,
      archive: entry.archive,
      actualYear: getCycleActualYear(entry.cycle),
      weeks:
        entry.weeks && entry.weeks.length > 0
          ? entry.weeks
          : generateCycleWeeks(entry.cycle.startDate, entry.cycle.endDate, holidays),
      isActive: entry.cycle.status === 'active' && !entry.archive,
    }));
  }, [cyclesInYear, holidays]);

  const selectedCycleEntry = useMemo<CycleDirectoryEntry | null>(() => {
    if (!selectedCycle) return cycleDirectoryInYear[0] || null;
    const matched = cycleDirectoryInYear.find((e) => e.cycle.id === selectedCycle.id);
    if (matched) return matched;
    return {
      cycle: selectedCycle,
      archive: selectedCycleArchive || undefined,
      actualYear: getCycleActualYear(selectedCycle),
      weeks:
        selectedCycleWeeks && selectedCycleWeeks.length > 0
          ? selectedCycleWeeks
          : generateCycleWeeks(selectedCycle.startDate, selectedCycle.endDate, holidays),
      isActive: selectedCycle.status === 'active' && !selectedCycleArchive,
    };
  }, [selectedCycle, selectedCycleArchive, selectedCycleWeeks, cycleDirectoryInYear, holidays]);

  const dataset = useMemo(() => {
    if (precomputedDataset) return precomputedDataset;
    return computeStatisticsDataset({
      students,
      circles,
      teachers: [],
      attendanceRecords,
      archives,
      holidays,
      scope: effectiveScope,
      selectedDate: effectiveDate,
      selectedYear,
      selectedMonth,
      selectedWeek,
      isCycleMode,
      selectedCycleEntry,
      cyclesInSelectedYear: cycleDirectoryInYear,
      timePeriodFilter: 'all',
      rankingScope: 'all',
      rankCriterion: 'overall',
      circleCalcMode: calcMode,
      activeTrackingYear,
      activeTrackingMonth,
      globalCircleSettings,
      getCircleTracks,
      getCircleGeneralSettings,
      manualTrackingEnabled,
    });
  }, [
    precomputedDataset,
    students,
    circles,
    attendanceRecords,
    archives,
    holidays,
    effectiveScope,
    effectiveDate,
    selectedYear,
    selectedMonth,
    selectedWeek,
    isCycleMode,
    selectedCycleEntry,
    cycleDirectoryInYear,
    calcMode,
    activeTrackingYear,
    activeTrackingMonth,
    globalCircleSettings,
    getCircleTracks,
    getCircleGeneralSettings,
    manualTrackingEnabled,
    effectivePenaltiesKey,
  ]);

  return (
    <div className="lg:col-span-2">
      <MonitoringSection
        students={students}
        circles={circles}
        attendanceRecords={attendanceRecords}
        archives={archives}
        holidays={holidays}
        scope={effectiveScope}
        selectedDate={effectiveDate}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        selectedWeek={selectedWeek}
        isCycleMode={isCycleMode}
        selectedCycleEntry={selectedCycleEntry}
        cyclesInSelectedYear={cycleDirectoryInYear}
        dataset={dataset}
        calcMode={calcMode}
        onCalcModeChange={setCalcMode}
        globalCircleSettings={globalCircleSettings}
        getCircleTracks={getCircleTracks}
        getCircleGeneralSettings={getCircleGeneralSettings}
        penaltiesRevisionKey={effectivePenaltiesKey}
      />
    </div>
  );
});
