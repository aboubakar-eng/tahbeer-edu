import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Target, Calendar, Plus, Users, Medal, Clock, CheckCircle2, X, Flame, Filter, Edit2, Trash2, ArrowRight } from 'lucide-react';
import { useChallenges } from '../hooks/useChallenges';
import { Student, MonthArchive, Challenge } from '../types';
import { getHijriParts, getSchoolWeeksInMonth } from "../core/engines/calendar";

interface GroupChallengesViewProps {
  students: Student[];
  archives: MonthArchive[];
}

function getAmountForDate(studentId: string, dateObj: Date, type: 'memorization'|'cumulative'|'review', activeStudents: Student[], archives: MonthArchive[]) {
  const dParts = getHijriParts(dateObj);
  const weeks = getSchoolWeeksInMonth(dParts.year, dParts.month);
  const week = weeks.find(w => dateObj.getTime() >= w.start.getTime() && dateObj.getTime() <= w.end.getTime());
  if (!week) return 0;
  
  const dayIndex = dateObj.getDay();
  if (dayIndex > 4) return 0; 
  
  let trackingData: any = {};
  
  const archive = archives.find(a => {
    const aParts = { year: a.trackingYear ?? getHijriParts(a.timestamp).year, month: a.trackingMonth ?? getHijriParts(a.timestamp).month };
    return aParts.year === dParts.year && aParts.month === dParts.month;
  });
  
  if (archive) {
    const snap = archive.studentsSnapshot.find((s: any) => s.id === studentId);
    if (snap && snap.trackingData) trackingData = snap.trackingData;
  } else {
    const activeStudent = activeStudents.find(s => s.id === studentId);
    if (activeStudent && activeStudent.trackingData) trackingData = activeStudent.trackingData;
  }
  
  const key = `${week.weekNum}-${dayIndex}-${type}-amount`;
  return Number(trackingData[key]) || 0;
}

export function GroupChallengesView({ students, archives }: GroupChallengesViewProps) {
  const { challenges, addChallenge, updateChallenge, deleteChallenge } = useChallenges();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null);
  const [viewingChallengeId, setViewingChallengeId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'upcoming'>('all');
  
  const [formData, setFormData] = useState<Partial<Challenge>>({
    title: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(new Date().setDate(new Date().getDate() + 7)).toISOString().split('T')[0],
    type: 'comprehensive',
    targets: { memorization: 0, review: 0, cumulative: 0 },
    studentIds: []
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.startDate || !formData.endDate || !formData.type) return;
    if (formData.studentIds?.length === 0) {
      alert('يجب اختيار طالب واحد على الأقل');
      return;
    }
    
    if (selectedChallenge) {
      updateChallenge({ ...selectedChallenge, ...formData } as Challenge);
    } else {
      addChallenge(formData as Omit<Challenge, 'id' | 'createdAt'>);
    }
    setIsModalOpen(false);
    setSelectedChallenge(null);
  };

  const getChallengeProgress = (challenge: Challenge) => {
    const startDate = new Date(challenge.startDate);
    const endDate = new Date(challenge.endDate);
    
    let totalChallengeDays = 0;
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      if (d.getDay() <= 4) totalChallengeDays++;
    }

    const studentsProgress = challenge.studentIds.map(studentId => {
      let totalMem = 0;
      let totalCum = 0;
      let totalRev = 0;
      let daysWithRecords = 0;

      for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        if (d.getDay() > 4) continue;

        const mem = getAmountForDate(studentId, d, 'memorization', students, archives);
        const cum = getAmountForDate(studentId, d, 'cumulative', students, archives);
        const rev = getAmountForDate(studentId, d, 'review', students, archives);
        
        totalMem += mem;
        totalCum += cum;
        totalRev += rev;
        
        if (mem > 0 || cum > 0 || rev > 0) {
          daysWithRecords++;
        }
      }

      const targetMem = challenge.targets.memorization || 0;
      const targetCum = challenge.targets.cumulative || 0;
      const targetRev = challenge.targets.review || 0;

      const cappedMem = Math.min(totalMem, targetMem);
      const cappedCum = Math.min(totalCum, targetCum);
      const cappedRev = Math.min(totalRev, targetRev);

      let totalTarget = 0;
      let totalCapped = 0;

      if (challenge.type === 'comprehensive') {
        totalTarget = targetMem + targetCum + targetRev;
        totalCapped = cappedMem + cappedCum + cappedRev;
      } else if (challenge.type === 'memorization') {
        totalTarget = targetMem;
        totalCapped = cappedMem;
      } else if (challenge.type === 'cumulative') {
        totalTarget = targetCum;
        totalCapped = cappedCum;
      } else if (challenge.type === 'review') {
        totalTarget = targetRev;
        totalCapped = cappedRev;
      }

      const overallProgress = totalTarget > 0 ? (totalCapped / totalTarget) * 100 : 0;
      
      return {
        studentId,
        studentName: students.find(s => s.id === studentId)?.fullName || 'طالب غير معروف',
        totalMem, totalCum, totalRev,
        cappedMem, cappedCum, cappedRev,
        targetMem, targetCum, targetRev,
        overallProgress: Math.floor(overallProgress),
        daysWithRecords,
        isConsistent: daysWithRecords >= Math.floor(totalChallengeDays * 0.7)
      };
    }).sort((a, b) => b.overallProgress - a.overallProgress);

    if (studentsProgress.length > 0) {
      const highestProgress = studentsProgress[0].overallProgress;
      if (highestProgress > 0) {
        studentsProgress.forEach(sp => {
          if (sp.overallProgress === highestProgress) {
            (sp as any).isLeader = true;
          }
        });
      }
    }

    const groupProgress = studentsProgress.length > 0 
      ? Math.floor(studentsProgress.reduce((sum, sp) => sum + sp.overallProgress, 0) / studentsProgress.length)
      : 0;

    return { studentsProgress, groupProgress, totalChallengeDays };
  };

  const getDaysRemaining = (endDate: string) => {
    const diff = new Date(endDate).getTime() - new Date().getTime();
    const days = Math.ceil(diff / (1000 * 3600 * 24));
    return days < 0 ? 0 : days;
  };

  const filteredChallenges = challenges.filter(challenge => {
    const startDate = new Date(challenge.startDate);
    const endDate = new Date(challenge.endDate);
    const today = new Date();
    
    startDate.setHours(0,0,0,0);
    endDate.setHours(23,59,59,999);
    
    if (filter === 'upcoming') return today < startDate;
    if (filter === 'completed') return today > endDate;
    if (filter === 'active') return today >= startDate && today <= endDate;
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-8 space-y-6 sm:space-y-8" dir="rtl">
      {!viewingChallengeId ? (
        <>
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
                <Trophy className="text-amber-500" size={24} />
                تحديات وأهداف المجموعات
              </h2>
              <p className="text-[11px] sm:text-xs font-bold text-slate-500 mt-0.5">أنشئ تحديات مخصصة للطلاب وتابع إنجازهم تلقائياً.</p>
            </div>
            <button
              onClick={() => {
                setSelectedChallenge(null);
                setFormData({
                  title: '',
                  startDate: new Date().toISOString().split('T')[0],
                  endDate: new Date(new Date().setDate(new Date().getDate() + 7)).toISOString().split('T')[0],
                  type: 'comprehensive',
                  targets: { memorization: 0, review: 0, cumulative: 0 },
                  studentIds: []
                });
                setIsModalOpen(true);
              }}
              className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl text-xs font-black transition-colors shadow-2xs cursor-pointer"
            >
              <Plus size={16} />
              <span>إنشاء تحدٍ جديد</span>
            </button>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-2xs w-fit">
            <div className="px-2.5 flex items-center gap-1.5 text-slate-400">
              <Filter size={15} />
              <span className="text-xs font-black text-slate-700">تصفية:</span>
            </div>
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${filter === 'all' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              الكل
            </button>
            <button
              onClick={() => setFilter('active')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${filter === 'active' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              نشطة
            </button>
            <button
              onClick={() => setFilter('upcoming')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${filter === 'upcoming' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              لم تبدأ بعد
            </button>
            <button
              onClick={() => setFilter('completed')}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${filter === 'completed' ? 'bg-indigo-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'}`}
            >
              مكتملة
            </button>
          </div>

          {/* Grid of Challenges */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredChallenges.length === 0 ? (
              <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-10 text-center shadow-2xs">
                <div className="w-14 h-14 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-3 text-indigo-500 shadow-2xs">
                  <Target size={28} />
                </div>
                <h3 className="text-sm font-black text-slate-900 mb-1">لا توجد تحديات حالياً</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                  أنشئ تحديات لتحفيز الطلاب على الحفظ والمراجعة. سيتم حساب التقدم تلقائياً من سجل التسميع اليومي.
                </p>
              </div>
            ) : (
              filteredChallenges.map(challenge => {
                const { groupProgress } = getChallengeProgress(challenge);
                const daysRemaining = getDaysRemaining(challenge.endDate);
                const isCompleted = daysRemaining === 0;

                return (
                  <div key={challenge.id} className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col hover:border-slate-300 transition-all">
                    <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm sm:text-base font-black text-slate-900 truncate">{challenge.title}</h3>
                        <span className="px-2.5 py-1 rounded-lg text-[11px] font-black bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0">
                          {challenge.type === 'comprehensive' ? 'تحدي شامل' : 
                           challenge.type === 'memorization' ? 'حفظ فقط' :
                           challenge.type === 'cumulative' ? 'تراكمي فقط' : 'مراجعة فقط'}
                        </span>
                      </div>
                      
                      <div className="flex flex-col gap-1.5 text-xs text-slate-500 font-bold">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={14} className="text-slate-400 shrink-0" />
                          <span>من {challenge.startDate} إلى {challenge.endDate}</span>
                        </div>
                        <div className="flex items-center justify-between pt-0.5">
                          <div className="flex items-center gap-1.5">
                            <Users size={14} className="text-slate-400 shrink-0" />
                            <span>{challenge.studentIds.length} مشارك</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Clock size={14} className={isCompleted ? "text-slate-400 shrink-0" : "text-amber-500 shrink-0"} />
                            <span className={isCompleted ? "text-slate-500" : "text-amber-600 font-black"}>
                              {isCompleted ? 'منتهي' : `متبقي ${daysRemaining} يوم`}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="w-full mt-1">
                        <div className="flex justify-between text-xs font-black mb-1">
                          <span className="text-slate-600">إنجاز المجموعة</span>
                          <span className="text-indigo-600 font-mono">{groupProgress}%</span>
                        </div>
                        <div className="w-full bg-slate-200/80 rounded-full h-2.5 overflow-hidden">
                          <div 
                            className="bg-indigo-600 h-2.5 rounded-full transition-all duration-1000" 
                            style={{ width: `${groupProgress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="p-3 bg-white flex justify-center border-t border-slate-100">
                      <button
                        onClick={() => setViewingChallengeId(challenge.id)}
                        className="w-full flex items-center justify-center gap-1.5 text-indigo-600 font-black bg-indigo-50 hover:bg-indigo-100/80 transition-colors py-2 rounded-xl text-xs cursor-pointer border border-indigo-100/60"
                      >
                        عرض تفاصيل التحدي
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        (() => {
          const challenge = challenges.find(c => c.id === viewingChallengeId);
          if (!challenge) {
            setViewingChallengeId(null);
            return null;
          }
          const { studentsProgress, groupProgress } = getChallengeProgress(challenge);
          const daysRemaining = getDaysRemaining(challenge.endDate);
          const isCompleted = daysRemaining === 0;

          return (
            <div className="space-y-4">
              <button 
                onClick={() => setViewingChallengeId(null)} 
                className="flex items-center gap-1.5 text-indigo-600 hover:text-indigo-800 font-black bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 px-3.5 py-2 rounded-xl text-xs transition-colors cursor-pointer"
              >
                <ArrowRight size={15} />
                العودة للتحديات
              </button>
              
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col">
                <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1.5">
                      <h3 className="text-base sm:text-lg font-black text-slate-900">{challenge.title}</h3>
                      <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-black bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {challenge.type === 'comprehensive' ? 'تحدي شامل' : 
                         challenge.type === 'memorization' ? 'حفظ فقط' :
                         challenge.type === 'cumulative' ? 'تراكمي فقط' : 'مراجعة فقط'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 font-bold">
                      <div className="flex items-center gap-1.5">
                        <Calendar size={14} className="text-slate-400" />
                        <span>من {challenge.startDate} إلى {challenge.endDate}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users size={14} className="text-slate-400" />
                        <span>{challenge.studentIds.length} مشارك</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock size={14} className={isCompleted ? "text-slate-400" : "text-amber-500"} />
                        <span className={isCompleted ? "" : "text-amber-600 font-black"}>
                          {isCompleted ? 'منتهي' : `متبقي ${daysRemaining} يوم`}
                        </span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="w-full lg:w-64 mt-2 lg:mt-0">
                    <div className="flex justify-between text-xs font-black mb-1">
                      <span className="text-slate-600">إنجاز المجموعة</span>
                      <span className="text-indigo-600 font-mono">{groupProgress}%</span>
                    </div>
                    <div className="w-full bg-slate-200/80 rounded-full h-2.5 overflow-hidden">
                      <div 
                        className="bg-indigo-600 h-2.5 rounded-full transition-all duration-1000" 
                        style={{ width: `${groupProgress}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 overflow-x-auto">
                  <table className="w-full text-right border-collapse min-w-[650px]">
                    <thead className="bg-slate-50/80 border-b border-slate-100">
                      <tr className="text-slate-500 text-xs">
                        <th className="py-2.5 px-3 font-black w-1/4">الطالب</th>
                        <th className="py-2.5 px-3 font-black text-center w-1/4">الأوسمة</th>
                        <th className="py-2.5 px-3 font-black w-1/3">التقدم والتفاصيل (أوجه)</th>
                        <th className="py-2.5 px-3 font-black text-center">النسبة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {studentsProgress.map((sp: any) => (
                        <tr key={sp.studentId} className="hover:bg-slate-50/50 transition-colors">
                          <td className="py-3 px-3 font-extrabold text-xs sm:text-sm text-slate-800">
                            {sp.studentName}
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex justify-center gap-1.5">
                              {sp.isLeader && (
                                <div title="المتصدر" className="w-7 h-7 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-2xs">
                                  <Medal size={15} />
                                </div>
                              )}
                              {sp.isConsistent && (
                                <div title="شعلة الالتزام" className="w-7 h-7 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600 shadow-2xs">
                                  <Flame size={15} />
                                </div>
                              )}
                              {sp.overallProgress >= 100 && (
                                <div title="المنجز" className="w-7 h-7 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-2xs">
                                  <CheckCircle2 size={15} />
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex flex-col gap-1.5">
                              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                <div 
                                  className={`h-2 rounded-full transition-all duration-1000 ${sp.overallProgress >= 100 ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                                  style={{ width: `${Math.min(sp.overallProgress, 100)}%` }}
                                />
                              </div>
                              <div className="flex flex-wrap gap-2 text-[11px] font-black">
                                {(challenge.type === 'comprehensive' || challenge.type === 'memorization') && sp.targetMem > 0 && (
                                  <span className="text-indigo-700 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-lg">حفظ: {sp.totalMem}/{sp.targetMem}</span>
                                )}
                                {(challenge.type === 'comprehensive' || challenge.type === 'cumulative') && sp.targetCum > 0 && (
                                  <span className="text-purple-700 bg-purple-50 border border-purple-100 px-2 py-0.5 rounded-lg">تراكمي: {sp.totalCum}/{sp.targetCum}</span>
                                )}
                                {(challenge.type === 'comprehensive' || challenge.type === 'review') && sp.targetRev > 0 && (
                                  <span className="text-pink-700 bg-pink-50 border border-pink-100 px-2 py-0.5 rounded-lg">مراجعة: {sp.totalRev}/{sp.targetRev}</span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className={`text-sm sm:text-base font-black font-mono ${sp.overallProgress >= 100 ? 'text-emerald-600' : 'text-slate-800'}`}>
                              {sp.overallProgress}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                
                <div className="bg-slate-50 p-3.5 border-t border-slate-100 flex justify-end gap-2">
                  <button
                    onClick={() => {
                      setSelectedChallenge(challenge);
                      setFormData({
                        title: challenge.title,
                        startDate: challenge.startDate,
                        endDate: challenge.endDate,
                        type: challenge.type,
                        targets: challenge.targets,
                        studentIds: challenge.studentIds
                      });
                      setIsModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 text-xs text-indigo-600 hover:text-indigo-700 font-black px-3 py-1.5 hover:bg-indigo-50 rounded-xl transition-colors cursor-pointer border border-indigo-100"
                  >
                    <Edit2 size={14} />
                    تعديل التحدي
                  </button>
                  <button
                    onClick={() => {
                      if(confirm('هل أنت متأكد من حذف هذا التحدي؟')) {
                        deleteChallenge(challenge.id);
                        setViewingChallengeId(null);
                      }
                    }}
                    className="flex items-center gap-1.5 text-xs text-rose-600 hover:text-rose-700 font-black px-3 py-1.5 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer border border-rose-100"
                  >
                    <Trash2 size={14} />
                    حذف التحدي
                  </button>
                </div>
              </div>
            </div>
          );
        })()
      )}

      {/* Challenge Add/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setIsModalOpen(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }} 
              animate={{ opacity: 1, scale: 1, y: 0 }} 
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="relative bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-xl overflow-hidden max-h-[90vh] flex flex-col z-10"
            >
              <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/80">
                <h3 className="text-sm sm:text-base font-black text-slate-900">
                  {selectedChallenge ? 'تعديل التحدي' : 'إنشاء تحدٍ جديد'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-200/60 transition-all cursor-pointer">
                  <X size={18} />
                </button>
              </div>
              
              <div className="p-5 overflow-y-auto flex-1">
                <form id="challenge-form" onSubmit={handleSubmit} className="space-y-4 text-right">
                  <div>
                    <label className="block text-xs font-black text-slate-700 mb-1">عنوان التحدي</label>
                    <input
                      type="text"
                      required
                      placeholder="مثال: تحدي الهمة لحفظ 100 وجه"
                      value={formData.title}
                      onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                      className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-800 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-slate-50/50 focus:bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-black text-slate-700 mb-1">تاريخ البداية</label>
                      <input
                        type="date"
                        required
                        value={formData.startDate}
                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all text-left bg-slate-50/50 focus:bg-white"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black text-slate-700 mb-1">تاريخ النهاية</label>
                      <input
                        type="date"
                        required
                        value={formData.endDate}
                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                        className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all text-left bg-slate-50/50 focus:bg-white"
                        dir="ltr"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-slate-700 mb-1">نوع التحدي</label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value as Challenge['type'] })}
                      className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 transition-all bg-slate-50/50 focus:bg-white cursor-pointer"
                    >
                      <option value="comprehensive">شامل (حفظ ومراجعة وتراكمي)</option>
                      <option value="memorization">حفظ فقط</option>
                      <option value="cumulative">تراكمي فقط</option>
                      <option value="review">مراجعة فقط</option>
                    </select>
                  </div>

                  <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100 space-y-3">
                    <h4 className="font-black text-indigo-900 text-xs">الأهداف المطلوبة (بالأوجه)</h4>
                    <div className="grid grid-cols-3 gap-3">
                      {(formData.type === 'comprehensive' || formData.type === 'memorization') && (
                        <div>
                          <label className="block text-[11px] font-black text-indigo-700 mb-1">الحفظ</label>
                          <input
                            type="number"
                            min="0"
                            value={formData.targets?.memorization || 0}
                            onChange={(e) => setFormData({ ...formData, targets: { ...formData.targets, memorization: Number(e.target.value) } })}
                            className="w-full border border-indigo-200 rounded-xl px-3 py-2 text-xs font-mono font-black text-indigo-950 bg-white"
                          />
                        </div>
                      )}
                      {(formData.type === 'comprehensive' || formData.type === 'cumulative') && (
                        <div>
                          <label className="block text-[11px] font-black text-indigo-700 mb-1">التراكمي</label>
                          <input
                            type="number"
                            min="0"
                            value={formData.targets?.cumulative || 0}
                            onChange={(e) => setFormData({ ...formData, targets: { ...formData.targets, cumulative: Number(e.target.value) } })}
                            className="w-full border border-indigo-200 rounded-xl px-3 py-2 text-xs font-mono font-black text-indigo-950 bg-white"
                          />
                        </div>
                      )}
                      {(formData.type === 'comprehensive' || formData.type === 'review') && (
                        <div>
                          <label className="block text-[11px] font-black text-indigo-700 mb-1">المراجعة</label>
                          <input
                            type="number"
                            min="0"
                            value={formData.targets?.review || 0}
                            onChange={(e) => setFormData({ ...formData, targets: { ...formData.targets, review: Number(e.target.value) } })}
                            className="w-full border border-indigo-200 rounded-xl px-3 py-2 text-xs font-mono font-black text-indigo-950 bg-white"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-black text-slate-700">الطلاب المشاركون ({formData.studentIds?.length || 0})</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (formData.studentIds?.length === students.filter(s => s.status === 'active').length) {
                            setFormData({ ...formData, studentIds: [] });
                          } else {
                            setFormData({ ...formData, studentIds: students.filter(s => s.status === 'active').map(s => s.id) });
                          }
                        }}
                        className="text-[11px] text-indigo-600 hover:text-indigo-800 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-lg font-black transition-colors cursor-pointer"
                      >
                        {formData.studentIds?.length === students.filter(s => s.status === 'active').length ? 'إلغاء التحديد' : 'تحديد الكل'}
                      </button>
                    </div>
                    <div className="border border-slate-200 rounded-2xl max-h-48 overflow-y-auto divide-y divide-slate-100 bg-white">
                      {students.filter(s => s.status === 'active').map(student => (
                        <label key={student.id} className="flex items-center gap-2.5 p-2.5 hover:bg-slate-50 cursor-pointer transition-colors">
                          <input
                            type="checkbox"
                            checked={formData.studentIds?.includes(student.id) || false}
                            onChange={(e) => {
                              const ids = formData.studentIds || [];
                              if (e.target.checked) {
                                setFormData({ ...formData, studentIds: [...ids, student.id] });
                              } else {
                                setFormData({ ...formData, studentIds: ids.filter(id => id !== student.id) });
                              }
                            }}
                            className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                          />
                          <span className="font-extrabold text-slate-800 text-xs">{student.fullName}</span>
                        </label>
                      ))}
                      {students.filter(s => s.status === 'active').length === 0 && (
                        <div className="p-4 text-center text-slate-400 text-xs font-bold">لا يوجد طلاب نشطين</div>
                      )}
                    </div>
                  </div>
                </form>
              </div>

              <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="bg-slate-100 text-slate-700 px-5 py-2.5 rounded-xl text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer border border-slate-200"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  form="challenge-form"
                  className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl text-xs font-black hover:bg-indigo-700 transition-colors cursor-pointer shadow-md shadow-indigo-200"
                >
                  حفظ التحدي
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
