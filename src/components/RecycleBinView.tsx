import React, { useState } from 'react';
import { Trash2, RotateCcw, XCircle, Search, Calendar } from 'lucide-react';
import { Student, Teacher, Circle } from '../types';

interface RecycleBinViewProps {
  students: Student[];
  teachers: Teacher[];
  circles: Circle[];
  updateStudent: (student: Student) => void;
  updateTeacher: (teacher: Teacher) => void;
  updateCircle: (circle: Circle) => void;
  permanentDeleteStudent: (id: string) => void;
  permanentDeleteTeacher: (id: string) => void;
  permanentDeleteCircle: (id: string) => void;
}

export default function RecycleBinView({
  students,
  teachers,
  circles,
  updateStudent,
  updateTeacher,
  updateCircle,
  permanentDeleteStudent,
  permanentDeleteTeacher,
  permanentDeleteCircle
}: RecycleBinViewProps) {
  const [activeTab, setActiveTab] = useState<'students' | 'teachers' | 'circles'>('students');
  const [searchTerm, setSearchTerm] = useState('');

  const deletedStudents = students.filter(s => s.isDeleted);
  const deletedTeachers = teachers.filter(t => t.isDeleted);
  const deletedCircles = circles.filter(c => c.isDeleted);

  const getFilteredData = () => {
    let data: any[] = [];
    if (activeTab === 'students') data = deletedStudents;
    if (activeTab === 'teachers') data = deletedTeachers;
    if (activeTab === 'circles') data = deletedCircles;

    return data.filter(item => 
      item.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
      (item as any).fullName?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const handleRestore = (id: string) => {
    const now = new Date().toISOString();
    if (activeTab === 'students') {
      const student = students.find(s => s.id === id);
      if (student) updateStudent({ ...student, isDeleted: false, updatedAt: now, syncStatus: 'pending' });
    } else if (activeTab === 'teachers') {
      const teacher = teachers.find(t => t.id === id);
      if (teacher) updateTeacher({ ...teacher, isDeleted: false, updatedAt: now, syncStatus: 'pending' });
    } else if (activeTab === 'circles') {
      const circle = circles.find(c => c.id === id);
      if (circle) updateCircle({ ...circle, isDeleted: false, updatedAt: now, syncStatus: 'pending' });
    }
  };

  const handlePermanentDelete = (id: string) => {
    if (!window.confirm('هل أنت متأكد من الحذف النهائي؟ لا يمكن التراجع عن هذا الإجراء.')) return;
    
    if (activeTab === 'students') {
      permanentDeleteStudent(id);
    } else if (activeTab === 'teachers') {
      permanentDeleteTeacher(id);
    } else if (activeTab === 'circles') {
      permanentDeleteCircle(id);
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'غير محدد';
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? 'تاريخ غير صالح' : d.toLocaleDateString('ar-SA') + ' - ' + d.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-rose-50 text-rose-600 rounded-2xl border border-rose-100 shadow-sm">
            <Trash2 size={24} />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-800">سلة المحذوفات</h2>
            <p className="text-sm text-slate-500 font-bold mt-1">استرجاع أو حذف نهائي للعناصر المزالة من النظام</p>
          </div>
        </div>
        
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="بحث في المحذوفات..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full sm:w-64 pl-4 pr-10 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-bold text-sm shadow-sm"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Tabs */}
        <div className="flex items-center border-b border-slate-100 bg-slate-50/50 p-2 gap-2 overflow-x-auto hide-scrollbar">
          {(['students', 'circles', 'teachers'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2.5 rounded-xl font-bold text-sm transition-all whitespace-nowrap ${
                activeTab === tab
                  ? 'bg-white text-rose-600 shadow-sm border border-slate-200/60'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              {tab === 'students' ? `الطلاب (${deletedStudents.length})` : tab === 'teachers' ? `المعلمين (${deletedTeachers.length})` : `الحلقات (${deletedCircles.length})`}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {getFilteredData().length === 0 ? (
              <div className="col-span-full py-12 flex flex-col items-center justify-center text-slate-400">
                <Trash2 size={48} className="opacity-20 mb-3" />
                <p className="font-bold">لا يوجد عناصر محذوفة في هذا القسم</p>
              </div>
            ) : (
              getFilteredData().map(item => (
                <div key={item.id} className="bg-slate-50 rounded-xl p-4 border border-slate-200 flex flex-col gap-3 group hover:border-rose-200 transition-colors">
                  <div className="flex items-start justify-between">
                    <div>
                      <h4 className="font-black text-slate-800 text-base">{item.name || item.fullName}</h4>
                      <p className="text-xs font-bold text-slate-500 mt-1">
                        {activeTab === 'students' ? 'طالب' : activeTab === 'teachers' ? 'معلم' : 'حلقة'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 bg-white px-2 py-1.5 rounded-lg border border-slate-100">
                    <Calendar size={14} />
                    <span>تاريخ الحذف: {formatDate(item.updatedAt)}</span>
                  </div>

                  <div className="flex items-center gap-2 mt-2 pt-3 border-t border-slate-200/60">
                    <button
                      onClick={() => handleRestore(item.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 py-2 rounded-lg font-bold text-xs transition-colors border border-emerald-100"
                    >
                      <RotateCcw size={14} />
                      استرجاع
                    </button>
                    <button
                      onClick={() => handlePermanentDelete(item.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 py-2 rounded-lg font-bold text-xs transition-colors border border-rose-100"
                    >
                      <XCircle size={14} />
                      حذف نهائي
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
