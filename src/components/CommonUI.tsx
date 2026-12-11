import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Users, UserPlus, PlusCircle, Search, MoreVertical, Trash2, Edit, Eye,
  CheckCircle, XCircle, LayoutDashboard, Settings, AlertCircle, Calendar,
  Clock, UserCheck, X, RefreshCw, UserX, Download, FileText, MessageSquare,
  Loader2, ChevronRight, ChevronLeft, ChevronUp, ChevronDown, Star, Save,
  Plus, BarChart, Activity, Award, Archive, Library, Edit2, Hash, Send,
  LogOut, User, ShieldCheck, Share2, Target, ArrowRightLeft, Settings2,
  Timer, Menu, Banknote, Filter, CheckCircle2, Check, UserMinus, Sparkles,
  LayoutGrid, Table, Phone, BookOpen, Layers, SlidersHorizontal
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import {
  Student, Teacher, AttendanceRecord, AttendanceStatus, Circle, MonthArchive,
  WeeklySchedule, WeeklyScheduleDay, TeacherAttendanceRecord, SidebarCategory
} from "../types";
import { DEFAULT_CATEGORIES, VIEWS_INFO } from "../config/navigation";
import { ACADEMIC_MONTHS, getHijriParts, getGregorianFromHijri, getSchoolWeeksInMonth } from "../core/engines/calendar";
import { apiFetch } from "../utils/api";
import { FormField } from "./FormField";
import { PeriodSelect } from "./PeriodSelect";
import { BaraaLogo, BrandBadge } from "./BrandComponents";
import {
  BarChart as RechartsBarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip as RechartsTooltip, Legend, ResponsiveContainer, LineChart, Line,
  PieChart, Pie, Cell
} from "recharts";

export const NavItem = React.memo(function NavItem({
  icon,
  label,
  active = false,
  disabled = false,
  onClick,
  collapsed = false,
  dataTour,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  collapsed?: boolean;
  dataTour?: string;
  key?: React.Key;
}) {
  return (
    <div
      data-tour={dataTour}
      onClick={!disabled ? onClick : undefined}
      title={collapsed ? label : undefined}
      className={`flex cursor-pointer items-center rounded-xl transition-all leading-normal ${
        collapsed
          ? "w-10 h-10 mx-auto justify-center p-0"
          : "w-full px-3 py-2.5 gap-2.5 text-xs font-semibold"
      } ${
        active
          ? "bg-primary text-white shadow-sm shadow-primary/20 font-bold"
          : disabled
            ? "cursor-not-allowed text-slate-300 opacity-50"
            : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      <span className="shrink-0 text-current flex items-center justify-center [&>svg]:w-5 [&>svg]:h-5">
        {icon}
      </span>
      {!collapsed && <span className="truncate">{label}</span>}
    </div>
  );
});

export const MobileNavItem = React.memo(function MobileNavItem({
  icon,
  label,
  active = false,
  onClick,
  dataTour,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
  dataTour?: string;
  key?: React.Key;
}) {
  return (
    <button
      type="button"
      data-tour={dataTour}
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-1 p-1.5 transition-all shrink-0 active:scale-95 cursor-pointer ${
        active
          ? "text-indigo-600 font-bold"
          : "text-slate-500 hover:text-slate-700 font-medium"
      }`}
    >
      <div
        className={`p-2 rounded-xl transition-all ${
          active
            ? "bg-indigo-50 text-indigo-600 border border-indigo-100/80 shadow-2xs"
            : "bg-slate-50 border border-transparent hover:bg-slate-100"
        }`}
      >
        {icon}
      </div>
      <span className="text-[10px] whitespace-nowrap leading-tight">{label}</span>
    </button>
  );
});

export function ActionButton({
  icon,
  color,
  onClick,
  tooltip,
}: {
  icon: React.ReactNode;
  color: string;
  onClick: (e: React.MouseEvent) => void;
  tooltip: string;
}) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      className={`rounded-lg p-2 transition-all ${color}`}
      title={tooltip}
    >
      {icon}
    </button>
  );
}


export function StatCard({
  label,
  value,
  icon,
  bgColor,
  customValue,
  unit,
  subText,
  iconBgColor,
  iconColor,
}: {
  label: string;
  value?: number | string;
  icon: React.ReactNode;
  bgColor?: string;
  customValue?: string;
  unit?: string;
  subText?: string;
  iconBgColor?: string;
  iconColor?: string;
}) {
  let iconContainerStyle = "bg-slate-100 text-slate-700";
  if (iconBgColor) {
    iconContainerStyle = `${iconBgColor} ${iconColor || ""}`;
  } else if (bgColor) {
    if (bgColor.includes("emerald")) iconContainerStyle = "bg-emerald-100/70 text-emerald-700";
    else if (bgColor.includes("indigo")) iconContainerStyle = "bg-indigo-100/70 text-indigo-700";
    else if (bgColor.includes("amber")) iconContainerStyle = "bg-amber-100/70 text-amber-700";
    else if (bgColor.includes("rose") || bgColor.includes("red")) iconContainerStyle = "bg-rose-100/70 text-rose-700";
    else if (bgColor.includes("blue")) iconContainerStyle = "bg-blue-100/70 text-blue-700";
    else iconContainerStyle = bgColor;
  }

  const rawVal = customValue !== undefined ? customValue : (value !== undefined ? String(value) : "");
  const isPercent = rawVal.endsWith("%");
  const numberOnly = isPercent ? rawVal.replace("%", "") : rawVal;

  return (
    <div className="relative overflow-hidden flex flex-col justify-between rounded-xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-2xs transition-all hover:shadow-xs min-h-0 group">
      {/* Decorative background particles & subtle accent shapes */}
      <div className="absolute -top-4 -left-4 w-16 h-16 bg-slate-100/60 rounded-full blur-md pointer-events-none group-hover:scale-125 transition-transform duration-300" />
      <div className="absolute top-2.5 left-8 w-1 h-1 bg-indigo-300/60 rounded-full pointer-events-none" />
      <div className="absolute bottom-3 right-10 w-1.5 h-1.5 bg-amber-300/50 rounded-full pointer-events-none" />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500 leading-tight">
          {label}
        </span>
        <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors [&>svg]:w-4 [&>svg]:h-4 ${iconContainerStyle}`}>
          {icon}
        </div>
      </div>

      <div className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight flex items-baseline gap-0.5 my-1 font-sans">
        <span>{numberOnly}</span>
        {isPercent && <span className="text-base font-bold text-slate-600">%</span>}
        {unit && (
          <span className="text-xs font-semibold text-slate-500 mr-1">
            {unit}
          </span>
        )}
      </div>

      {subText ? (
        <div className="text-[10px] font-medium text-slate-400 mt-0.5 leading-normal">
          {subText}
        </div>
      ) : (
        <div className="text-[10px] font-medium text-slate-400 mt-0.5 leading-normal">
          مُحدث تلقائياً
        </div>
      )}
    </div>
  );
}

export function WelcomeBanner({
  userName,
  userRole,
  siteName,
}: {
  userName?: string;
  userRole?: string;
  siteName?: string;
}) {
  const currentHour = new Date().getHours();
  const timeGreeting =
    currentHour < 12
      ? "صباح الخير والبركة ☀️"
      : currentHour < 18
      ? "مساء الخير والأنوار 🌤️"
      : "مساء الخير والسكينة 🌙";

  // Floating ambient particles
  const particles = [
    { id: 1, top: "15%", left: "8%", size: "w-2 h-2", delay: 0, duration: 4 },
    { id: 2, top: "65%", left: "85%", size: "w-2.5 h-2.5", delay: 1, duration: 5 },
    { id: 3, top: "25%", left: "70%", size: "w-1.5 h-1.5", delay: 2, duration: 3.5 },
    { id: 4, top: "70%", left: "18%", size: "w-2 h-2", delay: 0.5, duration: 4.5 },
    { id: 5, top: "35%", left: "92%", size: "w-2 h-2", delay: 1.5, duration: 4 },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: -12, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-indigo-900 p-5 sm:p-6 text-white shadow-lg border border-amber-500/25"
    >
      {/* Background Islamic Pattern & Glow */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,149,44,0.18),transparent_60%)] pointer-events-none" />
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#D9952C_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

      {/* Floating Particles */}
      {particles.map((p) => (
        <motion.div
          key={p.id}
          animate={{
            y: [0, -8, 0],
            opacity: [0.35, 0.85, 0.35],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: p.duration,
            repeat: Infinity,
            delay: p.delay,
            ease: "easeInOut",
          }}
          style={{ top: p.top, left: p.left }}
          className={`absolute ${p.size} rounded-full bg-amber-400/80 blur-[0.5px] pointer-events-none`}
        />
      ))}

      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        {/* Greeting & User Info */}
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-amber-300 bg-amber-400/10 border border-amber-400/25 px-3 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-xs">
              <Sparkles size={13} className="text-amber-400 animate-pulse" />
              <span>{timeGreeting}</span>
            </span>
            <span className="text-xs font-bold text-indigo-200 bg-indigo-500/20 px-2.5 py-0.5 rounded-full border border-indigo-400/20">
              {userRole === "supervisor" ? "المشرف العام" : "معلم حلقة"}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <span>أهلاً بك، {userName || "المستخدم"}</span>
            <span className="inline-block animate-bounce">👋</span>
          </h2>

          <p className="text-xs sm:text-sm text-indigo-200/90 leading-relaxed font-medium max-w-xl">
            مرحباً بك في لوحة الإدارة لمجمع <span className="text-amber-300 font-bold">{siteName || "حلقات القرآن الكريم"}</span>. 
            نسأل الله تعالى أن يبارك في الأوقات والجهود في خدمة أهله وخاصته.
          </p>
        </div>

        {/* Motivational Ayah Badge */}
        <div className="shrink-0 flex items-center justify-center bg-white/5 border border-amber-400/20 px-4 py-3 rounded-xl backdrop-blur-md self-stretch md:self-auto">
          <div className="text-xs sm:text-sm text-amber-300 font-serif font-bold text-center leading-normal" dir="rtl">
            ﴿ وَقُل رَّبِّ زِدْنِي عِلْمًا ﴾
          </div>
        </div>
      </div>
    </motion.div>
  );
}











export function SummaryCard({
  icon,
  label,
  value,
  sub,
  unit,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  sub: string;
  unit?: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200/80 shadow-2xs flex items-center gap-3">
      <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <p className="text-[10px] sm:text-[11px] font-bold text-slate-500 mb-0.5">
          {label}
        </p>
        <h4 className="text-lg sm:text-xl font-black text-slate-900 font-mono leading-none">
          {value}
          {unit && (
            <span className="text-[10px] sm:text-xs font-bold text-slate-500 mr-1">
              {unit}
            </span>
          )}
        </h4>
        <p className="text-[9px] sm:text-[10px] text-slate-400 font-medium mt-1">{sub}</p>
      </div>
    </div>
  );
}

export function AchievementMetric({
  label,
  value,
  expected,
  color,
  icon,
  suffix = "وجه",
  hideExpected = false,
}: {
  label: string;
  value: number;
  expected?: number;
  color: string;
  icon: React.ReactNode;
  suffix?: string;
  hideExpected?: boolean;
}) {
  const formatNum = (n?: number) => {
    if (n === undefined || n === null || isNaN(n)) return "0";
    const rounded = Math.round(n * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  };

  return (
    <div className="bg-slate-50/50 p-3 sm:p-4 rounded-xl border border-slate-100/80 space-y-2 sm:space-y-3">
      <div className="flex items-center gap-2">
        <div className={`p-1.5 rounded-lg ${color} text-white shrink-0 shadow-xs`}>{icon}</div>
        <span className="text-xs font-bold text-slate-700">{label}</span>
      </div>
      <div className="flex items-baseline gap-1.5 sm:gap-2 px-1">
        <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono leading-none">{formatNum(value)}</span>
        <span className="text-[10px] sm:text-[11px] font-medium text-slate-500">
          {!hideExpected && expected !== undefined
            ? `${suffix} / ${formatNum(expected)}`
            : suffix}
        </span>
      </div>
    </div>
  );
}

export function StatMini({
  label,
  value,
  isPercentage = true,
}: {
  label: string;
  value: number | string;
  isPercentage?: boolean;
}) {
  return (
    <div className="bg-slate-50/80 rounded-xl p-2.5 text-center border border-slate-100">
      <span className="block text-[10px] text-slate-500 font-extrabold mb-0.5">
        {label}
      </span>
      <span className="text-xs sm:text-sm font-black text-slate-800 font-mono">
        {value}
        {isPercentage && typeof value === "number" ? "%" : ""}
      </span>
    </div>
  );
}


export function ProgressLine({
  label,
  actual,
  target,
  unit,
  color,
}: {
  label: string;
  actual: number;
  target: number;
  unit: string;
  color: string;
}) {
  const percentage =
    target > 0
      ? Math.min(100, Math.round((actual / target) * 100))
      : actual > 0
        ? 100
        : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[10px] font-black">
        <span className="text-slate-600">{label}</span>
        <span className="text-slate-400">
          <span className="text-slate-800">{actual}</span>
          {target > 0 ? ` / ${target}` : ""} {unit}{" "}
          {target > 0 ? `(${percentage}%)` : ""}
        </span>
      </div>
      <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          className={`h-full ${color}`}
        />
      </div>
    </div>
  );
}


export function AttendanceButton({
  active,
  onClick,
  icon,
  label,
  color,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  color: "emerald" | "rose" | "orange" | "amber";
}) {
  const styles = {
    emerald: active
      ? "bg-emerald-600 text-white shadow-2xs border-emerald-600"
      : "bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-50/80",
    rose: active
      ? "bg-rose-600 text-white shadow-2xs border-rose-600"
      : "bg-white border-rose-200 text-rose-700 hover:bg-rose-50/80",
    orange: active
      ? "bg-orange-500 text-white shadow-2xs border-orange-500"
      : "bg-white border-orange-200 text-orange-700 hover:bg-orange-50/80",
    amber: active
      ? "bg-amber-500 text-white shadow-2xs border-amber-500"
      : "bg-white border-amber-200 text-amber-700 hover:bg-amber-50/80",
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center gap-1 py-1.5 sm:py-2 px-1 sm:px-1.5 rounded-xl font-medium sm:font-bold text-[11px] sm:text-xs transition-all cursor-pointer active:scale-95 border ${styles[color]}`}
    >
      {icon}
      <span className="whitespace-nowrap">{label}</span>
    </button>
  );
}

export function StatBadge({
  color,
  label,
  value,
}: {
  color: string;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center justify-center gap-1.5 py-1 px-1.5 bg-slate-50/80 rounded-xl border border-slate-100">
      <div className={`w-2 h-2 rounded-full ${color} shrink-0`} />
      <span className="text-[11px] font-extrabold text-slate-600">
        {label}: <span className="text-slate-900 font-mono text-xs">{value}</span>
      </span>
    </div>
  );
}


export function DetailItem({
  label,
  value,
  highlight,
  copyable = false,
}: {
  label: string;
  value: string;
  highlight?: string;
  copyable?: boolean;
}) {
  return (
    <div className="space-y-1">
      <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
        {label}
      </div>
      <div
        className={`text-sm font-bold truncate ${highlight || "text-slate-800"}`}
      >
        {value || "---"}
        {copyable && value && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              navigator.clipboard.writeText(value);
              alert("تم النسخ بنجاح");
            }}
            className="mr-2 text-indigo-400 hover:text-indigo-600"
          >
            <Settings size={12} className="inline" />
          </button>
        )}
      </div>
    </div>
  );
}

interface StudentModalProps {
  student: Student | null;
  onClose: () => void;
  onSave: (data: Partial<Student>) => void;
}

export function ViewSkeletonLoader({ title = "جاري تحميل البيانات..." }: { title?: string }) {
  return (
    <div className="space-y-6 animate-pulse p-2 sm:p-4 select-none" dir="rtl">
      {/* Title & Badge Skeleton */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-slate-200/90" />
          <div className="space-y-2">
            <div className="h-5 bg-slate-200/90 rounded-lg w-44" />
            <div className="h-3 bg-slate-100 rounded-md w-28" />
          </div>
        </div>
        <div className="h-8 bg-slate-200/80 rounded-full w-28 shrink-0" />
      </div>

      {/* Stats Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 bg-white border border-slate-200/80 rounded-2xl p-4 flex flex-col justify-between shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="h-3.5 bg-slate-200 rounded w-20" />
              <div className="w-9 h-9 rounded-xl bg-slate-100" />
            </div>
            <div className="h-7 bg-slate-200 rounded-xl w-28" />
          </div>
        ))}
      </div>

      {/* Main Table / Charts Card Skeleton */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded bg-indigo-200/60" />
            <div className="h-4 bg-slate-200 rounded w-36" />
          </div>
          <div className="h-8 bg-slate-100 rounded-xl w-32" />
        </div>
        <div className="space-y-3 pt-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-14 bg-slate-50/80 border border-slate-100 rounded-2xl flex items-center justify-between px-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-slate-200/80 rounded-xl shrink-0" />
                <div className="space-y-1.5">
                  <div className="h-3.5 bg-slate-200/80 rounded w-36" />
                  <div className="h-2.5 bg-slate-100 rounded w-20" />
                </div>
              </div>
              <div className="h-6 bg-slate-200/70 rounded-lg w-20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

