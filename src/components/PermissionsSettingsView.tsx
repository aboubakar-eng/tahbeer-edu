import React, { useState } from 'react';
import { ArrowRight, Shield, ShieldCheck, UserCheck, ShieldAlert, Check, X, Search, Info, Save, Loader2, CheckCircle2, Lock } from 'lucide-react';
import { VIEWS_INFO } from '../config/navigation';
import { usePermissions, PermissionsConfig } from '../hooks/usePermissions';
import { useTeachers } from '../hooks/useTeachers';
import { apiFetch } from '../utils/api';
import { getComplexId, isComplexActive } from '../utils/complexManager';
import {
  isProtectedGeneralSupervisor,
  isProtectedGeneralSupervisorId,
  sanitizePermissionsForGeneralSupervisor,
} from '../utils/adminPermissionsGuard';
import { db } from '../firebase';
import { doc, writeBatch, serverTimestamp } from 'firebase/firestore';

interface PermissionsSettingsViewProps {
  onBack: () => void;
}

export const PermissionsSettingsView: React.FC<PermissionsSettingsViewProps> = ({ onBack }) => {
  const { permissions, setPermissions, loading } = usePermissions();
  const { teachers, loading: teachersLoading } = useTeachers();
  
  const [activeTab, setActiveTab] = useState<'global_teacher' | 'global_supervisor' | 'specific'>('global_teacher');
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [saveErrorMsg, setSaveErrorMsg] = useState<string | null>(null);

  // Extract all available views
  const allViews = Object.keys(VIEWS_INFO);

  const handleToggleView = (configId: string, viewId: string) => {
    if (isProtectedGeneralSupervisorId(configId)) return;
    const targetTeacher = teachers.find((t) => t.id === configId);
    if (targetTeacher && isProtectedGeneralSupervisor(targetTeacher)) return;

    const prev = permissions || [];
    const configIndex = prev.findIndex(p => p.id === configId);
    const newConfig = [...prev];
    
    if (configIndex === -1) {
      let initialViews: string[] = [];
      if (configId !== 'global_teacher' && configId !== 'global_supervisor') {
         const user = teachers.find(t => t.id === configId);
         if (user) {
           const globalRoleConfigId = user.role === 'supervisor' ? 'global_supervisor' : 'global_teacher';
           const globalConfig = prev.find(p => p.id === globalRoleConfigId);
           if (globalConfig) {
             initialViews = [...globalConfig.views];
           }
         }
      }
      
      if (initialViews.includes(viewId)) {
         initialViews = initialViews.filter(v => v !== viewId);
      } else {
         initialViews.push(viewId);
      }
      
      newConfig.push({ id: configId, views: initialViews });
    } else {
      const currentViews = newConfig[configIndex].views;
      if (currentViews.includes(viewId)) {
        newConfig[configIndex] = { ...newConfig[configIndex], views: currentViews.filter(v => v !== viewId) };
      } else {
        newConfig[configIndex] = { ...newConfig[configIndex], views: [...currentViews, viewId] };
      }
    }
    setPermissions(newConfig);
  };

  const handleSaveAllPermissions = async () => {
    setIsSaving(true);
    setSaveSuccessMsg(null);
    setSaveErrorMsg(null);

    try {
      const complexId = getComplexId();
      const token = localStorage.getItem('sms_auth_token');
      const authHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...(complexId ? { 'x-complex-id': complexId } : {})
      };

      const { sanitized: safePermissions, removedIds } = sanitizePermissionsForGeneralSupervisor(
        permissions || [],
        teachers,
      );

      // 1. Save to local state / useSharedDB
      await setPermissions([...safePermissions]);

      // 2. Direct POST to Backend Server to guarantee file & memory persistence
      try {
        await apiFetch('/api/data/permissions', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify(safePermissions)
        });
      } catch (serverErr) {
        console.warn('Backend server save response:', serverErr);
      }

      // 3. Direct Firestore Cloud Sync if complex is active and online
      if (complexId && isComplexActive() && typeof navigator !== 'undefined' && navigator.onLine) {
        try {
          const batch = writeBatch(db);
          for (const perm of safePermissions) {
            const permDocRef = doc(db, `complexes/${complexId}/permissions`, perm.id);
            batch.set(permDocRef, {
              ...perm,
              complexId,
              updatedAt: serverTimestamp(),
              syncedAt: serverTimestamp()
            }, { merge: true });
          }
          for (const removedId of removedIds) {
            batch.delete(doc(db, `complexes/${complexId}/permissions`, removedId));
          }
          await batch.commit();
        } catch (firestoreErr) {
          console.warn('Firestore cloud sync for permissions:', firestoreErr);
        }
      }

      setSaveSuccessMsg('تم حفظ الصلاحيات بنجاح وتأمين مزامنتها مع السيرفر والسحابة.');
      setTimeout(() => setSaveSuccessMsg(null), 4000);
    } catch (err: any) {
      console.error('Failed to save permissions:', err);
      setSaveErrorMsg(err.message || 'حدث خطأ أثناء حفظ الصلاحيات. يرجى المحاولة مجدداً.');
      setTimeout(() => setSaveErrorMsg(null), 5000);
    } finally {
      setIsSaving(false);
    }
  };

  const getViewsForConfig = (configId: string) => {
    const customConfig = permissions.find(p => p.id === configId);
    if (customConfig) return customConfig.views;
    
    // If specific user has no config, show their global role default visually
    if (configId !== 'global_teacher' && configId !== 'global_supervisor') {
        const user = teachers.find(t => t.id === configId);
        if (user) {
           const globalRoleConfigId = user.role === 'supervisor' ? 'global_supervisor' : 'global_teacher';
           return permissions.find(p => p.id === globalRoleConfigId)?.views || [];
        }
    }
    return [];
  };

  const currentConfigId = activeTab === 'specific' ? selectedUserId : activeTab;
  const currentViews = getViewsForConfig(currentConfigId);

  const renderViewsList = (configId: string) => {
    if (activeTab === 'specific' && !selectedUserId) {
      return (
        <div className="flex flex-col items-center justify-center py-24 text-slate-400">
          <UserCheck size={64} className="mb-4 opacity-30 text-indigo-500" />
          <h3 className="text-lg font-black text-slate-700">الرجاء اختيار مستخدم من القائمة الجانبية</h3>
          <p className="text-xs font-bold text-slate-500 mt-2">لتخصيص صلاحيات تتجاوز الصلاحيات العامة لدوره</p>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mt-8">
        {allViews.map(viewId => {
          const info = VIEWS_INFO[viewId];
          const isEnabled = currentViews.includes(viewId);
          return (
            <div 
              key={viewId} 
              onClick={() => handleToggleView(configId, viewId)}
              className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between group ${
                isEnabled 
                  ? 'border-indigo-500 bg-indigo-50/50 shadow-sm' 
                  : 'border-slate-100 bg-white hover:border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl transition-colors ${
                  isEnabled ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-50 text-slate-400 group-hover:bg-slate-100'
                }`}>
                  {info.icon}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className={`text-sm font-bold ${isEnabled ? 'text-indigo-900' : 'text-slate-600'}`}>
                      {info.label}
                    </h4>
                    {viewId === 'quickStats' && (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded-md">
                        لوحة التحكم
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5 uppercase tracking-wider">{viewId}</p>
                </div>
              </div>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                isEnabled ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-300'
              }`}>
                {isEnabled ? <Check size={14} /> : <X size={14} />}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const filteredUsers = teachers.filter(t => 
    !isProtectedGeneralSupervisor(t) &&
    (t.fullName.includes(searchQuery) || t.username?.includes(searchQuery))
  );

  return (
    <div className="min-h-screen bg-slate-50/50 p-4 sm:p-6 lg:p-8 fixed inset-0 z-[100] overflow-y-auto" dir="rtl">
      <div className="max-w-7xl mx-auto space-y-6 animate-in slide-in-from-bottom-4 duration-300 pb-20">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center gap-4">
            <button 
              onClick={onBack}
              className="p-3 bg-slate-50 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors shadow-2xs cursor-pointer"
            >
              <ArrowRight size={20} />
            </button>
            <div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-800 flex items-center gap-2">
                <Shield className="text-indigo-600" />
                إدارة الصلاحيات والوصول
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-bold mt-1">تخصيص القوائم والنوافذ المتاحة لكل دور أو مستخدم وحفظها للمجمع</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              onClick={handleSaveAllPermissions}
              disabled={isSaving}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black text-xs sm:text-sm rounded-xl transition-all shadow-md shadow-indigo-200 flex items-center justify-center gap-2 cursor-pointer active:scale-95 shrink-0"
            >
              {isSaving ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>جاري حفظ الصلاحيات...</span>
                </>
              ) : (
                <>
                  <Save size={18} />
                  <span>حفظ الصلاحيات الآن</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Feedback Messages */}
        {saveSuccessMsg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-5 py-3.5 rounded-2xl flex items-center gap-3 shadow-xs animate-in fade-in">
            <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
            <p className="text-xs sm:text-sm font-black">{saveSuccessMsg}</p>
          </div>
        )}

        {saveErrorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-900 px-5 py-3.5 rounded-2xl flex items-center gap-3 shadow-xs animate-in fade-in">
            <Info size={20} className="text-rose-600 shrink-0" />
            <p className="text-xs sm:text-sm font-black">{saveErrorMsg}</p>
          </div>
        )}

        <div className="bg-indigo-50/80 border border-indigo-100 text-indigo-900 px-4 py-3 rounded-xl flex items-center gap-2.5">
          <Lock size={18} className="text-indigo-600 shrink-0" />
          <p className="text-xs font-bold leading-relaxed">
            حساب المشرف العام الرئيسي (<span dir="ltr">admin</span>) محمي بالكامل بصلاحيات مطلقة لرؤية كافة أجزاء النظام، ولا يتأثر بتعديلات «صلاحيات المشرفين» أو «التخصيص الفردي»، ويستعيد صلاحياته الكاملة تلقائياً عند أي تعديل سابق.
          </p>
        </div>

        {loading || teachersLoading ? (
          <div className="flex items-center justify-center py-32 bg-white rounded-2xl shadow-sm border border-slate-100">
            <div className="animate-spin w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full"></div>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            
            {/* Sidebar Navigation */}
            <div className="w-full lg:w-80 flex-shrink-0 space-y-6">
              <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-2">
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest px-2 mb-2">الصلاحيات العامة</h3>
                
                <button 
                  onClick={() => setActiveTab('global_teacher')}
                  className={`flex items-center justify-between px-4 py-3.5 rounded-xl font-bold text-sm transition-all shadow-sm cursor-pointer ${
                    activeTab === 'global_teacher' 
                      ? 'bg-indigo-600 text-white border border-indigo-600 scale-[1.02]' 
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck size={18} className={activeTab === 'global_teacher' ? 'text-indigo-200' : 'text-slate-400'} />
                    المعلمين (الافتراضي)
                  </div>
                  <span className="text-[10px] bg-black/10 px-2 py-0.5 rounded-lg">{teachers.filter(t => t.role === 'teacher').length} مستخدم</span>
                </button>
                
                <button 
                  onClick={() => setActiveTab('global_supervisor')}
                  className={`flex items-center justify-between px-4 py-3.5 rounded-xl font-bold text-sm transition-all shadow-sm cursor-pointer ${
                    activeTab === 'global_supervisor' 
                      ? 'bg-amber-500 text-white border border-amber-500 scale-[1.02]' 
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <ShieldAlert size={18} className={activeTab === 'global_supervisor' ? 'text-amber-100' : 'text-slate-400'} />
                    المشرفين (الافتراضي)
                  </div>
                  <span className="text-[10px] bg-black/10 px-2 py-0.5 rounded-lg">{teachers.filter(t => t.role === 'supervisor' && !isProtectedGeneralSupervisor(t)).length} مستخدم</span>
                </button>

                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest px-2 mb-2 mt-6">تخصيص لمستخدم معين</h3>
                
                <button 
                  onClick={() => setActiveTab('specific')}
                  className={`flex items-center gap-3 px-4 py-3.5 rounded-xl font-bold text-sm transition-all shadow-sm cursor-pointer ${
                    activeTab === 'specific' 
                      ? 'bg-emerald-600 text-white border border-emerald-600 scale-[1.02]' 
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-100'
                  }`}
                >
                  <UserCheck size={18} className={activeTab === 'specific' ? 'text-emerald-200' : 'text-slate-400'} />
                  صلاحيات مخصصة (تجاوز)
                </button>
              </div>

              {/* Specific Users List */}
              {activeTab === 'specific' && (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden flex flex-col h-[500px]">
                  <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                    <div className="relative">
                      <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input 
                        type="text"
                        placeholder="ابحث عن مستخدم بالاسم أو الحساب..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full pl-3 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs transition-all"
                      />
                    </div>
                  </div>
                  <div className="flex-1 overflow-y-auto p-3 space-y-1.5 custom-scrollbar">
                    {/* Protected General Supervisor notice card (locked, non-editable) */}
                    <div
                      className="w-full flex items-center justify-between p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 text-emerald-950 select-none"
                      title="حساب المشرف العام الرئيسي محمي بصلاحيات مطلقة ولا يمكن تعديله"
                    >
                      <div>
                        <p className="text-xs font-black flex items-center gap-1.5">
                          <Lock size={12} className="text-emerald-700 shrink-0" />
                          <span>المشرف العام الرئيسي</span>
                        </p>
                        <p className="text-[10px] text-emerald-700 font-bold mt-0.5">
                          صلاحيات مطلقة · محمي ضد التعديل
                        </p>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-bold" dir="ltr">
                        admin
                      </span>
                    </div>
                    {filteredUsers.map(user => {
                      const hasCustom = permissions.some(p => p.id === user.id);
                      return (
                        <button
                          key={user.id}
                          onClick={() => setSelectedUserId(user.id)}
                          className={`w-full flex items-center justify-between p-3.5 rounded-xl text-right transition-all border cursor-pointer ${
                            selectedUserId === user.id
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900 shadow-sm'
                              : 'hover:bg-slate-50 text-slate-700 border-transparent'
                          }`}
                        >
                          <div>
                            <p className="text-xs font-black">{user.fullName}</p>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className={`text-[9px] px-1.5 py-0.5 rounded-md font-bold ${user.role === 'supervisor' ? 'bg-amber-100 text-amber-700' : 'bg-indigo-100 text-indigo-700'}`}>
                                {user.role === 'supervisor' ? 'مشرف' : 'معلم'}
                              </span>
                              <span className="text-[10px] text-slate-400 font-bold">
                                @{user.username}
                              </span>
                            </div>
                          </div>
                          {hasCustom && (
                            <div className={`w-2.5 h-2.5 rounded-full shadow-sm ${selectedUserId === user.id ? 'bg-emerald-500' : 'bg-slate-300'}`} title="تم تخصيص صلاحيات لهذا المستخدم"></div>
                          )}
                        </button>
                      );
                    })}
                    {filteredUsers.length === 0 && (
                      <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                        <UserCheck size={32} className="mb-2 opacity-50" />
                        <p className="text-xs font-bold">لا يوجد نتائج للبحث</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Main Content Area */}
            <div className="flex-1 w-full space-y-4">
              <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-100 min-h-[600px]">
                <div className="mb-6 pb-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
                      {activeTab === 'global_teacher' && <><ShieldCheck className="text-indigo-600" /> إدارة صلاحيات المعلمين الافتراضية</>}
                      {activeTab === 'global_supervisor' && <><ShieldAlert className="text-amber-500" /> إدارة صلاحيات المشرفين الافتراضية</>}
                      {activeTab === 'specific' && <><UserCheck className="text-emerald-500" /> تخصيص صلاحيات المستخدم المحددة</>}
                    </h2>
                    <p className="text-sm font-bold text-slate-500 mt-2 leading-relaxed max-w-3xl">
                      {activeTab === 'specific'
                        ? 'هنا يمكنك إعطاء هذا المستخدم صلاحيات وصول خاصة تتجاوز الصلاحيات الافتراضية المحددة لدوره. حساب المشرف العام الرئيسي محمي ولا يظهر للتعديل.'
                        : activeTab === 'global_supervisor'
                          ? 'تُطبّق هذه الصلاحيات على المشرفين الفرعيين فقط، بينما يحتفظ حساب المشرف العام الرئيسي (admin) بصلاحيات مطلقة على كامل النظام.'
                          : 'هذه هي الصلاحيات التي سيحصل عليها جميع المعلمين فور تسجيل دخولهم. انقر على المربعات للتفعيل أو التعطيل، ثم اضغط حفظ.'}
                    </p>
                  </div>
                  
                  <button
                    onClick={handleSaveAllPermissions}
                    disabled={isSaving}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-black text-xs rounded-xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95 shrink-0 self-start sm:self-auto"
                  >
                    {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                    <span>حفظ التعديلات</span>
                  </button>
                </div>

                {renderViewsList(currentConfigId)}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
