import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crown,
  LogOut,
  PlusCircle,
  Settings2,
  Sparkles,
} from 'lucide-react';
import { VIEWS_INFO } from '../../config/navigation';
import { SidebarCategory } from '../../types';
import { BaraaLogo } from '../../components/BrandComponents';
import { NavItem } from '../../AppComponents';
import { ActiveUser, AppViewId } from '../types';

export interface AppSidebarProps {
  siteName: string;
  siteLogo: string;
  activeUser: ActiveUser | null;
  daysRemaining?: number;
  currentView: AppViewId;
  setCurrentView: (view: AppViewId) => void;
  sidebarCategories: SidebarCategory[];
  saveSidebarCategories: (cats: SidebarCategory[]) => void;
  activeSidebarCategory: string | null;
  setActiveSidebarCategory: (id: string | null) => void;
  setEditingSidebarCategory: (cat: SidebarCategory | null) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;
  isSidebarCollapsed: boolean;
  toggleSidebar: () => void;
  isViewAllowed: (viewId: string) => boolean;
  onReplayReleaseTour?: () => void;
  onLogout: () => void;
}

export function AppSidebar({
  siteName,
  siteLogo,
  activeUser,
  daysRemaining,
  currentView,
  setCurrentView,
  sidebarCategories,
  saveSidebarCategories,
  activeSidebarCategory,
  setActiveSidebarCategory,
  setEditingSidebarCategory,
  isMobileMenuOpen,
  setIsMobileMenuOpen,
  isSidebarCollapsed,
  toggleSidebar,
  isViewAllowed,
  onReplayReleaseTour,
  onLogout,
}: AppSidebarProps) {
  const complexPlan =
    typeof localStorage !== 'undefined' ? localStorage.getItem('sms_complex_plan') : null;

  return (
    <>
      {/* Mobile Overlay */}
      <div
        className={`fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300 ${
          isMobileMenuOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsMobileMenuOpen(false)}
      />

      {/* Sidebar */}
      <aside
        className={`fixed right-0 top-0 h-full border-l border-slate-200 bg-white px-3.5 pb-3.5 pt-[calc(0.875rem+env(safe-area-inset-top,0px))] shadow-sm z-50 flex flex-col justify-between overflow-y-auto custom-scrollbar transition-all duration-300 lg:translate-x-0 ${
          isSidebarCollapsed ? 'lg:w-20' : 'lg:w-64'
        } ${isMobileMenuOpen ? 'translate-x-0 w-64' : 'translate-x-full'}`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Header & Logo with Collapse Toggle */}
          {isSidebarCollapsed && !isMobileMenuOpen ? (
            <div className="mb-4 flex flex-col items-center gap-2 px-1 py-1 border-b border-slate-200/80 pb-3 shrink-0">
              <div
                className="w-10 h-10 bg-indigo-50/80 border border-slate-200/80 rounded-xl flex items-center justify-center shrink-0 shadow-2xs"
                title={siteName}
              >
                {siteLogo ? (
                  <img src={siteLogo} alt="Logo" className="w-8 h-8 shrink-0 object-contain" />
                ) : (
                  <BaraaLogo className="w-8 h-8 shrink-0" />
                )}
              </div>
              <button
                onClick={toggleSidebar}
                className="hidden lg:flex p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-indigo-600 transition-all cursor-pointer shrink-0"
                title="توسيع القائمة"
              >
                <ChevronLeft size={18} />
              </button>
            </div>
          ) : (
            <div className="mb-4 flex items-center justify-between gap-2 px-1 py-1 border-b border-slate-200/80 pb-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-10 h-10 bg-indigo-50/80 border border-slate-200/80 rounded-xl flex items-center justify-center shrink-0 shadow-2xs">
                  {siteLogo ? (
                    <img src={siteLogo} alt="Logo" className="w-8 h-8 shrink-0 object-contain" />
                  ) : (
                    <BaraaLogo className="w-8 h-8 shrink-0" />
                  )}
                </div>
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-[11px] font-bold text-brand-gold leading-tight">مجمع حلقات</span>
                  <span
                    className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug line-clamp-2 break-words"
                    title={siteName}
                  >
                    {siteName}
                  </span>
                </div>
              </div>

              <button
                onClick={toggleSidebar}
                className="hidden lg:flex p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-700 transition-all cursor-pointer shrink-0"
                title="طَي القائمة"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}

          <nav className="space-y-3 pb-4 overflow-y-auto custom-scrollbar flex-1">
            {sidebarCategories.map((cat) => {
              const isExpanded = activeSidebarCategory === cat.id;
              const visibleViews = cat.views.filter((viewId) => isViewAllowed(viewId));
              if (visibleViews.length === 0) return null;

              return (
                <div key={cat.id} className="space-y-1">
                  {!isSidebarCollapsed || isMobileMenuOpen ? (
                    <div
                      className="group flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-slate-100 rounded-lg transition-colors"
                      onClick={() => setActiveSidebarCategory(isExpanded ? null : cat.id)}
                    >
                      <span className="text-xs font-black text-slate-500 uppercase tracking-wider truncate">
                        {cat.name}
                      </span>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingSidebarCategory(cat);
                          }}
                          className="p-1 hover:bg-slate-200 rounded text-slate-400 hover:text-indigo-600 transition-colors"
                          title="تعديل القائمة"
                        >
                          <Settings2 size={14} />
                        </button>
                        {isExpanded ? (
                          <ChevronUp size={16} className="text-slate-400" />
                        ) : (
                          <ChevronDown size={16} className="text-slate-400" />
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="w-full my-1.5 border-t border-slate-100" />
                  )}

                  <AnimatePresence initial={false}>
                    {(isExpanded || (isSidebarCollapsed && !isMobileMenuOpen)) && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden space-y-1"
                      >
                        {visibleViews.map((viewId) => {
                          const info = VIEWS_INFO[viewId];
                          if (!info) return null;
                          return (
                            <NavItem
                              key={viewId}
                              dataTour={`sidebar-nav-${viewId}`}
                              icon={info.icon}
                              label={info.label}
                              active={currentView === viewId}
                              collapsed={isSidebarCollapsed && !isMobileMenuOpen}
                              onClick={() => {
                                setCurrentView(viewId as AppViewId);
                                setIsMobileMenuOpen(false);
                              }}
                            />
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}

            {(!isSidebarCollapsed || isMobileMenuOpen) && (
              <button
                onClick={() => {
                  const newCat = {
                    id: `cat_${Date.now().toString(36)}_${
                      typeof crypto !== 'undefined' && crypto.randomUUID
                        ? crypto.randomUUID().split('-')[0]
                        : Math.random().toString(36).substring(2, 9)
                    }`,
                    name: 'تصنيف جديد',
                    views: [],
                  };
                  saveSidebarCategories([...sidebarCategories, newCat]);
                  setEditingSidebarCategory(newCat);
                }}
                className="flex w-full items-center justify-center gap-2 px-3 py-2.5 mt-3 text-xs font-bold text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors border border-dashed border-slate-200"
              >
                <PlusCircle size={16} />
                إضافة تصنيف
              </button>
            )}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="mt-auto pt-3 border-t border-slate-200/80 shrink-0">
          {isSidebarCollapsed && !isMobileMenuOpen ? (
            <div className="flex flex-col items-center gap-2">
              {onReplayReleaseTour && (
                <button
                  type="button"
                  data-testid="sidebar-replay-tour-btn"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onReplayReleaseTour();
                  }}
                  className="w-10 h-10 p-2 flex items-center justify-center text-[#9E7634] hover:text-[#064E3B] bg-amber-50/80 hover:bg-amber-100/80 rounded-xl border border-[#C5A46D]/40 transition-all cursor-pointer"
                  title="إعادة عرض جولة تحبير"
                >
                  <Sparkles size={17} />
                </button>
              )}
              <div
                className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0 border border-indigo-200/60 text-sm shadow-2xs cursor-default"
                title={`${activeUser?.fullName || 'المستخدم'} (${
                  activeUser?.role === 'supervisor' ? 'المشرف العام' : 'معلم'
                })`}
              >
                {(activeUser?.fullName || 'م').charAt(0)}
              </div>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onLogout();
                }}
                className="w-10 h-10 p-2 flex items-center justify-center text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-xl border border-rose-100 transition-all cursor-pointer"
                title="تسجيل الخروج"
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <>
              {onReplayReleaseTour && (
                <button
                  type="button"
                  data-testid="sidebar-replay-tour-btn"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onReplayReleaseTour();
                  }}
                  className="mb-2 w-full px-2.5 py-2 bg-amber-50/70 hover:bg-amber-50 border border-[#C5A46D]/40 hover:border-[#C5A46D]/70 rounded-xl text-xs font-semibold text-slate-800 flex items-center justify-between gap-2 transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Sparkles size={14} className="text-[#B68B42] shrink-0" />
                    <span className="truncate">إعادة عرض جولة تحبير</span>
                  </span>
                  <ChevronLeft size={14} className="text-[#9E7634] shrink-0" />
                </button>
              )}

              <div className="mb-2 px-2.5 py-1.5 bg-slate-50/90 border border-slate-200/80 rounded-xl text-[10px] flex items-center justify-between text-slate-600">
                <span className="font-bold flex items-center gap-1">
                  <Crown size={12} className="text-amber-500 shrink-0" />
                  <span className="text-slate-800">
                    {complexPlan === 'basic'
                      ? 'الباقة الأساسية'
                      : complexPlan === 'pro'
                        ? 'الباقة المتقدمة ⭐'
                        : 'الباقة الشاملة VIP'}
                  </span>
                </span>
                <span className="font-black text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">
                  {daysRemaining !== undefined
                    ? daysRemaining > 0
                      ? `متبقي ${daysRemaining} يوم`
                      : 'منتهي'
                    : 'مفعل'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200/80 rounded-xl p-2 transition-all">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0 border border-indigo-200/60 text-xs shadow-2xs">
                    {(activeUser?.fullName || 'م').charAt(0)}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span
                      className="text-xs font-bold text-slate-800 truncate max-w-[110px]"
                      dir="rtl"
                      title={activeUser?.fullName}
                    >
                      {activeUser?.fullName || 'المستخدم'}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-500">
                      {activeUser?.role === 'supervisor' ? 'المشرف العام' : 'معلم مخصص'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    onLogout();
                  }}
                  className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-all cursor-pointer shrink-0"
                  title="تسجيل الخروج"
                >
                  <LogOut size={16} />
                </button>
              </div>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
