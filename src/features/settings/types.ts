import {
  AcademicCycle,
  CycleDurationMethod,
  CycleDurationPreset,
  CycleWeek,
  HolidayEntry,
  Student,
} from "../../types";

export type SettingsTabId =
  | "general"
  | "complex"
  | "backup"
  | "cloud"
  | "danger"
  | "all";

export interface DataPayload {
  students: any[];
  teachers: any[];
  circles: any[];
  studentAttendance: any[];
  teacherAttendance: any[];
  archives: any[];
  exportedPeriod?: string;
  exportedPeriods?: string[] | "all";
  availablePeriods?: string[];
  userAccounts?: Record<string, any>;
  clientSettings?: Record<string, any>;
  [key: string]: any;
}

export interface DataSnapshot {
  id: string;
  name: string;
  timestamp: string;
  exportedPeriods?: string[] | string;
  counts?: {
    students: number;
    teachers: number;
    circles: number;
    archives?: number;
  };
  isServerSnapshot?: boolean;
  data?: DataPayload;
}

export interface ActiveDatabaseStats {
  students: number;
  teachers: number;
  circles: number;
  studentAttendance: number;
  teacherAttendance: number;
  archives: number;
}

export interface SettingsViewProps {
  siteName: string;
  setSiteName: (name: string) => void;
  siteLogo: string;
  setSiteLogo: (logo: string) => void;
  academicMonthStartDate?: string;
  setAcademicMonthStartDate?: (date: string | undefined) => void;
  activeTrackingMonth?: number;
  activeTrackingYear?: number;
  setActiveTrackingMonth?: (m: number) => void;
  setActiveTrackingYear?: (y: number) => void;
  students: Student[];
  initialTab?: SettingsTabId;
  activeCycle?: AcademicCycle | null;
  activeCycleWeeks?: CycleWeek[];
  holidays?: HolidayEntry[];
  onCreateCycle?: (input: {
    name: string;
    startDate: string;
    durationMethod?: CycleDurationMethod;
    weeksCount?: number;
    durationPreset?: CycleDurationPreset;
    endDate?: string;
    replaceActive?: boolean;
  }) => Promise<{ ok: boolean; error?: string; cycle?: AcademicCycle }>;
  onUpdateCycle?: (
    cycleId: string,
    input: {
      name?: string;
      startDate?: string;
      durationMethod?: CycleDurationMethod;
      weeksCount?: number;
      durationPreset?: CycleDurationPreset;
      endDate?: string;
    },
  ) => Promise<{ ok: boolean; error?: string; cycle?: AcademicCycle }>;
  onOpenCyclesManagement?: () => void;
}

export interface SettingsAlertCallbacks {
  showSuccess: (msg: string, durationMs?: number) => void;
  showError: (msg: string, durationMs?: number) => void;
  clearAlerts: () => void;
}
