import { formatWhatsAppLink } from '../utils/phone';
import React, { useState } from 'react';
import { Circle, Student, AttendanceRecord } from '../types';
import { 
  Download, 
  Calendar, 
  ChevronRight, 
  ChevronLeft, 
  UserX, 
  CheckCircle2, 
  Search, 
  Share2, 
  Copy, 
  Check, 
  FileText,
  AlertTriangle,
  Building,
  Filter
} from 'lucide-react';

export function AbsencesView({ 
  circles, 
  students, 
  records, 
  attendanceDate,
  setAttendanceDate 
}: { 
  circles: Circle[], 
  students: Student[], 
  records: AttendanceRecord[],
  attendanceDate: string,
  setAttendanceDate: (date: string) => void
}) {
  const [selectedCircleId, setSelectedCircleId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'absent' | 'excused'>('all');
  const [copiedCircleId, setCopiedCircleId] = useState<string | null>(null);

  // Date controls helper
  const handlePrevDay = () => {
    const d = new Date(attendanceDate);
    d.setDate(d.getDate() - 1);
    setAttendanceDate(d.toISOString().split('T')[0]);
  };

  const handleNextDay = () => {
    const d = new Date(attendanceDate);
    d.setDate(d.getDate() + 1);
    setAttendanceDate(d.toISOString().split('T')[0]);
  };

  const handleToday = () => {
    setAttendanceDate(new Date().toISOString().split('T')[0]);
  };

  const todaysRecords = records.filter(
    r => r.date === attendanceDate && (r.status === 'absent' || r.status === 'excused')
  );

  const totalAbsentCount = todaysRecords.filter(r => r.status === 'absent').length;
  const totalExcusedCount = todaysRecords.filter(r => r.status === 'excused').length;
  const totalAbsences = todaysRecords.length;

  // Calculate absences per circle
  const circleAbsences = circles.map(circle => {
    const circleStudents = students.filter(
      s => s.circleId === circle.id && s.status === 'active'
    );
    const absentInCircle = circleStudents.filter(s =>
      todaysRecords.some(r => r.studentId === s.id)
    );
    return {
      ...circle,
      totalStudents: circleStudents.length,
      absentStudents: absentInCircle,
      absentCount: absentInCircle.length
    };
  });

  const perfectCirclesCount = circleAbsences.filter(
    c => c.totalStudents > 0 && c.absentCount === 0
  ).length;

  // Filtered absent students for current view
  const currentCircle = selectedCircleId ? circles.find(c => c.id === selectedCircleId) : null;
  
  let displayedAbsentStudents = students.filter(student => {
    if (student.status !== 'active') return false;
    if (selectedCircleId && student.circleId !== selectedCircleId) return false;
    
    const record = todaysRecords.find(r => r.studentId === student.id);
    if (!record) return false;

    if (statusFilter === 'absent' && record.status !== 'absent') return false;
    if (statusFilter === 'excused' && record.status !== 'excused') return false;

    if (searchQuery.trim()) {
      return student.fullName.toLowerCase().includes(searchQuery.toLowerCase());
    }

    return true;
  });

  const generateReportText = (circleData: typeof circleAbsences[0]) => {
    const d = new Date(attendanceDate);
    const dayName = new Intl.DateTimeFormat('ar-SA', { weekday: 'long' }).format(d);
    const hijriDate = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(d);
    const gregorianDate = new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(d);

    let reportText = `📌 *تقرير الغياب لحلقة:* ${circleData.name}\n📅 *اليوم:* ${dayName}\n📆 *التاريخ:* ${hijriDate} هـ | ${gregorianDate} م\n\n`;

    if (circleData.absentStudents.length === 0) {
      reportText += "✨ لا يوجد طلاب غائبين في هذه الحلقة اليوم.";
    } else {
      const withExcuse = circleData.absentStudents.filter(s => {
        const record = todaysRecords.find(r => r.studentId === s.id);
        return record?.status === 'excused';
      });
      const withoutExcuse = circleData.absentStudents.filter(s => {
        const record = todaysRecords.find(r => r.studentId === s.id);
        return record?.status !== 'excused';
      });

      if (withoutExcuse.length > 0) {
        reportText += "🛑 *الغياب بدون عذر:*\n";
        withoutExcuse.forEach((s, index) => {
          reportText += `${index + 1}. ${s.fullName}\n`;
        });
      }

      if (withExcuse.length > 0) {
        if (withoutExcuse.length > 0) reportText += "\n";
        reportText += "📝 *الغياب بعذر:*\n";
        withExcuse.forEach((s, index) => {
          const record = todaysRecords.find(r => r.studentId === s.id);
          reportText += `${index + 1}. ${s.fullName} ${record?.note ? `(${record.note})` : ''}\n`;
        });
      }
    }

    reportText += "\n--\nتم إنشاء التقرير عبر النظام الآلي";
    return reportText;
  };

  const handleShareReport = (circleData: typeof circleAbsences[0]) => {
    const text = generateReportText(circleData);

    if (navigator.share) {
      navigator.share({
        title: `تقرير غياب - ${circleData.name}`,
        text
      }).catch(() => {
        copyToClipboard(text, circleData.id);
      });
    } else {
      copyToClipboard(text, circleData.id);
    }
  };

  const copyToClipboard = (text: string, circleId: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedCircleId(circleId);
      setTimeout(() => setCopiedCircleId(null), 2000);
    }).catch(() => {
      // Fallback text download
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `تقرير_غياب_${circleId}_${attendanceDate}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* HEADER CARD */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 bg-rose-50 text-rose-600 rounded-xl">
                <UserX size={20} className="sm:w-6 sm:h-6" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">سجل وقائمة الغياب</h2>
                <p className="text-xs sm:text-sm font-bold text-slate-500 mt-0.5">متابعة غياب الطلاب وإصدار تقارير الحلقات</p>
              </div>
            </div>
          </div>

          {/* DATE SELECTOR BAR */}
          <div className="flex items-center gap-1.5 w-full md:w-auto bg-slate-50 p-1.5 rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={handlePrevDay}
              title="اليوم السابق"
              className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-white rounded-xl transition-all cursor-pointer"
            >
              <ChevronRight size={18} />
            </button>
            <button
              type="button"
              onClick={handleToday}
              className="px-3 py-1.5 text-xs font-extrabold text-indigo-700 bg-white shadow-2xs hover:bg-indigo-50 rounded-xl transition-all cursor-pointer border border-indigo-100"
            >
              اليوم
            </button>
            <input
              type="date"
              value={attendanceDate}
              onChange={(e) => setAttendanceDate(e.target.value)}
              className="text-xs font-extrabold text-slate-800 bg-transparent px-2 py-1 outline-none font-mono cursor-pointer"
            />
            <button
              type="button"
              onClick={handleNextDay}
              title="اليوم التالي"
              className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-white rounded-xl transition-all cursor-pointer"
            >
              <ChevronLeft size={18} />
            </button>
          </div>
        </div>

        {/* SUMMARY STATS METRICS */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4 pt-2 border-t border-slate-100">
          <div className="bg-rose-50/70 border border-rose-100 rounded-2xl p-3 sm:p-4 text-center">
            <span className="text-[11px] sm:text-xs font-extrabold text-rose-700 block">إجمالي الغائبين</span>
            <span className="text-xl sm:text-3xl font-black text-rose-900 mt-1 block">{totalAbsences}</span>
          </div>

          <div className="bg-rose-100/50 border border-rose-200/60 rounded-2xl p-3 sm:p-4 text-center">
            <span className="text-[11px] sm:text-xs font-extrabold text-rose-800 block">بدون عذر</span>
            <span className="text-xl sm:text-3xl font-black text-rose-900 mt-1 block">{totalAbsentCount}</span>
          </div>

          <div className="bg-amber-50/80 border border-amber-200/70 rounded-2xl p-3 sm:p-4 text-center">
            <span className="text-[11px] sm:text-xs font-extrabold text-amber-800 block">بعذر مقبول</span>
            <span className="text-xl sm:text-3xl font-black text-amber-900 mt-1 block">{totalExcusedCount}</span>
          </div>

          <div className="bg-emerald-50/80 border border-emerald-200/70 rounded-2xl p-3 sm:p-4 text-center">
            <span className="text-[11px] sm:text-xs font-extrabold text-emerald-800 block">حلقات حضور كامل</span>
            <span className="text-xl sm:text-3xl font-black text-emerald-900 mt-1 block">{perfectCirclesCount}</span>
          </div>
        </div>
      </div>

      {/* CIRCLES OVERVIEW CARDS GRID */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm sm:text-base font-extrabold text-slate-800 flex items-center gap-2">
            <Building size={18} className="text-indigo-600" />
            <span>ملخص الغياب حسب الحلقة</span>
          </h3>
          {selectedCircleId && (
            <button
              type="button"
              onClick={() => setSelectedCircleId(null)}
              className="text-xs font-extrabold text-indigo-600 hover:text-indigo-800 transition-colors cursor-pointer"
            >
              عرض كافة الحلقات ✕
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {circleAbsences.map((ci) => {
            const isSelected = selectedCircleId === ci.id;
            const hasAbsences = ci.absentCount > 0;

            return (
              <div
                key={ci.id}
                onClick={() => setSelectedCircleId(isSelected ? null : ci.id)}
                className={`group relative bg-white rounded-2xl p-4 border-2 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/20 shadow-md ring-2 ring-indigo-100'
                    : 'border-slate-200/90 hover:border-indigo-300 hover:shadow-2xs'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-extrabold text-sm sm:text-base text-slate-800 group-hover:text-indigo-700 transition-colors">
                      {ci.name}
                    </h4>
                    <span
                      className={`px-2.5 py-1 rounded-xl text-xs font-black shrink-0 ${
                        hasAbsences
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {ci.absentCount} غائب
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 font-bold mt-1">
                    إجمالي أفراد الحلقة: <span className="text-slate-700">{ci.totalStudents} طالب</span>
                  </p>
                </div>

                {/* Card Action Footer */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <span className="font-extrabold text-indigo-600 group-hover:underline">
                    {isSelected ? 'محددة حالياً' : 'تصفح قائمة الغائبين'}
                  </span>

                  {hasAbsences && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleShareReport(ci);
                      }}
                      className="p-1.5 text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer flex items-center gap-1 font-bold text-[11px]"
                      title="مشاركة / نسخ تقرير الغياب"
                    >
                      {copiedCircleId === ci.id ? (
                        <>
                          <Check size={14} className="text-emerald-600" />
                          <span className="text-emerald-600">تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Share2 size={14} />
                          <span>تقرير</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* FILTER & DETAILED ABSENT STUDENTS LIST */}
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-2xs p-4 sm:p-6 space-y-4">
        {/* Section Title & Filter Options */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <span>تفاصيل الطلاب الغائبين</span>
              {currentCircle && (
                <span className="text-xs font-black text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-lg border border-indigo-100">
                  {currentCircle.name}
                </span>
              )}
            </h3>
            <p className="text-xs font-bold text-slate-500 mt-0.5">
              عرض الملاحظات والأسباب للطلاب الغائبين المسجلين لليوم المحدد
            </p>
          </div>

          {/* Controls: Search & Status Filters */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            {/* Search Input */}
            <div className="relative flex-1 md:w-48">
              <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="بحث باسم الطالب..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-3 pr-9 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-slate-50 outline-none focus:bg-white focus:border-indigo-500 transition-all"
              />
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setStatusFilter('all')}
                className={`px-2.5 py-1 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                  statusFilter === 'all' ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-600'
                }`}
              >
                الكل
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('absent')}
                className={`px-2.5 py-1 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                  statusFilter === 'absent' ? 'bg-rose-600 text-white shadow-2xs' : 'text-slate-600'
                }`}
              >
                بدون عذر
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('excused')}
                className={`px-2.5 py-1 text-xs font-extrabold rounded-lg transition-all cursor-pointer ${
                  statusFilter === 'excused' ? 'bg-amber-500 text-white shadow-2xs' : 'text-slate-600'
                }`}
              >
                بعذر
              </button>
            </div>
          </div>
        </div>

        {/* ABSENCE RECORDS LIST */}
        {displayedAbsentStudents.length > 0 ? (
          <div className="space-y-2.5">
            {displayedAbsentStudents.map((student) => {
              const record = todaysRecords.find(r => r.studentId === student.id);
              const studentCircle = circles.find(c => c.id === student.circleId);
              const isExcused = record?.status === 'excused';

              return (
                <div
                  key={student.id}
                  className={`p-3.5 sm:p-4 rounded-2xl border transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                    isExcused
                      ? 'bg-amber-50/40 border-amber-200/80 hover:bg-amber-50/70'
                      : 'bg-rose-50/40 border-rose-200/80 hover:bg-rose-50/70'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-extrabold text-sm shrink-0 ${
                        isExcused ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {(student?.fullName || 'ط').charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-xs sm:text-sm text-slate-800">
                          {student.fullName}
                        </span>
                        {studentCircle && (
                          <span className="text-[10px] font-extrabold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                            {studentCircle.name}
                          </span>
                        )}
                      </div>

                      {/* Guardian contact info */}
                      {student.guardianPhone && (
                        <p className="text-[11px] font-bold text-slate-500 mt-0.5">
                          ولي الأمر: <span className="font-mono text-slate-700">{student.guardianPhone}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right side status badge and note */}
                  <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-0 border-slate-200/60 pt-2 sm:pt-0">
                    <div className="text-right">
                      <span
                        className={`inline-block px-3 py-1 rounded-xl text-xs font-black border ${
                          isExcused
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : 'bg-rose-100 text-rose-900 border-rose-300'
                        }`}
                      >
                        {isExcused ? 'غياب بعذر' : 'غياب بدون عذر'}
                      </span>
                      {record?.note && (
                        <p className="text-xs font-bold text-slate-600 mt-1 max-w-xs truncate">
                          سبب العذر: <span className="text-slate-800">{record.note}</span>
                        </p>
                      )}
                    </div>

                    {/* WhatsApp button to message guardian directly */}
                    {student.guardianPhone && (
                      <a
                        href={formatWhatsAppLink(student.guardianPhone, `السلام عليكم ورحمة الله، نفيدكم بغياب الابن/الابنة (${student.fullName}) اليوم الموافق ${attendanceDate}.`)}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl transition-all shadow-2xs flex items-center gap-1 shrink-0"
                        title="إرسال إشعار غياب للوالد عبر واتساب"
                      >
                        واتساب
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-10 bg-slate-50/80 rounded-2xl border border-dashed border-slate-200 space-y-2">
            <CheckCircle2 size={36} className="mx-auto text-emerald-500" />
            <h4 className="font-extrabold text-sm text-slate-800">لا يوجد غائبون ينطبق عليهم البحث</h4>
            <p className="text-xs font-bold text-slate-500">
              جميع الطلاب حضور، أو لم يتم إدخال حالة غياب مطابقة للفلاتر المحددة.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

