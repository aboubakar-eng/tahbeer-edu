import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Activity,
  BookOpen,
  Calendar,
  Compass,
  FileText,
  LayoutDashboard,
  Library,
  Settings,
  Target,
  UserPlus,
  Users,
} from 'lucide-react';
import { DEFAULT_CATEGORIES, VIEWS_INFO } from '../../config/navigation';
import { Circle, SidebarCategory } from '../../types';
import { isProtectedGeneralSupervisor } from '../../utils/adminPermissionsGuard';
import { ActiveUser, AppViewId, CircleActiveTab, CircleMobileItem, MobileNavViewItem } from '../types';

export interface UseAppNavigationOptions {
  activeUser: ActiveUser | null;
  permissions: Array<{ id: string; views: string[] }> | undefined;
  hasFeature: (feature: any) => boolean;
  selectedCircle: Circle | null;
  setSelectedCircle: (circle: Circle | null) => void;
  circleActiveTab: CircleActiveTab;
  setCircleActiveTab: (tab: CircleActiveTab) => void;
  isManageCircleModalOpen: boolean;
  setIsManageCircleModalOpen: (open: boolean) => void;
  onOpenAddStudent: (circleId?: string) => void;
  onViewChanged?: () => void;
  canLeaveView?: (fromView: AppViewId, toView: AppViewId) => boolean;
}

export function useAppNavigation({
  activeUser,
  permissions,
  hasFeature,
  selectedCircle,
  setSelectedCircle,
  circleActiveTab,
  setCircleActiveTab,
  isManageCircleModalOpen,
  setIsManageCircleModalOpen,
  onOpenAddStudent,
  onViewChanged,
  canLeaveView,
}: UseAppNavigationOptions) {
  const [currentView, setCurrentViewRaw] = useState<AppViewId>('dashboard');
  const currentViewRef = useRef<AppViewId>(currentView);
  currentViewRef.current = currentView;

  const canLeaveViewRef = useRef(canLeaveView);
  canLeaveViewRef.current = canLeaveView;

  const setCurrentView = useCallback((nextView: AppViewId) => {
    const prevView = currentViewRef.current;
    if (
      prevView !== nextView &&
      canLeaveViewRef.current &&
      !canLeaveViewRef.current(prevView, nextView)
    ) {
      return;
    }
    setCurrentViewRaw(nextView);
  }, []);

  const forceSetCurrentView = useCallback((nextView: AppViewId) => {
    setCurrentViewRaw(nextView);
  }, []);

  const [sidebarCategories, setSidebarCategories] = useState<SidebarCategory[]>(() => {
    const saved = localStorage.getItem('sms_sidebar_categories');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        let modified = false;
        const hasPenalties = parsed.some((cat: any) => cat.views.includes('penalties'));
        if (!hasPenalties) {
          const teachersCat = parsed.find((cat: any) => cat.id === 'cat_teachers');
          if (teachersCat && !teachersCat.views.includes('penalties')) {
            teachersCat.views.push('penalties');
            modified = true;
          }
        }
        const hasFees = parsed.some((cat: any) => cat.views.includes('fees'));
        if (!hasFees) {
          const teachersCat = parsed.find((cat: any) => cat.id === 'cat_teachers');
          if (teachersCat && !teachersCat.views.includes('fees')) {
            teachersCat.views.push('fees');
            modified = true;
          }
        }
        const hasPrograms = parsed.some((cat: any) => cat.views.includes('programs'));
        if (!hasPrograms) {
          const mainCat = parsed.find((cat: any) => cat.id === 'cat_main');
          if (mainCat && !mainCat.views.includes('programs')) {
            mainCat.views.push('programs');
            modified = true;
          }
        }
        const hasCycles = parsed.some((cat: any) => cat.views.includes('cycles'));
        if (!hasCycles) {
          const teachersCat = parsed.find((cat: any) => cat.id === 'cat_teachers');
          if (teachersCat && !teachersCat.views.includes('cycles')) {
            const archiveIdx = teachersCat.views.indexOf('archives');
            if (archiveIdx >= 0) {
              teachersCat.views.splice(archiveIdx, 0, 'cycles');
            } else {
              teachersCat.views.push('cycles');
            }
            modified = true;
          }
        }
        const hasCurriculumSetup = parsed.some((cat: any) =>
          cat.views.includes('curriculumSetup'),
        );
        if (!hasCurriculumSetup) {
          const studentsCat = parsed.find((cat: any) => cat.id === 'cat_students');
          if (studentsCat && !studentsCat.views.includes('curriculumSetup')) {
            const trackIdx = studentsCat.views.indexOf('studentTracking');
            if (trackIdx >= 0) {
              studentsCat.views.splice(trackIdx + 1, 0, 'curriculumSetup');
            } else {
              studentsCat.views.push('curriculumSetup');
            }
            modified = true;
          }
        }
        const hasStudentSheets = parsed.some((cat: any) =>
          cat.views.includes('studentSheets'),
        );
        if (!hasStudentSheets) {
          const studentsCat = parsed.find((cat: any) => cat.id === 'cat_students');
          if (studentsCat && !studentsCat.views.includes('studentSheets')) {
            const trackIdx = studentsCat.views.indexOf('studentTracking');
            if (trackIdx >= 0) {
              studentsCat.views.splice(trackIdx + 1, 0, 'studentSheets');
            } else {
              studentsCat.views.push('studentSheets');
            }
            modified = true;
          }
        }
        const hasStudentMushaf = parsed.some((cat: any) =>
          cat.views.includes('studentMushaf'),
        );
        if (!hasStudentMushaf) {
          const targetCat =
            parsed.find((cat: any) => cat.id === 'cat_students') ||
            parsed.find((cat: any) => Array.isArray(cat.views) && cat.views.includes('studentTracking')) ||
            parsed[0];
          if (targetCat && !targetCat.views.includes('studentMushaf')) {
            const trackIdx = targetCat.views.indexOf('studentTracking');
            if (trackIdx >= 0) {
              targetCat.views.splice(trackIdx + 1, 0, 'studentMushaf');
            } else {
              targetCat.views.push('studentMushaf');
            }
            modified = true;
          }
        }
        const hasSupervisorFollowup = parsed.some((cat: any) =>
          cat.views.includes('supervisorFollowup'),
        );
        if (!hasSupervisorFollowup) {
          const mainCat = parsed.find((cat: any) => cat.id === 'cat_main') || parsed[0];
          if (mainCat && !mainCat.views.includes('supervisorFollowup')) {
            const dashIdx = mainCat.views.indexOf('dashboard');
            if (dashIdx >= 0) {
              mainCat.views.splice(dashIdx + 1, 0, 'supervisorFollowup');
            } else {
              mainCat.views.unshift('supervisorFollowup');
            }
            modified = true;
          }
        }
        if (modified) {
          localStorage.setItem('sms_sidebar_categories', JSON.stringify(parsed));
        }
        return parsed;
      } catch (e) {}
    }
    return DEFAULT_CATEGORIES;
  });

  const [activeSidebarCategory, setActiveSidebarCategory] = useState<string | null>('cat_main');
  const [editingSidebarCategory, setEditingSidebarCategory] = useState<SidebarCategory | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(
    () => localStorage.getItem('sms_sidebar_collapsed') === 'true',
  );
  const [liteMode, setLiteMode] = useState(() => localStorage.getItem('sms_lite_mode') === 'true');

  useEffect(() => {
    if (liteMode) {
      document.body.classList.add('lite-mode');
    } else {
      document.body.classList.remove('lite-mode');
    }
  }, [liteMode]);

  const toggleLiteMode = () => {
    setLiteMode((prev) => {
      const next = !prev;
      localStorage.setItem('sms_lite_mode', String(next));
      return next;
    });
  };

  const toggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sms_sidebar_collapsed', String(next));
      return next;
    });
  };

  const saveSidebarCategories = (cats: SidebarCategory[]) => {
    setSidebarCategories(cats);
    localStorage.setItem('sms_sidebar_categories', JSON.stringify(cats));
  };

  const isViewAllowed = useCallback(
    (viewId: string): boolean => {
      if (viewId === 'challenges' && !hasFeature('groupChallenges')) return false;
      if (viewId === 'communications' && !hasFeature('whatsappGateway')) return false;
      if ((viewId === 'expenses' || viewId === 'fees') && !hasFeature('expensesManagement')) return false;
      if (viewId === 'circleTracks' && !hasFeature('smartTracking')) return false;
      if (viewId === 'digitalReports' && !hasFeature('advancedReports')) return false;

      const mappedViewId =
        viewId === 'studentTrackingDetail' ||
        viewId === 'curriculumSetup' ||
        viewId === 'studentSheets' ||
        viewId === 'studentMushaf'
          ? 'studentTracking'
          : viewId;

      if (isProtectedGeneralSupervisor(activeUser)) return true;

      const specificPerms = permissions?.find((p) => p.id === activeUser?.id);
      if (specificPerms) {
        return specificPerms.views.includes(mappedViewId);
      }

      if (activeUser?.role === 'supervisor') {
        const supPerms = permissions?.find((p) => p.id === 'global_supervisor');
        if (supPerms) {
          if (mappedViewId === 'supervisorFollowup') {
            return (
              supPerms.views.includes('supervisorFollowup') ||
              supPerms.views.includes('statistics')
            );
          }
          return supPerms.views.includes(mappedViewId);
        }
      } else if (activeUser?.role === 'teacher') {
        const teacherPerms = permissions?.find((p) => p.id === 'global_teacher');
        if (teacherPerms) return teacherPerms.views.includes(mappedViewId);
      }

      if (mappedViewId === 'quickStats') return true;
      const info = VIEWS_INFO[mappedViewId];
      if (!info) return false;
      return !info.teacherAllowed ? activeUser?.role !== 'teacher' : true;
    },
    [activeUser, permissions, hasFeature],
  );

  useEffect(() => {
    if (activeUser && currentView !== 'dashboard' && !isViewAllowed(currentView)) {
      setCurrentViewRaw('dashboard');
    }
    onViewChanged?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView, activeUser, permissions]);

  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsMobileMoreOpen(false);
  }, [activeUser?.id, activeUser?.username]);

  useEffect(() => {
    if (!isViewAllowed('attendance') && circleActiveTab === 'attendance') {
      setCircleActiveTab('students');
    }
  }, [permissions, activeUser, circleActiveTab, isViewAllowed, setCircleActiveTab]);

  // Scalable Mobile Navigation list
  const allowedMobileViews: MobileNavViewItem[] = Object.entries(VIEWS_INFO)
    .filter(([viewId]) => isViewAllowed(viewId) && viewId !== 'quickStats')
    .sort((a, b) => (a[1].mobilePriority ?? 999) - (b[1].mobilePriority ?? 999))
    .map(([viewId, info]) => ({
      id: viewId,
      ...info,
    }));

  const primaryMobileViews =
    allowedMobileViews.length <= 5 ? allowedMobileViews : allowedMobileViews.slice(0, 4);

  const overflowMobileViews = allowedMobileViews.length <= 5 ? [] : allowedMobileViews.slice(4);

  const isCurrentViewInOverflow = overflowMobileViews.some((v) => v.id === currentView);

  // Inside-circle mobile nav items
  const allCircleMobileItems: CircleMobileItem[] = [];

  const navigateToCircleTab = (tab: CircleActiveTab) => {
    const prevView = currentViewRef.current;
    if (
      prevView !== 'dashboard' &&
      canLeaveViewRef.current &&
      !canLeaveViewRef.current(prevView, 'dashboard')
    ) {
      setIsMobileMoreOpen(false);
      return;
    }
    setCurrentViewRaw('dashboard');
    setCircleActiveTab(tab);
    setIsMobileMoreOpen(false);
  };

  if (selectedCircle) {
    if (isViewAllowed('students')) {
      allCircleMobileItems.push({
        id: 'c_students',
        label: 'سجل الطلاب',
        shortLabel: 'الطلاب',
        icon: React.createElement(Users, { size: 20 }),
        active: currentView === 'dashboard' && circleActiveTab === 'students',
        onClick: () => navigateToCircleTab('students'),
      });
    }

    if (isViewAllowed('attendance')) {
      allCircleMobileItems.push({
        id: 'c_attendance',
        label: 'تحضير الحلقة',
        shortLabel: 'التحضير',
        icon: React.createElement(Calendar, { size: 20 }),
        active: currentView === 'dashboard' && circleActiveTab === 'attendance',
        onClick: () => navigateToCircleTab('attendance'),
      });
    }

    if (isViewAllowed('studentTracking')) {
      allCircleMobileItems.push({
        id: 'c_tracking',
        label: 'متابعة الطلبة',
        shortLabel: 'المتابعة',
        icon: React.createElement(Activity, { size: 20 }),
        active: currentView === 'dashboard' && circleActiveTab === 'tracking',
        onClick: () => navigateToCircleTab('tracking'),
      });
    }

    if (isViewAllowed('studentMushaf')) {
      allCircleMobileItems.push({
        id: 'c_student_mushaf',
        label: 'مصحف الطالب',
        shortLabel: 'مصحف الطالب',
        icon: React.createElement(BookOpen, { size: 20 }),
        active: currentView === 'studentMushaf',
        onClick: () => {
          setCurrentView('studentMushaf');
          setIsMobileMoreOpen(false);
        },
      });
    }

    if (isViewAllowed('studentSheets')) {
      allCircleMobileItems.push({
        id: 'c_student_sheets',
        label: 'كشوف الطلاب',
        shortLabel: 'كشوف الطلاب',
        icon: React.createElement(FileText, { size: 20 }),
        active: currentView === 'studentSheets',
        onClick: () => {
          setCurrentView('studentSheets');
          setIsMobileMoreOpen(false);
        },
      });
    }

    if (isViewAllowed('circleTracks')) {
      allCircleMobileItems.push({
        id: 'c_tracks',
        label: 'مسارات الأهداف',
        shortLabel: 'مسارات الأهداف',
        icon: React.createElement(Target, { size: 20 }),
        active: currentView === 'dashboard' && circleActiveTab === 'tracks',
        onClick: () => navigateToCircleTab('tracks'),
      });
    }

    if (isViewAllowed('students')) {
      allCircleMobileItems.push({
        id: 'c_schedules',
        label: 'جداول الطلاب',
        shortLabel: 'جداول الطلاب',
        icon: React.createElement(Library, { size: 20 }),
        active: currentView === 'dashboard' && circleActiveTab === 'schedules',
        onClick: () => navigateToCircleTab('schedules'),
      });
    }

    if (isViewAllowed('curriculumSetup')) {
      allCircleMobileItems.push({
        id: 'c_curriculum_setup',
        label: 'إعداد المقررات',
        shortLabel: 'إعداد المقررات',
        icon: React.createElement(Compass, { size: 20 }),
        active: currentView === 'curriculumSetup',
        onClick: () => {
          setCurrentView('curriculumSetup');
          setIsMobileMoreOpen(false);
        },
      });
    }

    if (activeUser?.role !== 'teacher' && isViewAllowed('students')) {
      allCircleMobileItems.push({
        id: 'c_add_student',
        label: 'إضافة طالب للحلقة',
        shortLabel: 'إضافة طالب',
        icon: React.createElement(UserPlus, { size: 20 }),
        active: false,
        onClick: () => {
          onOpenAddStudent(selectedCircle.id);
          setIsMobileMoreOpen(false);
        },
      });
    }

    if (activeUser?.role !== 'teacher' && isViewAllowed('settings')) {
      allCircleMobileItems.push({
        id: 'c_manage_circle',
        label: 'إدارة وتعديل الحلقة',
        shortLabel: 'إدارة الحلقة',
        icon: React.createElement(Settings, { size: 20 }),
        active: isManageCircleModalOpen,
        onClick: () => {
          setIsManageCircleModalOpen(true);
          setIsMobileMoreOpen(false);
        },
      });
    }

    if (isViewAllowed('dashboard')) {
      allCircleMobileItems.push({
        id: 'c_exit_dashboard',
        label: 'الرئيسية (قائمة الحلقات)',
        shortLabel: 'الرئيسية',
        icon: React.createElement(LayoutDashboard, { size: 20 }),
        active: false,
        onClick: () => {
          const prevView = currentViewRef.current;
          if (
            prevView !== 'dashboard' &&
            canLeaveViewRef.current &&
            !canLeaveViewRef.current(prevView, 'dashboard')
          ) {
            setIsMobileMoreOpen(false);
            return;
          }
          setSelectedCircle(null);
          setCurrentViewRaw('dashboard');
          setIsMobileMoreOpen(false);
        },
      });
    }

    allowedMobileViews
      .filter(
        (v) =>
          ![
            'students',
            'attendance',
            'studentTracking',
            'studentMushaf',
            'studentSheets',
            'curriculumSetup',
            'circleTracks',
            'dashboard',
          ].includes(v.id),
      )
      .forEach((item) => {
        allCircleMobileItems.push({
          id: `c_extra_${item.id}`,
          label: item.label,
          shortLabel: item.shortLabel || item.label,
          icon: item.icon,
          active: currentView === item.id,
          onClick: () => {
            setCurrentView(item.id as AppViewId);
            setIsMobileMoreOpen(false);
          },
        });
      });
  }

  const primaryCircleViews =
    allCircleMobileItems.length <= 5 ? allCircleMobileItems : allCircleMobileItems.slice(0, 4);

  const overflowCircleViews = allCircleMobileItems.length <= 5 ? [] : allCircleMobileItems.slice(4);

  const isCurrentCircleViewInOverflow = overflowCircleViews.some((v) => v.active);
  const activeCircleOverflowItem = overflowCircleViews.find((v) => v.active);

  return {
    currentView,
    setCurrentView,
    forceSetCurrentView,
    sidebarCategories,
    saveSidebarCategories,
    activeSidebarCategory,
    setActiveSidebarCategory,
    editingSidebarCategory,
    setEditingSidebarCategory,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    isMobileMoreOpen,
    setIsMobileMoreOpen,
    isSidebarCollapsed,
    toggleSidebar,
    liteMode,
    toggleLiteMode,
    isViewAllowed,
    primaryMobileViews,
    overflowMobileViews,
    isCurrentViewInOverflow,
    primaryCircleViews,
    overflowCircleViews,
    isCurrentCircleViewInOverflow,
    activeCircleOverflowItem,
  };
}
