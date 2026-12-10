import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Filter, CheckCircle2, XCircle, Banknote, Share2, Copy, X, Download, Upload, AlertTriangle, Calendar, Check } from 'lucide-react';
import { Student, Circle } from '../types';
import { PrivacyWrapper } from './PrivacyComponents';

interface FeesViewProps {
  activeTrackingYear?: number;
  activeTrackingMonth?: number;
  students: Student[];
  updateStudent: (student: Student) => void;
  updateMultipleStudents?: (students: Student[]) => void;
  circles: Circle[];
  archives?: any[];
  setArchives?: (archives: any[]) => void;
}

const HIJRI_MONTHS = [
  'محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
  'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'
];
const MONTHS = [
  'الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس',
  'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر'
];

export default function FeesView({ 
  students, 
  updateStudent, 
  updateMultipleStudents, 
  circles, 
  activeTrackingYear, 
  activeTrackingMonth,
  archives,
  setArchives
}: FeesViewProps) {
  const activeYear = activeTrackingYear ?? new Date().getFullYear();
  const activeMonth = activeTrackingMonth ?? new Date().getMonth(); // 0-indexed
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCircle, setFilterCircle] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'paid' | 'unpaid'>('all');
  
  const [paymentModalData, setPaymentModalData] = useState<{ student: Student, amount: string, months: number } | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showAmountsInExport, setShowAmountsInExport] = useState(false);
  const [copied, setCopied] = useState(false);

  const [exportYear, setExportYear] = useState<number>(activeTrackingYear ?? new Date().getFullYear());
  const [exportMonth, setExportMonth] = useState<number>(activeTrackingMonth ?? new Date().getMonth());

  // Backup & Restore State
  const [showDownloadBackupModal, setShowDownloadBackupModal] = useState(false);
  const [showUploadBackupModal, setShowUploadBackupModal] = useState(false);
  const [selectedBackupYear, setSelectedBackupYear] = useState<number>(activeYear);
  const [selectedBackupMonths, setSelectedBackupMonths] = useState<Set<number>>(new Set([activeMonth]));
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadPreview, setUploadPreview] = useState<any | null>(null);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Helper to check status of a month
  const getMonthDataStatus = (year: number, month: number) => {
    const periodKey = `${year}-${month}`;
    
    // Check active students
    const activeHasData = students.some(s => s.fees && s.fees[periodKey]);
    if (activeHasData) return 'active';

    // Check archives
    if (archives) {
      const archiveHasData = archives.some(arc => {
        const arcPeriodKey = `${arc.trackingYear}-${arc.trackingMonth}`;
        if (arcPeriodKey === periodKey) {
          return arc.studentsSnapshot.some((s: any) => s.fees && s.fees[arcPeriodKey]);
        }
        return false;
      });
      if (archiveHasData) return 'archive';
    }

    return 'none';
  };

  const downloadJSON = (data: any, filename: string) => {
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(data, null, 2)
    )}`;
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', jsonString);
    downloadAnchor.setAttribute('download', filename);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleDownloadBackup = () => {
    const selectedPeriodsList: string[] = [];
    selectedBackupMonths.forEach(m => {
      selectedPeriodsList.push(`${selectedBackupYear}-${m}`);
    });

    const backupData = {
      type: "student_fees_backup",
      version: "1.0",
      exportedAt: new Date().toISOString(),
      periods: selectedPeriodsList,
      feeRecords: [] as any[]
    };

    // Gather records from active students
    students.forEach(s => {
      if (s.fees) {
        Object.entries(s.fees).forEach(([periodKey, val]: [string, any]) => {
          if (selectedPeriodsList.includes(periodKey)) {
            backupData.feeRecords.push({
              source: "active",
              studentId: s.id,
              fullName: s.fullName,
              idNumber: s.idNumber || "",
              periodKey,
              amount: val.amount,
              date: val.date
            });
          }
        });
      }
    });

    // Gather records from archives
    if (archives) {
      archives.forEach(arc => {
        const arcPeriodKey = `${arc.trackingYear}-${arc.trackingMonth}`;
        if (selectedPeriodsList.includes(arcPeriodKey)) {
          arc.studentsSnapshot.forEach((s: any) => {
            if (s.fees && s.fees[arcPeriodKey]) {
              const val = s.fees[arcPeriodKey];
              backupData.feeRecords.push({
                source: "archive",
                archiveId: arc.id,
                studentId: s.id,
                fullName: s.fullName,
                idNumber: s.idNumber || "",
                periodKey: arcPeriodKey,
                amount: val.amount,
                date: val.date
              });
            }
          });
        }
      });
    }

    const filename = `نسخة_احتياطية_الرسوم_${selectedBackupYear}_(${selectedPeriodsList.length}_سجل).json`;
    downloadJSON(backupData, filename);
    setShowDownloadBackupModal(false);
  };

  const processSelectedFile = (file: File) => {
    setUploadedFile(file);
    setUploadError(null);
    setUploadSuccessMsg(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = JSON.parse(event.target?.result as string);
        if (content.type !== "student_fees_backup") {
          setUploadError("الملف المرفوع ليس ملف نسخة احتياطية للرسوم صالح.");
          setUploadPreview(null);
          return;
        }

        if (!Array.isArray(content.feeRecords)) {
          setUploadError("الملف لا يحتوي على سجلات رسوم صالحة.");
          setUploadPreview(null);
          return;
        }

        const recordsCount = content.feeRecords.length;
        const uniqueStudentNames = new Set(content.feeRecords.map((r: any) => r.fullName));
        const filePeriods = content.periods || Array.from(new Set(content.feeRecords.map((r: any) => r.periodKey)));
        
        let matchedActiveCount = 0;
        content.feeRecords.forEach((rec: any) => {
          const found = students.some(s => 
            (rec.idNumber && s.idNumber === rec.idNumber) || 
            s.fullName === rec.fullName || 
            s.id === rec.studentId
          );
          if (found) matchedActiveCount++;
        });

        let matchedArchiveCount = 0;
        if (archives) {
          archives.forEach(arc => {
            const arcPeriodKey = `${arc.trackingYear}-${arc.trackingMonth}`;
            if (filePeriods.includes(arcPeriodKey)) {
              const periodRecords = content.feeRecords.filter((r: any) => r.periodKey === arcPeriodKey);
              periodRecords.forEach((rec: any) => {
                const found = arc.studentsSnapshot.some((s: any) => 
                  (rec.idNumber && s.idNumber === rec.idNumber) || 
                  s.fullName === rec.fullName || 
                  s.id === rec.studentId
                );
                if (found) matchedArchiveCount++;
              });
            }
          });
        }

        setUploadPreview({
          recordsCount,
          studentCount: uniqueStudentNames.size,
          periods: filePeriods,
          matchedActiveCount,
          matchedArchiveCount,
          rawContent: content
        });

      } catch (err) {
        setUploadError("فشل في قراءة أو تحليل ملف JSON. تأكد من سلامة بنية الملف.");
        setUploadPreview(null);
      }
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processSelectedFile(file);
  };

  const handleConfirmRestore = () => {
    if (!uploadPreview || !uploadPreview.rawContent) return;
    const content = uploadPreview.rawContent;

    const updatedStudents = [...students];
    let activeUpdatesCount = 0;

    content.feeRecords.forEach((rec: any) => {
      const activeIndex = updatedStudents.findIndex(s => 
        (rec.idNumber && s.idNumber === rec.idNumber) || 
        s.fullName === rec.fullName || 
        s.id === rec.studentId
      );

      if (activeIndex !== -1) {
        const student = { ...updatedStudents[activeIndex] };
        if (!student.fees) student.fees = {};
        student.fees[rec.periodKey] = {
          amount: rec.amount,
          date: rec.date || new Date().toISOString()
        };
        updatedStudents[activeIndex] = student;
        activeUpdatesCount++;
      }
    });

    let updatedArchives = archives ? [...archives] : [];
    let archiveUpdatesCount = 0;

    if (archives && setArchives) {
      updatedArchives = archives.map(arc => {
        const arcPeriodKey = `${arc.trackingYear}-${arc.trackingMonth}`;
        
        if (content.periods.includes(arcPeriodKey)) {
          const periodRecords = content.feeRecords.filter((r: any) => r.periodKey === arcPeriodKey);
          
          if (periodRecords.length > 0) {
            const updatedSnapshot = arc.studentsSnapshot.map((snapStudent: any) => {
              const rec = periodRecords.find((r: any) => 
                (r.idNumber && snapStudent.idNumber === r.idNumber) || 
                snapStudent.fullName === r.fullName || 
                snapStudent.id === r.studentId
              );

              if (rec) {
                const updatedSnapStudent = { ...snapStudent };
                if (!updatedSnapStudent.fees) updatedSnapStudent.fees = {};
                updatedSnapStudent.fees[arcPeriodKey] = {
                  amount: rec.amount,
                  date: rec.date || new Date().toISOString()
                };
                archiveUpdatesCount++;
                return updatedSnapStudent;
              }
              return snapStudent;
            });

            return {
              ...arc,
              studentsSnapshot: updatedSnapshot
            };
          }
        }
        return arc;
      });
    }

    if (updateMultipleStudents) {
      updateMultipleStudents(updatedStudents);
    }
    if (setArchives) {
      setArchives(updatedArchives);
    }

    setUploadSuccessMsg(`تمت استعادة البيانات بنجاح! تم تحديث ${activeUpdatesCount} سجلاً للطلاب النشطين، و ${archiveUpdatesCount} سجلاً في الأرشيف.`);
    setUploadedFile(null);
    setUploadPreview(null);
    
    setTimeout(() => {
      setUploadSuccessMsg(null);
      setShowUploadBackupModal(false);
    }, 4000);
  };

  const currentPeriodKey = `${activeYear}-${activeMonth}`;

  const { totalAmount, paidCount } = useMemo(() => {
    let amount = 0;
    let count = 0;
    const processedSiblings = new Set<string>();
    
    students.forEach(s => {
      if (s.fees && s.fees[currentPeriodKey]) {
        if (s.siblingGroupId) {
          if (!processedSiblings.has(s.siblingGroupId)) {
            amount += s.fees[currentPeriodKey].amount;
            count++;
            processedSiblings.add(s.siblingGroupId);
          }
        } else {
          amount += s.fees[currentPeriodKey].amount;
          count++;
        }
      }
    });
    
    return { totalAmount: amount, paidCount: count };
  }, [students, currentPeriodKey]);

  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      if (searchQuery && !student.fullName.includes(searchQuery)) return false;
      if (filterCircle !== 'all' && student.circleId !== filterCircle) return false;
      
      const hasPaid = student.fees && student.fees[currentPeriodKey];
      if (filterStatus === 'paid' && !hasPaid) return false;
      if (filterStatus === 'unpaid' && hasPaid) return false;
      
      return true;
    });
  }, [students, searchQuery, filterCircle, filterStatus, currentPeriodKey]);

  const handleMarkPaid = (student: Student, amount: string, months: number = 1) => {
    const updatedStudents: Student[] = [];
    const advanceFeeMonths = Math.max(0, months - 1);
    
    // Check if the student has siblings to update as well
    if (student.siblingGroupId && updateMultipleStudents) {
      const siblings = students.filter(s => s.siblingGroupId === student.siblingGroupId);
      siblings.forEach(sib => {
        const updatedSib = { ...sib };
        if (!updatedSib.fees) updatedSib.fees = {};
        updatedSib.fees[currentPeriodKey] = {
          amount: parseFloat(amount) || 0,
          date: new Date().toISOString()
        };
        updatedSib.advanceFeeMonths = advanceFeeMonths;
        updatedStudents.push(updatedSib);
      });
      updateMultipleStudents(updatedStudents);
    } else {
      const updatedStudent = { ...student };
      if (!updatedStudent.fees) updatedStudent.fees = {};
      updatedStudent.fees[currentPeriodKey] = {
        amount: parseFloat(amount) || 0,
        date: new Date().toISOString()
      };
      updatedStudent.advanceFeeMonths = advanceFeeMonths;
      updateStudent(updatedStudent);
    }
    
    setPaymentModalData(null);
  };

  const handleMarkUnpaid = (student: Student) => {
    // Check if the student has siblings to update as well
    if (student.siblingGroupId && updateMultipleStudents) {
      const updatedStudents: Student[] = [];
      const siblings = students.filter(s => s.siblingGroupId === student.siblingGroupId);
      siblings.forEach(sib => {
        const updatedSib = { ...sib };
        if (updatedSib.fees && updatedSib.fees[currentPeriodKey]) {
          delete updatedSib.fees[currentPeriodKey];
          updatedSib.advanceFeeMonths = 0;
          updatedStudents.push(updatedSib);
        }
      });
      if (updatedStudents.length > 0) {
        updateMultipleStudents(updatedStudents);
      }
    } else {
      const updatedStudent = { ...student };
      if (updatedStudent.fees && updatedStudent.fees[currentPeriodKey]) {
        delete updatedStudent.fees[currentPeriodKey];
        updatedStudent.advanceFeeMonths = 0;
        updateStudent(updatedStudent);
      }
    }
  };

  const generateExportText = () => {
    const exportPeriodKey = `${exportYear}-${exportMonth}`;
    const paidStudents = students.filter(s => s.fees && s.fees[exportPeriodKey]);
    
    const exportList: { name: string, isSiblingGroup: boolean, amount: number }[] = [];
    const localProcessedSiblings = new Set<string>();
    
    paidStudents.forEach(s => {
      if (s.siblingGroupId) {
        if (!localProcessedSiblings.has(s.siblingGroupId)) {
          // Find the oldest sibling
          const siblings = students.filter(sib => sib.siblingGroupId === s.siblingGroupId);
          const oldest = siblings.reduce((prev, curr) => (prev.age > curr.age ? prev : curr));
          exportList.push({
            name: oldest.fullName + (siblings.length > 1 ? ` وإخوته` : ""),
            isSiblingGroup: true,
            amount: s.fees[exportPeriodKey].amount
          });
          localProcessedSiblings.add(s.siblingGroupId);
        }
      } else {
        exportList.push({
          name: s.fullName,
          isSiblingGroup: false,
          amount: s.fees[exportPeriodKey].amount
        });
      }
    });

    exportList.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    
    let text = `*المساهمين بالآجر والرسوم في الشهر ${HIJRI_MONTHS[exportMonth]}*\n\n`;
    
    if (exportList.length === 0) {
      text += 'لا يوجد مساهمين في هذا الشهر\n';
      return text;
    }
    
    exportList.forEach((item, index) => {
      const arabicNumbers = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
      const formatIndex = (index + 1).toString().split('').map(c => arabicNumbers[parseInt(c)]).join('');
      if (showAmountsInExport) {
        text += `${formatIndex} - ولي أمر الطالب ${item.name} (${item.amount} ريال)\n`;
      } else {
        text += `${formatIndex} - ولي أمر الطالب ${item.name}\n`;
      }
    });
    
    let amount = 0;
    let count = 0;
    const processedSiblings = new Set();
    
    students.forEach(s => {
      if (s.fees && s.fees[exportPeriodKey]) {
        if (s.siblingGroupId) {
          if (!processedSiblings.has(s.siblingGroupId)) {
            amount += s.fees[exportPeriodKey].amount;
            count++;
            processedSiblings.add(s.siblingGroupId);
          }
        } else {
          amount += s.fees[exportPeriodKey].amount;
          count++;
        }
      }
    });

    if (showAmountsInExport) {
      text += `\n*الإجمالي:* ${amount} ريال\n`;
    }
    text += `*العدد الإجمالي للمساهمات:* ${count}\n`;
    
    return text;
  };

  const handleCopy = async () => {
    const text = generateExportText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      console.error('Failed to copy', e);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-8" dir="rtl">
      {/* Toast Notification for upload success */}
      <AnimatePresence>
        {uploadSuccessMsg && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-emerald-800 shadow-sm"
          >
            <div className="p-1.5 bg-emerald-500 text-white rounded-lg">
              <Check size={18} />
            </div>
            <span className="font-bold text-sm">{uploadSuccessMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 sm:p-2.5 bg-emerald-50 text-emerald-600 rounded-xl sm:rounded-2xl shrink-0">
            <Banknote size={22} className="sm:w-[26px] sm:h-[26px]" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-800">إدارة الرسوم الشهرية</h2>
            <p className="text-[11px] sm:text-xs font-bold text-slate-500 mt-0.5">تتبع المساهمات والرسوم حسب الأشهر</p>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <button
            onClick={() => {
              setSelectedBackupYear(activeYear);
              setSelectedBackupMonths(new Set([activeMonth]));
              setShowDownloadBackupModal(true);
            }}
            className="flex items-center justify-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-3 py-2 rounded-xl font-bold border border-indigo-100 transition-colors text-xs sm:text-sm animate-fade-in shadow-2xs"
          >
            <Download size={16} />
            تنزيل نسخة احتياطية
          </button>
          
          <button
            onClick={() => {
              setUploadedFile(null);
              setUploadError(null);
              setUploadPreview(null);
              setShowUploadBackupModal(true);
            }}
            className="flex items-center justify-center gap-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 px-3 py-2 rounded-xl font-bold border border-slate-200 transition-colors text-xs sm:text-sm animate-fade-in shadow-2xs"
          >
            <Upload size={16} />
            رفع واستعادة نسخة
          </button>
          
          <button
            onClick={() => setShowExportModal(true)}
            className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3 sm:px-4 py-2 rounded-xl font-bold shadow-2xs transition-colors text-xs sm:text-sm"
          >
            <Share2 size={16} />
            تصدير المساهمين
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="bg-indigo-50/60 border border-indigo-100/80 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-[11px] sm:text-xs font-bold text-indigo-600/80 mb-0.5">المبلغ الإجمالي المحصل (للشهر الحالي)</p>
            <div className="text-xl sm:text-2xl font-black text-indigo-900"><PrivacyWrapper>{totalAmount}</PrivacyWrapper> <span className="text-[11px] sm:text-xs font-bold text-indigo-600">ريال</span></div>
          </div>
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-xl shadow-2xs border border-indigo-100 flex items-center justify-center text-indigo-600">
            <Banknote size={24} className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        </div>

        <div className="bg-emerald-50/50 border border-emerald-100/80 rounded-2xl p-4 sm:p-5 flex items-center justify-between shadow-2xs">
          <div>
            <p className="text-[11px] sm:text-xs font-bold text-emerald-600/80 mb-0.5">عدد المساهمات الفردية / العائلية</p>
            <div className="text-xl sm:text-2xl font-black text-emerald-900"><PrivacyWrapper>{paidCount}</PrivacyWrapper> <span className="text-[11px] sm:text-xs font-bold text-emerald-600">مساهمة</span></div>
          </div>
          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white rounded-xl shadow-2xs border border-emerald-100 flex items-center justify-center text-emerald-600">
            <CheckCircle2 size={24} className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row gap-3 md:items-center">
          {/* Month Display */}
          <div className="flex items-center justify-between gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-200/90 w-full md:w-auto shrink-0 shadow-2xs">
            <span className="text-xs sm:text-sm font-black text-slate-800">شهر {HIJRI_MONTHS[activeMonth]} لعام {activeYear}</span>
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500">(يمكن تغييره من الإعدادات)</span>
          </div>

          <div className="h-6 w-px bg-slate-200 hidden md:block" />

          {/* Search */}
          <div className="relative w-full md:flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="البحث عن طالب..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200/90 rounded-xl py-2 pr-9 pl-3 font-bold text-slate-800 outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all text-xs sm:text-sm shadow-2xs"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-slate-100">
          <div className="items-center gap-1.5 hidden sm:flex">
            <Filter size={14} className="text-slate-400" />
            <span className="text-[11px] font-bold text-slate-500">فلترة:</span>
          </div>
          
          <select
            value={filterCircle}
            onChange={(e) => setFilterCircle(e.target.value)}
            className="w-full sm:w-auto flex-1 bg-slate-50 border border-slate-200/90 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700 outline-none cursor-pointer shadow-2xs focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
          >
            <option value="all">جميع الحلقات</option>
            {circles.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="w-full sm:w-auto flex-1 bg-slate-50 border border-slate-200/90 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-700 outline-none cursor-pointer shadow-2xs focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900"
          >
            <option value="all">جميع الحالات</option>
            <option value="paid">دفع الرسوم</option>
            <option value="unpaid">لم يدفع</option>
          </select>
        </div>
      </div>

      {/* Students List - Desktop Table */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="px-4 sm:px-6 py-3 text-[11px] font-black text-slate-500 uppercase">الطالب</th>
                <th className="px-4 sm:px-6 py-3 text-[11px] font-black text-slate-500 uppercase">الحلقة</th>
                <th className="px-4 sm:px-6 py-3 text-[11px] font-black text-slate-500 uppercase">حالة الدفع</th>
                <th className="px-4 sm:px-6 py-3 text-[11px] font-black text-slate-500 uppercase text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-500 font-bold text-sm">
                    لا يوجد طلاب مطابقين للبحث
                  </td>
                </tr>
              ) : (
                filteredStudents.map(student => {
                  const hasPaid = student.fees && student.fees[currentPeriodKey];
                  const circle = circles.find(c => c.id === student.circleId);
                  
                  return (
                    <tr key={student.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 sm:px-6 py-3">
                        <div className="font-bold text-slate-800 text-xs sm:text-sm">{student.fullName}</div>
                      </td>
                      <td className="px-4 sm:px-6 py-3">
                        <span className="text-[10px] sm:text-xs font-bold text-slate-500 px-2 py-1 bg-slate-100 rounded-lg">
                          {circle?.name || 'غير محدد'}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-3">
                        {hasPaid ? (
                          <div className="flex flex-col gap-0.5">
                            <span className="inline-flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg text-[10px] sm:text-xs font-black w-fit">
                              <CheckCircle2 size={12} className="sm:w-[14px] sm:h-[14px]" />
                              تم الدفع
                              {student.advanceFeeMonths && student.advanceFeeMonths > 0 ? ` (مسبق لـ ${student.advanceFeeMonths} أشهر قادمة)` : ''}
                            </span>
                            <span className="text-[9px] sm:text-[10px] font-bold text-slate-400">
                              المبلغ: {hasPaid.amount} ر.س
                            </span>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-600 bg-rose-50 px-2 py-1 rounded-lg text-[10px] sm:text-xs font-black w-fit">
                            <XCircle size={12} className="sm:w-[14px] sm:h-[14px]" />
                            لم يدفع
                          </span>
                        )}
                      </td>
                      <td className="px-4 sm:px-6 py-3">
                        <div className="flex items-center justify-center gap-1.5 sm:gap-2">
                          <button
                            onClick={() => setPaymentModalData({ student, amount: hasPaid ? hasPaid.amount.toString() : '', months: 1 })}
                            className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-all ${hasPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600'}`}
                            title="تم الدفع"
                          >
                            <CheckCircle2 size={16} className="sm:w-5 sm:h-5" />
                          </button>
                          <button
                            onClick={() => handleMarkUnpaid(student)}
                            className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-all ${!hasPaid ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-400 hover:bg-rose-50 hover:text-rose-600'}`}
                            title="إلغاء الدفع"
                          >
                            <XCircle size={16} className="sm:w-5 sm:h-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Students List - Mobile Cards */}
      <div className="grid grid-cols-1 gap-3 md:hidden">
        {filteredStudents.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-2xs text-center text-slate-500 font-bold text-sm">
            لا يوجد طلاب مطابقين للبحث
          </div>
        ) : (
          filteredStudents.map(student => {
            const hasPaid = student.fees && student.fees[currentPeriodKey];
            const circle = circles.find(c => c.id === student.circleId);
            
            return (
              <div key={`mobile-${student.id}`} className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-2xs flex flex-col gap-3">
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <h3 className="font-bold text-slate-800 text-sm">{student.fullName}</h3>
                    <span className="inline-block mt-1 text-[10px] font-bold text-slate-500 px-2 py-0.5 bg-slate-100 rounded-md">
                      {circle?.name || 'غير محدد'}
                    </span>
                  </div>
                  {hasPaid ? (
                    <div className="flex flex-col items-end gap-1">
                      <span className="inline-flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md text-[10px] font-black">
                        <CheckCircle2 size={12} />
                        تم الدفع
                        {student.advanceFeeMonths && student.advanceFeeMonths > 0 ? ` (+${student.advanceFeeMonths})` : ''}
                      </span>
                      <span className="text-[9px] font-bold text-slate-400">
                        {hasPaid.amount} ر.س
                      </span>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-rose-600 bg-rose-50 px-2 py-1 rounded-md text-[10px] font-black shrink-0">
                      <XCircle size={12} />
                      لم يدفع
                    </span>
                  )}
                </div>
                
                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100/80 mt-1">
                  <button
                    onClick={() => setPaymentModalData({ student, amount: hasPaid ? hasPaid.amount.toString() : '', months: 1 })}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-all ${hasPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600'}`}
                  >
                    <CheckCircle2 size={16} />
                    <span className="text-[11px] font-bold">دفع</span>
                  </button>
                  <button
                    onClick={() => handleMarkUnpaid(student)}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-xl transition-all ${!hasPaid ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-400 hover:bg-rose-50 hover:text-rose-600'}`}
                  >
                    <XCircle size={16} />
                    <span className="text-[11px] font-bold">تراجع</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Payment Amount Modal */}
      <AnimatePresence>
        {paymentModalData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setPaymentModalData(null)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.95 }} 
              className="relative bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden"
            >
              <div className="p-4 sm:p-5">
                <h3 className="text-base font-black text-slate-900 mb-1">تسجيل الدفع</h3>
                <p className="text-[11px] font-bold text-slate-500 mb-4 sm:mb-5">الطالب: {paymentModalData.student.fullName}</p>
                
                <div className="space-y-1.5 sm:space-y-2 mb-4">
                  <label className="text-xs font-bold text-slate-700">المبلغ المدفوع</label>
                  <input
                    type="number"
                    min="0"
                    autoFocus
                    value={paymentModalData.amount}
                    onChange={(e) => setPaymentModalData({ ...paymentModalData, amount: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2.5 font-black text-slate-800 outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all text-center text-lg shadow-2xs"
                    placeholder="0"
                  />
                </div>

                <div className="space-y-1.5 sm:space-y-2">
                  <label className="text-xs font-bold text-slate-700">دفع لـ (عدد الأشهر)</label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    value={paymentModalData.months}
                    onChange={(e) => setPaymentModalData({ ...paymentModalData, months: parseInt(e.target.value) || 1 })}
                    className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2.5 font-black text-slate-800 outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-900 transition-all text-center text-lg shadow-2xs"
                    placeholder="1"
                  />
                  <p className="text-[10px] text-slate-500 font-bold">للسداد المسبق لأكثر من شهر (سيتم اقتطاع شهر تلقائياً مع كل أرشفة)</p>
                </div>

                <div className="mt-5 flex gap-2.5">
                  <button
                    onClick={() => setPaymentModalData(null)}
                    className="flex-1 py-2 sm:py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold rounded-xl transition-colors"
                  >
                    إلغاء
                  </button>
                  <button
                    onClick={() => handleMarkPaid(paymentModalData.student, paymentModalData.amount, paymentModalData.months)}
                    className="flex-1 py-2 sm:py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-black rounded-xl transition-colors shadow-2xs"
                  >
                    تأكيد الدفع
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Export Modal */}
      <AnimatePresence>
        {showExportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setShowExportModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.95 }} 
              className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col"
            >
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
                <h3 className="text-base font-black text-slate-800">تصدير المساهمين</h3>
                <button onClick={() => setShowExportModal(false)} className="p-1.5 text-slate-400 hover:bg-slate-200 rounded-lg transition-colors">
                  <X size={18} />
                </button>
              </div>
              <div className="p-4 sm:p-5 flex-1 overflow-y-auto">
                <div className="flex gap-3 mb-4">
                  <select
                    value={exportYear}
                    onChange={(e) => setExportYear(Number(e.target.value))}
                    className="flex-1 bg-slate-50 border border-slate-200/90 text-slate-800 rounded-xl px-3 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-2xs"
                  >
                    {Array.from({ length: 13 }, (_, i) => 1443 + i).map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                  <select
                    value={exportMonth}
                    onChange={(e) => setExportMonth(Number(e.target.value))}
                    className="flex-[2] bg-slate-50 border border-slate-200/90 text-slate-800 rounded-xl px-3 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-2xs"
                  >
                    {HIJRI_MONTHS.map((m, idx) => (
                      <option key={idx} value={idx}>{m}</option>
                    ))}
                  </select>
                </div>
                
                <div className="flex items-center gap-2 mb-3 p-2.5 bg-indigo-50/50 border border-indigo-100 rounded-xl">
                  <input
                    type="checkbox"
                    id="showAmounts"
                    checked={showAmountsInExport}
                    onChange={(e) => setShowAmountsInExport(e.target.checked)}
                    className="w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                  />
                  <label htmlFor="showAmounts" className="text-xs font-bold text-indigo-900 cursor-pointer select-none">
                    إظهار المبالغ المالية في التصدير
                  </label>
                </div>

                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 sm:p-4 font-mono text-[11px] sm:text-xs leading-relaxed whitespace-pre-wrap text-slate-700 min-h-[160px] max-h-[40vh] overflow-y-auto custom-scrollbar text-right shadow-inner">
                  {generateExportText()}
                </div>
              </div>
              <div className="p-4 sm:p-5 border-t border-slate-100 bg-white flex gap-2.5">
                <button
                  onClick={() => setShowExportModal(false)}
                  className="px-5 py-2 sm:py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold rounded-xl transition-colors"
                >
                  إغلاق
                </button>
                <button
                  onClick={handleCopy}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 sm:py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-black rounded-xl transition-colors shadow-2xs"
                >
                  {copied ? <CheckCircle2 size={16} /> : <Copy size={16} />}
                  {copied ? 'تم النسخ' : 'نسخ النص'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Download Backup Modal */}
      <AnimatePresence>
        {showDownloadBackupModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setShowDownloadBackupModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.95 }} 
              className="relative bg-white rounded-2xl shadow-xl w-full max-w-xl overflow-hidden flex flex-col"
            >
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl shadow-2xs">
                    <Download size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-800">تنزيل نسخة احتياطية للرسوم</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5 font-bold">حدد السنة والأشهر التي ترغب في تصدير مساهماتها</p>
                  </div>
                </div>
                <button onClick={() => setShowDownloadBackupModal(false)} className="p-1.5 text-slate-400 hover:bg-slate-200 rounded-lg transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 sm:p-5 flex-1 overflow-y-auto space-y-4 sm:space-y-5 max-h-[70vh] text-right">
                {/* Year Selection */}
                <div className="space-y-1.5 sm:space-y-2">
                  <label className="block text-xs font-black text-slate-700">السنة المراد تصديرها:</label>
                  <div className="flex gap-3 items-center">
                    <Calendar size={16} className="text-indigo-500 shrink-0" />
                    <select
                      value={selectedBackupYear}
                      onChange={(e) => setSelectedBackupYear(Number(e.target.value))}
                      className="w-full sm:w-64 bg-slate-50 border border-slate-200/90 text-slate-800 rounded-xl px-3 py-2 font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-xs sm:text-sm shadow-2xs"
                    >
                      {Array.from({ length: 13 }, (_, i) => 1443 + i).map(y => (
                        <option key={y} value={y}>{y}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Bulk Select Options */}
                <div className="flex gap-2.5 justify-end">
                  <button
                    onClick={() => {
                      const allMonths = Array.from({ length: 12 }, (_, i) => i);
                      setSelectedBackupMonths(new Set(allMonths));
                    }}
                    className="text-[11px] sm:text-xs font-black text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors shadow-2xs"
                  >
                    تحديد جميع الأشهر
                  </button>
                  <button
                    onClick={() => setSelectedBackupMonths(new Set())}
                    className="text-[11px] sm:text-xs font-bold text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg transition-colors shadow-2xs"
                  >
                    إلغاء تحديد الكل
                  </button>
                </div>

                {/* Grid of Months */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
                  {HIJRI_MONTHS.map((monthName, idx) => {
                    const status = getMonthDataStatus(selectedBackupYear, idx);
                    const isSelected = selectedBackupMonths.has(idx);

                    return (
                      <button
                        key={idx}
                        onClick={() => {
                          const next = new Set(selectedBackupMonths);
                          if (next.has(idx)) {
                            next.delete(idx);
                          } else {
                            next.add(idx);
                          }
                          setSelectedBackupMonths(next);
                        }}
                        className={`flex flex-col p-3 rounded-xl sm:rounded-2xl border text-right transition-all group relative ${
                          isSelected
                            ? 'bg-indigo-50/50 border-indigo-200 ring-2 ring-indigo-500/20'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className={`font-black text-xs sm:text-sm ${isSelected ? 'text-indigo-900' : 'text-slate-700'}`}>
                            {monthName}
                          </span>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            readOnly
                            className="rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 h-3.5 w-3.5"
                          />
                        </div>
                        <div className="mt-1.5 sm:mt-2 flex items-center justify-between w-full">
                          <span className="text-[10px] sm:text-xs font-bold text-slate-400">
                            الشهر {idx + 1}
                          </span>

                          {status === 'active' && (
                            <span className="text-[9px] sm:text-[10px] px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-full font-black">
                              نشط
                            </span>
                          )}
                          {status === 'archive' && (
                            <span className="text-[9px] sm:text-[10px] px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full font-black">
                              مؤرشف
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-4 sm:p-5 border-t border-slate-100 bg-white flex gap-2.5">
                <button
                  onClick={() => setShowDownloadBackupModal(false)}
                  className="px-5 py-2 sm:py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors text-xs sm:text-sm"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleDownloadBackup}
                  disabled={selectedBackupMonths.size === 0}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 sm:py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black rounded-xl transition-colors text-xs sm:text-sm shadow-2xs"
                >
                  <Download size={18} />
                  تنزيل النسخة الاحتياطية ({selectedBackupMonths.size} أشهر)
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Upload & Restore Backup Modal */}
      <AnimatePresence>
        {showUploadBackupModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }} 
              onClick={() => setShowUploadBackupModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" 
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }} 
              animate={{ opacity: 1, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.95 }} 
              className="relative bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col"
            >
              <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl shadow-2xs">
                    <Upload size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-800">رفع واستعادة نسخة الرسوم</h3>
                    <p className="text-[11px] font-bold text-slate-500 mt-0.5">قم برفع ملف JSON لتطبيق وتحديث مساهمات الرسوم</p>
                  </div>
                </div>
                <button onClick={() => setShowUploadBackupModal(false)} className="p-1.5 text-slate-400 hover:bg-slate-200 rounded-lg transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="p-4 sm:p-5 flex-1 overflow-y-auto space-y-4 max-h-[70vh] text-right">
                {/* File Upload Area */}
                {!uploadedFile ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) processSelectedFile(file);
                    }}
                    onClick={() => document.getElementById('fees-file-picker')?.click()}
                    className={`border-2 border-dashed rounded-xl sm:rounded-2xl p-6 flex flex-col items-center justify-center gap-2.5 cursor-pointer transition-all ${
                      isDragging
                        ? 'border-indigo-500 bg-indigo-50/40'
                        : 'border-slate-200 hover:border-slate-300 bg-slate-50/50'
                    }`}
                  >
                    <Upload size={28} className="text-slate-400" />
                    <div className="text-center space-y-1">
                      <p className="text-xs font-black text-slate-700">اسحب الملف وأفلته هنا أو اضغط للاختيار</p>
                      <p className="text-[11px] text-slate-400 font-bold">يدعم ملفات النسخ الاحتياطية فقط بصيغة JSON</p>
                    </div>
                    <input
                      id="fees-file-picker"
                      type="file"
                      accept=".json"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </div>
                ) : (
                  <div className="p-3 sm:p-4 bg-slate-50 border border-slate-200/90 rounded-xl sm:rounded-2xl flex items-center justify-between gap-3 sm:gap-4 shadow-2xs">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div className="p-1.5 sm:p-2 bg-indigo-50 text-indigo-600 rounded-lg sm:rounded-xl shrink-0">
                        <Calendar size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-black text-slate-800 truncate">{uploadedFile.name}</p>
                        <p className="text-[10px] sm:text-[11px] font-bold text-slate-400">الحجم: {(uploadedFile.size / 1024).toFixed(1)} ك.ب</p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setUploadedFile(null);
                        setUploadPreview(null);
                        setUploadError(null);
                      }}
                      className="text-[11px] sm:text-xs font-bold text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 px-2 sm:px-3 py-1.5 rounded-lg transition-colors shrink-0"
                    >
                      تغيير الملف
                    </button>
                  </div>
                )}

                {/* Error Box */}
                {uploadError && (
                  <div className="p-3 sm:p-4 bg-rose-50/50 border border-rose-200/80 rounded-xl flex items-start gap-2.5 text-rose-800 shadow-2xs">
                    <AlertTriangle size={18} className="shrink-0 mt-0.5 text-rose-600" />
                    <div className="space-y-0.5 sm:space-y-1">
                      <p className="text-xs sm:text-sm font-black">خطأ في قراءة النسخة الاحتياطية</p>
                      <p className="text-[10px] sm:text-[11px] font-bold text-rose-700/90 leading-relaxed">{uploadError}</p>
                    </div>
                  </div>
                )}

                {/* Preview Box */}
                {uploadPreview && (
                  <div className="space-y-3 sm:space-y-4">
                    <h4 className="text-xs sm:text-sm font-black text-slate-700">معاينة محتويات النسخة الاحتياطية:</h4>
                    <div className="bg-slate-50 border border-slate-200/90 p-3 sm:p-4 rounded-xl space-y-3 shadow-2xs">
                      <div className="grid grid-cols-2 gap-3 sm:gap-4">
                        <div>
                          <span className="block text-[11px] font-bold text-slate-400 mb-0.5">إجمالي السجلات:</span>
                          <span className="text-base font-black text-slate-800">{uploadPreview.recordsCount} <span className="text-[11px] font-bold text-slate-500">سجل دفعة</span></span>
                        </div>
                        <div>
                          <span className="block text-[11px] font-bold text-slate-400 mb-0.5">الطلاب الفريدين:</span>
                          <span className="text-base font-black text-slate-800">{uploadPreview.studentCount} <span className="text-[11px] font-bold text-slate-500">طالباً</span></span>
                        </div>
                      </div>

                      <div className="border-t border-slate-200/60 pt-2.5 sm:pt-3">
                        <span className="block text-[11px] font-bold text-slate-400 mb-1.5 sm:mb-2">الفترات والأشهر المتضمنة:</span>
                        <div className="flex flex-wrap gap-1.5">
                          {uploadPreview.periods.map((pKey: string) => {
                            const [y, m] = pKey.split('-');
                            return (
                              <span key={pKey} className="text-[9px] sm:text-[10px] px-2 py-1 bg-white border border-slate-200 text-slate-600 rounded-lg font-black shadow-2xs">
                                {HIJRI_MONTHS[parseInt(m)] || m} لعام {y}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="border-t border-slate-200/60 pt-2.5 sm:pt-3 space-y-1 text-[11px] sm:text-xs">
                        <p className="font-bold text-slate-500 flex items-center gap-1.5">
                          <Check size={14} className="text-indigo-600 shrink-0" />
                          الطلاب النشطين المتأثرين: <strong className="text-indigo-900 font-black px-1">{uploadPreview.matchedActiveCount}</strong> طالب
                        </p>
                        {uploadPreview.matchedArchiveCount > 0 && (
                          <p className="font-bold text-slate-500 flex items-center gap-1.5 mt-1">
                            <Check size={14} className="text-indigo-600 shrink-0" />
                            سجلات الأرشيف المتأثرة: <strong className="text-indigo-900 font-black px-1">{uploadPreview.matchedArchiveCount}</strong> سجل
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="p-2.5 sm:p-3 bg-indigo-50/50 border border-indigo-100/80 rounded-xl flex items-start gap-2 text-indigo-900 shadow-2xs">
                      <AlertTriangle size={16} className="shrink-0 text-indigo-600 mt-0.5" />
                      <p className="text-[10px] sm:text-[11px] font-bold leading-relaxed">
                        تنبيه: سيؤدي تأكيد الاستعادة إلى دمج السجلات في قاعدة البيانات، وتحديث الرسوم للطلاب النشطين وللأشهر المتوافقة.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 sm:p-5 border-t border-slate-100 bg-white flex gap-2.5">
                <button
                  onClick={() => setShowUploadBackupModal(false)}
                  className="px-5 py-2 sm:py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl transition-colors text-xs sm:text-sm"
                >
                  إلغاء
                </button>
                <button
                  onClick={handleConfirmRestore}
                  disabled={!uploadPreview}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 sm:py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-black rounded-xl transition-colors text-xs sm:text-sm shadow-2xs"
                >
                  <Check size={16} />
                  تأكيد الدمج والاستعادة
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
