/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * @module src/features/mushaf/types
 * أنواع بيانات المصحف التفاعلي وملاحظات التسميع ومصحف الطالب.
 */

import type { MushafNoteItem, MushafNoteType, MushafTrackType } from '../../types';

export type { MushafNoteItem, MushafNoteType, MushafTrackType };

export type MushafThemeMode = 'warm' | 'light' | 'dark';

export interface MushafAyah {
  surah: string;
  surahNumber: number;
  ayahNumber: number;
  text: string;
  words: string[];
}

export interface MushafPageData {
  pageNumber: number;
  juzNumber: number;
  surahHeader: string;
  ayahs: MushafAyah[];
}

export interface MushafSurahGroup {
  surahNumber: number;
  surahName: string;
  startsAtAyahOne: boolean;
  showBasmalah: boolean;
  ayahs: MushafAyah[];
}

export interface MushafTargetRange {
  fromSurah: number;
  fromAyah: number;
  toSurah: number;
  toAyah: number;
  direction: 'forward' | 'backward';
}

export type TargetRangeAdjustmentKind = 'expand' | 'shrink' | 'current_end' | 'none';

export interface TargetRangeAdjustmentInfo {
  kind: TargetRangeAdjustmentKind;
  label: string;
  targetSurah: number;
  targetAyah: number;
}

export interface StudentSurahNotesSummary {
  surahNumber: number;
  surahName: string;
  errorCount: number;
  hesitationCount: number;
  warningCount: number;
  totalNotes: number;
  ayahGroups: StudentAyahNoteGroup[];
}

export interface StudentAyahNoteGroup {
  key: string;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  ayahText: string;
  pageNumber: number;
  dominantType: MushafNoteType;
  notes: MushafNoteItem[];
}
