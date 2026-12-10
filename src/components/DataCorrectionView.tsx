import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import { ArrowRightLeft, Users, ShieldCheck, Settings, Check, CheckSquare, Square, Save, AlertTriangle, Search, Filter } from 'lucide-react';
import { Student, Circle, AttendanceRecord } from '../types';
import { getSchoolWeeksInMonth } from "../core/engines/calendar";

interface DataCorrectionViewProps {
  students: Student[];
  circles: Circle[];
  updateStudent: (student: Student) => void;
  records: AttendanceRecord[];
  setRecords: React.Dispatch<React.SetStateAction<AttendanceRecord[]>>;
  activeYear: number;
  activeMonth: number;
}

export default function DataCorrectionView({ students, circles, updateStudent, records, setRecords, activeYear, activeMonth }: DataCorrectionViewProps) {
  const [sourceWeek, setSourceWeek] = useState(1);
  const [targetWeek, setTargetWeek] = useState(2);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<{
    memorization: boolean;
    cumulative: boolean;
    review: boolean;
    mistakes: boolean;
    expected: boolean;
    attendance: boolean;
  }>({
    memorization: true,
    cumulative: true,
    review: true,
    mistakes: true,
    expected: true,
    attendance: true
  });
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCircleFilter, setSelectedCircleFilter] = useState('all');

  const filteredStudents = useMemo(() => {
    return students.filter(student => {
      const matchesSearch = student.fullName.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCircle = selectedCircleFilter === 'all' || student.circleId === selectedCircleFilter;
      return matchesSearch && matchesCircle;
    });
  }, [students, searchQuery, selectedCircleFilter]);

  const handleSelectAll = () => {
    if (selectedStudentIds.length === filteredStudents.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filteredStudents.map(s => s.id));
    }
  };

  const toggleStudent = (id: string) => {
    setSelectedStudentIds(prev => prev.includes(id) ? prev.filter(sId => sId !== id) : [...prev, id]);
  };

  const toggleCategory = (key: keyof typeof selectedCategories) => {
    setSelectedCategories(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCorrection = () => {
    if (selectedStudentIds.length === 0) {
      alert("الرجاء تحديد طالب واحد على الأقل");
      return;
    }
    if (sourceWeek === targetWeek) {
      alert("لا يمكن النقل لنفس الأسبوع");
      return;
    }

    setIsProcessing(true);

    setTimeout(() => {
      // Process tracking data
      students.forEach(student => {
        if (!selectedStudentIds.includes(student.id)) return;

        let trackingData = { ...student.trackingData };
        let modified = false;

        const baseCategories = [];
        if (selectedCategories.memorization) baseCategories.push('memorization');
        if (selectedCategories.cumulative) baseCategories.push('cumulative');
        if (selectedCategories.review) baseCategories.push('review');

        // Move daily amounts and mistakes
        for (let dayIdx = 0; dayIdx < 5; dayIdx++) {
           baseCategories.forEach(cat => {
              // Amount
              const sourceAmountKey = `${sourceWeek}-${dayIdx}-${cat}-amount`;
              const targetAmountKey = `${targetWeek}-${dayIdx}-${cat}-amount`;
              if (trackingData[sourceAmountKey] !== undefined) {
                trackingData[targetAmountKey] = trackingData[sourceAmountKey];
                delete trackingData[sourceAmountKey];
                modified = true;
              }
              
              // Mistakes
              if (selectedCategories.mistakes) {
                const sourceMistakesKey = `${sourceWeek}-${dayIdx}-${cat}-mistakes`;
                const targetMistakesKey = `${targetWeek}-${dayIdx}-${cat}-mistakes`;
                if (trackingData[sourceMistakesKey] !== undefined) {
                  trackingData[targetMistakesKey] = trackingData[sourceMistakesKey];
                  delete trackingData[sourceMistakesKey];
                  modified = true;
                }
              }
           });
        }

        // Move Expected Totals
        if (selectedCategories.expected) {
           baseCategories.forEach(cat => {
              const sourceExpectedKey = `${sourceWeek}-${cat}-total`;
              const targetExpectedKey = `${targetWeek}-${cat}-total`;
              if (trackingData[sourceExpectedKey] !== undefined) {
                trackingData[targetExpectedKey] = trackingData[sourceExpectedKey];
                delete trackingData[sourceExpectedKey];
                modified = true;
              }
           });
        }

        // Catch legacy keys if any (just in case)
        for (let dayIdx = 0; dayIdx < 5; dayIdx++) {
           baseCategories.forEach(cat => {
              const legacySourceKey = `${sourceWeek}-${dayIdx}-${cat}`;
              const legacyTargetKey = `${targetWeek}-${dayIdx}-${cat}`;
              if (trackingData[legacySourceKey] !== undefined) {
                 trackingData[legacyTargetKey] = trackingData[legacySourceKey];
                 delete trackingData[legacySourceKey];
                 modified = true;
              }
           });
        }

        if (modified) {
          updateStudent({ ...student, trackingData });
        }
      });

      // Process Attendance
      if (selectedCategories.attendance) {
        const weeks = getSchoolWeeksInMonth(activeYear, activeMonth);
        const sWeekObj = weeks.find(w => w.weekNum === sourceWeek);
        const tWeekObj = weeks.find(w => w.weekNum === targetWeek);

        if (sWeekObj && tWeekObj) {
           const timeDiff = tWeekObj.start.getTime() - sWeekObj.start.getTime();
           
           const newRecords = records.map(record => {
             if (selectedStudentIds.includes(record.studentId)) {
               const recordDate = new Date(record.date);
               // If record falls exactly within source week bounds
               if (recordDate >= sWeekObj.start && recordDate <= sWeekObj.end) {
                  const newDate = new Date(recordDate.getTime() + timeDiff);
                  const y = newDate.getFullYear();
                  const m = String(newDate.getMonth() + 1).padStart(2, '0');
                  const d = String(newDate.getDate()).padStart(2, '0');
                  return { ...record, date: `${y}-${m}-${d}` };
               }
             }
             return record;
           });

           setRecords(newRecords);
        }
      }

      setIsProcessing(false);
      setSuccessMessage('تم النقل بنجاح!');
      setTimeout(() => setSuccessMessage(''), 3000);
    }, 500);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 overflow-hidden relative">
        <div className="absolute top-0 right-0 p-8 opacity-5">
          <ArrowRightLeft size={120} />
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl sm:rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 shadow-inner shrink-0">
              <ArrowRightLeft size={20} className="sm:w-6 sm:h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-800">التصحيح اليدوي للرصد</h2>
              <p className="text-[11px] sm:text-xs font-bold text-slate-500">أداة لنقل الرصد والحضور بين الأسابيع</p>
            </div>
          </div>
          
          <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 mt-6 flex gap-3 text-amber-800">
             <AlertTriangle size={20} className="sm:w-6 sm:h-6 shrink-0 text-amber-600" />
             <div className="text-[11px] sm:text-xs font-bold">
               تنويه: سيتم نقل البيانات (إزاحة) من الأسبوع المصدر إلى الأسبوع الوجهة للطلاب المحددين. هذه العملية ستقوم باستبدال أي بيانات موجودة في الأسبوع الوجهة. يرجى مراجعة الخيارات جيداً قبل التنفيذ.
             </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:p-6">
        
        {/* Left Column - Configuration */}
        <div className="lg:col-span-1 space-y-6">
           <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6">
             <h3 className="text-sm sm:text-base font-black text-slate-800 mb-6">إعدادات النقل</h3>
             
             <div className="space-y-6">
               <div className="grid grid-cols-2 gap-4">
                 <div>
                   <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-2">من الأسبوع</label>
                   <select 
                     value={sourceWeek}
                     onChange={(e) => setSourceWeek(Number(e.target.value))}
                     className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-[11px] sm:text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-100"
                   >
                     {[1, 2, 3, 4].map(w => <option key={w} value={w}>الأسبوع {w}</option>)}
                   </select>
                 </div>
                 <div>
                   <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-2">إلى الأسبوع</label>
                   <select 
                     value={targetWeek}
                     onChange={(e) => setTargetWeek(Number(e.target.value))}
                     className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-[11px] sm:text-xs font-bold outline-none focus:ring-2 focus:ring-indigo-100"
                   >
                     {[1, 2, 3, 4].map(w => <option key={w} value={w}>الأسبوع {w}</option>)}
                   </select>
                 </div>
               </div>

               <div>
                 <label className="text-[11px] sm:text-xs font-bold text-slate-700 block mb-4">أنواع البيانات المراد نقلها</label>
                 <div className="space-y-3">
                   <button 
                     onClick={() => toggleCategory('memorization')}
                     className="flex items-center gap-3 w-full text-right group"
                   >
                     <div className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${selectedCategories.memorization ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                       {selectedCategories.memorization && <Check size={14} strokeWidth={3} />}
                     </div>
                     <span className="text-[11px] sm:text-xs font-bold text-slate-700">تسميع الحفظ الجديد</span>
                   </button>
                   <button 
                     onClick={() => toggleCategory('cumulative')}
                     className="flex items-center gap-3 w-full text-right group"
                   >
                     <div className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${selectedCategories.cumulative ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                       {selectedCategories.cumulative && <Check size={14} strokeWidth={3} />}
                     </div>
                     <span className="text-[11px] sm:text-xs font-bold text-slate-700">المراجعة التراكمية</span>
                   </button>
                   <button 
                     onClick={() => toggleCategory('review')}
                     className="flex items-center gap-3 w-full text-right group"
                   >
                     <div className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${selectedCategories.review ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                       {selectedCategories.review && <Check size={14} strokeWidth={3} />}
                     </div>
                     <span className="text-[11px] sm:text-xs font-bold text-slate-700">مراجعة الماضي</span>
                   </button>
                   <button 
                     onClick={() => toggleCategory('mistakes')}
                     className="flex items-center gap-3 w-full text-right group"
                   >
                     <div className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${selectedCategories.mistakes ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                       {selectedCategories.mistakes && <Check size={14} strokeWidth={3} />}
                     </div>
                     <span className="text-[11px] sm:text-xs font-bold text-slate-700">الأخطاء المرصودة</span>
                   </button>
                   <button 
                     onClick={() => toggleCategory('expected')}
                     className="flex items-center gap-3 w-full text-right group"
                   >
                     <div className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${selectedCategories.expected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                       {selectedCategories.expected && <Check size={14} strokeWidth={3} />}
                     </div>
                     <span className="text-[11px] sm:text-xs font-bold text-slate-700">الإجمالي المستهدف (المتوقع)</span>
                   </button>
                   <button 
                     onClick={() => toggleCategory('attendance')}
                     className="flex items-center gap-3 w-full text-right group"
                   >
                     <div className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${selectedCategories.attendance ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400 group-hover:bg-slate-200'}`}>
                       {selectedCategories.attendance && <Check size={14} strokeWidth={3} />}
                     </div>
                     <span className="text-[11px] sm:text-xs font-bold text-slate-700">سجل الحضور والغياب</span>
                   </button>
                 </div>
               </div>

               <div className="pt-4 border-t border-slate-100">
                 <button 
                   onClick={handleCorrection}
                   disabled={isProcessing || selectedStudentIds.length === 0}
                   className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white text-[11px] sm:text-xs py-3 px-4 rounded-xl font-bold hover:bg-indigo-700 active:scale-[0.98] transition-all disabled:opacity-50 disabled:active:scale-100"
                 >
                   <Save size={16} className="sm:w-[18px] sm:h-[18px]" />
                   <span>{isProcessing ? 'جاري التنفيذ...' : 'تنفيذ النقل'}</span>
                 </button>
                 
                 {successMessage && (
                   <motion.div 
                     initial={{ opacity: 0, y: 5 }}
                     animate={{ opacity: 1, y: 0 }}
                     className="mt-3 p-3 bg-emerald-50 text-emerald-700 rounded-xl text-[11px] sm:text-xs font-bold text-center border border-emerald-100"
                   >
                     {successMessage}
                   </motion.div>
                 )}
               </div>
             </div>
           </div>
        </div>

        {/* Right Column - Students List */}
        <div className="lg:col-span-2">
           <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 min-h-[500px]">
             <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                   <h3 className="text-sm sm:text-base font-black text-slate-800">تحديد الطلاب</h3>
                   <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 mt-1">اختر الطلاب الذين ترغب بتطبيق النقل عليهم</p>
                </div>
                <div className="flex items-center gap-3">
                   <span className="text-[11px] sm:text-xs font-bold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">محدد: {selectedStudentIds.length}</span>
                   <button 
                     onClick={handleSelectAll}
                     className="text-[11px] sm:text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-4 py-2 rounded-xl transition-colors"
                   >
                     {selectedStudentIds.length === filteredStudents.length && filteredStudents.length > 0 ? 'إلغاء التحديد' : 'تحديد الكل'}
                   </button>
                </div>
             </div>

             <div className="flex flex-col sm:flex-row gap-3 mb-6">
               <div className="relative flex-1">
                 <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                   <Search size={16} className="sm:w-[18px] sm:h-[18px] text-slate-400" />
                 </div>
                 <input
                   type="text"
                   placeholder="البحث عن طالب..."
                   value={searchQuery}
                   onChange={(e) => setSearchQuery(e.target.value)}
                   className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-11 pl-4 py-3 text-[11px] sm:text-xs font-bold outline-none focus:bg-white focus:ring-2 focus:ring-indigo-100 transition-all placeholder:text-slate-400"
                 />
               </div>
               
               <div className="relative min-w-[200px]">
                 <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                   <Filter size={16} className="sm:w-[18px] sm:h-[18px] text-slate-400" />
                 </div>
                 <select
                   value={selectedCircleFilter}
                   onChange={(e) => setSelectedCircleFilter(e.target.value)}
                   className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-11 pl-4 py-3 text-[11px] sm:text-xs font-bold text-slate-700 outline-none focus:bg-white focus:ring-2 focus:ring-indigo-100 transition-all appearance-none cursor-pointer"
                 >
                   <option value="all">جميع الحلقات</option>
                   {circles.map(c => (
                     <option key={c.id} value={c.id}>{c.name}</option>
                   ))}
                 </select>
               </div>
             </div>

             <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                {filteredStudents.map(student => {
                  const circle = circles.find(c => c.id === student.circleId);
                  const isSelected = selectedStudentIds.includes(student.id);
                  
                  return (
                    <button
                      key={student.id}
                      onClick={() => toggleStudent(student.id)}
                      className={`flex items-center gap-4 p-4 rounded-xl text-right transition-all border ${
                        isSelected 
                          ? 'bg-indigo-50 border-indigo-200' 
                          : 'bg-white border-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <div className={`w-6 h-6 rounded flex-shrink-0 flex items-center justify-center transition-colors ${
                        isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'
                      }`}>
                        {isSelected && <Check size={16} strokeWidth={3} />}
                      </div>
                      <div>
                         <div className="font-bold text-slate-800 text-[11px] sm:text-xs">{student.fullName}</div>
                         <div className="text-[10px] sm:text-[11px] text-slate-500 mt-1 font-bold">{circle ? circle.name : 'غير محدد'}</div>
                      </div>
                    </button>
                  );
                })}
                
                {filteredStudents.length === 0 && (
                  <div className="col-span-full py-12 text-center text-[11px] sm:text-xs text-slate-500 font-bold bg-slate-50 rounded-2xl border border-slate-100 border-dashed">
                    لا يوجد طلاب يطابقون بحثك
                  </div>
                )}
             </div>
           </div>
        </div>

      </div>
    </div>
  );
}
