import { Student, Teacher, Circle, AttendanceRecord, MonthArchive } from '../types';
import { getHijriParts, getSchoolWeeksInMonth } from './date';

export const seed100Students = () => {
  const circles: Circle[] = [
    { id: 'c1', name: 'حلقة النخبة (أبي بن كعب)', teacherId: 't1', type: 'quran', ageGroup: 'primary', createdAt: '2024-01-01' }, // High
    { id: 'c2', name: 'حلقة المتميزين (زيد بن ثابت)', teacherId: 't2', type: 'quran', ageGroup: 'primary', createdAt: '2024-01-01' }, // High
    { id: 'c3', name: 'حلقة الإمام الشاطبي', teacherId: 't3', type: 'quran', ageGroup: 'primary', createdAt: '2024-01-01' }, // Mid
    { id: 'c4', name: 'حلقة الإمام عاصم', teacherId: 't4', type: 'quran', ageGroup: 'primary', createdAt: '2024-01-01' }, // Mid
    { id: 'c5', name: 'حلقة الإمام نافع', teacherId: 't5', type: 'quran', ageGroup: 'primary', createdAt: '2024-01-01' }, // Mid
    { id: 'c6', name: 'حلقة الإمام ابن كثير', teacherId: 't6', type: 'quran', ageGroup: 'primary', createdAt: '2024-01-01' }, // Mid
    { id: 'c7', name: 'حلقة التأسيس (الكسائي)', teacherId: 't7', type: 'quran', ageGroup: 'primary', createdAt: '2024-01-01' }, // Low-Mid
    { id: 'c8', name: 'حلقة الأشبال (أبو جعفر)', teacherId: 't8', type: 'quran', ageGroup: 'primary', createdAt: '2024-01-01' }, // Low-Mid
  ];

  const teachers: Teacher[] = [
    { id: 't1', fullName: 'أ. عبدالرحمن السديس', phone: '0500000001', specialization: 'إجازات', idNumber: '1000000000', receiveMessages: true, status: 'active', registrationDate: '2024-01-01' },
    { id: 't2', fullName: 'أ. سعود الشريم', phone: '0500000002', specialization: 'إتقان حفظ', idNumber: '1000000000', receiveMessages: true, status: 'active', registrationDate: '2024-01-01' },
    { id: 't3', fullName: 'أ. ماهر المعيقلي', phone: '0500000003', specialization: 'تجويد', idNumber: '1000000000', receiveMessages: true, status: 'active', registrationDate: '2024-01-01' },
    { id: 't4', fullName: 'أ. ياسر الدوسري', phone: '0500000004', specialization: 'حفظ ومراجعة', idNumber: '1000000000', receiveMessages: true, status: 'active', registrationDate: '2024-01-01' },
    { id: 't5', fullName: 'أ. بندر بليلة', phone: '0500000005', specialization: 'حفظ ومراجعة', idNumber: '1000000000', receiveMessages: true, status: 'active', registrationDate: '2024-01-01' },
    { id: 't6', fullName: 'أ. عبدالله عواد', phone: '0500000006', specialization: 'تأسيس حفظ', idNumber: '1000000000', receiveMessages: true, status: 'active', registrationDate: '2024-01-01' },
    { id: 't7', fullName: 'أ. صالح آل طالب', phone: '0500000007', specialization: 'تلقين', idNumber: '1000000000', receiveMessages: true, status: 'active', registrationDate: '2024-01-01' },
    { id: 't8', fullName: 'أ. أسامة خياط', phone: '0500000008', specialization: 'قاعدة نورانية', idNumber: '1000000000', receiveMessages: true, status: 'active', registrationDate: '2024-01-01' },
  ];

  const firstNames = ['محمد', 'أحمد', 'عبدالله', 'عبدالرحمن', 'عمر', 'علي', 'عثمان', 'خالد', 'فهد', 'سعد', 'يوسف', 'إبراهيم', 'سليمان', 'فيصل', 'صالح', 'عبدالعزيز', 'طارق', 'زياد', 'حسن', 'حسين', 'وليد', 'نايف', 'نواف', 'مشاري', 'بدر'];
  const lastNames = ['القحطاني', 'العتيبي', 'الدوسري', 'المطيري', 'الغامدي', 'الزهراني', 'الشهري', 'العنزي', 'الشمري', 'الحربي', 'المالكي', 'السبيعي', 'السهلي', 'اليامي', 'الجهني', 'الشهراني', 'العسيري', 'الرويلي'];

  const randomName = () => `${firstNames[Math.floor(Math.random() * firstNames.length)]} ${firstNames[Math.floor(Math.random() * firstNames.length)]} ${lastNames[Math.floor(Math.random() * lastNames.length)]}`;

  const currentHijri = getHijriParts(new Date());
  
  const getPrevMonth = (y: number, m: number) => {
    if (m === 0) return { year: y - 1, month: 11 };
    return { year: y, month: m - 1 };
  };

  const currentMonth = currentHijri;
  const prevMonth = getPrevMonth(currentHijri.year, currentHijri.month);
  const prev2Month = getPrevMonth(prevMonth.year, prevMonth.month);

  const monthsToGenerate = [prev2Month, prevMonth, currentMonth];

  const students: Student[] = [];
  const currentAttendance: AttendanceRecord[] = [];
  const archives: MonthArchive[] = [];
  const expenses: any[] = [];

  let archive1Snapshot: any[] = [];
  let archive2Snapshot: any[] = [];
  let archive1Attendance: any[] = [];
  let archive2Attendance: any[] = [];

  const getCircleProfile = (cId: string) => {
    if (cId === 'c1' || cId === 'c2') return 'high';
    if (cId === 'c7' || cId === 'c8') return 'low';
    return 'mid';
  };

  const getStudentProfile = (circleProfile: string) => {
    const r = Math.random();
    if (circleProfile === 'high') {
      return r < 0.7 ? 'excellent' : r < 0.9 ? 'good' : 'weak';
    } else if (circleProfile === 'mid') {
      return r < 0.25 ? 'excellent' : r < 0.65 ? 'good' : 'weak';
    } else {
      return r < 0.1 ? 'excellent' : r < 0.4 ? 'good' : 'weak';
    }
  };

  // Generate 100 students
  let studentCounter = 1;
  for (let c = 0; c < 8; c++) {
    const circleId = circles[c].id;
    const circleProfile = getCircleProfile(circleId);
    
    // Distribute 100 students: circles 1-6 get 12 each (72), circles 7-8 get 14 each (28) -> Total 100
    const studentCount = (c < 6) ? 12 : 14;

    for (let s = 0; s < studentCount; s++) {
      const studentId = `s100_${studentCounter}`;
      studentCounter++;

      const academicProfile = getStudentProfile(circleProfile);
      
      // Independent attendance profile (some weak students have excellent attendance)
      const rAtt = Math.random();
      let attProfile = 'good';
      if (academicProfile === 'weak' && rAtt < 0.3) attProfile = 'excellent'; // Explicit request
      else if (academicProfile === 'excellent') attProfile = rAtt < 0.8 ? 'excellent' : 'good';
      else attProfile = rAtt < 0.2 ? 'excellent' : rAtt < 0.7 ? 'good' : 'weak';

      let studentObj: Student = {
        id: studentId,
        circleId,
        fullName: randomName(),
        age: 10 + Math.floor(Math.random() * 8),
        gradeLevel: 'متوسط',
        language: 'العربية',
        nationality: 'سعودي',
        idNumber: `10${Math.floor(Math.random() * 90000000)}`,
        phone: `050${Math.floor(Math.random() * 9000000)}`,
        guardianName: 'ولي الأمر',
        guardianPhone: `055${Math.floor(Math.random() * 9000000)}`,
        guardianRelation: 'أب',
        emergencyPhone: `056${Math.floor(Math.random() * 9000000)}`,
        emergencyRelation: 'أب',
        receiveMessages: true,
        guardianReceiveMessages: true,
        behaviorNotes: [],
        trackingData: {}, registrationDate: '2024-01-01', status: 'active'
      };

      // Generate data for 3 months
      monthsToGenerate.forEach((mo, mIndex) => {
        const isCurrent = mIndex === 2;
        const weeks = getSchoolWeeksInMonth(mo.year, mo.month);
        
        // Fee for the month
        expenses.push({
          id: `fee_${studentId}_${mo.year}_${mo.month}`,
          type: 'income',
          amount: 150,
          category: 'رسوم اشتراك',
          date: `${mo.year}-${mo.month + 1}-01`,
          description: `رسوم اشتراك شهر ${mo.month + 1} للطالب ${studentObj.fullName}`
        });

        const monthTracking: any = {};
        const monthAttendance: any[] = [];
        
        let monthMistakes = 0;

        weeks.forEach((w) => {
          const targetMem = academicProfile === 'excellent' ? 5 : academicProfile === 'good' ? 3 : 2;
          
          monthTracking[`${w.weekNum}-memorization-total`] = String(targetMem * 5);
          monthTracking[`${w.weekNum}-cumulative-total`] = String(targetMem * 3);
          monthTracking[`${w.weekNum}-review-total`] = String(targetMem * 10);

          for (let i = 0; i < 5; i++) {
            // Attendance
            let status = 'present';
            const attRand = Math.random();
            if (attProfile === 'excellent') {
              if (attRand < 0.02) status = 'absent';
              else if (attRand < 0.05) status = 'late';
            } else if (attProfile === 'good') {
              if (attRand < 0.10) status = 'absent';
              else if (attRand < 0.15) status = 'late';
            } else {
              if (attRand < 0.25) status = 'absent';
              else if (attRand < 0.35) status = 'late';
            }

            const recordDate = new Date(w.start);
            recordDate.setDate(recordDate.getDate() + i);
            const dateStr = `${recordDate.getFullYear()}-${String(recordDate.getMonth() + 1).padStart(2, '0')}-${String(recordDate.getDate()).padStart(2, '0')}`;

            monthAttendance.push({
              id: `att_${studentId}_${mo.year}_${mo.month}_${w.weekNum}_${i}`,
              studentId: studentId,
              date: dateStr,
              status: status,
              trackingYear: mo.year,
              trackingMonth: mo.month
            });

            if (status === 'absent' || status === 'excused') continue;

            // Performance
            let doneMultiplier = 1;
            let mistakes = 0;

            if (academicProfile === 'excellent') {
              doneMultiplier = Math.random() < 0.1 ? 0.8 : 1.0;
              mistakes = Math.random() < 0.1 ? 1 : 0;
            } else if (academicProfile === 'good') {
              doneMultiplier = Math.random() < 0.3 ? 0.5 : 0.8;
              mistakes = Math.floor(Math.random() * 3);
            } else { // weak
              doneMultiplier = Math.random() < 0.5 ? 0 : 0.5;
              mistakes = Math.floor(Math.random() * 4) + 1;
            }

            monthMistakes += mistakes;

            monthTracking[`${w.weekNum}-${i}-memorization-amount`] = String((targetMem * doneMultiplier).toFixed(1));
            monthTracking[`${w.weekNum}-${i}-memorization-mistakes`] = String(mistakes);

            monthTracking[`${w.weekNum}-${i}-cumulative-amount`] = String(((targetMem * 0.6) * doneMultiplier).toFixed(1));
            monthTracking[`${w.weekNum}-${i}-cumulative-mistakes`] = String(mistakes);

            monthTracking[`${w.weekNum}-${i}-review-amount`] = String(((targetMem * 2) * doneMultiplier).toFixed(1));
            monthTracking[`${w.weekNum}-${i}-review-mistakes`] = String(mistakes);
          }
        });

        // Behavior points
        let behaviorPoints = 0;
        if (academicProfile === 'weak' && Math.random() < 0.5) {
          behaviorPoints = -3;
          studentObj.behaviorNotes?.push({
            id: `b_${studentId}_${mo.year}_${mo.month}`,
            date: `${mo.year}-${mo.month + 1}-15`,
            pointsDeducted: behaviorPoints,
            title: 'كثرة الحركة وإشغال الزملاء', description: 'كثرة الحركة وإشغال الزملاء',
            trackingYear: mo.year,
            trackingMonth: mo.month
          });
        } else if (academicProfile === 'excellent' && Math.random() < 0.3) {
          studentObj.behaviorNotes?.push({
            id: `b_${studentId}_${mo.year}_${mo.month}`,
            date: `${mo.year}-${mo.month + 1}-15`,
            pointsDeducted: 0,
            type: 'positive',
            title: 'مشاركة ممتازة وأدب عالي', description: 'مشاركة ممتازة وأدب عالي',
            trackingYear: mo.year,
            trackingMonth: mo.month
          });
        }

        if (mIndex === 0) {
          archive1Snapshot.push({ ...studentObj, trackingData: monthTracking });
          archive1Attendance.push(...monthAttendance);
        } else if (mIndex === 1) {
          archive2Snapshot.push({ ...studentObj, trackingData: monthTracking });
          archive2Attendance.push(...monthAttendance);
        } else {
          // Current month
          studentObj.trackingData = monthTracking;
          currentAttendance.push(...monthAttendance);
          students.push(studentObj);
        }
      });
    }
  }

  archives.push({
    id: `arch_prev2`,
    name: `أرشيف شهر ${prev2Month.month + 1} - ${prev2Month.year}`,
    timestamp: new Date().toISOString(),
    trackingYear: prev2Month.year,
    trackingMonth: prev2Month.month,
    studentsSnapshot: archive1Snapshot,
    attendanceSnapshot: archive1Attendance
  });

  archives.push({
    id: `arch_prev`,
    name: `أرشيف شهر ${prevMonth.month + 1} - ${prevMonth.year}`,
    timestamp: new Date().toISOString(),
    trackingYear: prevMonth.year,
    trackingMonth: prevMonth.month,
    studentsSnapshot: archive2Snapshot,
    attendanceSnapshot: archive2Attendance
  });

  return {
    students,
    teachers,
    circles,
    studentAttendance: currentAttendance,
    teacherAttendance: [],
    archives,
    expenses,
    challenges: []
  };
};
