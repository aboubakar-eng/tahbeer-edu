/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * CSV & Text Report Exporter & Parser (`src/features/reports/exporters/csvExporter.ts`)
 * Centralizes UTF-8 BOM CSV generation, student attendance CSV formatting,
 * circle text report generation, and browser download triggers.
 */

import { AttendanceRecord, Circle, Student } from '../../../types';

/**
 * Builds a UTF-8 BOM CSV string (`\uFEFF`) so Arabic text opens cleanly in Microsoft Excel.
 */
export function buildUtf8CsvContent(
  headers: string[],
  rows: Array<Array<string | number>>
): string {
  return (
    '\uFEFF' +
    [headers.join(','), ...rows.map((row) => row.join(','))].join('\n')
  );
}

/**
 * Triggers a browser file download for any text or CSV payload.
 */
export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string = 'text/csv;charset=utf-8;'
): void {
  if (typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Maps an attendance status code to its standard Arabic display label.
 */
export function formatAttendanceStatusArabic(status: string): string {
  if (status === 'present') return 'حاضر';
  if (status === 'late') return 'متأخر';
  if (status === 'absent') return 'غائب';
  if (status === 'excused') return 'بعذر';
  return status;
}

/**
 * Generates the exact CSV content for a student's attendance history.
 */
export function buildStudentAttendanceCsv(records: AttendanceRecord[]): string {
  const headers = ['التاريخ', 'الحالة', 'ملاحظات'];
  const rows = records.map((r) => [
    r.date,
    formatAttendanceStatusArabic(r.status),
    r.note || '',
  ]);
  return buildUtf8CsvContent(headers, rows);
}

/**
 * Downloads a student's attendance history as a `.csv` file.
 */
export function downloadStudentAttendanceCsv(
  studentFullName: string,
  records: AttendanceRecord[],
  dateIso: string = new Date().toISOString().split('T')[0]
): string {
  const csvContent = buildStudentAttendanceCsv(records);
  const filename = `attendance_${studentFullName}_${dateIso}.csv`;
  triggerFileDownload(csvContent, filename, 'text/csv;charset=utf-8;');
  return csvContent;
}

/**
 * Builds the formatted text summary for a circle's weekly or monthly report (`ReportCircleModal`).
 */
export function buildCircleQuickReportText(
  circle: Circle,
  students: Student[],
  type: 'weekly' | 'monthly'
): string {
  let text = `*تقرير الحلقة:* ${circle.name}\n*النوع:* ${type === 'weekly' ? 'أسبوعي' : 'شهري'}\n\n*أسماء الطلاب:*\n`;
  const circleStudents = students.filter((s) => s.circleId === circle.id);

  circleStudents.forEach((s, index) => {
    text += `${index + 1}- ${s.fullName}\n`;
  });

  text += '\nتم بواسطة النظام الالي\n--';
  return text;
}
