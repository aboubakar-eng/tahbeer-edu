
import React from 'react';
import { SidebarCategory } from '../types';
import {
  Users,
  LayoutDashboard,
  Settings,
  AlertCircle,
  Calendar,
  Clock,
  UserCheck,
  Activity,
  Archive,
  MessageSquare,
  User,
  ArrowRightLeft,
  Timer,
  Banknote,
  Target,
  BarChart,
  Trophy,
  Trash2,
  TrendingUp,
  Compass,
} from 'lucide-react';

export const DEFAULT_CATEGORIES: SidebarCategory[] = [
  {
    id: "cat_main",
    name: "الأساسية",
    views: ["dashboard", "communications", "profile", "programs"],
  },
  {
    id: "cat_students",
    name: "الطلاب والمتابعة",
    views: [
      "students",
      "studentTracking",
      "curriculumSetup",
      "circleTracks",
      "manualTracking",
      "challenges",
      "attendance",
      "absences",
    ],
  },
  {
    id: "cat_teachers",
    name: "المعلمون والإدارة",
    views: [
      "teachers",
      "teacherAttendance",
      "cycles",
      "archives",
      "statistics",
      "dataCorrection",
      "penalties",
      "fees",
      "expenses",
      "settings",
      "recycleBin",
    ],
  },
];

export interface ViewInfo {
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  teacherAllowed: boolean;
  mobilePriority?: number; // Lower number = higher priority to show on primary bottom bar
}

export const VIEWS_INFO: Record<string, ViewInfo> = {
  dashboard: {
    label: "لوحة التحكم",
    shortLabel: "الرئيسية",
    icon: <LayoutDashboard size={20} />,
    teacherAllowed: true,
    mobilePriority: 10,
  },
  students: {
    label: "قائمة الطلاب",
    shortLabel: "الطلاب",
    icon: <Users size={20} />,
    teacherAllowed: true,
    mobilePriority: 20,
  },
  attendance: {
    label: "حضور الطلاب",
    shortLabel: "التحضير",
    icon: <Calendar size={20} />,
    teacherAllowed: true,
    mobilePriority: 25,
  },
  studentTracking: {
    label: "متابعة الطلبة",
    shortLabel: "المتابعة",
    icon: <Activity size={20} />,
    teacherAllowed: true,
    mobilePriority: 30,
  },
  curriculumSetup: {
    label: "إعداد المقررات",
    shortLabel: "إعداد المقررات",
    icon: <Compass size={20} />,
    teacherAllowed: true,
    mobilePriority: 31,
  },
  circleTracks: {
    label: "مسارات الأهداف",
    shortLabel: "مسارات الأهداف",
    icon: <Target size={20} />,
    teacherAllowed: true,
    mobilePriority: 32,
  },
  manualTracking: {
    label: "المتابعة المتقدمة",
    shortLabel: "المتقدمة",
    icon: <Target size={20} />,
    teacherAllowed: true,
    mobilePriority: 35,
  },
  absences: {
    label: "الغياب",
    shortLabel: "الغياب",
    icon: <AlertCircle size={20} />,
    teacherAllowed: true,
    mobilePriority: 40,
  },
  challenges: {
    label: "تحديات المجموعات",
    shortLabel: "تحديات",
    icon: <Trophy size={20} />,
    teacherAllowed: true,
    mobilePriority: 45,
  },
  fees: {
    label: "الرسوم الشهرية",
    shortLabel: "الرسوم",
    icon: <Banknote size={20} />,
    teacherAllowed: false,
    mobilePriority: 50,
  },
  expenses: {
    label: "المصروفات",
    shortLabel: "المصروفات",
    icon: <Banknote size={20} />,
    teacherAllowed: false,
    mobilePriority: 55,
  },
  teachers: {
    label: "قائمة المعلمين",
    shortLabel: "المعلمون",
    icon: <UserCheck size={20} />,
    teacherAllowed: false,
    mobilePriority: 60,
  },
  teacherAttendance: {
    label: "حضور المعلمين",
    shortLabel: "حضور المعلمين",
    icon: <Clock size={20} />,
    teacherAllowed: false,
    mobilePriority: 65,
  },
  programs: {
    label: "البرامج والنقاط",
    shortLabel: "البرامج",
    icon: <Trophy size={20} />,
    teacherAllowed: true,
    mobilePriority: 70,
  },
  archives: {
    label: "أرشيف الدورات",
    shortLabel: "الأرشيف",
    icon: <Archive size={20} />,
    teacherAllowed: false,
    mobilePriority: 75,
  },
  cycles: {
    label: "الدورات والإجازات",
    shortLabel: "الدورات",
    icon: <Calendar size={20} />,
    teacherAllowed: false,
    mobilePriority: 74,
  },
  statistics: {
    label: "قائمة الاحصاءات",
    shortLabel: "الإحصاءات",
    icon: <BarChart size={20} />,
    teacherAllowed: true,
    mobilePriority: 80,
  },
  communications: {
    label: "مركز الاتصالات",
    shortLabel: "اتصال",
    icon: <MessageSquare size={20} />,
    teacherAllowed: false,
    mobilePriority: 85,
  },
  dataCorrection: {
    label: "التصحيح اليدوي",
    shortLabel: "التصحيح",
    icon: <ArrowRightLeft size={20} />,
    teacherAllowed: false,
    mobilePriority: 90,
  },
  penalties: {
    label: "إعدادات الخصومات",
    shortLabel: "الخصومات",
    icon: <Timer size={20} />,
    teacherAllowed: false,
    mobilePriority: 95,
  },
  recycleBin: {
    label: "سلة المحذوفات",
    shortLabel: "المحذوفات",
    icon: <Trash2 size={20} />,
    teacherAllowed: false,
    mobilePriority: 100,
  },
  settings: {
    label: "إعدادات النظام",
    shortLabel: "الإعدادات",
    icon: <Settings size={20} />,
    teacherAllowed: false,
    mobilePriority: 110,
  },
  profile: {
    label: "إعدادات الحساب الشخصي",
    shortLabel: "الحساب",
    icon: <User size={20} />,
    teacherAllowed: true,
    mobilePriority: 120,
  },
  quickStats: {
    label: "رؤية الإحصاءات السريعة",
    shortLabel: "إحصاء سريع",
    icon: <TrendingUp size={20} />,
    teacherAllowed: true,
    mobilePriority: 130,
  },
};
