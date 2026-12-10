/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Download, 
  Users, 
  Trash2, 
  Loader2, 
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { Student } from '../../../types';
import { db } from '../../../firebase';
import { doc, setDoc } from 'firebase/firestore';
import { getComplexId } from '../../../utils/complexManager';
import { pushToCloud } from '../../../services/cloudSync';

interface CsvStudentsImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingStudents: Student[];
  onImportSuccess: (newStudents: Student[]) => void;
  defaultComplexId?: string;
}

interface ParsedStudentRow {
  name: string;
  phone: string;
  isDuplicate: boolean;
  statusText?: string;
}

// Helper to normalize Arabic names for accurate duplication check
function normalizeArabicText(text: string): string {
  if (!text) return '';
  return text
    .trim()
    .toLowerCase()
    .replace(/[إأآا]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '') // remove tashkeel
    .replace(/\s+/g, ' ');
}

// Convert Eastern Arabic/Hindi digits to Western digits & clean up
function cleanPhoneNumber(raw: string): string {
  if (!raw) return '';
  const hindiToEnglish: Record<string, string> = {
    '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
    '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9'
  };
  
  let cleaned = raw.replace(/[٠-٩]/g, (d) => hindiToEnglish[d] || d);
  cleaned = cleaned.replace(/[^0-9]/g, ''); // keep only numbers

  // Standardize Saudi local 05 numbers or 9665
  if (cleaned.startsWith('966')) {
    cleaned = '0' + cleaned.substring(3);
  } else if (cleaned.startsWith('5') && cleaned.length === 9) {
    cleaned = '0' + cleaned;
  }

  return cleaned;
}

export function CsvStudentsImportModal({
  isOpen,
  onClose,
  existingStudents,
  onImportSuccess,
  defaultComplexId = 'moga_mtnslh14_3yzr_3610fdce'
}: CsvStudentsImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedStudentRow[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  // Build existing names map for fast duplicate detection
  const existingNamesSet = new Set(
    existingStudents.map((s) => normalizeArabicText(s.fullName))
  );

  const handleFileSelection = (selectedFile: File) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!selectedFile.name.endsWith('.csv') && !selectedFile.name.endsWith('.txt')) {
      setErrorMsg('يرجى اختيار ملف بصيغة CSV (.csv)');
      return;
    }

    setFile(selectedFile);
    parseCsvFile(selectedFile);
  };

  const parseCsvFile = (csvFile: File) => {
    setIsProcessing(true);
    setErrorMsg(null);

    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        if (!text || !text.trim()) {
          setErrorMsg('الملف المختار فارغ!');
          setIsProcessing(false);
          return;
        }

        // Split by lines
        const lines = text.split(/\r\n|\n|\r/).filter((l) => l.trim().length > 0);
        if (lines.length === 0) {
          setErrorMsg('لم يتم العثور على أسطر صالحة في الملف.');
          setIsProcessing(false);
          return;
        }

        const parsed: ParsedStudentRow[] = [];

        // Check if first line is a header
        let startIndex = 0;
        const firstLine = lines[0].toLowerCase();
        if (
          firstLine.includes('اسم') ||
          firstLine.includes('طالب') ||
          firstLine.includes('name') ||
          firstLine.includes('جوال') ||
          firstLine.includes('phone') ||
          firstLine.includes('ولي')
        ) {
          startIndex = 1;
        }

        for (let i = startIndex; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;

          // Support comma, semicolon, and tab delimiters
          let delimiter = ',';
          if (line.includes(';') && !line.includes(',')) delimiter = ';';
          else if (line.includes('\t')) delimiter = '\t';

          const columns = line
            .split(delimiter)
            .map((col) => col.replace(/^["']|["']$/g, '').trim());

          if (columns.length === 0) continue;

          const rawName = columns[0] || '';
          const rawPhone = columns[1] || '';

          // Skip if name is completely empty
          if (!rawName) continue;

          const cleanedPhone = cleanPhoneNumber(rawPhone);
          const normalizedName = normalizeArabicText(rawName);
          const isDuplicate = existingNamesSet.has(normalizedName);

          parsed.push({
            name: rawName,
            phone: cleanedPhone,
            isDuplicate,
            statusText: isDuplicate ? 'مسجل مسبقاً (سيتم تخطيه)' : 'جاهز للإضافة'
          });
        }

        if (parsed.length === 0) {
          setErrorMsg('لم نتمكن من قراءة أي أسماء طلاب صالحة من الملف. تأكد من أن الملف يحتوي على: اسم الطالب، رقم ولي الأمر');
        } else {
          setParsedRows(parsed);
        }
      } catch (err: any) {
        console.error('CSV Parsing Error:', err);
        setErrorMsg('حدث خطأ أثناء قراءة الملف. تأكد من سلامة تنسيق الـ CSV.');
      } finally {
        setIsProcessing(false);
      }
    };

    reader.onerror = () => {
      setErrorMsg('فشل قراءة الملف من جهازك.');
      setIsProcessing(false);
    };

    // Read with UTF-8 encoding for Arabic compatibility
    reader.readAsText(csvFile, 'UTF-8');
  };

  const handleDownloadSample = () => {
    // Generate UTF-8 BOM so Excel opens Arabic correctly
    const bom = '\uFEFF';
    const csvContent = `${bom}اسم الطالب,رقم ولي الامر\nعبدالرحمن بن محمد الفهد,0501234567\nعمر بن خالد الدوسري,0559876543\nيوسف بن إبراهيم القحطاني,0543210987`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'نموذج_استيراد_الطلاب.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConfirmImport = async () => {
    const validRows = parsedRows.filter((r) => !r.isDuplicate && r.name.trim().length > 0);
    if (validRows.length === 0) {
      setErrorMsg('لا يوجد طلاب جدد للإضافة (جميع الطلاب في الملف مكررون أو بدون أسماء).');
      return;
    }

    setIsImporting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const activeComplexId = getComplexId() || defaultComplexId;
      const nowIso = new Date().toISOString();

      // Prepare students payload
      const createdStudents: Student[] = validRows.map((r, idx) => {
        const timestamp = (Date.now() + idx).toString(36).toUpperCase();
        const randomEntropy = typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID().split('-')[0].toUpperCase()
          : Math.random().toString(36).substring(2, 8).toUpperCase();

        return {
          id: `STU-${timestamp}-${randomEntropy}`,
          complexId: activeComplexId,
          fullName: r.name.trim(),
          guardianPhone: r.phone.trim(),
          phone: r.phone.trim(),
          idNumber: '',
          age: 0,
          gradeLevel: '',
          status: 'active',
          isNew: true,
          receiveMessages: true,
          guardianReceiveMessages: true,
          registrationDate: nowIso,
          updatedAt: nowIso,
          behaviorNotes: [],
          trackingData: {}
        } as Student;
      });

      // 1. Direct write to Firestore for each student under complex
      if (activeComplexId) {
        for (const student of createdStudents) {
          try {
            const studentRef = doc(db, 'complexes', activeComplexId, 'students', student.id);
            await setDoc(studentRef, student, { merge: true });
          } catch (docErr) {
            console.warn('[Direct Firestore Upload Student]', docErr);
          }
        }
      }

      // 2. Add to app local state via callback
      onImportSuccess(createdStudents);

      // 3. Trigger pushToCloud in background to sync complex data & counters
      try {
        await pushToCloud();
      } catch (pushErr) {
        console.warn('[Push to cloud after CSV import]', pushErr);
      }

      setSuccessMsg(`تمت إضافة ${createdStudents.length} طالباً بنجاح ومزامنتهم سحابياً!`);
      
      // Auto-close after brief confirmation
      setTimeout(() => {
        onClose();
      }, 1400);

    } catch (err: any) {
      console.error('Import Execution Error:', err);
      setErrorMsg('حدث خطأ أثناء حفظ الطلاب في النظام: ' + (err.message || 'خطأ غير معروف'));
    } finally {
      setIsImporting(false);
    }
  };

  const resetSelection = () => {
    setFile(null);
    setParsedRows([]);
    setErrorMsg(null);
    setSuccessMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const newCount = parsedRows.filter((r) => !r.isDuplicate).length;
  const duplicateCount = parsedRows.filter((r) => r.isDuplicate).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-white rounded-2xl sm:rounded-3xl border border-slate-100 shadow-2xl w-full max-w-2xl overflow-hidden text-right my-8"
        dir="rtl"
      >
        {/* Header */}
        <div className="p-4 sm:p-6 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-inner">
              <FileSpreadsheet size={22} />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-slate-800">استيراد الطلاب من ملف CSV</h3>
              <p className="text-xs text-slate-500 font-bold mt-0.5">
                إضافة سريعة ومباشرة عبر ملف يحوي: (اسم الطالب، رقم ولي الأمر)
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="h-8 w-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
          {/* Notifications */}
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 text-xs font-bold rounded-xl flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs font-bold rounded-xl flex items-center gap-2">
              <CheckCircle2 size={16} className="shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Upload Dropzone or Selected File Status */}
          {!file ? (
            <div 
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleFileSelection(e.dataTransfer.files[0]);
                }
              }}
              className="border-2 border-dashed border-slate-200 hover:border-emerald-500/60 bg-slate-50/50 hover:bg-emerald-50/20 rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 group"
            >
              <input 
                ref={fileInputRef}
                type="file" 
                accept=".csv,text/csv,text/plain" 
                className="hidden" 
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileSelection(e.target.files[0]);
                  }
                }}
              />
              <div className="h-14 w-14 rounded-2xl bg-emerald-50 group-hover:bg-emerald-100 text-emerald-600 flex items-center justify-center transition-colors">
                <Upload size={24} />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-extrabold text-slate-700">اضغط لاختيار ملف الـ CSV أو اسحبه وأفلته هنا</p>
                <p className="text-[11px] font-bold text-slate-400">يدعم صيغ .csv أو ملفات نصية مفصولة بفواصل</p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownloadSample();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
                >
                  <Download size={14} />
                  <span>تحميل نموذج CSV جاهز للتجربة</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* File details bar */}
              <div className="flex items-center justify-between p-3.5 bg-emerald-50/70 border border-emerald-100/80 rounded-2xl">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
                    <FileSpreadsheet size={18} />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-slate-800">{file.name}</p>
                    <p className="text-[11px] font-bold text-emerald-700">
                      تم فحص {parsedRows.length} سجل | {newCount} جديد جاهز للإضافة {duplicateCount > 0 && `| ${duplicateCount} مكرر`}
                    </p>
                  </div>
                </div>

                <button
                  onClick={resetSelection}
                  disabled={isImporting}
                  className="text-xs font-bold text-slate-400 hover:text-rose-600 p-2 transition-colors cursor-pointer"
                  title="إلغاء واختيار ملف آخر"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              {/* Quick Summary Pill Badges */}
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-slate-50 border border-slate-100 p-2.5 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-slate-400 block">إجمالي الملف</span>
                  <span className="text-sm font-black text-slate-700">{parsedRows.length}</span>
                </div>
                <div className="bg-emerald-50 border border-emerald-100 p-2.5 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-emerald-600 block">الجدد (سيُضافون)</span>
                  <span className="text-sm font-black text-emerald-700">{newCount}</span>
                </div>
                <div className="bg-amber-50 border border-amber-100 p-2.5 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-amber-600 block">المكرر (سيُتخطى)</span>
                  <span className="text-sm font-black text-amber-700">{duplicateCount}</span>
                </div>
              </div>

              {/* Rows preview list */}
              <div className="border border-slate-100 rounded-2xl overflow-hidden">
                <div className="bg-slate-50 px-3 py-2 text-[11px] font-black text-slate-500 flex justify-between">
                  <span>معاينة الأسماء المكتشفة ({parsedRows.length})</span>
                  <span>الحالة</span>
                </div>
                <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 text-xs">
                  {parsedRows.slice(0, 100).map((row, idx) => (
                    <div key={idx} className="p-2.5 flex items-center justify-between hover:bg-slate-50/60">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-300 w-5">{idx + 1}.</span>
                        <div>
                          <p className="font-extrabold text-slate-800">{row.name}</p>
                          <p className="text-[10px] font-semibold text-slate-400 font-mono" dir="ltr">
                            {row.phone || 'بدون رقم'}
                          </p>
                        </div>
                      </div>

                      {row.isDuplicate ? (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-100 text-amber-800">
                          مكرر (تخطي)
                        </span>
                      ) : (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 size={11} />
                          جديد
                        </span>
                      )}
                    </div>
                  ))}
                  {parsedRows.length > 100 && (
                    <div className="p-2 text-center text-[11px] text-slate-400 font-bold bg-slate-50">
                      ... والمزيد ({parsedRows.length - 100} طالب إضافي)
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Quick Notice */}
          <div className="flex items-start gap-2 p-3 bg-slate-50 rounded-xl text-[11px] font-bold text-slate-500">
            <ShieldCheck size={16} className="text-emerald-600 shrink-0 mt-0.5" />
            <span>
              سيتم توليد رمز فريد (ID) تلقائياً لكل طالب، وتفعيل استلام الرسائل وحالته كـ "نشط"، ثم رفعه فورياً إلى سحابة مجمعك في الفايربيس.
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 sm:p-6 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            disabled={!file || isProcessing || isImporting || newCount === 0}
            onClick={handleConfirmImport}
            className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-xl font-black text-xs cursor-pointer shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            {isImporting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>جاري الإضافة والرفع إلى الفايربيس...</span>
              </>
            ) : (
              <>
                <UserCheck size={16} />
                <span>تأكيد استيراد {newCount} طالباً جديداً</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isImporting}
            onClick={onClose}
            className="py-3 px-5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl font-black text-xs cursor-pointer transition-colors"
          >
            إلغاء
          </button>
        </div>
      </motion.div>
    </div>
  );
}
