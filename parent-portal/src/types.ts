export interface WeeklyScheduleDay {
  memorization: string;
  cumulative: string;
  revision: string;
}

export interface WeeklySchedule {
  sunday: WeeklyScheduleDay;
  monday: WeeklyScheduleDay;
  tuesday: WeeklyScheduleDay;
  wednesday: WeeklyScheduleDay;
  thursday: WeeklyScheduleDay;
}

export interface ParentReportSnapshot {
  studentId: string;
  studentName: string;
  circleName: string;
  reportType: 'weekly' | 'monthly';
  monthName: string;
  month?: string;
  weekNumber: number | null;
  reportText: string;
  stats: {
    completionPercentage: number;
    memTotal: number;
    memTargetTotal: number;
    revTotal: number;
    revTargetTotal: number;
    cumTotal: number;
    cumTargetTotal: number;
    positiveNotes: number;
    negativeNotes: number;
    absencesCount: number;
    presentCount: number;
    lateCount: number;
    excusedCount?: number;
    purePresentCount?: number;
    attendanceRate?: number;
    circleRank?: number;
    totalCircleStudents?: number;
    globalRank?: number;
    totalGlobalStudents?: number;
  };
  weeklySchedule?: WeeklySchedule;
  teacherMessage?: string;
  generatedAt?: string;
  trendData?: {
    academic: { 
      name: string; 
      score: number | null;
      memAmount?: number;
      memExpected?: number;
      cumAmount?: number;
      cumExpected?: number;
      revAmount?: number;
      revExpected?: number;
      mistakes?: number;
    }[];
    attendance: { 
      name: string; 
      score: number; 
      pointColor?: string; 
      streak?: number;
      presence?: number;
    }[];
  };
}

export interface ParentLink {
  id?: string;
  token: string;
  parentName: string;
  studentIds?: string[];
  expiryDate?: string;
  expiresAt?: string;
  createdAt?: string;
  durationDays?: number;
  status?: 'active' | 'inactive';
  clickCount?: number;
  lastOpenedAt?: string;
  reports: ParentReportSnapshot[];
}
