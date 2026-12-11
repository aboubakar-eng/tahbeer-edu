import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MoreHorizontal, X } from 'lucide-react';
import { VIEWS_INFO } from '../../config/navigation';
import { Circle } from '../../types';
import { MobileNavItem } from '../../AppComponents';
import { AppViewId, CircleMobileItem, MobileNavViewItem } from '../types';

export interface AppMobileNavProps {
  selectedCircle: Circle | null;
  currentView: AppViewId;
  setCurrentView: (view: AppViewId) => void;
  isMobileMoreOpen: boolean;
  setIsMobileMoreOpen: React.Dispatch<React.SetStateAction<boolean>>;
  primaryMobileViews: MobileNavViewItem[];
  overflowMobileViews: MobileNavViewItem[];
  isCurrentViewInOverflow: boolean;
  primaryCircleViews: CircleMobileItem[];
  overflowCircleViews: CircleMobileItem[];
  isCurrentCircleViewInOverflow: boolean;
  activeCircleOverflowItem?: CircleMobileItem;
}

export function AppMobileNav({
  selectedCircle,
  currentView,
  setCurrentView,
  isMobileMoreOpen,
  setIsMobileMoreOpen,
  primaryMobileViews,
  overflowMobileViews,
  isCurrentViewInOverflow,
  primaryCircleViews,
  overflowCircleViews,
  isCurrentCircleViewInOverflow,
  activeCircleOverflowItem,
}: AppMobileNavProps) {
  return (
    <>
      <nav
        style={{ transform: 'translate3d(0, 0, 0)' }}
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 border-t border-slate-200 backdrop-blur-lg lg:hidden shadow-[0_-8px_30px_rgba(0,0,0,0.06)] select-none pb-safe pointer-events-auto"
      >
        <div className="relative w-full py-2">
          {selectedCircle ? (
            <div className="flex items-center justify-around w-full px-1">
              {primaryCircleViews.map((item) => (
                <MobileNavItem
                  key={item.id}
                  icon={item.icon}
                  label={item.shortLabel || item.label}
                  active={item.active}
                  onClick={item.onClick}
                />
              ))}

              {overflowCircleViews.length > 0 && (
                <button
                  onClick={() => setIsMobileMoreOpen((prev) => !prev)}
                  className={`flex flex-col items-center justify-center gap-1 p-1.5 transition-all shrink-0 active:scale-95 cursor-pointer ${
                    isCurrentCircleViewInOverflow || isMobileMoreOpen
                      ? 'text-indigo-600 font-bold'
                      : 'text-slate-500 hover:text-slate-700 font-medium'
                  }`}
                >
                  <div
                    className={`p-2 rounded-xl transition-all ${
                      isCurrentCircleViewInOverflow || isMobileMoreOpen
                        ? 'bg-indigo-50 text-indigo-600 border border-indigo-100/80 shadow-2xs'
                        : 'bg-slate-50 border border-transparent hover:bg-slate-100'
                    }`}
                  >
                    <MoreHorizontal size={20} />
                  </div>
                  <span className="text-[10px] whitespace-nowrap leading-tight">
                    {isCurrentCircleViewInOverflow && activeCircleOverflowItem
                      ? activeCircleOverflowItem.shortLabel || activeCircleOverflowItem.label
                      : 'المزيد'}
                  </span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-around w-full px-1">
              {primaryMobileViews.map((item) => (
                <MobileNavItem
                  key={item.id}
                  dataTour={`mobile-nav-${item.id}`}
                  icon={item.icon}
                  label={item.shortLabel || item.label}
                  active={currentView === item.id}
                  onClick={() => {
                    setCurrentView(item.id as AppViewId);
                    setIsMobileMoreOpen(false);
                  }}
                />
              ))}

              {overflowMobileViews.length > 0 && (
                <button
                  type="button"
                  data-tour="mobile-nav-more"
                  onClick={() => setIsMobileMoreOpen((prev) => !prev)}
                  className={`flex flex-col items-center justify-center gap-1 p-1.5 transition-all shrink-0 active:scale-95 cursor-pointer ${
                    isCurrentViewInOverflow || isMobileMoreOpen
                      ? 'text-indigo-600 font-bold'
                      : 'text-slate-500 hover:text-slate-700 font-medium'
                  }`}
                >
                  <div
                    className={`p-2 rounded-xl transition-all ${
                      isCurrentViewInOverflow || isMobileMoreOpen
                        ? 'bg-indigo-50 text-indigo-600 border border-indigo-100/80 shadow-2xs'
                        : 'bg-slate-50 border border-transparent hover:bg-slate-100'
                    }`}
                  >
                    <MoreHorizontal size={20} />
                  </div>
                  <span className="text-[10px] whitespace-nowrap leading-tight">
                    {isCurrentViewInOverflow
                      ? VIEWS_INFO[currentView]?.shortLabel || 'المزيد'
                      : 'المزيد'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </nav>

      {/* Mobile "المزيد" Bottom Sheet */}
      <AnimatePresence>
        {isMobileMoreOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMoreOpen(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-xs"
            />

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="absolute bottom-0 inset-x-0 bg-white rounded-t-3xl shadow-2xl border-t border-slate-200/80 p-5 max-h-[80vh] flex flex-col pb-safe select-none"
            >
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-4" />
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                    <MoreHorizontal size={18} />
                  </div>
                  <h3 className="font-extrabold text-sm text-slate-800">
                    {selectedCircle ? `خيارات حلقة ${selectedCircle.name}` : 'باقي القوائم والخيارات'}
                  </h3>
                </div>
                <button
                  onClick={() => setIsMobileMoreOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-4 gap-3 overflow-y-auto py-1 max-h-[55vh]">
                {selectedCircle
                  ? overflowCircleViews.map((item) => {
                      const isActive = item.active;
                      return (
                        <button
                          key={item.id}
                          onClick={item.onClick}
                          className={`flex flex-col items-center justify-center p-3 rounded-2xl transition-all cursor-pointer text-center gap-1.5 ${
                            isActive
                              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                              : 'bg-slate-50 hover:bg-indigo-50/50 text-slate-700 hover:text-indigo-600 border border-slate-100'
                          }`}
                        >
                          <div
                            className={`p-2 rounded-xl ${
                              isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-white text-indigo-600 shadow-2xs'
                            }`}
                          >
                            {item.icon}
                          </div>
                          <span className="text-[11px] font-bold leading-tight break-words line-clamp-2">
                            {item.shortLabel || item.label}
                          </span>
                        </button>
                      );
                    })
                  : overflowMobileViews.map((item) => {
                      const isActive = currentView === item.id;
                      return (
                        <button
                          type="button"
                          key={item.id}
                          data-tour={`mobile-more-${item.id}`}
                          onClick={() => {
                            setCurrentView(item.id as AppViewId);
                            setIsMobileMoreOpen(false);
                          }}
                          className={`flex flex-col items-center justify-center p-3 rounded-2xl transition-all cursor-pointer text-center gap-1.5 ${
                            isActive
                              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                              : 'bg-slate-50 hover:bg-indigo-50/50 text-slate-700 hover:text-indigo-600 border border-slate-100'
                          }`}
                        >
                          <div
                            className={`p-2 rounded-xl ${
                              isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-white text-indigo-600 shadow-2xs'
                            }`}
                          >
                            {item.icon}
                          </div>
                          <span className="text-[11px] font-bold leading-tight break-words line-clamp-2">
                            {item.shortLabel || item.label}
                          </span>
                        </button>
                      );
                    })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
